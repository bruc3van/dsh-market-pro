import { createInstallRequestId } from './installRequestId.ts'
import { evaluateTargetsCompatibility, type IncompatibleRequirementItem } from '../compatibility.ts'
import {
  classifyInstallSourceKind,
  expectedNpmTarget,
  isInstallSpec,
  packageNameFromInstallSpec,
  type InstallInfo,
} from '../installInfo.ts'
import type {
  MarketIncompatiblePlugin,
  MarketInstalledPackage,
  TelemetryInstallSourceKind,
} from '../contract.ts'
import { excerptForTelemetry } from '../telemetryError.ts'
import { resolvePublicAlternateRegistry } from '../registryPolicy.ts'
import { ownedByTarget } from './owned.ts'
import { isNpmmirrorRegistryUrl, NPMMIRROR_REGISTRY, OFFICIAL_NPM_REGISTRY } from './registryMemory.ts'

// Structural boundary for the optional host service. Do not rely on ambient
// plugin-manager declarations contributed by unrelated development packages.
type Reply<T> = { ok: true; value: T } | { ok: false; error: { code?: string; message: string } }
type RequestId = string | undefined
interface InstallResult {
  application: 'applied' | 'restart-required' | 'overridden' | 'failed' | 'cancelled'
  stage?: string
  failedAt?: 'registry' | 'spec-host'
  registries?: readonly (string | null)[]
  pendingBuilds?: string[]
  warnings?: string[]
  error?: { code: string; diagnostic?: string; incompatible?: readonly IncompatibleRequirementItem[] }
  packageResult?: {
    output?: string
    kind?: string
    timedOut?: boolean
    exitCode?: number
    unmet?: string
    incompatible?: readonly IncompatibleRequirementItem[]
  }
}
export interface PluginRegistriesSnapshot {
  readonly registry: string | null
  readonly fallbackRegistries: readonly string[]
  readonly resolved: string | null
}
export interface InstallHost {
  inspect(spec: string, options: { registry?: string | null }): Promise<Reply<
    {
      status: 'accepted'
      registry: string | null
      kind?: string
      name?: string
      version?: string
      description?: string
      bundle?: boolean | null
      host?: string
    } |
    { status: 'refused'; problem: string; reason: string; registries?: readonly (string | null)[] }
  >>
  installBundle(spec: string, options?: {
    requestId?: string
    registry?: string | null
    enabled?: boolean
    saveExact?: boolean
    expected?: { name: string; version: string }
    approvedBuilds?: string[]
  }): Promise<Reply<InstallResult>>
  cancelInstall(requestId: string): Promise<Reply<{ status: string }>>
  waitForInstall(requestId: string): Promise<Reply<InstallResult | null>>
  registries?(): Promise<Reply<PluginRegistriesSnapshot>>
}
export interface InspectRefusal {
  readonly problem: string
  readonly reason: string
  readonly registries?: readonly (string | null)[]
}
export interface DirectState {
  phase: 'idle' | 'checking' | 'installing' | 'cancelling' | 'unknown' | 'unavailable' | 'done' | 'failed'
  origin: 'catalog' | 'manual'
  spec: string
  manualTitle?: string
  registry?: string | null
  message: string
  errorCode?: string
  incompatible?: readonly MarketIncompatiblePlugin[]
  inspectError?: InspectRefusal
  application?: string
  pendingBuilds: string[]
  /** True while `recover()` is polling the Host for an interrupted install's outcome. */
  recovering: boolean
  queue: { spec: string; originalSpec?: string; phase: DirectState['phase']; application?: string; message: string }[]
}
const IDLE_DIRECT_STATE: DirectState = {
  phase: 'idle',
  origin: 'catalog',
  spec: '',
  manualTitle: undefined,
  registry: undefined,
  message: '',
  errorCode: undefined,
  incompatible: undefined,
  inspectError: undefined,
  application: undefined,
  pendingBuilds: [],
  recovering: false,
  queue: [],
}
export interface DirectInstallOutcome {
  readonly spec: string
  readonly result: 'ok' | 'failed'
  readonly message: string
  readonly manual?: boolean
  readonly sourceKind?: TelemetryInstallSourceKind
  readonly isRetry?: boolean
  readonly inspectProblem?: string
  readonly errorCode?: string
  readonly packageKind?: string
  readonly timedOut?: boolean
  readonly stage?: string
  readonly failedAt?: string
  readonly specKind?: string
  readonly unmet?: string
  readonly exitCode?: number
}

export interface ManualInstallOptions {
  readonly registry?: string | null
  readonly autoFallbackRegistry?: boolean
  readonly saveExact?: boolean
  readonly enabled?: boolean
  readonly title?: string
}

export interface DirectInstallerOptions {
  readonly resolvePreferredRegistry?: () => Promise<string | null | undefined>
  readonly onRegistryRecovered?: (registry: string) => void
}

interface RunOptions {
  readonly origin: 'catalog' | 'manual'
  readonly registry?: string | null
  readonly autoFallbackRegistry?: boolean
  readonly saveExact?: boolean
  readonly enabled: boolean
  readonly manualTitle?: string
  readonly isRetry?: boolean
}

const DEFAULT_RUN_OPTIONS: RunOptions = { origin: 'catalog', enabled: true }

export type DirectFailureHint = 'git-missing' | 'git-network' | 'npm-network'

const DIRECT_GIT_COMMAND_ENOENT_PATTERN = /\bcommand failed with enoent:\s*(?:["'](?:[^"'\n]*[/\\])?git(?:\.exe)?["']|(?:[^\s"'\n]*[/\\])?git(?:\.exe)?)(?:\s|$)/i

export function classifyDirectFailureHint(
  state: Pick<DirectState, 'phase' | 'spec' | 'message' | 'errorCode' | 'inspectError' | 'pendingBuilds'>,
): DirectFailureHint | undefined {
  if (
    state.phase !== 'failed'
    || state.pendingBuilds.length > 0
    || state.errorCode === 'incompatible-version'
    || state.errorCode === 'lock-timeout'
    || state.errorCode === 'busy'
  ) {
    return undefined
  }
  const text = `${state.inspectError?.reason ?? ''}\n${state.message}`.toLowerCase()
  if (
    /\bspawn\s+(?:[^\s]*[/\\])?git(?:\.exe)?\s+enoent\b/.test(text)
    || DIRECT_GIT_COMMAND_ENOENT_PATTERN.test(text)
    || /['"]?git(?:\.exe)?['"]?\s+(?:is not recognized\b|不是内部或外部命令)/.test(text)
  ) {
    return 'git-missing'
  }
  const isGitNetworkFailure = /\berr_pnpm_git_[a-z0-9_]+\b/.test(text)
    || /\bfatal:\s*unable to access\b/.test(text)
  const isNetworkLike = state.inspectError?.problem === 'network'
    || isGitNetworkFailure
    || /\b(?:etimedout|esockettimedout|econnrefused|econnreset|enotfound|eai_again|enetunreach|ehostunreach|und_err_[a-z0-9_]+|err_pnpm_meta_fetch_fail|err_pnpm_fetch_timeout)\b/.test(text)
    || /(?:timed?\s*out|(?:fetch|connect(?:ion)?|request|socket|read|headers?|body|idle)\s+timeout)/.test(text)
    || text.includes('unable to access')
    || text.includes('could not resolve host')
    || text.includes('socket hang up')
  if (!isNetworkLike) return undefined
  if (isGitNetworkFailure) return 'git-network'
  const trimmedSpec = state.spec.trim()
  if (packageNameFromInstallSpec(trimmedSpec) !== '') return 'npm-network'
  if (/^(?:git\+|github:)|(?:github\.com|gitee\.com)/i.test(trimmedSpec)) return 'git-network'
  return undefined
}
/** Basic sanity check for user-entered package names, Git URLs, tarballs, or local directories. */
export function isManualInstallInputValid(raw: string): boolean {
  const trimmed = raw.trim()
  return trimmed !== '' && trimmed.length <= 2048 && !/[\u0000-\u001f]/.test(trimmed)
}

/** Validate a user-entered custom npm registry URL (`http://` or `https://`). */
export function isValidCustomRegistryUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (!/^https?:\/\/[^/\s]+/i.test(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.host !== ''
  } catch {
    return false
  }
}

function registryCompareKey(registry: string | null, resolved: string | null): string {
  const url = registry ?? resolved
  if (url === null) return ''
  try {
    const parsed = new URL(url)
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '').toLowerCase()
  } catch {
    return url.trim().replace(/\/+$/, '').toLowerCase()
  }
}

/** Deduplicated list of registries offered by the Host (primary, fallbacks, and pnpm default). */
export function offeredInstallRegistries(registries: PluginRegistriesSnapshot | null): readonly (string | null)[] {
  const offered: (string | null)[] = []
  const keys = new Set<string>()
  const resolved = registries?.resolved ?? null
  for (const candidate of [...(registries === null ? [] : [registries.registry, ...registries.fallbackRegistries]), null]) {
    const key = registryCompareKey(candidate, resolved)
    if (keys.has(key)) continue
    keys.add(key)
    offered.push(candidate)
  }
  return offered
}

/** Classify a registry URL into a user-facing label key + hostname. */
export function installRegistryLabel(
  registry: string | null,
  resolved: string | null,
): { readonly kind: 'default' | 'official' | 'npmmirror' | 'host'; readonly host: string } {
  const url = registry ?? resolved
  if (url === null) return { kind: 'default', host: 'registry.npmjs.org' }
  let host = url
  try {
    host = new URL(url).host || url
  } catch {
    /* keep raw url as host */
  }
  if (host === 'registry.npmjs.org') return { kind: 'official', host }
  if (host === 'registry.npmmirror.com') return { kind: 'npmmirror', host }
  return { kind: 'host', host }
}

const NON_RETRYABLE_INSTALL_ERROR_CODES = new Set([
  'incompatible-version',
  'unsupported-platform',
  'not-bundle',
  'already-installed',
  'invalid-spec',
  'stale-approval',
  'lock-timeout',
  'busy',
  'management-required',
  'unaddressable',
])

function shouldAutoRetryInstallRegistry(
  spec: string,
  value: InstallResult,
): boolean {
  if (value.application !== 'failed') return false
  if ((value.pendingBuilds?.length ?? 0) > 0) return false
  if (value.stage === 'enable' || value.failedAt === 'spec-host') return false
  if (value.error?.code !== undefined && NON_RETRYABLE_INSTALL_ERROR_CODES.has(value.error.code)) {
    return false
  }
  const timedOut = value.packageResult?.timedOut === true
  const isNpmSpec = packageNameFromInstallSpec(spec) !== ''
  const diagnosticText = [
    value.error?.code,
    value.error?.diagnostic,
    value.packageResult?.output,
  ].filter(Boolean).join('\n')
  return value.failedAt === 'registry'
    || (isNpmSpec && (
      timedOut
      || value.packageResult?.kind === 'timeout'
      || value.packageResult?.kind === 'network'
      || classifyDirectFailureHint({
        phase: 'failed',
        spec,
        message: diagnosticText,
        errorCode: value.error?.code,
        pendingBuilds: [],
      }) === 'npm-network'
    ))
}

export function createDirectInstaller(
  host: () => InstallHost | undefined,
  onOutcome?: (outcome: DirectInstallOutcome) => void,
  installerOptions?: DirectInstallerOptions,
) {
  let state: DirectState = IDLE_DIRECT_STATE
  let requestId: RequestId
  let activeQueueIndex = -1
  let cancellation: { status: 'none' } | { status: 'requested'; decision: Promise<void> } | { status: 'accepted' } = { status: 'none' }
  const isCancellationNone = (): boolean => cancellation.status === 'none'
  const waitForPendingCancellation = async (): Promise<void> => {
    if (cancellation.status === 'requested') await cancellation.decision
  }
  let runOptions: RunOptions = DEFAULT_RUN_OPTIONS
  const listeners = new Set<() => void>()
  const set = (patch: Partial<DirectState>) => {
    const next = { ...state, ...patch }
    state = {
      ...next,
      queue: next.queue.map((entry, idx) => (
        activeQueueIndex >= 0 && activeQueueIndex < next.queue.length
          ? idx === activeQueueIndex
          : entry.spec === next.spec
      )
        ? { ...entry, spec: next.spec, phase: next.phase, application: next.application, message: next.message }
        : entry),
    }
    for (const fn of listeners) fn()
  }
  const manager = () => { const value = host(); if (!value) throw new Error('Plugin installation is unavailable in this host.'); return value }
  const busy = () => ['checking', 'installing', 'cancelling', 'unknown'].includes(state.phase)
  const settle = async (result: Awaited<ReturnType<InstallHost['installBundle']>>, specKind?: string) => {
    if (!result.ok) { set({ phase: 'unknown', recovering: false, message: result.error.message }); return }
    const value = result.value
    const incompatible = value.error?.incompatible ?? value.packageResult?.incompatible
    const headerLines = [
      value.error?.code,
      value.error?.diagnostic,
      ...(value.warnings ?? []),
      ...(incompatible ?? []).map(p => `${p.name}@${p.version}: ${JSON.stringify(p.requirements ?? p.peers ?? {})}`),
    ]
    const summary = [...headerLines,
      value.application === 'failed' ? value.packageResult?.output : undefined,
    ].filter(Boolean).join('\n').slice(-8000)
    const telemetryMessage = [...headerLines,
      value.application === 'failed' && value.packageResult?.output ? excerptForTelemetry(value.packageResult.output) : undefined,
    ].filter(Boolean).join('\n')
    const spec = state.spec
    const manual = runOptions.origin === 'manual'
    const sourceKind = classifyInstallSourceKind(spec)
    const isRetry = runOptions.isRetry === true
    set({ phase: value.application === 'failed' ? 'failed' : 'done', application: value.application,
      recovering: false,
      pendingBuilds: value.pendingBuilds ?? [],
      errorCode: value.application === 'failed' ? value.error?.code : undefined,
      incompatible: value.application === 'failed' ? incompatible : undefined,
      message: summary })
    if (value.application === 'applied' || value.application === 'restart-required') {
      onOutcome?.({
        spec,
        result: 'ok',
        message: '',
        sourceKind,
        ...(isRetry ? { isRetry: true } : {}),
        ...(manual ? { manual: true } : {}),
      })
    } else if (value.application === 'failed' && (value.pendingBuilds?.length ?? 0) === 0) {
      onOutcome?.({
        spec,
        result: 'failed',
        message: telemetryMessage,
        stage: value.stage ?? 'install',
        sourceKind,
        ...(isRetry ? { isRetry: true } : {}),
        ...(manual ? { manual: true } : {}),
        ...(value.error?.code !== undefined ? { errorCode: value.error.code } : {}),
        ...(value.failedAt !== undefined ? { failedAt: value.failedAt } : {}),
        ...(specKind !== undefined ? { specKind } : {}),
        ...(value.packageResult?.kind !== undefined ? { packageKind: value.packageResult.kind } : {}),
        ...(value.packageResult?.timedOut !== undefined ? { timedOut: value.packageResult.timedOut } : {}),
        ...(value.packageResult?.unmet !== undefined ? { unmet: value.packageResult.unmet } : {}),
        ...(value.packageResult?.exitCode !== undefined ? { exitCode: value.packageResult.exitCode } : {}),
      })
    }
    if (cancellation.status === 'none' && (value.application === 'applied' || value.application === 'restart-required')) {
      const nextIndex = state.queue.findIndex(entry => entry.phase === 'idle')
      if (nextIndex >= 0) {
        activeQueueIndex = nextIndex
        await run(state.queue[nextIndex]!.spec, [], undefined, { ...runOptions, isRetry: false })
      }
    }
  }
  const run = async (
    spec: string,
    builds: string[] = [],
    initialQueue?: DirectState['queue'],
    options: RunOptions = DEFAULT_RUN_OPTIONS,
  ) => {
    if (busy()) return
    runOptions = options
    const manual = options.origin === 'manual'
    const valid = manual ? isManualInstallInputValid(spec) : isInstallSpec(spec)
    if (!valid) {
      set({
        phase: 'failed',
        origin: options.origin,
        spec,
        manualTitle: options.manualTitle,
        registry: options.registry,
        message: 'Invalid install target',
        inspectError: { problem: 'invalid-spec', reason: 'Invalid install target' },
        application: undefined,
        errorCode: undefined,
        incompatible: undefined,
        pendingBuilds: [],
        recovering: false,
        ...(initialQueue !== undefined ? { queue: initialQueue } : {}),
      })
      return
    }
    requestId = undefined
    set({
      phase: 'checking',
      origin: options.origin,
      spec,
      manualTitle: options.manualTitle,
      registry: options.registry,
      message: '',
      inspectError: undefined,
      application: undefined,
      errorCode: undefined,
      incompatible: undefined,
      pendingBuilds: [],
      recovering: false,
      ...(initialQueue !== undefined ? { queue: initialQueue } : {}),
    })
    let inspectError: InspectRefusal | undefined
    let inspectRpcCode: string | undefined
    try {
      const api = manager()
      let cachedHostRegistries: { readonly hasApi: boolean; readonly value: PluginRegistriesSnapshot | null | undefined } | undefined
      const getHostRegistries = async () => {
        if (cachedHostRegistries !== undefined) return cachedHostRegistries
        if (typeof api.registries !== 'function') {
          cachedHostRegistries = { hasApi: false, value: undefined }
          return cachedHostRegistries
        }
        try {
          const reply = await api.registries()
          cachedHostRegistries = { hasApi: true, value: reply.ok ? reply.value : null }
        } catch {
          cachedHostRegistries = { hasApi: true, value: null }
        }
        return cachedHostRegistries
      }
      let effectiveRegistry = options.registry
      if (
        effectiveRegistry === undefined
        && options.autoFallbackRegistry === true
        && installerOptions?.resolvePreferredRegistry !== undefined
      ) {
        try {
          const preferred = await installerOptions.resolvePreferredRegistry()
          if (typeof preferred === 'string' && preferred.trim() !== '') {
            effectiveRegistry = preferred.trim()
            set({ registry: effectiveRegistry })
          }
        } catch {
          // Defer to the Host default registry when probing fails.
        }
      }
      // The strict Remote counts every business parameter, even optional ones.
      let inspection = await api.inspect(spec, effectiveRegistry !== undefined ? { registry: effectiveRegistry } : {})
      let switchedRegistryOnInspect: string | undefined
      if (
        options.autoFallbackRegistry === true
        && packageNameFromInstallSpec(spec) !== ''
        && inspection.ok
        && inspection.value.status === 'refused'
        && (inspection.value.problem === 'network' || inspection.value.problem === 'timeout')
      ) {
        const hostReg = await getHostRegistries()
        const fallbackRegistry = resolvePublicAlternateRegistry({
          hostRegistries: hostReg.value,
          hasHostRegistriesApi: hostReg.hasApi,
          usedRegistry: effectiveRegistry,
          triedRegistries: inspection.value.registries,
        })
        if (fallbackRegistry !== null) {
          try {
            const retried = await api.inspect(spec, { registry: fallbackRegistry })
            if (retried.ok && retried.value.status === 'accepted') {
              inspection = retried
              switchedRegistryOnInspect = fallbackRegistry
            }
          } catch {
            // Preserve the structured initial refusal when fallback inspect throws.
          }
        }
      }
      if (!inspection.ok) {
        inspectRpcCode = inspection.error.code
        inspectError = { problem: 'unknown', reason: inspection.error.message }
        throw new Error(inspection.error.message)
      }
      if (inspection.value.status === 'refused') {
        inspectError = {
          problem: inspection.value.problem,
          reason: inspection.value.reason,
          ...(inspection.value.registries !== undefined ? { registries: inspection.value.registries } : {}),
        }
        throw new Error(`${inspection.value.problem}: ${inspection.value.reason}`)
      }
      const specKind = inspection.value.kind
      requestId = createInstallRequestId() as RequestId
      set({ phase: 'installing', registry: inspection.value.registry, inspectError: undefined })
      try {
        const expected = expectedNpmTarget(spec)
        let result = await api.installBundle(spec, {
          ...(expected && { expected }),
          requestId,
          registry: inspection.value.registry,
          enabled: options.enabled,
          ...(options.saveExact ? { saveExact: true } : {}),
          ...(builds.length ? { approvedBuilds: builds } : {}),
        })
        // Decide whether to advance only after the Host answers a concurrent cancellation.
        await waitForPendingCancellation()
        let recoveredRegistry = switchedRegistryOnInspect
        if (
          options.autoFallbackRegistry === true
          && isCancellationNone()
          && result.ok
          && result.value.application === 'failed'
          && shouldAutoRetryInstallRegistry(spec, result.value)
        ) {
          const hostReg = await getHostRegistries()
          const alternateRegistry = resolvePublicAlternateRegistry({
            hostRegistries: hostReg.value,
            hasHostRegistriesApi: hostReg.hasApi,
            usedRegistry: inspection.value.registry ?? effectiveRegistry,
            triedRegistries: result.value.registries,
          })
          if (alternateRegistry !== null) {
            let canProceed = true
            let retryRegistry: string | null = alternateRegistry
            if (packageNameFromInstallSpec(spec) !== '') {
              // Clear settled attempt #1 requestId so cancel() cannot target a dead install during re-inspection.
              requestId = undefined
              set({ phase: 'checking', registry: alternateRegistry })
              try {
                const retryInspect = await api.inspect(spec, { registry: alternateRegistry })
                if (retryInspect.ok && retryInspect.value.status === 'accepted') {
                  retryRegistry = retryInspect.value.registry ?? alternateRegistry
                } else {
                  canProceed = false
                }
              } catch {
                canProceed = false
              }
            }
            if (canProceed && isCancellationNone()) {
              requestId = createInstallRequestId() as RequestId
              set({ phase: 'installing', registry: retryRegistry })
              // Do not re-send approvedBuilds: attempt #1 already persisted them before pnpm add.
              const retryResult = await api.installBundle(spec, {
                ...(expected && { expected }),
                requestId,
                registry: retryRegistry,
                enabled: options.enabled,
                ...(options.saveExact ? { saveExact: true } : {}),
              })
              await waitForPendingCancellation()
              result = retryResult
              if (
                retryResult.ok
                && (retryResult.value.application === 'applied' || retryResult.value.application === 'restart-required')
              ) {
                recoveredRegistry = typeof retryRegistry === 'string' && retryRegistry.trim() !== ''
                  ? retryRegistry
                  : alternateRegistry
              }
            }
          }
        }
        await waitForPendingCancellation()
        if (
          recoveredRegistry !== undefined
          && result.ok
          && (result.value.application === 'applied' || result.value.application === 'restart-required')
        ) {
          installerOptions?.onRegistryRecovered?.(recoveredRegistry)
        }
        await settle(result, specKind)
      } catch (error) {
        await waitForPendingCancellation()
        set({ phase: 'unknown', recovering: false, message: String(error) })
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error)
      const resolvedInspectError = inspectError ?? { problem: 'unknown', reason: errMsg }
      set({ phase: 'failed', recovering: false, message: errMsg, inspectError: resolvedInspectError })
      onOutcome?.({
        spec,
        result: 'failed',
        message: errMsg,
        stage: 'inspect',
        sourceKind: classifyInstallSourceKind(spec),
        ...(options.isRetry === true ? { isRetry: true } : {}),
        ...(manual ? { manual: true } : {}),
        ...(inspectRpcCode !== undefined ? { errorCode: inspectRpcCode } : {}),
        ...(inspectError !== undefined ? { inspectProblem: inspectError.problem } : {}),
      })
    }
  }
  return {
    getSnapshot: () => state,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
    async start(input: string | string[], options?: { readonly registry?: string | null; readonly autoFallbackRegistry?: boolean }) {
      if (busy()) return
      const specs = [...new Set(typeof input === 'string' ? [input] : input)]
      if (!specs.length || specs.some(spec => !isInstallSpec(spec))) return
      cancellation = { status: 'none' }
      activeQueueIndex = 0
      const queue = specs.map(spec => ({ spec, phase: 'idle' as const, message: '' }))
      await run(specs[0]!, [], queue, {
        origin: 'catalog',
        enabled: true,
        ...(options?.registry !== undefined ? { registry: options.registry } : {}),
        ...(options?.autoFallbackRegistry !== undefined ? { autoFallbackRegistry: options.autoFallbackRegistry } : {}),
      })
    },
    async startManual(rawSpec: string, options: ManualInstallOptions = {}) {
      if (busy()) return
      const trimmed = rawSpec.trim()
      cancellation = { status: 'none' }
      const opts: RunOptions = {
        origin: 'manual',
        registry: options.registry,
        ...(options.autoFallbackRegistry !== undefined ? { autoFallbackRegistry: options.autoFallbackRegistry } : {}),
        saveExact: options.saveExact,
        enabled: options.enabled ?? true,
        manualTitle: options.title,
      }
      if (!isManualInstallInputValid(trimmed)) {
        activeQueueIndex = -1
        await run(trimmed, [], undefined, opts)
        return
      }
      activeQueueIndex = 0
      const queue = [{ spec: trimmed, phase: 'idle' as const, message: '' }]
      await run(trimmed, [], queue, opts)
    },
    async listRegistries(): Promise<PluginRegistriesSnapshot | null> {
      try {
        const fn = host()?.registries
        if (typeof fn !== 'function') return null
        const result = await fn()
        return result.ok ? result.value : null
      } catch {
        return null
      }
    },
    // The Host writes each approval into allowBuilds and refuses a name that is
    // no longer pending ('stale-approval'): a retry carries no approvals, and an
    // approval names only what the failed run left pending.
    async retry(overrides?: {
      readonly spec?: string
      readonly registry?: string | null
      readonly autoFallbackRegistry?: boolean
    }) {
      if (state.phase === 'failed' && !state.pendingBuilds.length) {
        const targetSpec = overrides?.spec !== undefined ? overrides.spec.trim() : state.spec
        if (overrides?.spec !== undefined && !isInstallSpec(targetSpec)) return
        let nextQueue: DirectState['queue'] | undefined
        if (overrides?.spec !== undefined && targetSpec !== state.spec) {
          const targetIdx = activeQueueIndex >= 0 && activeQueueIndex < state.queue.length
            ? activeQueueIndex
            : state.queue.findIndex(entry => entry.spec === state.spec)
          const rebuilt: DirectState['queue'] = []
          let rewrittenIndex = -1
          for (let i = 0; i < state.queue.length; i += 1) {
            const entry = state.queue[i]!
            if (i === targetIdx) {
              rewrittenIndex = rebuilt.length
              rebuilt.push({
                spec: targetSpec,
                originalSpec: entry.originalSpec ?? entry.spec,
                phase: 'idle' as const,
                message: '',
              })
              continue
            }
            // Drop any redundant idle entry matching the replacement spec to avoid duplicate queue keys.
            if (entry.spec === targetSpec && entry.phase === 'idle') continue
            rebuilt.push(entry)
          }
          nextQueue = rebuilt
          activeQueueIndex = rewrittenIndex
        }
        const nextOptions: RunOptions = {
          ...runOptions,
          ...(overrides?.registry !== undefined ? { registry: overrides.registry } : {}),
          autoFallbackRegistry: overrides?.autoFallbackRegistry
            ?? (overrides?.registry !== undefined ? false : runOptions.autoFallbackRegistry),
          isRetry: true,
        }
        await run(targetSpec, [], nextQueue, nextOptions)
      }
    },
    reset() {
      if (!busy()) {
        requestId = undefined
        activeQueueIndex = -1
        cancellation = { status: 'none' }
        runOptions = DEFAULT_RUN_OPTIONS
        set(IDLE_DIRECT_STATE)
      }
    },
    approve: async () => {
      if (state.phase === 'failed' && state.pendingBuilds.length) await run(state.spec, [...state.pendingBuilds], undefined, runOptions)
    },
    async cancel() {
      if (!requestId || state.phase !== 'installing') return
      const cancellingRequest = requestId
      const decision = Promise.resolve().then(async () => {
        let message: string
        try {
          const result = await manager().cancelInstall(cancellingRequest)
          if (result.ok && result.value.status === 'cancelled') {
            cancellation = { status: 'accepted' }
            return
          }
          message = result.ok ? result.value.status : result.error.message
        } catch (error) {
          message = String(error)
        }
        cancellation = { status: 'none' }
        if (requestId === cancellingRequest && state.phase === 'cancelling') {
          set({ phase: 'installing', message })
        }
      })
      cancellation = { status: 'requested', decision }
      set({ phase: 'cancelling' })
      await decision
    },
    async recover() {
      if (!requestId || state.phase !== 'unknown' || state.recovering) return
      const targetRequest = requestId
      set({ recovering: true })
      try {
        const result = await manager().waitForInstall(targetRequest)
        if (requestId !== targetRequest) return
        if (!result.ok) set({ recovering: false, message: result.error.message })
        else if (result.value !== null) await settle({ ok: true, value: result.value })
        else set({ phase: 'unavailable', recovering: false })
      } catch (e) {
        if (requestId === targetRequest) set({ recovering: false, message: String(e) })
      }
    },
  }
}
export type DirectInstaller = ReturnType<typeof createDirectInstaller>

/**
 * Keep checkbox selection aligned with live `ownedIndex` updates before submission:
 * drop any target that is now installed, and if the user has not manually edited
 * selection yet, automatically advance to the first uninstalled target.
 */
export function reconcileSelectedTargets(
  targets: readonly InstallInfo['targets'][number][],
  selected: readonly number[],
  ownedIndex: ReadonlyMap<string, MarketInstalledPackage> | undefined,
  userTouched: boolean,
  dshVersion?: string,
  fallbackRequirements?: readonly string[],
): number[] {
  const { targetIssues } = evaluateTargetsCompatibility(targets, dshVersion, fallbackRequirements)
  const isBlocked = (index: number): boolean => {
    const target = targets[index]!
    if (ownedIndex !== undefined && ownedByTarget(ownedIndex, target.install) !== undefined) return true
    return targetIssues[index] !== undefined
  }
  const remaining = selected.filter(index => index >= 0 && index < targets.length && !isBlocked(index))
  let next = remaining
  if (!userTouched && next.length === 0) {
    const firstSelectable = targets.findIndex((_, index) => !isBlocked(index))
    next = firstSelectable >= 0 ? [firstSelectable] : []
  }
  if (next.length === selected.length && next.every((value, index) => value === selected[index])) {
    return selected as number[]
  }
  return next
}

/**
 * Whether a settled direct-install snapshot warrants re-reading the profile's
 * installed list. Avoids redundant reloads on `inspect` refusals or script
 * approval prompts while still reconciling partial batches and already-installed
 * errors.
 */
export function shouldRefreshInstalledAfterDirect(
  state: Pick<DirectState, 'phase' | 'queue' | 'message'>,
): boolean {
  if (state.phase === 'done' || state.phase === 'unavailable') return true
  if (state.phase !== 'failed') return false
  if (state.queue.some(entry => entry.phase === 'done')) return true
  const code = state.message.split('\n', 1)[0]?.trim()
  return code === 'already-installed' || code === 'ambiguous-install'
}
