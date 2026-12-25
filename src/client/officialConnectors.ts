/**
 * Browser-side controller for the 7 official DSH connector bundles.
 *
 * Official connectors are optional on-demand bundles pinned to the running DSH
 * version (`<packageName>@<dshVersion>`). Unlike built-in official bundles,
 * uninstalled connectors are not returned by `pluginManager.listBundles()`,
 * so this controller joins live Host bundle metadata onto the static
 * `OFFICIAL_CONNECTOR_CATALOG`.
 */
import {
  isConnectorsSupportedDshVersion,
  OFFICIAL_CONNECTOR_CATALOG,
  OFFICIAL_CONNECTOR_PACKAGE_NAMES,
  type OfficialConnectorEntry,
} from '../connectorsCatalog.ts'
import type { HostBundleChangeResult, HostBundleError, HostBundleInfo, OfficialBundleActionOutcome, OfficialBundlesNotice } from './officialBundles.ts'

type Reply<T> = { ok: true; value: T } | { ok: false; error: { message: string } }

export interface OfficialConnectorsHost {
  readonly filteredListing?: boolean
  listBundles(names?: string[]): Promise<Reply<readonly HostBundleInfo[]>>
  setBundleEnabled(name: string, enabled: boolean): Promise<Reply<HostBundleChangeResult>>
  removeBundle?(name: string): Promise<Reply<HostBundleChangeResult>>
}

export interface OfficialConnectorRow {
  readonly entry: OfficialConnectorEntry
  readonly bundle?: HostBundleInfo
  readonly installed: boolean
  readonly enabled: boolean
  readonly installedVersion: string
  readonly targetVersion: string
  readonly installSpec: string
  readonly updatable: boolean
  readonly removable: boolean
  readonly supported: boolean
  readonly switchDisabled: boolean
  readonly error?: HostBundleError
}

export interface OfficialConnectorsState {
  readonly status: 'idle' | 'loading' | 'ready' | 'unavailable' | 'error'
  readonly supported: boolean
  readonly dshVersion: string
  readonly rows: readonly OfficialConnectorRow[]
  readonly busy: readonly string[]
  readonly uninstalling: readonly string[]
  readonly confirmingUninstall: string | null
  readonly notice: OfficialBundlesNotice | null
  readonly error: string
  readonly updatedAt?: string
}

export interface OfficialConnectorsController {
  getSnapshot(): OfficialConnectorsState
  subscribe(listener: () => void): () => void
  load(): Promise<void>
  refresh(): Promise<void>
  toggle(
    row: OfficialConnectorRow,
    enabled: boolean,
    onInstall?: (row: OfficialConnectorRow, enabled: boolean) => void,
  ): Promise<void>
  requestUninstall(packageName: string): void
  cancelUninstall(): void
  confirmUninstallNow(packageName: string): Promise<void>
  dismissNotice(): void
  dispose(): void
}

export type ConnectorStateFilter = 'all' | 'enabled' | 'disabled'

export function buildOfficialConnectorRows(
  bundles: readonly HostBundleInfo[],
  dshVersion: string,
): readonly OfficialConnectorRow[] {
  const byName = new Map(bundles.map(bundle => [bundle.name, bundle]))
  const cleanDsh = dshVersion.trim()
  const supported = isConnectorsSupportedDshVersion(cleanDsh)
  return OFFICIAL_CONNECTOR_CATALOG.map((entry) => {
    const bundle = byName.get(entry.packageName)
    const installed = bundle?.installed === true
    const enabled = installed && bundle?.enabled === true
    const installedVersion = installed ? (bundle?.version?.trim() ?? '') : ''
    const targetVersion = bundle?.installTarget?.version?.trim() || (supported ? cleanDsh : '')
    const installSpec = bundle?.installTarget?.spec
      || (supported && cleanDsh !== '' ? `${entry.packageName}@${cleanDsh}` : entry.packageName)
    const canInstall = supported || bundle?.installTarget !== undefined
    const updatable = installed
      && bundle?.removable !== false
      && bundle?.availability !== 'installation'
      && canInstall
      && targetVersion !== ''
      && installedVersion !== ''
      && installedVersion !== targetVersion
    const removable = installed && bundle?.removable !== false && bundle?.availability !== 'installation'
    const switchDisabled = !installed
      ? !supported
      : (bundle?.readOnlyReason !== undefined
        || (!enabled && bundle?.error !== undefined && bundle.error.code === 'unsupported-platform'))
    return {
      entry,
      ...(bundle !== undefined ? { bundle } : {}),
      installed,
      enabled,
      installedVersion,
      targetVersion,
      installSpec,
      updatable,
      removable,
      supported,
      switchDisabled,
      ...(bundle?.error !== undefined ? { error: bundle.error } : {}),
    }
  })
}

export function filterOfficialConnectorRows(
  rows: readonly OfficialConnectorRow[],
  filter: {
    readonly state: ConnectorStateFilter
    readonly query: string
  },
): readonly OfficialConnectorRow[] {
  const needle = filter.query.trim().toLocaleLowerCase()
  return rows.filter((row) => {
    if (filter.state === 'enabled' && !row.enabled) return false
    if (filter.state === 'disabled' && row.enabled) return false
    if (needle === '') return true
    const haystack = [
      row.entry.id,
      row.entry.packageName,
      row.entry.titleZh,
      row.entry.titleEn,
      row.entry.descriptionZh,
      row.entry.descriptionEn,
      row.entry.cliProgram ?? '',
      row.entry.skillName ?? '',
      row.entry.mcpServerName ?? '',
      ...row.entry.keywords,
    ].join(' ').toLocaleLowerCase()
    return needle.split(/\s+/).every(token => haystack.includes(token))
  })
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function changeFailureText(result: HostBundleChangeResult): string {
  return result.error?.diagnostic || result.error?.code || result.application
}

export function createOfficialConnectorsController(options: {
  readonly host: () => OfficialConnectorsHost | undefined
  readonly getDshVersion: () => string
  readonly onSettled?: (outcome: OfficialBundleActionOutcome) => void
}): OfficialConnectorsController {
  const initialDsh = options.getDshVersion().trim()
  let state: OfficialConnectorsState = {
    status: 'idle',
    supported: isConnectorsSupportedDshVersion(initialDsh),
    dshVersion: initialDsh,
    rows: buildOfficialConnectorRows([], initialDsh),
    busy: [],
    uninstalling: [],
    confirmingUninstall: null,
    notice: null,
    error: '',
  }
  let inFlight: Promise<void> | undefined
  let rerun = false
  let generation = 0
  let disposed = false
  const listeners = new Set<() => void>()

  const publish = (patch: Partial<OfficialConnectorsState>): void => {
    if (disposed) return
    state = { ...state, ...patch }
    for (const listener of [...listeners]) listener()
  }

  const readOnce = async (): Promise<void> => {
    try {
      do {
        rerun = false
        const gen = ++generation
        const dshVersion = options.getDshVersion().trim()
        const supported = isConnectorsSupportedDshVersion(dshVersion)
        const api = options.host()
        if (api === undefined || typeof api.listBundles !== 'function') {
          publish({
            status: 'unavailable',
            supported,
            dshVersion,
            rows: buildOfficialConnectorRows([], dshVersion),
            error: '',
          })
          continue
        }
        if (state.status === 'idle' || state.status === 'error') {
          publish({ status: 'loading', supported, dshVersion, error: '' })
        }
        try {
          const reply = api.filteredListing === true
            ? await api.listBundles([...OFFICIAL_CONNECTOR_PACKAGE_NAMES])
            : await api.listBundles()
          if (disposed || gen !== generation) return
          if (!reply.ok) {
            publish({
              status: 'error',
              supported,
              dshVersion,
              error: reply.error.message,
            })
            continue
          }
          publish({
            status: 'ready',
            supported,
            dshVersion,
            rows: buildOfficialConnectorRows(reply.value, dshVersion),
            error: '',
            updatedAt: new Date().toISOString(),
          })
        } catch (error) {
          if (disposed || gen !== generation) return
          publish({
            status: 'error',
            supported,
            dshVersion,
            error: errorMessage(error),
          })
        }
      } while (rerun && !disposed)
    } finally {
      inFlight = undefined
    }
  }

  const load = (): Promise<void> => {
    if (disposed) return Promise.resolve()
    if (inFlight !== undefined) {
      rerun = true
      return inFlight
    }
    inFlight = Promise.resolve().then(() => readOnce())
    return inFlight
  }

  const withBusy = async (
    packageName: string,
    task: () => Promise<void>,
    mode: 'default' | 'uninstall' = 'default',
  ): Promise<void> => {
    if (disposed || state.busy.includes(packageName)) return
    publish({
      busy: [...state.busy, packageName],
      ...(mode === 'uninstall' ? { uninstalling: [...state.uninstalling, packageName] } : {}),
      confirmingUninstall: state.confirmingUninstall === packageName ? null : state.confirmingUninstall,
      notice: null,
    })
    try {
      await task()
      await load()
    } finally {
      if (!disposed) {
        publish({
          busy: state.busy.filter(name => name !== packageName),
          ...(mode === 'uninstall' ? { uninstalling: state.uninstalling.filter(name => name !== packageName) } : {}),
        })
      }
    }
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    load,
    refresh: load,
    async toggle(row, enabled, onInstall) {
      if (!row.installed) {
        if (enabled && row.supported) onInstall?.(row, true)
        return
      }
      const packageName = row.entry.packageName
      await withBusy(packageName, async () => {
        const api = options.host()
        if (api === undefined) {
          publish({ notice: { kind: 'error', packageName, message: 'pluginManager is unavailable' } })
          options.onSettled?.({ action: enabled ? 'enable' : 'disable', packageName, status: 'error', message: 'pluginManager is unavailable' })
          return
        }
        try {
          const reply = await api.setBundleEnabled(packageName, enabled)
          if (!reply.ok) {
            publish({ notice: { kind: 'error', packageName, message: reply.error.message } })
            options.onSettled?.({ action: enabled ? 'enable' : 'disable', packageName, status: 'error', message: reply.error.message })
            return
          }
          const outcome = reply.value
          if (outcome.application === 'applied') {
            options.onSettled?.({ action: enabled ? 'enable' : 'disable', packageName, status: 'applied' })
          } else if (outcome.application === 'restart-required') {
            publish({ notice: { kind: 'restart', packageName, message: '' } })
            options.onSettled?.({ action: enabled ? 'enable' : 'disable', packageName, status: 'restart-required' })
          } else if (outcome.application === 'overridden') {
            publish({ notice: { kind: 'overridden', packageName, message: '' } })
            options.onSettled?.({ action: enabled ? 'enable' : 'disable', packageName, status: 'overridden' })
          } else if (outcome.application === 'failed') {
            const msg = changeFailureText(outcome)
            publish({ notice: { kind: 'error', packageName, message: msg, ...(outcome.error !== undefined ? { error: outcome.error } : {}) } })
            options.onSettled?.({ action: enabled ? 'enable' : 'disable', packageName, status: 'error', message: msg })
          }
        } catch (error) {
          const msg = errorMessage(error)
          publish({ notice: { kind: 'error', packageName, message: msg } })
          options.onSettled?.({ action: enabled ? 'enable' : 'disable', packageName, status: 'error', message: msg })
        }
      })
    },
    requestUninstall(packageName) {
      if (state.busy.includes(packageName)) return
      publish({ confirmingUninstall: packageName, notice: null })
    },
    cancelUninstall() {
      if (state.confirmingUninstall !== null) publish({ confirmingUninstall: null })
    },
    async confirmUninstallNow(packageName) {
      await withBusy(packageName, async () => {
        const api = options.host()
        if (api === undefined || typeof api.removeBundle !== 'function') {
          publish({ notice: { kind: 'error', packageName, message: 'removeBundle is unavailable' } })
          options.onSettled?.({ action: 'uninstall', packageName, status: 'error', message: 'removeBundle is unavailable' })
          return
        }
        try {
          const removed = await api.removeBundle(packageName)
          if (!removed.ok) {
            publish({ notice: { kind: 'error', packageName, message: removed.error.message } })
            options.onSettled?.({ action: 'uninstall', packageName, status: 'error', message: removed.error.message })
            return
          }
          if (removed.value.application === 'failed') {
            const msg = changeFailureText(removed.value)
            publish({ notice: { kind: 'error', packageName, message: msg, ...(removed.value.error !== undefined ? { error: removed.value.error } : {}) } })
            options.onSettled?.({ action: 'uninstall', packageName, status: 'error', message: msg })
          } else if (removed.value.application === 'restart-required') {
            publish({ notice: { kind: 'restart', packageName, message: '' } })
            options.onSettled?.({ action: 'uninstall', packageName, status: 'restart-required' })
          } else if (removed.value.application === 'overridden') {
            publish({ notice: { kind: 'overridden', packageName, message: '' } })
            options.onSettled?.({ action: 'uninstall', packageName, status: 'overridden' })
          } else if (removed.value.application === 'applied') {
            publish({ notice: { kind: 'removed', packageName, message: '' } })
            options.onSettled?.({ action: 'uninstall', packageName, status: 'removed' })
          }
        } catch (error) {
          const msg = errorMessage(error)
          publish({ notice: { kind: 'error', packageName, message: msg } })
          options.onSettled?.({ action: 'uninstall', packageName, status: 'error', message: msg })
        }
      }, 'uninstall')
    },
    dismissNotice() {
      if (state.notice !== null) publish({ notice: null })
    },
    dispose() {
      disposed = true
      generation += 1
      listeners.clear()
    },
  }
}
