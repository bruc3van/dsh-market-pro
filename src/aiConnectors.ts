/**
 * Host-side read-only official connector inspection for `dsh_market_pro`.
 *
 * Reads installed bundle state from `pluginManager` (falling back to
 * `listInstalled`) and takes a single-frame snapshot from
 * `ctx.connectorAccounts.watch(signal)` when mounted, aborting immediately
 * after the first frame so no background subscription lingers.
 */
import type { Context } from '@deepseek-ai/cordis'
import { clip, sanitizeUntrustedText } from './aiSanitize.ts'
import {
  isConnectorsSupportedDshVersion,
  OFFICIAL_CONNECTOR_CATALOG,
  OFFICIAL_CONNECTOR_PACKAGE_NAMES,
  OFFICIAL_CONNECTORS_MIN_DSH_VERSION,
  type OfficialConnectorEntry,
  type OfficialConnectorKind,
} from './connectorsCatalog.ts'
import type { MarketInstalledResult } from './contract.ts'

export type OfficialConnectorAccountPhase = 'checking' | 'connecting' | 'connected' | 'disconnected' | 'unavailable'

export interface AiOfficialConnectorItem {
  readonly id: string
  readonly packageName: string
  readonly kind: OfficialConnectorKind
  readonly titleZh: string
  readonly titleEn: string
  readonly descriptionZh: string
  readonly descriptionEn: string
  readonly cliProgram?: string
  readonly skillName?: string
  readonly mcpServerName?: string
  readonly mcpUrl?: string
  readonly installed: boolean
  readonly enabled: boolean
  readonly installedVersion?: string
  readonly installSpec: string
  readonly versionMismatch?: true
  readonly accountPhase?: OfficialConnectorAccountPhase
  readonly accountStatusZh?: string
  readonly accountStatusEn?: string
}

export interface AiOfficialConnectorsReport {
  readonly supported: boolean
  readonly dshVersion?: string
  readonly minDshVersion: string
  readonly accountsServiceAvailable: boolean
  readonly inventoryError?: string
  readonly installedCount: number
  readonly connectedCount: number
  readonly connectors: readonly AiOfficialConnectorItem[]
}

interface HostAccountEntry {
  readonly key: string
  readonly packageName?: string
  readonly display?: {
    readonly phase?: string
    readonly status?: Readonly<Record<string, string>>
  }
}

interface HostConnectorAccountsService {
  watch?(signal: AbortSignal): AsyncIterable<{ readonly accounts?: readonly HostAccountEntry[] }>
}

interface HostPluginManagerListFace {
  listBundles?(options?: { readonly names?: readonly string[] }): Promise<readonly {
    readonly name: string
    readonly version?: string
    readonly installed?: boolean
    readonly enabled?: boolean
  }[]>
}

const SNAPSHOT_TIMEOUT_MS = 1500
const VALID_PHASES = new Set<OfficialConnectorAccountPhase>([
  'checking',
  'connecting',
  'connected',
  'disconnected',
  'unavailable',
])

function safeGetService<T>(ctx: Context | undefined, name: string): T | undefined {
  if (ctx === undefined) return undefined
  try {
    return (ctx as unknown as { get(name: string): T | undefined }).get(name)
  } catch {
    return undefined
  }
}

function asPhase(raw: string | undefined): OfficialConnectorAccountPhase | undefined {
  if (raw === undefined) return undefined
  return VALID_PHASES.has(raw as OfficialConnectorAccountPhase)
    ? raw as OfficialConnectorAccountPhase
    : undefined
}

async function readSingleAccountFrame(
  service: HostConnectorAccountsService,
  signal?: AbortSignal,
): Promise<readonly HostAccountEntry[]> {
  if (typeof service.watch !== 'function') return []
  signal?.throwIfAborted()
  const frameController = new AbortController()
  const onAbort = () => { frameController.abort() }
  signal?.addEventListener('abort', onAbort, { once: true })
  let timer: ReturnType<typeof setTimeout> | undefined
  let iterator: AsyncIterator<{ readonly accounts?: readonly HostAccountEntry[] }> | undefined
  let nextPromise: Promise<IteratorResult<{ readonly accounts?: readonly HostAccountEntry[] }>> | undefined
  try {
    const stream = service.watch(frameController.signal)
    iterator = stream[Symbol.asyncIterator]()
    nextPromise = iterator.next()
    // Suppress unhandled rejection if timeout aborts the stream while next() is still pending.
    void nextPromise.catch(() => undefined)
    const timeoutPromise = new Promise<{ readonly done: true; readonly value: undefined }>((resolve) => {
      timer = setTimeout(() => {
        frameController.abort()
        resolve({ done: true, value: undefined })
      }, SNAPSHOT_TIMEOUT_MS)
      timer.unref?.()
    })
    const step = await Promise.race([nextPromise, timeoutPromise])
    if (step.done || !step.value || !Array.isArray(step.value.accounts)) return []
    return step.value.accounts
  } catch (error) {
    if (signal?.aborted) throw error
    return []
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
    frameController.abort()
    // Fire-and-forget cleanup so a generator ignoring AbortSignal cannot stall beyond the timeout.
    void iterator?.return?.().catch(() => undefined)
  }
}

export interface InspectHostOfficialConnectorsOptions {
  readonly ctx?: Context
  readonly dshVersion?: string
  readonly listInstalled?: () => Promise<MarketInstalledResult>
  readonly pluginManager?: () => HostPluginManagerListFace | undefined
  readonly connectorAccounts?: () => HostConnectorAccountsService | undefined
  readonly signal?: AbortSignal
}

export function buildOfficialConnectorInstallSpec(entry: OfficialConnectorEntry, dshVersion: string | undefined): string {
  const version = dshVersion?.trim() ?? ''
  return version !== '' && isConnectorsSupportedDshVersion(version)
    ? `${entry.packageName}@${version}`
    : entry.packageName
}

export async function inspectHostOfficialConnectors(
  options: InspectHostOfficialConnectorsOptions,
): Promise<AiOfficialConnectorsReport> {
  options.signal?.throwIfAborted()
  const dshVersion = options.dshVersion?.trim() || undefined
  const supported = isConnectorsSupportedDshVersion(dshVersion)

  const manager = options.pluginManager ? options.pluginManager() : safeGetService<HostPluginManagerListFace>(options.ctx, 'pluginManager')
  const accountsService = options.connectorAccounts
    ? options.connectorAccounts()
    : safeGetService<HostConnectorAccountsService>(options.ctx, 'connectorAccounts')
  const accountsServiceAvailable = accountsService !== undefined && typeof accountsService.watch === 'function'

  const bundleByName = new Map<string, { readonly installed: boolean; readonly enabled: boolean; readonly version: string }>()
  const recordBundles = (list: readonly { readonly name?: unknown; readonly installed?: unknown; readonly enabled?: unknown; readonly version?: unknown }[]): void => {
    for (const row of list) {
      if (typeof row.name !== 'string') continue
      bundleByName.set(row.name, {
        installed: row.installed === true,
        enabled: row.enabled === true,
        version: typeof row.version === 'string' ? row.version : '',
      })
    }
  }

  let bundlesLoaded = false
  let inventoryError: string | undefined
  if (manager !== undefined && typeof manager.listBundles === 'function') {
    try {
      recordBundles(await manager.listBundles({ names: OFFICIAL_CONNECTOR_PACKAGE_NAMES }))
      bundlesLoaded = true
    } catch {
      try {
        recordBundles(await manager.listBundles())
        bundlesLoaded = true
      } catch (error) {
        bundlesLoaded = false
        inventoryError = error instanceof Error ? error.message : String(error)
      }
    }
  }

  if (!bundlesLoaded && options.listInstalled !== undefined) {
    try {
      const installed = await options.listInstalled()
      for (const pkg of installed.packages) {
        bundleByName.set(pkg.packageName, {
          installed: true,
          enabled: pkg.enabled,
          version: pkg.version,
        })
      }
      bundlesLoaded = true
      inventoryError = undefined
    } catch (error) {
      inventoryError = error instanceof Error ? error.message : String(error)
    }
  }

  const accountFrames = accountsServiceAvailable
    ? await readSingleAccountFrame(accountsService, options.signal)
    : []
  options.signal?.throwIfAborted()

  const accountByPackage = new Map<string, HostAccountEntry>()
  const accountByKey = new Map<string, HostAccountEntry>()
  for (const account of accountFrames) {
    if (typeof account.key === 'string' && account.key !== '') accountByKey.set(account.key, account)
    if (typeof account.packageName === 'string' && account.packageName !== '') accountByPackage.set(account.packageName, account)
  }

  let installedCount = 0
  let connectedCount = 0

  const connectors: AiOfficialConnectorItem[] = OFFICIAL_CONNECTOR_CATALOG.map((entry) => {
    const bundle = bundleByName.get(entry.packageName)
    const installed = bundle?.installed === true
    const enabled = installed && bundle?.enabled === true
    const installedVersion = installed && bundle?.version ? clip(bundle.version, 60) : undefined
    const account = installed && enabled
      ? (accountByPackage.get(entry.packageName) ?? accountByKey.get(entry.accountKey))
      : undefined
    const accountPhase = asPhase(account?.display?.phase)
    const statusZh = account?.display?.status?.zh ? sanitizeUntrustedText(account.display.status.zh, 140) : undefined
    const statusEn = account?.display?.status?.en ? sanitizeUntrustedText(account.display.status.en, 140) : undefined
    const normalizeVer = (ver: string) => ver.trim().replace(/^v(?=\d)/i, '')
    const versionMismatch = installed && dshVersion !== undefined && installedVersion !== undefined
      && normalizeVer(installedVersion) !== normalizeVer(dshVersion)
      ? true as const
      : undefined

    if (installed) installedCount += 1
    if (installed && enabled && accountPhase === 'connected') connectedCount += 1

    return {
      id: entry.id,
      packageName: entry.packageName,
      kind: entry.kind,
      titleZh: entry.titleZh,
      titleEn: entry.titleEn,
      descriptionZh: entry.descriptionZh,
      descriptionEn: entry.descriptionEn,
      ...(entry.cliProgram !== undefined ? { cliProgram: entry.cliProgram } : {}),
      ...(entry.skillName !== undefined ? { skillName: entry.skillName } : {}),
      ...(entry.mcpServerName !== undefined ? { mcpServerName: entry.mcpServerName } : {}),
      ...(entry.mcpUrl !== undefined ? { mcpUrl: entry.mcpUrl } : {}),
      installed,
      enabled,
      ...(installedVersion !== undefined ? { installedVersion } : {}),
      installSpec: buildOfficialConnectorInstallSpec(entry, dshVersion),
      ...(versionMismatch ? { versionMismatch } : {}),
      ...(accountPhase !== undefined ? { accountPhase } : {}),
      ...(statusZh ? { accountStatusZh: statusZh } : {}),
      ...(statusEn ? { accountStatusEn: statusEn } : {}),
    }
  })

  return {
    supported,
    ...(dshVersion !== undefined ? { dshVersion: clip(dshVersion, 60) } : {}),
    minDshVersion: OFFICIAL_CONNECTORS_MIN_DSH_VERSION,
    accountsServiceAvailable,
    ...(inventoryError !== undefined ? { inventoryError: sanitizeUntrustedText(inventoryError, 240) } : {}),
    installedCount,
    connectedCount,
    connectors,
  }
}
