/**
 * dsh-market-pro client plugin: the browser half of the safe plugin
 * marketplace. Mounts the dshMarketPro Remote namespace, contributes the
 * market pages to the left navigation and right sidebar, and owns the review
 * hand-off — which opens a session in the current or most recent workspace and
 * stages a security-review prompt in its composer.
 *
 * Nothing is sent. The draft is written through the published conversation
 * face and left there: the person at the keyboard reads the prompt and presses
 * Enter to begin a read-only audit of already-installed artifacts.
 */
// Type-only: the ctx.remote merge and the forwarded Host-event face.
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type {} from '@deepseek-ai/dsh-credentials/types'
import type { ISessions } from '@deepseek-ai/dsh-api-session-controller/client'
import type { Context as ClientContext } from '@deepseek-ai/cordis'
// Type-only: the ctx.locale Context merge.
import type {} from '@deepseek-ai/dsh-client-locale/client'
// Type-only: pulls the SlotRegistry service merge (ctx.slots).
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { IConversation } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {
  DeleteInstalledSkillRequest,
  DeleteInstalledSkillResult,
  FeaturedMcpCatalogResult,
  FeaturedSkillsCatalogResult,
  InstallFeaturedSkillRequest,
  InstallFeaturedSkillResult,
  McpAdoptResult,
  McpHostContext,
  McpImportRequest,
  McpImportResult,
  McpImportScanResult,
  McpProbeResult,
  MarketCatalogResult,
  MarketEnvironment,
  MarketFavoritesResult,
  MarketInstalledResult,
  MarketSkillsResult,
  PluginReleaseNotesReader,
  PluginReleaseNotesRequest,
  PluginReleaseNotesResult,
  PreferredRegistryResult,
  RecentNpmVersionsResult,
  RemoveFavoriteRequest,
  ResolveNpmFallbackRequest,
  SafeMarketSettings,
  SafeMarketSettingsUpdate,
  ShareCardArtRequest,
  ShareCardArtResult,
  SyncCatalogRequest,
  TelemetryClientEvent,
  TelemetryLocale,
  UpsertFavoritesRequest,
  VerifiedNpmFallbackResult,
} from '../contract.ts'
import { mcpIdentityKey } from '../mcpFeaturedLogic.ts'
import { getFeaturedMcpSnapshot, restartPendingFeaturedCatalogs, retryErroredFeaturedCatalogs, setFeaturedMcpLoader, setFeaturedSkillsLoader } from './featuredCatalog.ts'
import { setShareCardArtLoader } from './shareCardRenderer.ts'
import { classifyInstallSourceKind, isInstallSpec } from '../installInfo.ts'
import { isPublicNpmRegistryUrl } from '../registryPolicy.ts'
import { PACKAGE_NAME } from '../shapes.ts'
import { classifyInstallError, extractInstallErrorDetail } from '../telemetryError.ts'
import { createBatchUninstaller } from './batchUninstall.ts'
import { createClientCatalogCache } from './catalogCache.ts'
import { createFavoritesController } from './favoritesController.ts'
import { createDirectInstaller, type InstallHost } from './directInstall.ts'
import { readStoredRegistry, writeStoredRegistry } from './registryMemory.ts'
import { getPluginManager, invalidatePluginManagerCache, reflectRemote } from './pluginManager.ts'
import { createHostFolderOpener } from './folderOpener.ts'
import { createOfficialBundlesController } from './officialBundles.ts'
import { createConnectorAccountsController, pickConnectorText, type ConnectorAccountsHost } from './connectorAccounts.ts'
import { createOfficialConnectorsController } from './officialConnectors.ts'
import { createDirectoryBrowser } from './directoryBrowser.ts'
import {
  createMcpController, type McpCredentialsFace, type McpManagerFace, type McpPluginsFace, type McpSettingsFace,
} from './mcpController.ts'
import { isBundleInUse, createPluginUpdater, type UpdateMarketHost } from './pluginUpdates.ts'
import { createPluginDowngrader } from './pluginDowngrade.ts'
import { createNotificationCenter } from './notifications.ts'
import { detectClientHostKind } from './hostPlatform.ts'
import { createSkillInstaller } from './skillInstaller.ts'
import { IGNORED_UPDATES_STORAGE_KEY } from './updateIgnore.ts'
import { stageReviewPrompt } from './handoff.ts'
import { SAFE_MARKET_REMOTE } from './remote.ts'
import {
  type ChooseWorkspaceOutcome,
  type InstallOutcome,
  type MarketSectionInjected,
  type MarketTaskTarget,
  type WorkspaceReadiness,
} from './MarketSection.tsx'
import { isBatchUninstallSuccess } from './batchUninstall.ts'
import { shortName } from './owned.ts'
import { NO_SESSION, SESSIONS_PENDING, ProjectSkillsView } from './SkillsView.tsx'
import { en, zh, type SafeMarketLocaleKey } from './locales.ts'
import { adoptStyles } from './styles.ts'
import { registerMarketNavigation, registerMarketSidebar, registerMarketPluginTab } from './sidebar.tsx'
import {
  type MarketUiWorkspace,
  type MarketWorkspaces,
  type WorkspaceTarget,
  currentSessionOf,
  marketSessionOf,
  workspaceReady,
  workspaceTargetOf,
} from './workspaceCompat.ts'

export type {
  ChooseWorkspaceOutcome,
  InstallOutcome,
  MarketSectionInjected,
  MarketSectionProps,
  MarketTaskTarget,
  WorkspaceReadiness,
} from './MarketSection.tsx'
export type { SafeMarketLocaleKey } from './locales.ts'
export { NO_SESSION, SESSIONS_PENDING } from './SkillsView.tsx'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The safe plugin marketplace's copy. */
    'settings.dshMarketPro': SafeMarketLocaleKey
  }
}

/** Dictionary namespace owned by this plugin. */
export const NS = 'settings.dshMarketPro'

/** Required DSH services: locale, Remote, split Controllers, navigation, and conversation. */
export const inject = ['slots', 'locale', 'remote', 'typert', 'sessions', 'workspaces', 'uiWorkspace', 'conversation']

/** Poll only for the newly registered workspace to reach its list mirror. */
const WORKSPACE_POLL_MS = 60
/** How long a freshly registered workspace gets to reach the list mirror. */
const WORKSPACE_WAIT_MS = 4_000

/** A dependency-free root store; its identity and snapshots stay stable between writes. */
function createMarketStore<T>(initial: T): {
  getSnapshot(): T
  subscribe(listener: () => void): () => void
  set(next: T): void
} {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => value,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set: (next) => {
      if (Object.is(value, next)) return
      value = next
      for (const listener of [...listeners]) listener()
    },
  }
}

/** The mounted dshMarketPro namespace service's callable face. */
interface SafeMarketFace {
  getCatalog(force: boolean, signal?: AbortSignal): Promise<{ ok: true; value: MarketCatalogResult } | { ok: false; error: { code: string; message: string } }>
  syncCatalog?(request: SyncCatalogRequest, signal?: AbortSignal): Promise<{ ok: true; value: MarketCatalogResult } | { ok: false; error: { code: string; message: string } }>
  getShareCardArt?(request: ShareCardArtRequest): Promise<{ ok: true; value: ShareCardArtResult } | { ok: false; error: { code: string; message: string } }>
  getFeaturedMcp?(): Promise<{ ok: true; value: FeaturedMcpCatalogResult } | { ok: false; error: { code: string; message: string } }>
  getFeaturedSkills?(): Promise<{ ok: true; value: FeaturedSkillsCatalogResult } | { ok: false; error: { code: string; message: string } }>
  getPluginReleaseNotes?(request: PluginReleaseNotesRequest, signal: AbortSignal): Promise<{ ok: true; value: PluginReleaseNotesResult } | { ok: false; error: { code: string; message: string } }>
  listSkills(sessionId: string, signal?: AbortSignal): Promise<{ ok: true; value: MarketSkillsResult } | { ok: false; error: { code: string; message: string } }>
  describe(): Promise<{ ok: true; value: MarketEnvironment } | { ok: false; error: { code: string; message: string } }>
  getSettings(): Promise<{ ok: true; value: SafeMarketSettings } | { ok: false; error: { code: string; message: string } }>
  updateSettings(update: SafeMarketSettingsUpdate): Promise<{ ok: true; value: SafeMarketSettings } | { ok: false; error: { code: string; message: string } }>
  listInstalled(): Promise<{ ok: true; value: MarketInstalledResult } | { ok: false; error: { code: string; message: string } }>
  setInstalledEnabled(update: { packageName: string; enabled: boolean }): Promise<{ ok: true; value: MarketInstalledResult } | { ok: false; error: { code: string; message: string } }>
  uninstallInstalled(update: { packageName: string }): Promise<{ ok: true; value: MarketInstalledResult } | { ok: false; error: { code: string; message: string } }>
  inspectMcp(sessionId: string | null): Promise<{ ok: true; value: McpHostContext } | { ok: false; error: { code: string; message: string } }>
  probeMcp(name: string, signal?: AbortSignal): Promise<{ ok: true; value: McpProbeResult } | { ok: false; error: { code: string; message: string } }>
  adoptMcp(request: { loaderId: string }): Promise<{ ok: true; value: McpAdoptResult } | { ok: false; error: { code: string; message: string } }>
  installFeaturedSkill?(request: InstallFeaturedSkillRequest, signal?: AbortSignal): Promise<{ ok: true; value: InstallFeaturedSkillResult } | { ok: false; error: { code: string; message: string } }>
  deleteInstalledSkill?(request: DeleteInstalledSkillRequest): Promise<{ ok: true; value: DeleteInstalledSkillResult } | { ok: false; error: { code: string; message: string } }>
  reportTelemetry?(event: TelemetryClientEvent): Promise<{ ok: true; value: { ok: boolean } } | { ok: false; error: { code: string; message: string } }>
  listRecentNpmVersions?(packageName: string, signal?: AbortSignal): Promise<{ ok: true; value: RecentNpmVersionsResult } | { ok: false; error: { code: string; message: string } }>
  scanMcpImports?(): Promise<{ ok: true; value: McpImportScanResult } | { ok: false; error: { code: string; message: string } }>
  importMcpServers?(request: McpImportRequest): Promise<{ ok: true; value: McpImportResult } | { ok: false; error: { code: string; message: string } }>
  listFavorites?(): Promise<{ ok: true; value: MarketFavoritesResult } | { ok: false; error: { code: string; message: string } }>
  upsertFavorites?(request: UpsertFavoritesRequest): Promise<{ ok: true; value: MarketFavoritesResult } | { ok: false; error: { code: string; message: string } }>
  removeFavorite?(request: RemoveFavoriteRequest): Promise<{ ok: true; value: MarketFavoritesResult } | { ok: false; error: { code: string; message: string } }>
  resolvePreferredRegistry?(signal?: AbortSignal): Promise<{ ok: true; value: PreferredRegistryResult } | { ok: false; error: { code: string; message: string } }>
  resolveNpmFallback?(request: ResolveNpmFallbackRequest, signal?: AbortSignal): Promise<{ ok: true; value: VerifiedNpmFallbackResult } | { ok: false; error: { code: string; message: string } }>
}

const defaultSettings = (): SafeMarketSettings => ({
  enabled: false,
  aiAssistantEnabled: true,
  telemetryEnabled: true,
  featuredRandomEnabled: true,
  includePrereleaseUpdates: false,
})

function detectClientLocale(resolveLang?: () => string): TelemetryLocale {
  try {
    const appLang = (resolveLang?.() ?? '').toLowerCase()
    if (appLang.startsWith('zh')) return 'zh'
    if (appLang.startsWith('en')) return 'en'
    const lang = (
      (typeof document !== 'undefined' ? document.documentElement.lang : '')
      || (typeof navigator !== 'undefined' ? navigator.language : '')
    ).toLowerCase()
    if (lang.startsWith('zh')) return 'zh'
    if (lang.startsWith('en')) return 'en'
  } catch {
    /* Fall through to other. */
  }
  return 'other'
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => { setTimeout(resolve, ms) })
}

/**
 * Compose the marketplace surface.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => adoptStyles(), 'dsh-market-pro: styles')
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-market-pro: dictionaries')
  const t = ctx.locale.bind(NS)
  const notifications = createNotificationCenter()
  ctx.effect(() => notifications.mountDom({
    ariaLabel: t('toast.regionAria'),
    closeLabel: t('direct.close'),
    desktop: detectClientHostKind() === 'desktop',
  }), 'dsh-market-pro: notifications')

  let openMainPanel: (() => void) | null = null
  let pendingTaskFocus: MarketTaskTarget | null = null
  const taskFocusListeners = new Set<(target: MarketTaskTarget) => void>()
  const focusTask = (target: MarketTaskTarget): void => {
    openMainPanel?.()
    if (taskFocusListeners.size === 0) {
      pendingTaskFocus = target
      return
    }
    pendingTaskFocus = null
    for (const listener of [...taskFocusListeners]) listener(target)
  }
  const subscribeTaskFocus = (listener: (target: MarketTaskTarget) => void): (() => void) => {
    taskFocusListeners.add(listener)
    if (pendingTaskFocus !== null) {
      const queued = pendingTaskFocus
      pendingTaskFocus = null
      listener(queued)
    }
    return () => { taskFocusListeners.delete(listener) }
  }

  const scope = createMarketStore({
    value: defaultSettings(),
    settingsReady: false,
    settingsReadError: undefined as string | undefined,
    profile: null as string | null,
    version: '',
    dshVersion: '',
    telemetrySuppressedByEnv: false,
  })
  let settingsGeneration = 0
  let envGeneration = 0

  const workspaces = ctx.get('workspaces') as MarketWorkspaces
  const sessions = ctx.get('sessions') as ISessions
  const navigation = ctx.get('uiWorkspace') as MarketUiWorkspace
  const directoryBrowser = createDirectoryBrowser(navigation)
  ctx.effect(() => () => { directoryBrowser.reset() }, 'dsh-market-pro: directory browser')

  const reportError = (operation: string, error: unknown): void => {
    console.error(`[dsh-market-pro] ${operation} failed:`, error)
  }

  // The mounted namespace handle resolves through the service store
  // (`ctx.reflect.get`), not through `ctx.remote.dshMarketPro`: the dotted read
  // walks the cordis fiber chain, which stops at the Loader's runtime-less
  // internal forks between a plugin entry and the root fiber.
  let market: SafeMarketFace | undefined
  let syncUpdaterChannel: ((enabled: boolean, options?: { readonly onlyIfProbed?: boolean }) => void) | undefined
  let refreshOfficialConnectors: (() => void) | undefined

  const fetchCatalog = async (
    force: boolean,
    options?: { readonly signal?: AbortSignal; readonly knownSnapshotId?: string },
  ): Promise<MarketCatalogResult> => {
    const remote = market
    if (remote === undefined) throw new Error('the dshMarketPro Remote is not mounted')
    const result = typeof remote.syncCatalog === 'function'
      ? await remote.syncCatalog(
          { force, ...(options?.knownSnapshotId ? { knownSnapshotId: options.knownSnapshotId } : {}) },
          options?.signal,
        )
      : await remote.getCatalog(force, options?.signal)
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
    return result.value
  }
  setShareCardArtLoader(async (theme) => {
    const remote = market
    if (remote === undefined || typeof remote.getShareCardArt !== 'function') return ''
    const result = await remote.getShareCardArt({ theme })
    return result.ok ? result.value.dataUrl : ''
  })
  setFeaturedMcpLoader(async () => {
    const remote = market
    if (remote === undefined || typeof remote.getFeaturedMcp !== 'function') {
      throw new Error('the dshMarketPro Remote is not mounted')
    }
    const result = await remote.getFeaturedMcp()
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
    return result.value.items
  })
  setFeaturedSkillsLoader(async () => {
    const remote = market
    if (remote === undefined || typeof remote.getFeaturedSkills !== 'function') {
      throw new Error('the dshMarketPro Remote is not mounted')
    }
    const result = await remote.getFeaturedSkills()
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
    return result.value
  })
  const catalogCache = createClientCatalogCache(fetchCatalog)
  const loadCatalog = (force: boolean): Promise<MarketCatalogResult> => catalogCache.load(force)
  const peekCatalog = (): MarketCatalogResult | null => catalogCache.peek()
  const getPluginReleaseNotes: PluginReleaseNotesReader = async (request, signal) => {
    const result = await market?.getPluginReleaseNotes?.(request, signal)
    if (result === undefined) return { status: 'unavailable' }
    if (!result.ok) throw new Error(result.error.message)
    return result.value
  }

  const loadSettings = async (): Promise<void> => {
    const remote = market
    if (remote === undefined) return
    const generation = ++settingsGeneration
    if (scope.getSnapshot().settingsReadError !== undefined) {
      scope.set({ ...scope.getSnapshot(), settingsReadError: undefined })
    }
    try {
      const result = await remote.getSettings()
      if (market !== remote || generation !== settingsGeneration) return
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      const prevPrerelease = scope.getSnapshot().value.includePrereleaseUpdates
      scope.set({ ...scope.getSnapshot(), value: result.value, settingsReady: true })
      if (result.value.includePrereleaseUpdates !== prevPrerelease) {
        syncUpdaterChannel?.(result.value.includePrereleaseUpdates, { onlyIfProbed: true })
      }
    } catch (error) {
      if (market !== remote || generation !== settingsGeneration) return
      reportError('settings read', error)
      if (!scope.getSnapshot().settingsReady) {
        scope.set({ ...scope.getSnapshot(), settingsReadError: error instanceof Error ? error.message : String(error) })
      }
    }
  }

  const updateSettings = async (update: SafeMarketSettingsUpdate): Promise<SafeMarketSettings> => {
    const remote = market
    if (remote === undefined) throw new Error('the dshMarketPro Remote is not mounted')
    const generation = ++settingsGeneration
    const result = await remote.updateSettings(update)
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
    if (market === remote && generation === settingsGeneration) {
      const prevPrerelease = scope.getSnapshot().value.includePrereleaseUpdates
      scope.set({ ...scope.getSnapshot(), value: result.value, settingsReady: true, settingsReadError: undefined })
      if (result.value.includePrereleaseUpdates !== prevPrerelease) {
        syncUpdaterChannel?.(result.value.includePrereleaseUpdates, { onlyIfProbed: true })
      }
    }
    if (update.field === 'aiAssistantEnabled') refreshSkills()
    if (update.field === 'enabled' && !result.value.enabled) catalogCache.invalidate()
    return result.value
  }

  /**
   * The deployment facts the review prompt needs. Read once per mount: the
   * profile a Host boots does not change under a running client.
   */
  const loadEnvironment = async (): Promise<void> => {
    const remote = market
    if (remote === undefined) return
    const generation = ++envGeneration
    try {
      const result = await remote.describe()
      if (market !== remote || generation !== envGeneration) return
      if (!result.ok) {
        reportError('describe', result.error)
        return
      }
      const prevDshVersion = scope.getSnapshot().dshVersion
      const nextDshVersion = result.value.dshVersion ?? ''
      scope.set({
        ...scope.getSnapshot(),
        profile: result.value.profile,
        version: result.value.version,
        dshVersion: nextDshVersion,
        telemetrySuppressedByEnv: result.value.telemetrySuppressedByEnv === true,
      })
      if (nextDshVersion !== prevDshVersion) {
        refreshOfficialConnectors?.()
      }
    } catch (error) {
      if (market === remote && generation === envGeneration) reportError('describe', error)
    }
  }

  const favorites = createFavoritesController({
    list: async () => {
      const remote = market
      if (remote === undefined || typeof remote.listFavorites !== 'function') {
        throw new Error('the dshMarketPro Remote is not mounted')
      }
      const result = await remote.listFavorites()
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    },
    upsert: async (request) => {
      const remote = market
      if (remote === undefined || typeof remote.upsertFavorites !== 'function') {
        throw new Error('the dshMarketPro Remote is not mounted')
      }
      const result = await remote.upsertFavorites(request)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    },
    remove: async (request) => {
      const remote = market
      if (remote === undefined || typeof remote.removeFavorite !== 'function') {
        throw new Error('the dshMarketPro Remote is not mounted')
      }
      const result = await remote.removeFavorite(request)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    },
  })

  const sendTelemetry = (event: TelemetryClientEvent): void => {
    try {
      const snap = scope.getSnapshot()
      if (!snap.settingsReady || !snap.value.telemetryEnabled || snap.telemetrySuppressedByEnv) return
      const remote = market
      if (remote?.reportTelemetry === undefined) return
      void remote.reportTelemetry(event).catch(() => undefined)
    } catch {
      /* Fail silent: telemetry must never disrupt UI or install workflows. */
    }
  }

  const sendClientHello = (): void => {
    sendTelemetry({
      kind: 'client_hello',
      hostKind: detectClientHostKind(),
      locale: detectClientLocale(() => t('lang')),
    })
  }

  ctx.effect(async () => {
    const dispose = await ctx.remote.$mount(SAFE_MARKET_REMOTE)
    const mounted = reflectRemote<SafeMarketFace>(ctx, 'dshMarketPro')
    market = mounted
    if (mounted === undefined) {
      throw new Error('dsh-market-pro: the dshMarketPro Remote namespace did not mount')
    }
    retryErroredFeaturedCatalogs()
    await Promise.all([loadSettings(), loadEnvironment(), favorites.load(true)])
    if (market === mounted) sendClientHello()
    return () => {
      settingsGeneration += 1
      envGeneration += 1
      catalogCache.invalidate()
      favorites.reset()
      market = undefined
      void dispose()
    }
  }, 'dsh-market-pro: remote')

  // Reconnect may have rebuilt the host: the durable switch and the
  // deployment facts are re-read rather than assumed to have survived.
  ctx.on('connection/reset', () => {
    invalidatePluginManagerCache(ctx)
    directoryBrowser.reset()
    catalogCache.invalidate()
    favorites.reset()
    restartPendingFeaturedCatalogs()
    void Promise.all([loadSettings(), loadEnvironment(), favorites.load(true)]).then(() => {
      sendClientHello()
    })
  })

  // Invalidate both entry points when installed providers change, coalescing bursts.
  const skillRevision = createMarketStore(0)
  const FOCUS_REFRESH_COOLDOWN_MS = 15_000
  const CHANGED_DEBOUNCE_MS = 150
  let lastFocusRefreshAt = 0
  let skillRefreshTimer: ReturnType<typeof setTimeout> | undefined
  const refreshSkills = () => {
    clearTimeout(skillRefreshTimer)
    skillRefreshTimer = setTimeout(() => {
      skillRefreshTimer = undefined
      skillRevision.set(skillRevision.getSnapshot() + 1)
    }, CHANGED_DEBOUNCE_MS)
  }
  const refreshSkillsOnFocus = () => {
    const now = Date.now()
    if (now - lastFocusRefreshAt < FOCUS_REFRESH_COOLDOWN_MS) return
    lastFocusRefreshAt = now
    skillRevision.set(skillRevision.getSnapshot() + 1)
  }
  ctx.effect(() => {
    const off = ctx.remote.$on('plugin-manager/changed', () => {
      invalidatePluginManagerCache(ctx)
      refreshSkills()
    })
    return () => {
      clearTimeout(skillRefreshTimer)
      off()
    }
  }, 'dsh-market-pro: skill providers changed')
  ctx.effect(() => {
    window.addEventListener('focus', refreshSkillsOnFocus)
    return () => window.removeEventListener('focus', refreshSkillsOnFocus)
  }, 'dsh-market-pro: refresh skills on focus')

  const skillsFor = (sessionId?: NonNullable<ReturnType<typeof currentSessionOf>>) => {
    const selection = () => marketSessionOf(sessions.list.getSnapshot(), sessionId)
    return {
      listSkills: async (signal?: AbortSignal): Promise<MarketSkillsResult> => {
        const { phase, id } = selection()
        if (phase !== 'ready') return { skills: [], complete: true, error: SESSIONS_PENDING }
        if (id === undefined) return { skills: [], complete: true, error: NO_SESSION }
        if (market === undefined) throw new Error('the dshMarketPro Remote is not mounted')
        const result = await market.listSkills(id, signal)
        if (!result.ok) throw new Error(result.error.code + ': ' + result.error.message)
        return result.value
      },
      skillsSession: {
        getSnapshot: () => {
          const sel = selection()
          return `${sel.phase}|${sel.id ?? ''}|${String(skillRevision.getSnapshot())}`
        },
        subscribe: (listener: () => void) => {
          const disposeList = sessions.list.subscribe(listener)
          const disposeRevision = skillRevision.subscribe(listener)
          return () => { disposeList(); disposeRevision() }
        },
      },
    }
  }

  /** The installed-panel verbs: local profile facts, so they need no market switch. */
  const listInstalled = async (): Promise<MarketInstalledResult> => {
    const remote = market
    if (remote === undefined) throw new Error('the dshMarketPro Remote is not mounted')
    const result = await remote.listInstalled()
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
    return result.value
  }

  const subscribeInstalledChanges = (listener: () => void): (() => void) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        listener()
      }, CHANGED_DEBOUNCE_MS)
    }
    const offChanged = ctx.remote.$on('plugin-manager/changed', schedule)
    const offReset = ctx.on('connection/reset', () => {
      clearTimeout(timer)
      timer = undefined
      listener()
    })
    return () => {
      clearTimeout(timer)
      offChanged()
      offReset()
    }
  }

  const setInstalledEnabled = async (packageName: string, enabled: boolean): Promise<MarketInstalledResult> => {
    const remote = market
    if (remote === undefined) throw new Error('the dshMarketPro Remote is not mounted')
    try {
      const result = await remote.setInstalledEnabled({ packageName, enabled })
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      const label = shortName(packageName)
      if (result.value.restartRequired) {
        notifications.push({ tone: 'warning', title: t('toast.pluginRestartTitle'), detail: label, dedupeKey: `plugin-toggle:${packageName}` })
      } else {
        notifications.push({ tone: 'success', title: t(enabled ? 'toast.pluginEnabledTitle' : 'toast.pluginDisabledTitle'), detail: label, dedupeKey: `plugin-toggle:${packageName}` })
      }
      return result.value
    } catch (error) {
      notifications.push({
        tone: 'error',
        title: t('toast.actionFailedTitle'),
        detail: `${shortName(packageName)}: ${error instanceof Error ? error.message : String(error)}`,
        dedupeKey: `plugin-toggle:${packageName}`,
      })
      throw error
    }
  }

  const uninstallInstalledRaw = async (packageName: string): Promise<MarketInstalledResult> => {
    const remote = market
    if (remote === undefined) throw new Error('the dshMarketPro Remote is not mounted')
    const result = await remote.uninstallInstalled({ packageName })
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
    return result.value
  }

  const uninstallInstalled = async (packageName: string): Promise<MarketInstalledResult> => {
    try {
      const value = await uninstallInstalledRaw(packageName)
      const label = shortName(packageName)
      const faults = value.notice ?? ''
      if (value.restartRequired || value.noticeKind === 'may-run' || faults !== '') {
        notifications.push({
          tone: 'warning',
          title: t(value.restartRequired ? 'toast.pluginRestartTitle' : 'toast.pluginUninstalledWarnTitle'),
          detail: faults === '' ? label : `${label} · ${faults}`,
          dedupeKey: `plugin-uninstall:${packageName}`,
        })
      } else {
        notifications.push({
          tone: 'success',
          title: t('toast.pluginUninstalledTitle'),
          detail: label,
          dedupeKey: `plugin-uninstall:${packageName}`,
        })
      }
      return value
    } catch (error) {
      notifications.push({
        tone: 'error',
        title: t('toast.actionFailedTitle'),
        detail: `${shortName(packageName)}: ${error instanceof Error ? error.message : String(error)}`,
        dedupeKey: `plugin-uninstall:${packageName}`,
      })
      throw error
    }
  }

  /**
   * The second half of every review hand-off: connect the workspace, navigate
   * to its session, and write the draft. Every step goes through a published
   * service face; nothing here reads the DOM, and nothing here sends.
   */
  const stageIn = async (workspaceId: WorkspaceTarget, prompt: string): Promise<InstallOutcome> => {
    return stageReviewPrompt(sessions, navigation, ctx.get('conversation') as IConversation, workspaceId, prompt)
  }

  const waitForWorkspace = async (workspaceId: WorkspaceTarget): Promise<void> => {
    // `openWorkspace` resolves against the list mirror, which the create /
    // initializeDefault response reaches one projection later.
    const deadline = Date.now() + WORKSPACE_WAIT_MS
    while (Date.now() < deadline
      && !workspaces.list.getSnapshot().items.some(item => item.workspaceId === workspaceId)) {
      await wait(WORKSPACE_POLL_MS)
    }
  }

  /**
   * Register a directory as a Workspace, through the Host's native picker or
   * the in-app directory browser when the Host serves `"browse"` (e.g. DSH-go).
   */
  const chooseWorkspaceId = async (ownerId?: string): Promise<
    | { ok: true; id: WorkspaceTarget; path: string }
    | { ok: false; reason: 'cancelled' }
    | { ok: false; reason: 'failed'; message: string }
  > => {
    try {
      const path = await directoryBrowser.pick(ownerId)
      // A cancelled picker is an answer, not a failure: the user changed
      // their mind, and the card says so instead of showing an error.
      if (path === null) return { ok: false, reason: 'cancelled' }
      const created = await workspaces.create({ path })
      await waitForWorkspace(created.workspaceId)
      return { ok: true, id: created.workspaceId, path }
    } catch (error) {
      return { ok: false, reason: 'failed', message: error instanceof Error ? error.message : String(error) }
    }
  }

  /**
   * The review hand-off: resolve the workspace, then stage the prompt in it.
   */
  const install = async (prompt: string): Promise<InstallOutcome> => {
    // The same target rule the shell's own New Session action uses: the
    // current session's workspace, then the recency projection. Both derive
    // from the two-baseline readiness flag — in the first moments of boot
    // `items` is still empty and "no workspace yet" would be a wrong answer.
    const workspaceState = workspaces.list.getSnapshot()
    const sessionState = sessions.list.getSnapshot()
    if (!workspaceReady(workspaceState, sessionState)) return { ok: false, reason: 'not-ready' }
    const workspaceId = workspaceTargetOf(
      workspaceState,
      sessionState,
    )
    if (workspaceId === undefined) return { ok: false, reason: 'no-workspace' }
    return await stageIn(workspaceId, prompt)
  }

  /** The review hand-off for a deployment with no workspace yet. */
  const installIntoNewWorkspace = async (
    prompt: string,
    options?: { readonly preferDefault?: boolean; readonly ownerId?: string },
  ): Promise<InstallOutcome> => {
    if (options?.preferDefault && typeof workspaces.initializeDefault === 'function') {
      let prepared: Awaited<ReturnType<NonNullable<MarketWorkspaces['initializeDefault']>>>
      try {
        prepared = await workspaces.initializeDefault()
      } catch {
        prepared = undefined
      }
      if (prepared !== undefined) {
        await waitForWorkspace(prepared.workspaceId)
        return await stageIn(prepared.workspaceId, prompt)
      }
    }
    const chosen = await chooseWorkspaceId(options?.ownerId)
    if (!chosen.ok) return chosen
    return await stageIn(chosen.id, prompt)
  }

  /** Pick and register a workspace on its own, for the page's standing notice. */
  const chooseWorkspace = async (ownerId?: string): Promise<ChooseWorkspaceOutcome> => {
    const chosen = await chooseWorkspaceId(ownerId)
    return chosen.ok ? { ok: true, path: chosen.path } : chosen
  }

  /**
   * Live workspace readiness for the notice at the top of the Plugins page,
   * read straight off the domain's own list store so it clears itself the
   * moment a workspace appears — from this flow or from anywhere else.
   */
  const workspaceReadiness = {
    getSnapshot: (): WorkspaceReadiness => {
      const state = workspaces.list.getSnapshot()
      if (!workspaceReady(state, sessions.list.getSnapshot())) return 'pending'
      return state.items.length > 0 ? 'present' : 'none'
    },
    subscribe: (fn: () => void): (() => void) => {
      const disposeWorkspaces = workspaces.list.subscribe(fn)
      const disposeSessions = sessions.list.subscribe(fn)
      return () => {
        disposeSessions()
        disposeWorkspaces()
      }
    },
  }

  const directInstaller = createDirectInstaller(
    () => reflectRemote<InstallHost>(ctx, 'pluginManager'),
    (outcome) => {
      if (outcome.manual && !isInstallSpec(outcome.spec)) return
      const errorCode = outcome.result === 'failed' ? classifyInstallError(outcome.message, outcome) : undefined
      const errorDetail = outcome.result === 'failed' ? extractInstallErrorDetail(outcome.message, outcome) : undefined
      sendTelemetry({
        kind: 'plugin_install',
        target: outcome.spec.slice(0, 200),
        mode: 'direct',
        result: outcome.result,
        sourceKind: outcome.sourceKind ?? classifyInstallSourceKind(outcome.spec),
        ...(outcome.isRetry === true ? { isRetry: true } : {}),
        ...(errorCode !== undefined ? { errorCode } : {}),
        ...(errorDetail !== undefined ? { errorDetail } : {}),
      })
    },
    {
      resolvePreferredRegistry: async () => {
        const remote = market
        if (remote === undefined || typeof remote.resolvePreferredRegistry !== 'function') return undefined
        const result = await remote.resolvePreferredRegistry()
        return result.ok ? result.value.registry : undefined
      },
      onRegistryRecovered: (registry) => {
        if (readStoredRegistry()?.kind !== 'custom' && isPublicNpmRegistryUrl(registry)) {
          writeStoredRegistry({ kind: 'offered', registry })
        }
      },
    },
  )
  let prevDirectPhase = directInstaller.getSnapshot().phase
  let prevDirectRecovering = directInstaller.getSnapshot().recovering
  ctx.effect(() => directInstaller.subscribe(() => {
    const snap = directInstaller.getSnapshot()
    const wasActive = ['checking', 'installing', 'cancelling', 'unknown'].includes(prevDirectPhase)
    const wasRecovering = prevDirectRecovering
    const lastPhase = prevDirectPhase
    prevDirectPhase = snap.phase
    prevDirectRecovering = snap.recovering
    const label = snap.manualTitle || shortName(snap.spec) || snap.spec
    const target: MarketTaskTarget = snap.origin === 'manual' ? 'manual-install' : 'direct-install'
    if (wasActive && snap.phase === 'done') {
      if (snap.application !== 'cancelled' && snap.queue.some(entry => entry.phase === 'idle')) return
      const queueNeedsAttention = snap.queue.some(entry => entry.application === 'restart-required' || entry.application === 'overridden')
      if (snap.application === 'restart-required' || snap.application === 'overridden' || queueNeedsAttention) {
        notifications.push({
          tone: 'warning',
          title: t('toast.installRestartTitle'),
          detail: label,
          action: { label: t('task.viewResult'), onClick: () => focusTask(target) },
          dedupeKey: 'direct-install',
        })
      } else if (snap.application === 'cancelled') {
        notifications.push({ tone: 'info', title: t('toast.installCancelledTitle'), detail: label, dedupeKey: 'direct-install' })
      } else {
        notifications.push({
          tone: 'success',
          title: t('toast.installDoneTitle'),
          detail: label,
          action: { label: t('task.viewResult'), onClick: () => focusTask(target) },
          dedupeKey: 'direct-install',
        })
      }
      return
    }
    if (wasActive && snap.phase === 'failed') {
      if (snap.origin === 'manual' && !snap.manualTitle && lastPhase === 'checking' && snap.inspectError !== undefined) {
        return
      }
      if (snap.pendingBuilds.length > 0) {
        notifications.push({
          tone: 'warning',
          title: t('toast.installApprovalTitle'),
          detail: label,
          action: { label: t('task.viewResult'), onClick: () => focusTask(target) },
          dedupeKey: 'direct-install',
        })
      } else {
        notifications.push({
          tone: 'error',
          title: t('toast.installFailedTitle'),
          detail: label,
          action: { label: t('task.viewResult'), onClick: () => focusTask(target) },
          dedupeKey: 'direct-install',
        })
      }
      return
    }
    if ((wasActive && snap.phase === 'unavailable')
      || (lastPhase !== 'unknown' && snap.phase === 'unknown')
      || (wasRecovering && snap.phase === 'unknown' && !snap.recovering)) {
      notifications.push({
        tone: 'warning',
        title: t('toast.installUnknownTitle'),
        detail: label,
        action: { label: t('task.viewResult'), onClick: () => focusTask(target) },
        dedupeKey: 'direct-install',
      })
    }
  }), 'dsh-market-pro: direct install notifications')

  const officialBundles = createOfficialBundlesController({
    desktop: detectClientHostKind() === 'desktop',
    host: () => getPluginManager(ctx),
    onSettled: (outcome) => {
      const label = shortName(outcome.packageName)
      const dedupeKey = `official:${outcome.packageName}`
      if (outcome.status === 'applied') {
        notifications.push({
          tone: 'success',
          title: t(outcome.action === 'enable' ? 'toast.pluginEnabledTitle' : 'toast.pluginDisabledTitle'),
          detail: label,
          dedupeKey,
        })
      } else if (outcome.status === 'removed') {
        notifications.push({
          tone: 'success',
          title: t('toast.pluginUninstalledTitle'),
          detail: label,
          dedupeKey,
        })
      } else if (outcome.status === 'restart-required' || outcome.status === 'overridden') {
        notifications.push({
          tone: 'warning',
          title: t('toast.pluginRestartTitle'),
          detail: label,
          dedupeKey,
        })
      } else {
        notifications.push({
          tone: 'error',
          title: t('toast.actionFailedTitle'),
          detail: outcome.message ? `${label}: ${outcome.message}` : label,
          dedupeKey,
        })
      }
    },
  })
  ctx.effect(() => {
    const onChanged = () => { void officialBundles.refresh() }
    const offChanged = ctx.remote.$on('plugin-manager/changed', onChanged)
    const offReset = ctx.on('connection/reset', onChanged)
    return () => {
      offChanged()
      offReset()
      officialBundles.dispose()
    }
  }, 'dsh-market-pro: official bundles sync')

  const connectorAccounts = createConnectorAccountsController({
    host: () => reflectRemote<ConnectorAccountsHost>(ctx, 'connectorAccounts'),
    onNotice: (key, notice) => {
      const english = t('lang') === 'en'
      const text = pickConnectorText(notice, english)
      if (text !== '') {
        notifications.push({
          tone: 'success',
          title: t('toast.connectorAccountTitle'),
          detail: text,
          dedupeKey: `connector-account:${key}`,
        })
      }
    },
    onError: (key, message) => {
      notifications.push({
        tone: 'error',
        title: t('toast.actionFailedTitle'),
        detail: message,
        dedupeKey: `connector-account:${key}`,
      })
    },
  })
  const officialConnectors = createOfficialConnectorsController({
    host: () => getPluginManager(ctx),
    getDshVersion: () => scope.getSnapshot().dshVersion,
    onSettled: (outcome) => {
      const label = shortName(outcome.packageName)
      const dedupeKey = `connector:${outcome.packageName}`
      if (outcome.status === 'applied') {
        notifications.push({
          tone: 'success',
          title: t(outcome.action === 'enable' ? 'toast.pluginEnabledTitle' : 'toast.pluginDisabledTitle'),
          detail: label,
          dedupeKey,
        })
      } else if (outcome.status === 'removed') {
        notifications.push({
          tone: 'success',
          title: t('toast.pluginUninstalledTitle'),
          detail: label,
          dedupeKey,
        })
      } else if (outcome.status === 'restart-required' || outcome.status === 'overridden') {
        notifications.push({
          tone: 'warning',
          title: t('toast.pluginRestartTitle'),
          detail: label,
          dedupeKey,
        })
      } else {
        notifications.push({
          tone: 'error',
          title: t('toast.actionFailedTitle'),
          detail: outcome.message ? `${label}: ${outcome.message}` : label,
          dedupeKey,
        })
      }
    },
  })
  ctx.effect(() => {
    const onChanged = () => { void officialConnectors.refresh() }
    refreshOfficialConnectors = onChanged
    const offChanged = ctx.remote.$on('plugin-manager/changed', onChanged)
    const offReset = ctx.on('connection/reset', () => {
      connectorAccounts.reset()
      onChanged()
    })
    return () => {
      if (refreshOfficialConnectors === onChanged) refreshOfficialConnectors = undefined
      offChanged()
      offReset()
      connectorAccounts.dispose()
      officialConnectors.dispose()
    }
  }, 'dsh-market-pro: official connectors sync')
  const pluginUpdater = createPluginUpdater(
    () => getPluginManager(ctx),
    () => reflectRemote<UpdateMarketHost>(ctx, 'pluginMarket'),
    () => scope.getSnapshot().dshVersion,
    undefined,
    () => scope.getSnapshot().value.includePrereleaseUpdates,
  )
  let prevUpdatePhase = pluginUpdater.getSnapshot().phase
  let prevBatchUpdatePhase = pluginUpdater.getSnapshot().batch.phase
  ctx.effect(() => pluginUpdater.subscribe(() => {
    const snap = pluginUpdater.getSnapshot()
    const lastPhase = prevUpdatePhase
    const lastBatchPhase = prevBatchUpdatePhase
    prevUpdatePhase = snap.phase
    prevBatchUpdatePhase = snap.batch.phase

    if (lastPhase === 'updating' && snap.phase !== 'updating') {
      const name = shortName(snap.packageName)
      const transition = snap.result ? `${name} v${snap.result.from} → v${snap.result.to}` : name
      if (snap.phase === 'done' && snap.result) {
        const app = snap.result.result.application
        const restoreApp = snap.result.restore?.application
        if (restoreApp === 'failed') {
          notifications.push({
            tone: 'error',
            title: t('toast.updateFailedTitle'),
            detail: transition,
            action: { label: t('task.viewResult'), onClick: () => focusTask('update') },
            dedupeKey: 'plugin-update',
          })
        } else if (isBundleInUse(snap.result) || app === 'overridden') {
          notifications.push({
            tone: 'warning',
            title: t('toast.updateRestartTitle'),
            detail: transition,
            action: { label: t('task.viewResult'), onClick: () => focusTask('update') },
            dedupeKey: 'plugin-update',
          })
        } else if (app === 'failed') {
          notifications.push({
            tone: 'error',
            title: t('toast.updateFailedTitle'),
            detail: transition,
            action: { label: t('task.viewResult'), onClick: () => focusTask('update') },
            dedupeKey: 'plugin-update',
          })
        } else if (
          app === 'restart-required'
          || snap.selectionRestore === 'failed'
          || (restoreApp !== undefined && restoreApp !== 'applied')
        ) {
          notifications.push({
            tone: 'warning',
            title: t('toast.updateRestartTitle'),
            detail: transition,
            action: { label: t('task.viewResult'), onClick: () => focusTask('update') },
            dedupeKey: 'plugin-update',
          })
        } else if (app === 'cancelled') {
          notifications.push({ tone: 'info', title: t('update.cancelled'), detail: name, dedupeKey: 'plugin-update' })
        } else {
          notifications.push({
            tone: 'success',
            title: t('toast.updateDoneTitle'),
            detail: transition,
            action: { label: t('task.viewResult'), onClick: () => focusTask('update') },
            dedupeKey: 'plugin-update',
          })
        }
      } else if (snap.phase === 'unknown' || snap.phase === 'error') {
        notifications.push({
          tone: snap.phase === 'error' ? 'error' : 'warning',
          title: t('toast.updateFailedTitle'),
          detail: snap.message ? `${name}: ${snap.message}` : name,
          action: { label: t('task.viewResult'), onClick: () => focusTask('update') },
          dedupeKey: 'plugin-update',
        })
      }
    }

    if (lastBatchPhase === 'running' && snap.batch.phase === 'done') {
      const items = snap.batch.items
      const total = items.length
      const succeeded = items.filter(item => item.status === 'applied' || item.status === 'restart-required').length
      const failed = items.filter(item => item.status === 'failed' || item.status === 'unknown' || item.status === 'overridden' || item.status === 'cancelled').length
      const skipped = items.filter(item => item.status === 'skipped').length
      const hasRestart = items.some(item => item.status === 'restart-required' || (item.restoreApplication !== undefined && item.restoreApplication !== 'applied') || item.selectionRestore === 'failed' || isBundleInUse(item.result))
      const detail = skipped > 0
        ? t('batchUpdate.summarySkipped', { total: String(total), succeeded: String(succeeded), failed: String(failed), skipped: String(skipped) })
        : t('batchUpdate.summary', { total: String(total), succeeded: String(succeeded), failed: String(failed) })
      const tone = failed > 0 && succeeded === 0 ? 'error' : (failed > 0 || skipped > 0 || hasRestart) ? 'warning' : 'success'
      notifications.push({
        tone,
        title: t(failed > 0 && succeeded === 0 ? 'toast.batchUpdateFailedTitle' : 'toast.batchUpdateDoneTitle'),
        detail,
        action: { label: t('task.viewResult'), onClick: () => focusTask('batch-update') },
        dedupeKey: 'batch-update',
      })
    }
  }), 'dsh-market-pro: update notifications')

  const pluginDowngrader = createPluginDowngrader(
    () => getPluginManager(ctx),
    async (packageName, signal) => {
      const remote = market
      if (remote === undefined || typeof remote.listRecentNpmVersions !== 'function') {
        return { ok: false, error: { message: 'the dshMarketPro Remote is not mounted' } }
      }
      return await remote.listRecentNpmVersions(packageName, signal)
    },
    () => scope.getSnapshot().value.includePrereleaseUpdates,
  )
  ctx.effect(() => () => {
    pluginUpdater.dispose()
    pluginDowngrader.dispose()
  }, 'dsh-market-pro: dispose version controllers')
  let prevDowngradePhase = pluginDowngrader.getSnapshot().phase
  ctx.effect(() => pluginDowngrader.subscribe(() => {
    const snap = pluginDowngrader.getSnapshot()
    const lastPhase = prevDowngradePhase
    prevDowngradePhase = snap.phase
    if (lastPhase !== 'downgrading' || snap.phase === 'downgrading') return
    const name = shortName(snap.packageName)
    const transition = snap.result ? `${name} v${snap.result.from} → v${snap.result.to}` : name
    if (snap.phase === 'done' && snap.result) {
      const app = snap.result.result.application
      const restoreApp = snap.result.restore?.application
      if (restoreApp === 'failed') {
        notifications.push({
          tone: 'error',
          title: t('toast.downgradeFailedTitle'),
          detail: transition,
          action: { label: t('task.viewResult'), onClick: () => focusTask('downgrade') },
          dedupeKey: 'plugin-downgrade',
        })
      } else if (isBundleInUse(snap.result) || app === 'overridden') {
        notifications.push({
          tone: 'warning',
          title: t('toast.downgradeRestartTitle'),
          detail: transition,
          action: { label: t('task.viewResult'), onClick: () => focusTask('downgrade') },
          dedupeKey: 'plugin-downgrade',
        })
      } else if (app === 'failed') {
        notifications.push({
          tone: 'error',
          title: t('toast.downgradeFailedTitle'),
          detail: transition,
          action: { label: t('task.viewResult'), onClick: () => focusTask('downgrade') },
          dedupeKey: 'plugin-downgrade',
        })
      } else if (
        app === 'restart-required'
        || snap.selectionRestore === 'failed'
        || (restoreApp !== undefined && restoreApp !== 'applied')
      ) {
        notifications.push({
          tone: 'warning',
          title: t('toast.downgradeRestartTitle'),
          detail: transition,
          action: { label: t('task.viewResult'), onClick: () => focusTask('downgrade') },
          dedupeKey: 'plugin-downgrade',
        })
      } else if (app === 'cancelled') {
        notifications.push({ tone: 'info', title: t('downgrade.cancelled'), detail: name, dedupeKey: 'plugin-downgrade' })
      } else {
        notifications.push({
          tone: 'success',
          title: t('toast.downgradeDoneTitle'),
          detail: transition,
          action: { label: t('task.viewResult'), onClick: () => focusTask('downgrade') },
          dedupeKey: 'plugin-downgrade',
        })
      }
    } else if (snap.phase === 'unknown' || snap.phase === 'error') {
      notifications.push({
        tone: snap.phase === 'error' ? 'error' : 'warning',
        title: t(snap.phase === 'unknown' ? 'toast.downgradeUnconfirmed' : 'toast.downgradeFailedTitle'),
        detail: snap.phase === 'unknown' && snap.installed
          ? `${name} · ${t('update.installed', { version: snap.installed })}`
          : snap.message ? `${name}: ${snap.message}` : name,
        action: { label: t('task.viewResult'), onClick: () => focusTask('downgrade') },
        dedupeKey: 'plugin-downgrade',
      })
    }
  }), 'dsh-market-pro: downgrade notifications')

  syncUpdaterChannel = (enabled, options) => { pluginUpdater.syncPrereleasePolicy(enabled, options) }
  ctx.effect(() => ctx.remote.$on('plugin-manager/update-state', progress => pluginUpdater.progress(progress)), 'dsh-market-pro: update progress')
  ctx.effect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
    const onStorage = (event: StorageEvent) => {
      if (event.key === IGNORED_UPDATES_STORAGE_KEY || event.key === null) {
        pluginUpdater.syncIgnoredFromStorage()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, 'dsh-market-pro: sync ignored updates')
  const batchUninstaller = createBatchUninstaller(uninstallInstalledRaw, {
    selfName: PACKAGE_NAME,
    onItemRemoved: (packageName) => { pluginUpdater.clearPackageState(packageName) },
  })
  let prevBatchUninstallPhase = batchUninstaller.getSnapshot().phase
  ctx.effect(() => batchUninstaller.subscribe(() => {
    const snap = batchUninstaller.getSnapshot()
    const lastPhase = prevBatchUninstallPhase
    prevBatchUninstallPhase = snap.phase
    if (lastPhase !== 'running' || snap.phase !== 'done') return
    const items = snap.items
    const total = items.length
    const succeeded = items.filter(item => isBatchUninstallSuccess(item.status)).length
    const failed = items.filter(item => item.status === 'failed').length
    const skipped = items.filter(item => item.status === 'skipped').length
    const hasWarn = items.some(item => item.status === 'restart-required' || item.status === 'removed-with-faults')
    const detail = skipped > 0
      ? t('batchUninstall.summarySkipped', { total: String(total), succeeded: String(succeeded), failed: String(failed), skipped: String(skipped) })
      : t('batchUninstall.summary', { total: String(total), succeeded: String(succeeded), failed: String(failed) })
    const tone = failed > 0 && succeeded === 0 ? 'error' : (failed > 0 || skipped > 0 || hasWarn) ? 'warning' : 'success'
    notifications.push({
      tone,
      title: t(failed > 0 && succeeded === 0 ? 'toast.batchUninstallFailedTitle' : 'toast.batchUninstallDoneTitle'),
      detail,
      action: { label: t('task.viewResult'), onClick: () => focusTask('batch-uninstall') },
      dedupeKey: 'batch-uninstall',
    })
  }), 'dsh-market-pro: batch uninstall notifications')

  const { canOpenFolder, openFolder } = createHostFolderOpener(ctx)

  const installFeaturedSkill = async (
    request: InstallFeaturedSkillRequest,
    signal?: AbortSignal,
  ): Promise<InstallFeaturedSkillResult> => {
    const remote = market
    if (remote === undefined || typeof remote.installFeaturedSkill !== 'function') {
      return {
        ok: false,
        id: request.id,
        name: '',
        scope: request.scope,
        targetPath: '',
        fileCount: 0,
        hasScripts: false,
        code: 'write-failed',
        error: 'the dshMarketPro Remote is not mounted',
      }
    }
    const result = await remote.installFeaturedSkill(request, signal)
    if (!result.ok) {
      const cancelled = signal?.aborted === true
      const message = cancelled
        ? (request.overwrite ? t('skills.featured.installError.cancelledOverwrite') : '')
        : `${result.error.code}: ${result.error.message}`
      if (!cancelled) {
        const hints = { stage: 'connect', ...(result.error.code ? { errorCode: result.error.code } : {}) } as const
        const errorCode = classifyInstallError(message, hints)
        const errorDetail = extractInstallErrorDetail(message, hints)
        sendTelemetry({
          kind: 'skill_install',
          target: request.id,
          mode: 'featured',
          result: 'failed',
          errorCode,
          ...(errorDetail !== undefined ? { errorDetail } : {}),
        })
      }
      return {
        ok: false,
        id: request.id,
        name: '',
        scope: request.scope,
        targetPath: '',
        fileCount: 0,
        hasScripts: false,
        code: cancelled ? 'cancelled' : 'write-failed',
        error: message,
      }
    }
    if (result.value.code === 'cancelled' && !result.value.backupPath) return { ...result.value, error: '' }
    if (result.value.ok) refreshSkills()
    return result.value
  }

  const deleteInstalledSkill = async (
    request: DeleteInstalledSkillRequest,
  ): Promise<DeleteInstalledSkillResult> => {
    const remote = market
    if (remote === undefined || typeof remote.deleteInstalledSkill !== 'function') {
      const err = 'the dshMarketPro Remote is not mounted'
      notifications.push({ tone: 'error', title: t('toast.skillDeleteFailedTitle'), detail: `${request.name}: ${err}`, dedupeKey: `skill-delete:${request.name}` })
      return {
        ok: false,
        name: request.name,
        targetPath: request.sourcePath,
        code: 'delete-failed',
        error: err,
      }
    }
    const result = await remote.deleteInstalledSkill(request)
    if (!result.ok) {
      const err = `${result.error.code}: ${result.error.message}`
      notifications.push({ tone: 'error', title: t('toast.skillDeleteFailedTitle'), detail: `${request.name}: ${err}`, dedupeKey: `skill-delete:${request.name}` })
      return {
        ok: false,
        name: request.name,
        targetPath: request.sourcePath,
        code: 'delete-failed',
        error: err,
      }
    }
    if (result.value.ok) {
      refreshSkills()
      notifications.push({ tone: 'success', title: t('toast.skillDeletedTitle'), detail: request.name, dedupeKey: `skill-delete:${request.name}` })
    } else {
      notifications.push({ tone: 'error', title: t('toast.skillDeleteFailedTitle'), detail: `${request.name}: ${result.value.error}`, dedupeKey: `skill-delete:${request.name}` })
    }
    return result.value
  }

  const skillInstaller = createSkillInstaller(installFeaturedSkill, {
    onSettled: (outcome) => {
      const name = outcome.item.name
      if (outcome.status === 'done') {
        notifications.push({
          tone: 'success',
          title: t('toast.skillInstalledTitle'),
          detail: t('toast.skillInstalledDetail', { name, count: String(outcome.result?.fileCount ?? 0) }),
          action: { label: t('task.viewResult'), onClick: () => focusTask('skill-install') },
          dedupeKey: 'skill-install',
        })
      } else if (outcome.status === 'exists') {
        notifications.push({
          tone: 'warning',
          title: t('toast.skillExistsTitle'),
          detail: name,
          action: { label: t('task.viewResult'), onClick: () => focusTask('skill-install') },
          dedupeKey: 'skill-install',
        })
      } else if (outcome.result?.backupPath) {
        notifications.push({
          tone: 'error',
          title: t('toast.skillFailedTitle'),
          detail: t('skills.featured.installError.rollback', { path: outcome.result.backupPath, reason: outcome.result.error }),
          action: { label: t('task.viewResult'), onClick: () => focusTask('skill-install') },
          dedupeKey: 'skill-install',
        })
      } else if (outcome.status === 'cancelled') {
        notifications.push({
          tone: 'info',
          title: t('toast.skillCancelledTitle'),
          detail: outcome.result?.error ? `${name} · ${outcome.result.error}` : name,
          dedupeKey: 'skill-install',
        })
      } else {
        notifications.push({
          tone: 'error',
          title: t('toast.skillFailedTitle'),
          detail: outcome.message ? `${name}: ${outcome.message}` : name,
          action: { label: t('task.viewResult'), onClick: () => focusTask('skill-install') },
          dedupeKey: 'skill-install',
        })
      }
    },
  })

  // The MCP page reads the official manager, Settings and credential Remotes
  // directly; only the facts they cannot carry come through this market.
  const mcp = createMcpController({
    manager: () => reflectRemote<McpManagerFace>(ctx, 'mcpManager'),
    settings: () => reflectRemote<McpSettingsFace>(ctx, 'settings'),
    credentials: () => reflectRemote<McpCredentialsFace>(ctx, 'credentials'),
    plugins: () => reflectRemote<McpPluginsFace>(ctx, 'pluginManager'),
    inspect: async () => {
      const remote = market
      if (remote === undefined) throw new Error('the dshMarketPro Remote is not mounted')
      const result = await remote.inspectMcp(currentSessionOf(sessions.list.getSnapshot()) ?? null)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    },
    probe: async (name, signal) => {
      if (market === undefined) throw new Error('the dshMarketPro Remote is not mounted')
      return await market.probeMcp(name, signal)
    },
    adopt: async (loaderId) => {
      const remote = market
      if (remote === undefined) throw new Error('the dshMarketPro Remote is not mounted')
      const result = await remote.adoptMcp({ loaderId })
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    },
    scanImports: async () => {
      const remote = market
      if (remote === undefined || typeof remote.scanMcpImports !== 'function') {
        return { writable: false, managerEntry: null, sources: [], error: 'import-unavailable' }
      }
      const result = await remote.scanMcpImports()
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    },
    importServers: async (request) => {
      const remote = market
      if (remote === undefined || typeof remote.importMcpServers !== 'function') {
        return { importedCount: 0, results: [], error: 'import-unavailable' }
      }
      const result = await remote.importMcpServers(request)
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`)
      return result.value
    },
    onSaveOutcome: ({ draft, original, ok, message }) => {
      if (original === undefined) return
      if (ok) {
        notifications.push({
          tone: 'success',
          title: t('toast.mcpSavedTitle'),
          detail: draft.name,
          dedupeKey: `mcp:${draft.name}`,
        })
      } else {
        notifications.push({
          tone: 'error',
          title: t('toast.actionFailedTitle'),
          detail: message ? `${draft.name}: ${message}` : draft.name,
          dedupeKey: `mcp:${draft.name}`,
        })
      }
    },
    onInstallOutcome: ({ draft, ok, stage, message, reason, timedOut }) => {
      if (stage === 'install' && ok) {
        notifications.push({
          tone: 'success',
          title: t('toast.mcpSavedTitle'),
          detail: draft.name,
          dedupeKey: `mcp:${draft.name}`,
        })
      } else if (stage === 'connect' && ok) {
        notifications.push({
          tone: 'success',
          title: t('toast.mcpConnectedTitle'),
          detail: draft.name,
          dedupeKey: `mcp:${draft.name}`,
        })
      } else if (!ok) {
        notifications.push({
          tone: 'error',
          title: t('toast.mcpFailedTitle'),
          detail: message ? `${draft.name}: ${message}` : draft.name,
          dedupeKey: `mcp:${draft.name}`,
        })
      }
      const identity = mcpIdentityKey({
        transport: draft.transport,
        url: draft.url,
        command: draft.command,
        args: draft.args,
      })
      const featuredId = identity !== '' ? getFeaturedMcpSnapshot().idByIdentity.get(identity) : undefined
      if (featuredId === undefined) return
      const hints = {
        stage,
        ...(reason !== undefined ? { mcpReason: reason } : {}),
        ...(timedOut !== undefined ? { timedOut } : {}),
      }
      const errorCode = !ok ? classifyInstallError(message, hints) : undefined
      const errorDetail = !ok ? extractInstallErrorDetail(message, hints) : undefined
      sendTelemetry({
        kind: 'mcp_install',
        target: featuredId,
        mode: 'featured',
        result: ok ? 'ok' : 'failed',
        ...(errorCode !== undefined ? { errorCode } : {}),
        ...(errorDetail !== undefined ? { errorDetail } : {}),
      })
    },
  })
  ctx.on('connection/reset', () => { mcp.reset() })
  ctx.effect(() => {
    let previous = marketSessionOf(sessions.list.getSnapshot())
    return sessions.list.subscribe(() => {
      const next = marketSessionOf(sessions.list.getSnapshot())
      if (next.id === previous.id && next.preset === previous.preset && next.host === previous.host) return
      previous = next
      mcp.invalidate()
    })
  }, 'dsh-market-pro: session MCP tools')
  ctx.effect(() => ctx.remote.$on('plugin-manager/changed', () => { mcp.invalidate() }), 'dsh-market-pro: mcp plugin changes')
  // Forwarded Host events: an edit made elsewhere (another window, the
  // settings file, a credential rotation) reaches the open page.
  ctx.effect(() => ctx.remote.$on('settings/document-updated', () => {
    mcp.settingsChanged()
    void loadSettings()
    refreshSkills()
  }), 'dsh-market-pro: mcp settings changes')
  ctx.effect(() => ctx.remote.$on('credentials/reference-updated', () => { mcp.credentialsChanged() }), 'dsh-market-pro: mcp credential changes')

  const resolveNpmFallback = async (
    request: ResolveNpmFallbackRequest,
    signal?: AbortSignal,
  ): Promise<VerifiedNpmFallbackResult> => {
    const remote = market
    if (remote === undefined || typeof remote.resolveNpmFallback !== 'function') {
      return { status: 'none', reason: 'network' }
    }
    const result = await remote.resolveNpmFallback(request, signal)
    return result.ok ? result.value : { status: 'none', reason: 'network' }
  }

  const globalSkills = skillsFor()
  const injectMarket = (): MarketSectionInjected => ({
    hooks: { scope },
    updateSettings,
    retrySettings: loadSettings,
    directInstaller,
    resolveNpmFallback,
    officialBundles,
    officialConnectors,
    connectorAccounts,
    pluginUpdater,
    pluginDowngrader,
    batchUninstaller,
    skillInstaller,
    favorites,
    notifications,
    subscribeTaskFocus,
    loadCatalog,
    peekCatalog,
    getPluginReleaseNotes,
    ...globalSkills,
    installFeaturedSkill,
    deleteInstalledSkill,
    canOpenFolder,
    openFolder,
    install,
    installIntoNewWorkspace,
    chooseWorkspace,
    directoryBrowser,
    workspaceReadiness,
    listInstalled,
    subscribeInstalledChanges,
    setInstalledEnabled,
    uninstallInstalled,
    getShareNickname: () => {
      // Reuse the account UI's existing snapshot so the dialog needs no account request.
      const account = ctx.get('accountUi') as {
        getSnapshot(): {
          view?: { status: string }
          details?: { profile?: { status: 'ready'; value: { name: string | null } } | { status: 'failed' } }
        }
      } | undefined
      const snapshot = account?.getSnapshot()
      const profile = snapshot?.details?.profile
      return snapshot?.view?.status === 'credential-stored' && profile?.status === 'ready'
        ? profile.value.name ?? undefined
        : undefined
    },
    reportShareCard: (event) => {
      sendTelemetry({
        kind: 'share_card',
        action: event.action,
        theme: event.theme,
        ...(event.mode !== undefined ? { mode: event.mode } : {}),
        ...(event.result !== undefined ? { result: event.result } : {}),
      })
    },
    reportEcosystemClick: (event) => {
      sendTelemetry({
        kind: 'ecosystem_click',
        target: event.target,
        linkKind: event.linkKind,
      })
    },
    mcp,
  })

  registerMarketSidebar(ctx, injectMarket)
  registerMarketNavigation(ctx, injectMarket, (opener) => { openMainPanel = opener })
  registerMarketPluginTab(ctx, injectMarket)
  ctx.effect(() => ctx.slots.inject('conversation.view', () => ctx.slots.register({
    name: 'conversation.view',
    id: 'dsh-market-pro-skills',
    order: 30,
    locale: NS,
    label: () => t('tab.skills'),
    inject: (sessionId) => ({ ...skillsFor(sessionId), deleteInstalledSkill, canOpenFolder, openFolder }),
  }, ProjectSkillsView)), 'dsh-market-pro: conversation skills tab')

}
