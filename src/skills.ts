/**
 * The skills read: what this deployment can currently resolve, reduced to the
 * wire shape the market renders.
 *
 * The read is addressed by a Session, never by waking its Agent. The registry
 * is host+per-scope layered, and the web deployment disables the host-plane
 * `skill-filesystem` row on purpose — local discovery belongs to whichever
 * agent preset a session runs. A read from the plugin's root context with no
 * scope would therefore see the global layer alone and report "no skills" to
 * a user who has plenty. Like the Host's own `SessionSkillCatalog`, the
 * session's projected working directory and preset select the view: a live
 * Agent is its own scope (and its preset may mount an isolated `skills`
 * service), a cold one borrows its preset's standing scope, so opening the
 * page or refocusing the window never resumes a session.
 *
 * Incompleteness is carried through rather than hidden: a list that silently
 * lost a provider's skills would read as "you have none of those", which is a
 * different and wrong statement.
 */
import { homedir } from 'node:os'
import { join, posix, resolve, win32 } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { MarketSkill, MarketSkillsResult } from './contract.ts'
import { customSkillRoots, isInsideAgentsUserSkills, readAgentsSkillLock, readInstalledSkillFeaturedId, type AgentsSkillLockEntry } from './skillInstall.ts'
import { isDeletableSkillPath } from './skillsFeatured.ts'

/** The registry face this module needs — structural, so the plugin body owns the import. */
interface SkillRegistryFace {
  snapshot(options: { host?: string; hostIsOnlyMachine?: boolean; cwd?: string; signal?: AbortSignal; scope?: unknown }): Promise<{
    skills: readonly {
      name: string
      description?: string
      whenToUse?: string
      provider: string
      source?: string
      path?: string
      resourceBase?: { kind: 'directory'; host?: string; path: string } | { kind: 'url'; url: string } | { kind: 'opaque'; description: string }
      invocation: { modelInvocable: boolean; userInvocable: boolean }
    }[]
    complete: boolean
  }>
}

function text(value: unknown, limit: number): string {
  if (typeof value !== 'string') return ''
  const trimmed = value.replace(/\s+/g, ' ').trim()
  // Cut by code point, not by UTF-16 unit, so a limit landing inside a
  // surrogate pair cannot leave a lone half behind.
  const points = [...trimmed]
  return points.length > limit ? `${points.slice(0, limit - 1).join('')}…` : trimmed
}

/** Show conventional skill roots; abbreviate verified workspace/home ancestors. */
export function skillDirectory(directory: string, cwd?: string, home = homedir(), dshHome?: string): string {
  const cleanDshHome = dshHome?.trim() ?? ''
  if (cleanDshHome !== '') {
    const customSkillsRoot = join(resolve(cleanDshHome), 'skills')
    const customPaths = win32.isAbsolute(customSkillsRoot) && !posix.isAbsolute(customSkillsRoot) ? win32 : posix
    const relCustom = customPaths.relative(customSkillsRoot, directory)
    if (relCustom !== '' && relCustom !== '..' && !relCustom.startsWith(`..${customPaths.sep}`) && !customPaths.isAbsolute(relCustom)) {
      directory = customSkillsRoot
    }
  }
  const root = directory.match(/^(.*?[\\/](?:\.agents|\.dsh)[\\/]skills)(?:[\\/]|$)/i)
  directory = root?.[1] ?? directory
  const paths = win32.isAbsolute(directory) && !posix.isAbsolute(directory) ? win32 : posix
  const inside = (base: string): string | undefined => {
    if (!paths.isAbsolute(base)) return undefined
    const relative = paths.relative(base, directory)
    if (relative === '..' || relative.startsWith(`..${paths.sep}`) || paths.isAbsolute(relative)) return undefined
    return relative.split(paths.sep).join('/')
  }
  if (cwd !== undefined) {
    const relative = inside(cwd)
    if (relative !== undefined) return relative || '.'
  }
  const relative = inside(home)
  return relative !== undefined ? (relative === '' ? '~' : `~/${relative}`) : directory
}

/**
 * The directory as the folder action receives it: carried verbatim (a path
 * may legitimately hold runs of spaces), but only in a shape the wire codec
 * and the Host's opener can take.
 */
function validPath(value: unknown): value is string {
  return typeof value === 'string' && value !== '' && value.length <= 4096 && !/[\u0000-\u001f]/.test(value)
}

/** A live Agent, structurally: its Session header and its own context. */
export interface SkillReadAgent {
  readonly session: { readonly header: { readonly cwd?: string } }
}

/** The Host services a cold read needs — structural, all optional across host versions. */
interface SessionObservationFace extends Disposable {
  readonly header: { readonly cwd?: string }
  readonly projections?: {
    readonly values: {
      readonly workingDirectoryHost?: { id: string; cwd: string } | null
      readonly workingDirectory?: string | null
      readonly agentPreset?: string | null
      readonly execHostPolicy?: { readonly allowed?: readonly unknown[] | null } | null
    }
  }
}
interface SkillReadHost {
  agents?: { get(sessionId: string): SkillReadAgent | undefined }
  sessionQuery?: { observeSession(sessionId: string): Promise<SessionObservationFace> }
  agentPresets?: {
    serviceFor(agent: SkillReadAgent, name: 'skills'): SkillRegistryFace | undefined
    acquireScope(id?: string): Promise<{ key: unknown } & AsyncDisposable>
  }
  workingDirectory?: { defaultDirectory?: string }
}

interface ExecHostPolicyFace {
  canSwitchHosts?(session: unknown): boolean
}

/** Match DSH `tool-skill`'s single-machine filter: drop local directory skills when a remote host is the only machine. */
export function isSkillUsableOnSession(
  resourceBase: { kind: 'directory'; host?: string; path: string } | { kind: 'url'; url: string } | { kind: 'opaque'; description: string } | undefined,
  host: string | undefined,
  hostIsOnlyMachine: boolean,
): boolean {
  if (host === undefined || !hostIsOnlyMachine) return true
  return resourceBase === undefined || resourceBase.kind === 'url' || (resourceBase.kind === 'directory' && resourceBase.host === host)
}

export function skillLocation(
  ctx: Context,
  session: { header?: { cwd?: string } } | undefined,
): { readonly host?: string; readonly hostIsOnlyMachine?: true; readonly cwd: string | undefined } {
  const service = ctx.reflect?.get('workingDirectory') as {
    host?(session: unknown): { id: string; cwd: string } | undefined
    get?(session: unknown): string
  } | undefined
  const remote = session && service?.host?.(session)
  if (remote) {
    const canSwitch = optional<ExecHostPolicyFace>(ctx, 'execHostPolicy')?.canSwitchHosts?.(session)
    return { host: remote.id, cwd: remote.cwd, ...(canSwitch === false ? { hostIsOnlyMachine: true as const } : {}) }
  }
  return { cwd: (session && service?.get?.(session)) ?? session?.header?.cwd ?? optional<SkillReadHost['workingDirectory']>(ctx, 'workingDirectory')?.defaultDirectory }
}

/** Where one Session's skill view comes from, read without resuming it. */
interface SessionView {
  readonly agent?: SkillReadAgent
  readonly host?: string
  readonly hostIsOnlyMachine?: boolean
  readonly cwd: string | undefined
  readonly scope: unknown
  readonly release?: () => Promise<void>
}

type SessionViewResolution =
  | { readonly ok: true; readonly view: SessionView }
  | { readonly ok: false; readonly error: string }

function optional<T>(ctx: Context, name: string): T | undefined {
  try {
    return (ctx as unknown as { get(name: string): T | undefined }).get(name)
  } catch {
    return undefined
  }
}

export async function resolveSessionView(ctx: Context, sessionId: string): Promise<SessionViewResolution> {
  const host: SkillReadHost = {
    agents: optional(ctx, 'agents'),
    sessionQuery: optional(ctx, 'sessionQuery'),
    agentPresets: optional(ctx, 'agentPresets'),
    workingDirectory: optional(ctx, 'workingDirectory'),
  }
  const live = host.agents?.get(sessionId)
  if (live !== undefined) {
    // New hosts separate the execution directory from the original project.
    // Reading the committed value keeps this listing read-only.
    return { ok: true, view: { agent: live, ...skillLocation(ctx, live.session), scope: live } }
  }
  if (host.sessionQuery === undefined) {
    return { ok: false, error: 'this host cannot read an inactive session; open the session first' }
  }
  let executionHost: string | undefined
  let hostIsOnlyMachine = false
  let cwd: string | undefined
  let agentPreset: string | undefined
  let observation: SessionObservationFace
  try {
    observation = await host.sessionQuery.observeSession(sessionId)
  } catch (error) {
    if ((error as { code?: unknown } | null | undefined)?.code === 'SESSION_QUERY_SESSION_NOT_FOUND') {
      return { ok: false, error: `session "${sessionId}" not found` }
    }
    throw error
  }
  try {
    const remote = observation.projections?.values.workingDirectoryHost
    executionHost = remote?.id
    const policy = observation.projections?.values.execHostPolicy
    if (
      executionHost !== undefined
      && policy !== undefined
      && policy !== null
      && (policy.allowed === null || (Array.isArray(policy.allowed) && policy.allowed.length <= 1))
    ) {
      hostIsOnlyMachine = true
    }
    cwd = remote?.cwd ?? observation.projections?.values.workingDirectory ?? observation.header.cwd ?? host.workingDirectory?.defaultDirectory
    agentPreset = observation.projections?.values.agentPreset ?? undefined
  } finally {
    observation[Symbol.dispose]()
  }
  // An unknown or unusable recorded preset falls back to the global registry.
  let lease: ({ key: unknown } & AsyncDisposable) | undefined
  try {
    lease = await host.agentPresets?.acquireScope(agentPreset)
  } catch {
    lease = undefined
  }
  const held = lease
  return {
    ok: true,
    view: {
      host: executionHost,
      ...(hostIsOnlyMachine ? { hostIsOnlyMachine: true } : {}),
      cwd, scope: held?.key,
      ...(held === undefined ? {} : { release: async () => { await held[Symbol.asyncDispose]() } }),
    },
  }
}

/**
 * Read the merged skill list one Session's scope chain selects.
 * @param ctx - the plugin context carrying the skill registry and optional Host services.
 * @param sessionId - the Session from the `sessionId` wire field.
 * @param signal - caller lifetime; discovery races it.
 * @returns the reduced list, whether it is complete, and any failure reason.
 */
export async function readSkills(
  ctx: Context,
  sessionId: string,
  signal: AbortSignal,
  options: { readonly dshHome?: string } = {},
): Promise<MarketSkillsResult> {
  let resolved: SessionViewResolution
  try {
    resolved = await resolveSessionView(ctx, sessionId)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { skills: [], complete: false, error: message === '' ? 'unknown error' : message }
  }
  if (!resolved.ok) return { skills: [], complete: false, error: resolved.error }
  const { view } = resolved
  const { agent, host, hostIsOnlyMachine = false, cwd, scope } = view
  try {
    const scoped = agent && optional<SkillReadHost['agentPresets']>(ctx, 'agentPresets')?.serviceFor(agent, 'skills')
    const registry = scoped ?? (ctx as unknown as { skills?: SkillRegistryFace }).skills
    if (!registry) return { skills: [], complete: false, error: 'the skill registry is not mounted' }
    const observation = await registry.snapshot({
      ...(host && { host }),
      ...(host && hostIsOnlyMachine ? { hostIsOnlyMachine: true } : {}),
      cwd,
      signal,
      scope,
    })
    let agentsLockPromise: Promise<ReadonlyMap<string, AgentsSkillLockEntry>> | undefined
    const getAgentsLock = (): Promise<ReadonlyMap<string, AgentsSkillLockEntry>> => {
      agentsLockPromise ??= readAgentsSkillLock()
      return agentsLockPromise
    }
    const cleanDshHome = options.dshHome?.trim() ?? ''
    const extraSkillRoots = customSkillRoots(cleanDshHome)
    const visibleSkills = observation.skills.filter(entry => isSkillUsableOnSession(entry.resourceBase, host, hostIsOnlyMachine))
    const skills: MarketSkill[] = await Promise.all(visibleSkills.map(async (entry): Promise<MarketSkill> => {
      const name = text(entry.name, 120)
      const remote = entry.resourceBase?.kind === 'directory' ? entry.resourceBase.host : undefined
      const dirPath = !remote && entry.resourceBase?.kind === 'directory' && validPath(entry.resourceBase.path)
        ? entry.resourceBase.path
        : undefined
      const featuredId = dirPath === undefined
        ? undefined
        : await readInstalledSkillFeaturedId(dirPath, name, {
            source: entry.source,
            ...(entry.source === 'user-agents' || isInsideAgentsUserSkills(dirPath)
              ? { agentsLock: await getAgentsLock() }
              : { agentsLock: new Map() }),
          })
      const deletable = dirPath === undefined
        ? undefined
        : entry.source !== 'bundled' && entry.source !== 'runtime' && isDeletableSkillPath(dirPath, extraSkillRoots)
      return {
        name,
        description: text(entry.description, 400),
        whenToUse: text(entry.whenToUse, 400),
        provider: text(entry.provider, 60),
        ...(entry.source === undefined ? {} : { source: text(entry.source, 60) }),
        ...(remote ? { host: remote } : {}),
        ...(!remote && validPath(entry.path) ? { instructionPath: entry.path } : {}),
        ...(entry.resourceBase?.kind === 'directory'
          ? {
              sourceDirectory: remote ? entry.resourceBase.path : skillDirectory(entry.resourceBase.path, host ? undefined : cwd, undefined, cleanDshHome || undefined),
              ...(dirPath !== undefined ? { sourcePath: dirPath } : {}),
            }
          : {}),
        ...(featuredId === undefined ? {} : { featuredId }),
        ...(deletable === undefined ? {} : { deletable }),
        modelInvocable: entry.invocation.modelInvocable,
        userInvocable: entry.invocation.userInvocable,
      }
    }))
    skills.sort((a, b) => a.name.localeCompare(b.name))
    return { skills, ...(host && { host }), ...(cwd === undefined ? {} : { cwd }), complete: observation.complete, error: '' }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { skills: [], ...(host && { host }), complete: false, error: message === '' ? 'unknown error' : message }
  } finally {
    await view.release?.().catch(() => undefined)
  }
}
