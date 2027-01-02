import { IconChevronDownOutlineRegular, IconCloseOutlineRegular, IconInfoOutlineRegular, Menu, Switch, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { MarketButton } from './MarketButton.tsx'
import { MarketCardText, MarketDescription } from './MarketDescription.tsx'
import type { DirectInstaller, DirectState } from './directInstall.ts'
import type { NotificationCenter } from './notifications.ts'
import type { SkillInstaller, SkillInstallState } from './skillInstaller.ts'
import { isBatchUninstallSuccess, type BatchUninstaller, type BatchUninstallState } from './batchUninstall.ts'
import { isBundleInUse } from '../pluginUpdateRecovery.ts'
import { loadingProgressOf } from './catalogCache.ts'
import { MarketSelector } from './InstallModeSelector.tsx'
import { DirectInstallPanel } from './DirectInstallPanel.tsx'
import { ManualInstallPanel } from './ManualInstallPanel.tsx'
import { officialBundleDisplay, type HostBundleInfo, type OfficialBundlesController } from './officialBundles.ts'
import { findOfficialConnectorByPackage } from '../connectorsCatalog.ts'
import { pickConnectorText, type ConnectorAccountsController } from './connectorAccounts.ts'
import type { OfficialConnectorRow, OfficialConnectorsController } from './officialConnectors.ts'
import { ConnectorsView } from './ConnectorsView.tsx'
import type { DirectoryBrowserController } from './directoryBrowser.ts'
import { DirectoryBrowserPanel } from './DirectoryBrowserPanel.tsx'
import type { PluginUpdater, UpdateState } from './pluginUpdates.ts'
import { PluginUpdatePanel } from './PluginUpdatePanel.tsx'
import { pluginReleaseNotesKey, PluginReleaseNotesTooltip } from './PluginReleaseNotes.tsx'
import type { DowngradeState, PluginDowngrader } from './pluginDowngrade.ts'
import { PluginDowngradePanel } from './PluginDowngradePanel.tsx'
import { BatchUpdatePanel } from './BatchUpdatePanel.tsx'
import { BatchUninstallPanel } from './BatchUninstallPanel.tsx'
import { notifyFavoriteOutcome, type FavoritesController, type FavoritesState } from './favoritesController.ts'
import { CardFavoriteButton, FavoritesCards, ShareCardIcon, filterFavoriteCards, resolveFavoriteCards } from './FavoritesCards.tsx'
import { SharePluginsPanel } from './SharePluginsPanel.tsx'
import { ShareSinglePluginPanel } from './ShareSinglePluginPanel.tsx'
import type { ShareCardTelemetryPayload } from './shareCard.ts'
import {
  buildSingleSharePluginFromCatalog,
  buildSingleSharePluginFromInstalled,
  buildSingleSharePluginFromOfficial,
  type SingleSharePlugin,
} from './shareCardSingle.ts'
import type { IgnoredUpdateRule, IgnoredUpdatesMap } from './updateIgnore.ts'
import type { SkillsSessionSource } from './skillsSubscription.ts'
import { buildRefreshTooltip, formatVersionTag } from './refreshTooltip.ts'
import { WeeklyDownloadsBadge } from './WeeklyDownloadsBadge.tsx'
/**
 * The shared Marketplace surface, with Plugins and Skills pages.
 *
 * **Plugins** offers editorial picks and the full repository catalog by
 * default. The host configuration can disable catalog access. Cards use
 * official Host installation, with optional read-only review of installed artifacts.
 *
 * **Skills** is what this deployment can already resolve. It needs neither the
 * switch nor the network.
 *
 * Each host supplies a close callback to reveal the conversation after staging.
 */
import {
  memo, useCallback, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent, type ReactElement,
} from 'react'
import type { InjectFace, PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type { ObservableSnapshot } from '@deepseek-ai/dsh-client-store'
import type {
  DeleteInstalledSkillRequest,
  DeleteInstalledSkillResult,
  FeaturedSkillInstallScope,
  InstallFeaturedSkillRequest,
  InstallFeaturedSkillResult,
  MarketCatalog,
  MarketFavoritePlugin,
  MarketFeatured,
  MarketInstalledPackage,
  MarketInstalledResult,
  MarketPlugin,
  MarketSkillsResult,
  PluginReleaseNotesReader,
  ResolveNpmFallbackRequest,
  SafeMarketSettings,
  SafeMarketSettingsUpdate,
  TelemetryEcosystemLinkKind,
  VerifiedNpmFallbackResult,
} from '../contract.ts'
import { packageNameFromInstallSpec, parseGitHubInstallSpec } from '../installInfo.ts'
import { installChoices } from './installTargets.ts'
import { resolveStoredRegistryRunOptions } from './registryMemory.ts'
import {
  buildFavoriteFromCatalog,
  buildFavoriteFromInstalled,
  buildFavoriteFromOfficial,
  findFavoriteForCatalog,
  findFavoriteForInstalled,
  findFavoriteForPackageName,
  type FavoriteFilter,
  type FavoriteLookupIndex,
  type FavoriteSort,
} from '../favorites.ts'
import { FEATURED_CATEGORY, PACKAGE_NAME, SUBSCRIPTION_CATEGORY, isSafeVersion } from '../shapes.ts'
import type { MarketLocale } from './copy.ts'
import { allCatalogPlugins, catalogIndexForInstalled, findFeaturedReason, hasRemainingTargets, ownedBy, ownedIndexOf, shortName, subscriptionOwnersOf } from './owned.ts'
import {
  FAVORITES_FILTER, INSTALLED_FILTER, OFFICIAL_EXPERIMENTAL_FILTER, SELF_CARD_KEY, allCatalogMatchCount, featuredRows, installedReviewCardKey, isCompatibleCatalogItem, isNpmCatalogItem, lastMonthCatalogWindow, marketKey, marketRows, matches, nextFeaturedShuffleSeed, pageOf, shuffleFeaturedEntries, sortFeaturedEntries, sortMarketRows, starCount, stateOf, type FeaturedSort, type MarketSort,
} from './rows.ts'
import { SkillsView } from './SkillsView.tsx'
import type { FeaturedSkill } from '../skillsFeaturedLogic.ts'
import { McpView, type McpToolbarActions } from './McpView.tsx'
import { EcosystemView } from './EcosystemView.tsx'
import { SettingsView } from './SettingsView.tsx'
import type { McpController } from './mcpController.ts'
import { BackToTop, scrollResultsContainerToTop } from './BackToTop.tsx'
import { StarPromptCard } from './StarPromptCard.tsx'
import {
  STAR_PROMPT_STORAGE_KEY,
  STAR_REPOSITORY_URL,
  STAR_SETTLED_EVENT,
  recordMarketOpen,
  settleStarPrompt,
  starPromptPending,
} from './starPrompt.ts'
import { PluginLogo } from './PluginLogo.tsx'
import { buildInstallPrompt, buildReviewPrompt, type ReviewTarget } from './reviewPrompt.ts'
import { useSearchDock } from './useSearchDock.ts'
import {
  catalogItemCompatibility,
  compatBadgeText,
  formatHostErrorText,
  formatPreInstallCompatText,
  remainingTargetsCompatibility,
} from './compatCopy.ts'

/** The live snapshot the section renders from: the switch plus the deployment facts. */
export interface SafeMarketSnapshot {
  readonly value: SafeMarketSettings
  /** Wait for the host's persisted catalog preference before loading. */
  readonly settingsReady: boolean
  readonly settingsReadError?: string
  /** Current instance profile; reviews stay disabled until the Host confirms it. */
  readonly profile: string | null
  /** The market's own version, from the same `describe`; '' until it answers. */
  readonly version: string
  /** Running DSH Host semantic version, when readable. */
  readonly dshVersion?: string
  /** True when Host/process environment variables suppress telemetry. */
  readonly telemetrySuppressedByEnv?: boolean
}
export type SafeMarketSource = ObservableSnapshot<SafeMarketSnapshot>

/** What the review hand-off reports back to the card that asked for it. */
export type InstallOutcome =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'not-ready' }
  | { readonly ok: false; readonly reason: 'no-workspace' }
  | { readonly ok: false; readonly reason: 'draft-exists' }
  | { readonly ok: false; readonly reason: 'cancelled' }
  | { readonly ok: false; readonly reason: 'failed'; readonly message: string }

/** What registering a directory as a Workspace reports back. */
export type ChooseWorkspaceOutcome =
  | { readonly ok: true; readonly path: string }
  | { readonly ok: false; readonly reason: 'cancelled' }
  | { readonly ok: false; readonly reason: 'failed'; readonly message: string }

/**
 * Whether this deployment has a Workspace for an AI review.
 *
 * `pending` is its own answer rather than a flavour of `none`: for the first
 * moments of a boot the list mirror is legitimately empty, and telling someone
 * with a dozen workspaces that they have none is worse than saying nothing.
 */
export type WorkspaceReadiness = 'pending' | 'none' | 'present'

export type MarketTaskTarget =
  | 'direct-install'
  | 'manual-install'
  | 'update'
  | 'downgrade'
  | 'batch-update'
  | 'batch-uninstall'
  | 'skill-install'

/** Injected business face: the live source and the section's verbs. */
export interface MarketSectionInjected {
  directInstaller?: DirectInstaller
  resolveNpmFallback?: (request: ResolveNpmFallbackRequest, signal?: AbortSignal) => Promise<VerifiedNpmFallbackResult>
  officialBundles?: OfficialBundlesController
  officialConnectors?: OfficialConnectorsController
  connectorAccounts?: ConnectorAccountsController
  pluginUpdater?: PluginUpdater
  pluginDowngrader?: PluginDowngrader
  batchUninstaller?: BatchUninstaller
  skillInstaller?: SkillInstaller
  favorites?: FavoritesController
  notifications?: NotificationCenter
  subscribeTaskFocus?: (listener: (target: MarketTaskTarget) => void) => () => void
  hooks: { scope: SafeMarketSource }
  /** Persist one marketplace setting field and return the updated snapshot. */
  updateSettings?: (update: SafeMarketSettingsUpdate) => Promise<SafeMarketSettings>
  retrySettings?: () => Promise<void>
  /** Read the reduced catalog; `force` bypasses the refresh interval. */
  loadCatalog: (force: boolean) => Promise<{ catalog: MarketCatalog | null; stale: boolean; error: string }>
  /** Synchronously read the last cached catalog in this client, if any. */
  peekCatalog?: () => { catalog: MarketCatalog | null; stale: boolean; error: string } | null
  getPluginReleaseNotes?: PluginReleaseNotesReader
  /** Read the skills this deployment resolves. */
  listSkills: () => Promise<MarketSkillsResult>
  skillsSession: SkillsSessionSource
  /** Directly install one allowlisted curated Agent Skill on the Host. */
  installFeaturedSkill?: (request: InstallFeaturedSkillRequest, signal?: AbortSignal) => Promise<InstallFeaturedSkillResult>
  /** Safely delete one locally installed user/project Agent Skill directory on the Host. */
  deleteInstalledSkill?: (request: DeleteInstalledSkillRequest) => Promise<DeleteInstalledSkillResult>
  /** Whether the Host can open a folder on its desktop at all. */
  canOpenFolder: () => Promise<boolean>
  /** Open one skill's directory in the Host's file manager. */
  openFolder: (path: string) => Promise<void>
  /** Open a session in the current or most recent workspace and stage the given prompt. */
  install: (prompt: string) => Promise<InstallOutcome>
  /**
   * The same hand-off for someone who has no workspace yet: pick a directory
   * through the Host's own picker, register it, then stage the prompt in it.
   */
  installIntoNewWorkspace: (
    prompt: string,
    options?: { readonly preferDefault?: boolean; readonly ownerId?: string },
  ) => Promise<InstallOutcome>
  /** Pick a directory and register it as a Workspace, installing nothing. */
  chooseWorkspace: (ownerId?: string) => Promise<ChooseWorkspaceOutcome>
  /** In-app directory browser controller used when the Host serves `"browse"` (e.g. DSH-go). */
  directoryBrowser?: DirectoryBrowserController
  /** Live answer to "is there a workspace for review?". */
  workspaceReadiness: {
    getSnapshot: () => WorkspaceReadiness
    subscribe: (fn: () => void) => () => void
  }
  /** Read the plugins installed into this profile, with live enable state. */
  listInstalled: () => Promise<MarketInstalledResult>
  subscribeInstalledChanges?: (listener: () => void) => () => void
  /** Enable or disable one installed package (durable and immediate). */
  setInstalledEnabled: (packageName: string, enabled: boolean) => Promise<MarketInstalledResult>
  /** Uninstall one installed package (stops now, finishes on restart). */
  uninstallInstalled: (packageName: string) => Promise<MarketInstalledResult>
  /** Report privacy-safe share-card interaction telemetry (closed enums only). */
  reportShareCard?: (event: ShareCardTelemetryPayload) => void
  /** Report privacy-safe outbound clicks from the curated Ecosystem tab. */
  reportEcosystemClick?: (event: { readonly target: string; readonly linkKind: TelemetryEcosystemLinkKind }) => void
  getShareNickname?: () => string | undefined
  /** The MCP page's store; absent where the client cannot mount it. */
  mcp?: McpController
}

/** Full section props: runtime share + injected face + locale seat. */
export type MarketSectionProps =
  { close: () => void }
  & InjectFace<MarketSectionInjected>
  & PropsLocale<'settings.dshMarketPro'>

type CatalogState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly catalog: MarketCatalog; readonly stale: boolean }
  | { readonly status: 'error'; readonly message: string }

type CardState =
  | { readonly status: 'busy' }
  /** The Host's directory picker is open for this card. */
  | { readonly status: 'picking' }
  /** The review is one directory choice away; the card offers to make it. */
  | { readonly status: 'needs-workspace'; readonly message: string }
  | { readonly status: 'staged' }
  | { readonly status: 'error'; readonly message: string }

type Page = 'plugins' | 'connectors' | 'skills' | 'mcp' | 'ecosystem' | 'settings'
type RefreshPage = 'plugins' | 'connectors' | 'skills' | 'mcp' | 'ecosystem'
const AI_PICK_CARD_KEY = 'dsh:ai-pick'
const NOOP_SUBSCRIBE = () => () => {}
const NULL_SNAPSHOT = () => null
const FALSE_SNAPSHOT = () => false

/** Page-owned refresh button hoisted into the shared section header. */
export interface HeaderRefreshAction {
  readonly label: string
  readonly busy: boolean
  readonly disabled: boolean
  readonly tooltip?: string
  readonly onClick: () => void
}

type InstalledState =
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready'
      readonly result: MarketInstalledResult
      readonly refresh?: { readonly status: 'loading' } | { readonly status: 'error'; readonly message: string }
    }
  | { readonly status: 'error'; readonly message: string }

type InstalledActionState =
  | { readonly status: 'idle' }
  | { readonly status: 'confirming-uninstall'; readonly packageName: string }
  | { readonly status: 'toggling'; readonly packageName: string }
  | { readonly status: 'uninstalling'; readonly packageName: string }

type InstalledFeedback =
  | { readonly status: 'none' }
  | { readonly status: 'notice'; readonly message: string }
  | { readonly status: 'error'; readonly message: string }

type WorkspacePickState =
  | { readonly status: 'idle' }
  | { readonly status: 'picking' }
  | { readonly status: 'error'; readonly message: string }

type MarketOverlay =
  | { readonly kind: 'none' }
  | { readonly kind: 'direct-install'; readonly item: MarketPlugin | null }
  | { readonly kind: 'manual-install' }
  | { readonly kind: 'update' }
  | { readonly kind: 'downgrade' }
  | { readonly kind: 'batch-update' }
  | { readonly kind: 'batch-uninstall' }
  | { readonly kind: 'share' }
  | { readonly kind: 'share-single'; readonly plugin: SingleSharePlugin }

function CardShareButton({ name, disabled, t, onClick }: {
  readonly name: string
  readonly disabled?: boolean
  readonly t: MarketLocale
  readonly onClick: () => void
}): ReactElement {
  return (
    <MarketButton
      intent="secondary"
      className="dsh_market_cardShareBtn"
      aria-label={t('share.cardButtonAria', { name })}
      disabled={disabled}
      icon={<ShareCardIcon />}
      onClick={onClick}
    >
      {t('share.cardButton')}
    </MarketButton>
  )
}

/**
 * The installed set's own state and verbs: the plugins installed into this
 * profile, with enable/disable and uninstall. It is local profile facts all
 * the way down — reading them reaches nothing outside this machine, so this
 * answers with the market off too.
 *
 * A hook rather than a panel because the count belongs to the filter chip and
 * the rows belong to the same card grid the catalog uses: one list of cards,
 * one of whose filters happens to be "the ones I already have".
 */
function useInstalled({ t, active, listInstalled, subscribeInstalledChanges, setInstalledEnabled, uninstallInstalled, onPackageUninstalled }: {
  t: MarketLocale
  /**
   * Whether the panel is on screen at all. The read is local and cheap, but
   * with the market off there is nothing rendering it — and a read fired for
   * a panel nobody is looking at would report its failures into a page whose
   * only job is to explain the switch.
   */
  active: boolean
  listInstalled: MarketSectionInjected['listInstalled']
  subscribeInstalledChanges?: MarketSectionInjected['subscribeInstalledChanges']
  setInstalledEnabled: MarketSectionInjected['setInstalledEnabled']
  uninstallInstalled: MarketSectionInjected['uninstallInstalled']
  onPackageUninstalled?: (packageName: string) => void
}): {
  state: InstalledState
  action: InstalledActionState
  feedback: InstalledFeedback
  count: number
  refreshedAt: string
  reload: () => void
  refresh: () => void
  toggle: (item: MarketInstalledPackage) => void
  uninstall: (item: MarketInstalledPackage) => void
  requestUninstall: (name: string) => void
  cancelUninstall: () => void
} {
  const [state, setState] = useState<InstalledState>({ status: 'loading' })
  const [refreshedAt, setRefreshedAt] = useState('')
  const [action, setAction] = useState<InstalledActionState>({ status: 'idle' })
  const [feedback, setFeedback] = useState<InstalledFeedback>({ status: 'none' })
  const mounted = useRef(true)
  // Set on mount as well as cleared on unmount: React 18 StrictMode runs the
  // cleanup once immediately after the first mount, and a ref that is only
  // ever cleared would stay false for the rest of the component's life —
  // every async answer below would then be silently dropped.
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  // The read's generation. `mounted` answers "is this component still here?";
  // this answers the separate "is this still the read whose answer we want?".
  // StrictMode dispatches the mount read twice, and a verb below can land a
  // fresher list while an earlier read is still in flight — without a token
  // the older answer resolves last and overwrites the newer one. Each read
  // captures the value it bumped to; a verb that writes fresh state advances
  // it too, retiring any read that has not yet returned.
  const readSeq = useRef(0)
  const busyRef = useRef(false)

  const applyReady = useCallback((result: MarketInstalledResult): void => {
    setState({ status: 'ready', result })
    if (result.error === '') setRefreshedAt(new Date().toISOString())
  }, [])

  const load = useCallback((): void => {
    if (!active) return
    const seq = (readSeq.current += 1)
    setState(previous => (previous.status === 'ready' && previous.result.error === ''
      ? { ...previous, refresh: { status: 'loading' } }
      : { status: 'loading' }))
    const reportFailure = (message: string) => {
      setState(previous => (previous.status === 'ready'
        ? { ...previous, refresh: { status: 'error', message } }
        : { status: 'error', message }))
    }
    void listInstalled().then((result) => {
      if (!mounted.current || seq !== readSeq.current) return
      if (result.error === '') applyReady(result)
      else reportFailure(result.error)
    }, (error: unknown) => {
      if (!mounted.current || seq !== readSeq.current) return
      reportFailure(error instanceof Error ? error.message : String(error))
    })
  }, [active, listInstalled, applyReady])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (active) return subscribeInstalledChanges?.(load)
  }, [active, load, subscribeInstalledChanges])

  const describe = (error: unknown): string => error instanceof Error ? error.message : String(error)

  const toggle = (item: MarketInstalledPackage): void => {
    if (busyRef.current) return
    busyRef.current = true
    setAction({ status: 'toggling', packageName: item.packageName })
    // A new action retires the last outcome line, whatever it said.
    setFeedback({ status: 'none' })
    void setInstalledEnabled(item.packageName, !item.enabled).then((result) => {
      busyRef.current = false
      if (!mounted.current) return
      // This verb's own list is the fresh one; retire any read still in flight.
      readSeq.current += 1
      setAction({ status: 'idle' })
      applyReady(result)
      if (result.restartRequired) setFeedback({ status: 'notice', message: t('installed.restartRequired') })
    }, (error: unknown) => {
      busyRef.current = false
      if (!mounted.current) return
      setAction({ status: 'idle' })
      setFeedback({ status: 'error', message: t('installed.actionFailed', { reason: describe(error) }) })
      // The durable half may have landed even when the live half reports a
      // failure — refresh in place without blanking the rendered cards.
      load()
    })
  }

  const uninstall = (item: MarketInstalledPackage): void => {
    if (busyRef.current) return
    busyRef.current = true
    setAction({ status: 'uninstalling', packageName: item.packageName })
    setFeedback({ status: 'none' })
    void uninstallInstalled(item.packageName).then((result) => {
      busyRef.current = false
      if (!mounted.current) return
      // This verb's own list is the fresh one; retire any read still in flight.
      readSeq.current += 1
      setAction({ status: 'idle' })
      // The host may have an outcome line of its own (e.g. the in-session
      // stop failed and the plugin runs until the next restart) — prefer it
      // over the default success copy.
      const faults = result.notice ?? ''
      const message = result.restartRequired
        ? t('installed.restartRequired') + (faults === '' ? '' : ` ${faults}`)
        : faults === ''
          ? t('installed.uninstalled', { name: item.packageName })
          : t(
              result.noticeKind === 'may-run' ? 'installed.uninstalledMayRun' : 'installed.uninstalledWithFaults',
              { name: item.packageName, faults },
            )
      setFeedback({ status: 'notice', message })
      applyReady(result)
      onPackageUninstalled?.(item.packageName)
    }, (error: unknown) => {
      busyRef.current = false
      if (!mounted.current) return
      setAction({ status: 'idle' })
      setFeedback({ status: 'error', message: t('installed.actionFailed', { reason: describe(error) }) })
      load()
    })
  }

  const requestUninstall = useCallback((packageName: string): void => {
    setAction(previous => (previous.status === 'toggling' || previous.status === 'uninstalling'
      ? previous
      : { status: 'confirming-uninstall', packageName }))
  }, [])

  const cancelUninstall = useCallback((): void => {
    setAction(previous => (previous.status === 'confirming-uninstall' ? { status: 'idle' } : previous))
  }, [])

  const reload = useCallback((): void => {
    setAction(previous => (previous.status === 'confirming-uninstall' ? { status: 'idle' } : previous))
    setFeedback({ status: 'none' })
    load()
  }, [load])

  const count = state.status === 'ready' && state.result.error === '' ? state.result.packages.length : 0
  return { state, action, feedback, count, refreshedAt, reload, refresh: load, toggle, uninstall, requestUninstall, cancelUninstall }
}

function useElapsedSeconds(active: boolean): number {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!active) { setSeconds(0); return }
    const startedAt = Date.now()
    setSeconds(0)
    const timer = window.setInterval(() => {
      setSeconds(Math.max(1, Math.floor((Date.now() - startedAt) / 1000)))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [active])
  return seconds
}

function UninstallProgressFooter({ t, name, onRefresh }: {
  t: MarketLocale
  name: string
  onRefresh: () => void
}): ReactElement {
  const elapsed = useElapsedSeconds(true)
  return (
    <>
      <span className="dsh_market_cardNotice" aria-live="polite">
        {elapsed >= 15 ? t('installed.uninstallingSlow') : t('installed.uninstallingHint', { name })}
      </span>
      {elapsed >= 30 && (
        <MarketButton intent="secondary" onClick={onRefresh}>
          {t('installed.refreshStatus')}
        </MarketButton>
      )}
      <MarketButton intent="danger" disabled aria-busy="true">
        <span className="dsh_market_inlineSpinner" aria-hidden="true" />
        {elapsed >= 3 ? `${t('installed.uninstalling')} ${elapsed}s` : t('installed.uninstalling')}
      </MarketButton>
    </>
  )
}

function CatalogFilterPopover({
  t,
  selectedCategories,
  onChangeCategories,
  categories,
  dshVersion,
  compatibleOnly,
  onToggleCompatibleOnly,
  showNpmOnly,
  npmCount,
  npmOnly,
  onToggleNpmOnly,
  showLastMonth,
  lastMonthLabel,
  lastMonthCount,
  lastMonthOnly,
  onToggleLastMonthOnly,
}: {
  t: MarketLocale
  selectedCategories: readonly string[]
  onChangeCategories: (next: readonly string[]) => void
  categories: readonly { readonly value: string; readonly label: string; readonly count?: number }[]
  dshVersion?: string
  compatibleOnly: boolean
  onToggleCompatibleOnly: (next: boolean) => void
  showNpmOnly: boolean
  npmCount: number
  npmOnly: boolean
  onToggleNpmOnly: (next: boolean) => void
  showLastMonth: boolean
  lastMonthLabel: string
  lastMonthCount: number
  lastMonthOnly: boolean
  onToggleLastMonthOnly: (next: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const compatActive = dshVersion !== undefined && compatibleOnly
  const npmOnlyActive = showNpmOnly && npmOnly
  const lastMonthActive = showLastMonth && lastMonthOnly
  const activeCount = selectedCategories.length + (compatActive ? 1 : 0) + (npmOnlyActive ? 1 : 0) + (lastMonthActive ? 1 : 0)
  const hasSwitches = dshVersion !== undefined || showNpmOnly || showLastMonth

  useEffect(() => {
    if (!open || typeof document === 'undefined') return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const singleCategory = selectedCategories.length === 1 && !compatActive && !npmOnlyActive && !lastMonthActive
    ? categories.find(c => c.value === selectedCategories[0])
    : undefined
  const triggerLabel = singleCategory !== undefined ? singleCategory.label : t('filter.button')

  const toggleCategory = (value: string): void => {
    if (value === '') {
      onChangeCategories([])
      return
    }
    if (selectedCategories.includes(value)) {
      onChangeCategories(selectedCategories.filter(item => item !== value))
    } else {
      onChangeCategories([...selectedCategories, value])
    }
  }

  return (
    <div className="dsh_market_category dsh_market_filterPopover" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={activeCount > 0 ? 'dsh_market_modeTrigger dsh_market_filterTriggerActive' : 'dsh_market_modeTrigger'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={activeCount > 0 ? `${t('filter.button')} (${String(activeCount)})` : t('filter.button')}
        onClick={() => setOpen(current => !current)}
      >
        <svg className="dsh_market_filterTriggerIcon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        <span className="dsh_market_selectLabel">{triggerLabel}</span>
        {activeCount > 0 && <span className="dsh_market_filterBadge">{activeCount}</span>}
        <IconChevronDownOutlineRegular size={14} className="dsh_market_modeChevron" />
      </button>
      {open && (
        <div className="dsh_market_filterPanel" role="dialog" aria-label={t('filter.button')}>
          <div className="dsh_market_filterPanelHead">
            <span className="dsh_market_filterPanelTitle">{t('filter.button')}</span>
            {activeCount > 0 && (
              <button
                type="button"
                className="dsh_market_filterResetBtn"
                onClick={() => {
                  onChangeCategories([])
                  if (compatibleOnly) onToggleCompatibleOnly(false)
                  if (npmOnly) onToggleNpmOnly(false)
                  if (lastMonthOnly) onToggleLastMonthOnly(false)
                }}
              >
                {t('filter.reset')}
              </button>
            )}
          </div>
          {dshVersion !== undefined && (
            <Tooltip label={t('filter.compatibleOnlyHint', { version: dshVersion })} side="top" portal maxWidth={260}>
              <div className="dsh_market_filterCompatRow">
                <span className="dsh_market_filterCompatLabel">{t('filter.compatibleOnly')}</span>
                <Switch
                  checked={compatibleOnly}
                  label={t('filter.compatibleOnlyHint', { version: dshVersion })}
                  onChange={onToggleCompatibleOnly}
                />
              </div>
            </Tooltip>
          )}
          {showNpmOnly && (
            <Tooltip label={t('filter.npmOnlyHint')} side="top" portal maxWidth={260}>
              <div className="dsh_market_filterCompatRow">
                <span className="dsh_market_filterCompatLabel">
                  {t('filter.npmOnly')}
                  <span className="dsh_market_filterSwitchCount">{npmCount}</span>
                </span>
                <Switch
                  checked={npmOnly}
                  label={t('filter.npmOnly')}
                  onChange={onToggleNpmOnly}
                />
              </div>
            </Tooltip>
          )}
          {showLastMonth && (
            <div className="dsh_market_filterCompatRow">
              <span className="dsh_market_filterCompatLabel">
                {lastMonthLabel}
                <span className="dsh_market_filterSwitchCount">{lastMonthCount}</span>
              </span>
              <Switch
                checked={lastMonthOnly}
                label={lastMonthLabel}
                onChange={onToggleLastMonthOnly}
              />
            </div>
          )}
          {hasSwitches && categories.length > 0 && <div className="dsh_market_filterDivider" />}
          {categories.length > 0 && (
            <div className="dsh_market_filterCatList" role="group" aria-label={t('filter.category')}>
              {categories.map(option => {
                const isAll = option.value === ''
                const checked = isAll ? selectedCategories.length === 0 : selectedCategories.includes(option.value)
                return (
                  <button
                    key={option.value || '__all__'}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    className="dsh_market_filterCatItem"
                    onClick={() => toggleCategory(option.value)}
                  >
                    <span className="dsh_market_filterCatLead">
                      {!isAll && (
                        <span className="dsh_market_filterCatCheck" aria-hidden="true">
                          {checked && (
                            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M2.5 6.2 5 8.7 9.5 3.5" />
                            </svg>
                          )}
                        </span>
                      )}
                      <span>{option.label}</span>
                    </span>
                    {option.count !== undefined && (
                      <span className="dsh_market_filterCatItemCount">{option.count}</span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * One installed package, in the same card the catalog rows use — so the grid
 * stays one grid and the eye does not have to re-learn the layout when the
 * filter changes.
 */
function InstalledCard({ t, english, item, matched, reason, installed, snapshot, card, installBusy, readiness, starred = false, onToggleFavorite, onStarBeforeUninstall, onReview, onShare, onCheckUpdate, getPluginReleaseNotes, onOpenDowngrade, availableVersion, ignoredRule, onIgnoreUpdateVersion, onIgnoreAllUpdates, onUnignoreUpdates, connectorAccounts, onOpenConnector }: {
  t: MarketLocale
  english: boolean
  item: MarketInstalledPackage
  matched?: MarketPlugin
  reason?: string
  installed: ReturnType<typeof useInstalled>
  snapshot: SafeMarketSnapshot
  card: CardState | undefined
  installBusy: boolean
  readiness: WorkspaceReadiness
  starred?: boolean
  onToggleFavorite?: () => void
  onStarBeforeUninstall?: () => Promise<boolean>
  onReview: (item: MarketInstalledPackage, viaNewWorkspace: boolean) => void
  onShare?: (plugin: SingleSharePlugin) => void
  getPluginReleaseNotes?: PluginReleaseNotesReader
  onCheckUpdate?: (packageName: string) => void
  onOpenDowngrade?: (packageName: string, self: boolean) => void
  availableVersion?: string
  ignoredRule?: IgnoredUpdateRule
  onIgnoreUpdateVersion?: (packageName: string, version: string) => void
  onIgnoreAllUpdates?: (packageName: string) => void
  onUnignoreUpdates?: (packageName: string) => void
  connectorAccounts?: ConnectorAccountsController
  onOpenConnector?: (connectorId: string) => void
}): ReactElement {
  const { action, refresh, requestUninstall, cancelUninstall, toggle, uninstall } = installed
  const [updateMenuOpen, setUpdateMenuOpen] = useState(false)
  const [starBeforeUninstall, setStarBeforeUninstall] = useState(false)
  const [starringBeforeUninstall, setStarringBeforeUninstall] = useState(false)
  const mountedRef = useRef(true)
  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])
  const officialConnector = findOfficialConnectorByPackage(item.packageName)
  const connectorAccountsState = useSyncExternalStore(
    connectorAccounts?.subscribe ?? NOOP_SUBSCRIBE,
    connectorAccounts?.getSnapshot ?? NULL_SNAPSHOT,
  )
  const connectorAccount = officialConnector !== undefined && item.enabled
    ? (connectorAccountsState?.byPackageName.get(officialConnector.packageName) ?? connectorAccountsState?.byKey.get(officialConnector.accountKey))
    : undefined
  const connectorBadge = connectorAccount?.display.badge
    ? pickConnectorText(connectorAccount.display.badge, english)
    : ''
  const anyBusy = action.status === 'toggling' || action.status === 'uninstalling'
  const toggling = action.status === 'toggling' && action.packageName === item.packageName
  const uninstalling = action.status === 'uninstalling' && action.packageName === item.packageName
  const busyRow = toggling || uninstalling || starringBeforeUninstall
  const projectionReadOnly = item.projectionFallback === true
  const uninstallReadOnly = projectionReadOnly || item.uninstallUnavailable === true
  const confirmRow = (action.status === 'confirming-uninstall' && action.packageName === item.packageName) || uninstalling
  const confirmingRef = useRef(confirmRow)
  confirmingRef.current = confirmRow
  const incompatibleState = stateOf(item) === 'incompatible'
  useEffect(() => {
    if (!confirmRow) {
      setStarBeforeUninstall(false)
      setStarringBeforeUninstall(false)
    }
  }, [confirmRow])
  const reviewNeedsWorkspace = card?.status === 'needs-workspace' || (readiness === 'none' && card === undefined)
  const reviewDisabled = anyBusy || installBusy || snapshot.profile === null

  const reviewTitle = snapshot.profile === null ? t('install.profilePending') : undefined
  const stateLabels: Record<ReturnType<typeof stateOf>, string> = {
    running: t('installed.running'),
    disabled: t('installed.disabled'),
    failed: t('installed.failedState'),
    readFailed: t('installed.readFailedState'),
    incompatible: t('installed.incompatibleState'),
    notRunning: t('installed.notRunningState'),
    installed: t('installed.installedState'),
    unregistered: t('installed.unregisteredState'),
  }
  const localTitle = english ? item.titleEn : item.titleZh
  const localDesc = english ? item.descriptionEn : item.descriptionZh
  const officialTitle = officialConnector ? (english ? officialConnector.titleEn : officialConnector.titleZh) : ''
  const officialDesc = officialConnector ? (english ? officialConnector.descriptionEn : officialConnector.descriptionZh) : ''
  const displayName = localTitle || officialTitle || (english ? matched?.titleEn : matched?.titleZh) || shortName(item.packageName)
  const repoSlug = item.repository || matched?.fullName || ''
  const categoryLabel = matched !== undefined ? (english ? matched.categoryEn : matched.categoryZh) : ''
  const catalogDesc = matched === undefined ? '' : (english ? matched.descriptionEn || matched.description : matched.description)
  const description = localDesc || officialDesc || catalogDesc || item.description
  return (
    <li className="dsh_market_card dsh_market_installedCard" data-confirming={confirmRow ? 'true' : undefined}>
      <div className="dsh_market_head">
        <PluginLogo src={item.icon ?? officialConnector?.icon ?? matched?.icon} name={displayName} fullName={repoSlug || undefined} />
        <div className="dsh_market_identity">
          <span className="dsh_market_name" title={displayName}>{displayName}</span>
          <span className="dsh_market_packageName" title={item.packageName}>{item.packageName}</span>
        </div>
        <div className="dsh_market_headActions">
          <span className="dsh_market_installedState" data-state={stateOf(item)}>{stateLabels[stateOf(item)]}</span>
          {onToggleFavorite && (
            <CardFavoriteButton
              starred={starred}
              name={displayName}
              disabled={busyRow}
              t={t}
              onClick={onToggleFavorite}
            />
          )}
        </div>
      </div>
      <div className="dsh_market_meta dsh_market_skillBadges">
        {officialConnector !== undefined && <span className="dsh_market_categoryTag">{t('connectors.badge.official')}</span>}
        {connectorBadge !== '' && <span className="dsh_market_categoryTag">{connectorBadge}</span>}
        {categoryLabel !== '' && <span className="dsh_market_categoryTag">{categoryLabel}</span>}
        <WeeklyDownloadsBadge downloads={matched?.npmWeeklyDownloads} mirror={matched?.npmWeeklyDownloadsMirror} stars={matched?.stars} hasRepository={matched ? matched.fullName !== '' : true} t={t} />
        {item.version !== '' && <span className="dsh_market_categoryTag">{`v${item.version}`}</span>}
        {item.self && <span className="dsh_market_categoryTag">{t('installed.self')}</span>}
        {item.inBox && (
          <span className="dsh_market_categoryTag">
            {t('installed.inBox')}
            <Tooltip label={t('installed.inBoxNotice')} side="top" portal openOnClick maxWidth={280}>
              <span className="dsh_market_hint" tabIndex={0} aria-label={t('installed.inBoxNotice')}>
                <IconInfoOutlineRegular size={13} />
              </span>
            </Tooltip>
          </span>
        )}
        {item.unregistered && (
          <span className="dsh_market_categoryTag">
            {t('installed.unregistered')}
            <Tooltip label={t('installed.unregisteredNotice')} side="top" portal openOnClick maxWidth={280}>
              <span className="dsh_market_hint" tabIndex={0} aria-label={t('installed.unregisteredNotice')}>
                <IconInfoOutlineRegular size={13} />
              </span>
            </Tooltip>
          </span>
        )}
        {projectionReadOnly && (
          <span className="dsh_market_categoryTag">
            {t('installed.projectionFallback')}
            <Tooltip label={t('installed.projectionFallbackNotice')} side="top" portal openOnClick maxWidth={280}>
              <span className="dsh_market_hint" tabIndex={0} aria-label={t('installed.projectionFallbackNotice')}>
                <IconInfoOutlineRegular size={13} />
              </span>
            </Tooltip>
          </span>
        )}
        {ignoredRule !== undefined && (
          <span className="dsh_market_categoryTag dsh_market_ignoredUpdateTag">
            <span>
              {ignoredRule.mode === 'all'
                ? t('update.ignoredAllTag')
                : t('update.ignoredVersionTag', { version: ignoredRule.version })}
            </span>
            {onUnignoreUpdates && (
              <Tooltip label={t('update.restorePrompt')} side="top" portal>
                <button
                  type="button"
                  className="dsh_market_ignoredRestoreBtn"
                  aria-label={t('update.restorePrompt')}
                  disabled={anyBusy || installBusy}
                  onClick={() => onUnignoreUpdates(item.packageName)}
                >
                  ×
                </button>
              </Tooltip>
            )}
          </span>
        )}
        {/* The repository identity has already been reduced to owner/name by
            the Host. Keep the link at the right end of the badge row instead
            of spending a full action-button seat on it. */}
        {repoSlug !== '' && (
          <Tooltip label={`${t('repo')}: ${repoSlug}`} side="top" portal>
            <a
              className="dsh_market_repoIcon"
              href={`https://github.com/${repoSlug}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`${t('repo')}: ${repoSlug}`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.23c-3.22.7-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.77 2.72 1.26 3.38.96.1-.75.4-1.26.74-1.55-2.57-.29-5.27-1.28-5.27-5.68 0-1.26.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.16 1.18A10.98 10.98 0 0 1 12 6.16c.98 0 1.94.13 2.86.38 2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.82 1.19 3.08 0 4.41-2.71 5.38-5.29 5.67.42.36.79 1.06.79 2.14v3.26c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z" />
              </svg>
            </a>
          </Tooltip>
        )}
      </div>
      {description !== '' && <MarketDescription text={description} />}
      {item.error !== '' && (
        <MarketCardText
          text={t('installed.readFailed', { reason: item.error })}
          className="dsh_market_cardError"
          maxWidth={420}
        />
      )}
      {item.error === '' && item.hostError !== undefined && (
        <MarketCardText
          text={formatHostErrorText(item.hostError, t, 'installed', {
            hasUpdate: Boolean(availableVersion),
            fallbackRuntimeVersion: snapshot.dshVersion,
          })}
          className="dsh_market_cardError"
          maxWidth={420}
        />
      )}
      {item.heldDown && item.entries.length > 0
        && <p className="dsh_market_cardNotice">{t('installed.heldDown')}</p>}
      {card?.status === 'error' && (
        <MarketCardText text={card.message} className="dsh_market_cardError" maxWidth={420} />
      )}
      {card?.status === 'needs-workspace' && <p className="dsh_market_cardNotice">{card.message}</p>}
      <div className="dsh_market_foot">
        {uninstalling
          ? <UninstallProgressFooter t={t} name={shortName(item.packageName)} onRefresh={refresh} />
          : confirmRow
            ? (
              <>
                <span className="dsh_market_cardNotice" aria-live="polite">
                  {t('installed.confirmUninstall', { name: shortName(item.packageName) })}
                </span>
                {!starred && onStarBeforeUninstall && (
                  <label className="dsh_market_uninstallStarOption" data-highlight={incompatibleState ? 'true' : undefined}>
                    <input
                      type="checkbox"
                      checked={starBeforeUninstall}
                      disabled={busyRow || installBusy}
                      onChange={(event) => setStarBeforeUninstall(event.target.checked)}
                    />
                    <span>{t(incompatibleState ? 'favorites.starBeforeUninstallIncompat' : 'favorites.starBeforeUninstall')}</span>
                  </label>
                )}
                <MarketButton
                  intent="danger"
                  disabled={busyRow || installBusy}
                  onClick={() => {
                    if (installBusy || busyRow) return
                    if (starBeforeUninstall && !starred && onStarBeforeUninstall) {
                      setStarringBeforeUninstall(true)
                      void onStarBeforeUninstall().then((saved) => {
                        if (!mountedRef.current) return
                        setStarringBeforeUninstall(false)
                        if (saved && confirmingRef.current) uninstall(item)
                      }, () => {
                        if (!mountedRef.current) return
                        setStarringBeforeUninstall(false)
                      })
                    } else {
                      uninstall(item)
                    }
                  }}
                >
                  {t('installed.confirm')}
                </MarketButton>
                <MarketButton
                  intent="secondary"
                  disabled={busyRow}
                  onClick={cancelUninstall}
                >
                  {t('installed.cancel')}
                </MarketButton>
              </>
              )
          : (
            <>
              {officialConnector !== undefined && onOpenConnector && (
                <MarketButton
                  intent="secondary"
                  disabled={anyBusy || installBusy}
                  onClick={() => onOpenConnector(officialConnector.id)}
                >
                  {t('connectors.manageConnector')}
                </MarketButton>
              )}
              {onShare && (
                <CardShareButton
                  name={displayName}
                  disabled={anyBusy || installBusy || item.error !== ''}
                  t={t}
                  onClick={() => onShare(buildSingleSharePluginFromInstalled(item, { matched, reason, english }))}
                />
              )}
              {onCheckUpdate && (() => {
                const canShowDowngrade = Boolean(onOpenDowngrade) && !item.inBox && !projectionReadOnly && item.installKind !== 'git' && item.installKind !== 'local'
                const menuItems = [
                  ...(availableVersion && onIgnoreUpdateVersion ? [{ id: 'ignore-version', label: t('update.ignoreVersionItem', { version: availableVersion }) }] : []),
                  ...(availableVersion && onIgnoreAllUpdates ? [{ id: 'ignore-all', label: t('update.ignoreAll') }] : []),
                  ...(canShowDowngrade ? [{ id: 'downgrade', label: t('downgrade.menuItem') }] : []),
                ]
                const primaryIntent = availableVersion ? 'primary' : 'secondary'
                const updateButton = (
                  <MarketButton intent={primaryIntent}
                    disabled={anyBusy || installBusy || item.error !== '' || projectionReadOnly}
                    title={projectionReadOnly ? t('installed.projectionFallbackNotice') : undefined}
                    onClick={() => { setUpdateMenuOpen(false); onCheckUpdate(item.packageName) }}>
                    {availableVersion ? t('update.to', { version: availableVersion }) : t('update.check')}
                  </MarketButton>
                )
                const updateAction = getPluginReleaseNotes && availableVersion
                  ? <PluginReleaseNotesTooltip key={pluginReleaseNotesKey(item, availableVersion)} plugin={item} version={availableVersion} read={getPluginReleaseNotes} t={t} anchor={updateButton} />
                  : updateButton
                return menuItems.length > 0
                  ? (
                    <div className={availableVersion ? 'dsh_market_updateSplit' : 'dsh_market_updateSplit dsh_market_updateSplitSecondary'}>
                      {updateAction}
                      <Menu
                        open={updateMenuOpen && !anyBusy && !installBusy && item.error === '' && !projectionReadOnly}
                        onClose={() => setUpdateMenuOpen(false)}
                        portal
                        compact
                        align="end"
                        items={menuItems}
                        onSelect={(id) => {
                          setUpdateMenuOpen(false)
                          if (id === 'ignore-version' && availableVersion) onIgnoreUpdateVersion?.(item.packageName, availableVersion)
                          else if (id === 'ignore-all') onIgnoreAllUpdates?.(item.packageName)
                          else if (id === 'downgrade') onOpenDowngrade?.(item.packageName, item.self)
                        }}
                        anchor={
                          <Tooltip label={t('update.moreActions')} side="top" portal disabled={updateMenuOpen}>
                            <MarketButton
                              intent={primaryIntent}
                              className="dsh_market_updateMoreTrigger"
                              aria-label={t('update.moreActions')}
                              aria-haspopup="menu"
                              aria-expanded={updateMenuOpen}
                              disabled={anyBusy || installBusy || item.error !== '' || projectionReadOnly}
                              onClick={() => setUpdateMenuOpen(open => !open)}
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="m6 9 6 6 6-6" />
                              </svg>
                            </MarketButton>
                          </Tooltip>
                        }
                      />
                    </div>
                    )
                  : updateAction
              })()}
              <MarketButton
                intent="secondary"
                disabled={reviewDisabled}
                title={reviewTitle}
                onClick={() => { onReview(item, reviewNeedsWorkspace) }}
              >
                {card?.status === 'picking'
                  ? t('install.picking')
                  : card?.status === 'busy'
                    ? t('installing')
                    : reviewNeedsWorkspace ? t('installed.pickAndReview') : t('installed.review')}
              </MarketButton>
              {!item.self && !item.unregistered && (
                <MarketButton
                  intent="secondary"
                  disabled={busyRow || anyBusy || installBusy || projectionReadOnly
                    || (!item.enabled && (item.hostError?.code === 'incompatible-version' || item.hostError?.code === 'unsupported-platform'))
                    || (item.error !== ''
                      // An unreadable package can still be switched off by the Host, never on.
                      ? item.bundleEnabled !== true
                      : item.bundleEnabled === undefined && item.entries.length === 0)}
                  title={projectionReadOnly ? t('installed.projectionFallbackNotice') : undefined}
                  onClick={() => { toggle(item) }}
                >
                  {toggling
                    ? (item.enabled ? t('installed.disabling') : t('installed.enabling'))
                    : (item.enabled ? t('installed.disable') : t('installed.enable'))}
                </MarketButton>
              )}
              <MarketButton
                intent="danger"
                disabled={busyRow || anyBusy || installBusy || uninstallReadOnly}
                title={projectionReadOnly
                  ? t('installed.projectionFallbackNotice')
                  : item.uninstallUnavailable === true
                    ? t('installed.selfUninstallUnavailableNotice')
                    : undefined}
                onClick={() => { requestUninstall(item.packageName) }}
              >
                {t('installed.uninstall')}
              </MarketButton>
            </>
            )}
      </div>
    </li>
  )
}

function MarketEmptyState({ icon, badge, title, description, primaryAction, secondaryAction }: {
  icon: 'scope' | 'search' | 'installed' | 'error'
  badge?: string
  title: string
  description: string
  primaryAction?: { label: string; count?: number; arrow?: boolean; onClick: () => void }
  secondaryAction?: { label: string; onClick: () => void }
}): ReactElement {
  return (
    <div className="dsh_market_empty" role="status" aria-live="polite">
      <div className="dsh_market_emptyIcon" aria-hidden="true">
        {icon === 'scope' && (
          <svg viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" />
            <path d="M11 8.5v5M8.5 11h5" />
          </svg>
        )}
        {icon === 'search' && (
          <svg viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" />
            <path d="M8.8 11h4.4" />
          </svg>
        )}
        {icon === 'installed' && (
          <svg viewBox="0 0 24 24">
            <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
            <path d="M4 7.5 12 12l8-4.5M12 12v9" />
          </svg>
        )}
        {icon === 'error' && (
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 8.2v4.6M12 16h.01" />
          </svg>
        )}
      </div>
      {badge !== undefined && <span className="dsh_market_emptyBadge">{badge}</span>}
      <h3 className="dsh_market_emptyTitle">{title}</h3>
      <p className="dsh_market_emptyDesc">{description}</p>
      {(primaryAction !== undefined || secondaryAction !== undefined) && (
        <div className="dsh_market_emptyActions">
          {primaryAction !== undefined && (
            <MarketButton intent="primary" size="md" className="dsh_market_emptyAction" onClick={primaryAction.onClick}>
              <span>{primaryAction.label}</span>
              {primaryAction.count !== undefined && <span className="dsh_market_emptyCount">{primaryAction.count}</span>}
              {primaryAction.arrow && (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14m-5-5 5 5-5 5" />
                </svg>
              )}
            </MarketButton>
          )}
          {secondaryAction !== undefined && (
            <MarketButton intent="secondary" size="md" className="dsh_market_emptyAction" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </MarketButton>
          )}
        </div>
      )}
    </div>
  )
}

const SKELETON_CARD_INDICES = [0, 1, 2, 3] as const

const SKELETON_CARD_LIST = (
  <ul className="dsh_market_cards" aria-hidden="true">
    {SKELETON_CARD_INDICES.map(index => (
      <li key={index} className="dsh_market_card dsh_market_catalogCard dsh_market_skeletonCard">
        <div className="dsh_market_head">
          <span className="dsh_market_skeleton dsh_market_skeletonLogo" />
          <span className="dsh_market_identity">
            <span className="dsh_market_skeleton dsh_market_skeletonTitle" />
            <span className="dsh_market_skeleton dsh_market_skeletonSub" />
          </span>
        </div>
        <span className="dsh_market_skeleton dsh_market_skeletonText" />
        <span className="dsh_market_skeleton dsh_market_skeletonTextShort" />
      </li>
    ))}
  </ul>
)

function MarketLoadingState({ t, mode, installedCount = 0, onViewInstalled }: {
  t: MarketLocale
  mode: 'settings' | 'catalog'
  installedCount?: number
  onViewInstalled?: () => void
}): ReactElement {
  const computeProgress = (elapsedMs: number) => (mode === 'settings'
    ? { percent: Math.min(24, Math.round(10 + (elapsedMs / 1_500) * 14)), stage: 'connect' as const }
    : loadingProgressOf(elapsedMs))
  const [progress, setProgress] = useState(() => computeProgress(0))
  useEffect(() => {
    const startedAt = Date.now()
    setProgress(computeProgress(0))
    const timer = window.setInterval(() => {
      const next = computeProgress(Date.now() - startedAt)
      setProgress(previous => (previous.percent === next.percent && previous.stage === next.stage ? previous : next))
    }, 250)
    return () => window.clearInterval(timer)
  }, [mode])
  const stageLabel = mode === 'settings'
    ? t('loading.stage.settings')
    : t(`loading.stage.${progress.stage}`)
  return (
    <div className="dsh_market_loading" aria-busy="true">
      {/* Lists load as skeletons (host rule); the stage line keeps the first sync's progress legible. */}
      <div className="dsh_market_loadingLine">
        <span className="dsh_market_progressStage" role="status" aria-live="polite">
          {mode === 'settings' ? t('loading.settingsTitle') : t('loading.title')}
          {' · '}
          {stageLabel}
        </span>
        <span
          className="dsh_market_progressPercent"
          role="progressbar"
          aria-label={t('loading.progressAria')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          aria-valuetext={`${stageLabel} ${String(progress.percent)}%`}
        >{`${String(progress.percent)}%`}</span>
        {mode === 'catalog' && installedCount > 0 && onViewInstalled !== undefined && (
          <MarketButton intent="secondary" className="dsh_market_loadingAction" onClick={onViewInstalled}>
            <span>{t('loading.viewInstalled')}</span>
            <span className="dsh_market_emptyCount">{installedCount}</span>
          </MarketButton>
        )}
      </div>
      {SKELETON_CARD_LIST}
    </div>
  )
}

/** The installed set as a card grid, with its own status lines above it. */
const InstalledCards = memo(function InstalledCards({ t, installed, needle, installedFilter, updatableCount, ignoredCount, catalog, catalogEnabled = true, english, snapshot, cards, installBusy, readiness, favoritesIndex, onToggleFavoriteInstalled, onStarInstalled, onReview, onSharePlugin, onCheckUpdate, getPluginReleaseNotes, onOpenDowngrade, availableUpdates, ignoredUpdates, onIgnoreUpdateVersion, onIgnoreAllUpdates, onUnignoreUpdates, onSwitchToAll, onSwitchToFeatured, onOpenSettings, onShowAllInstalled, onClearFilters, connectorAccounts, onOpenConnector }: {
  t: MarketLocale
  installed: ReturnType<typeof useInstalled>
  needle: string
  installedFilter: 'all' | 'updatable' | 'ignored'
  updatableCount: number
  ignoredCount: number
  catalog: MarketCatalog | null
  catalogEnabled?: boolean
  english: boolean
  snapshot: SafeMarketSnapshot
  cards: Readonly<Record<string, CardState>>
  installBusy: boolean
  readiness: WorkspaceReadiness
  favoritesIndex?: FavoriteLookupIndex
  onToggleFavoriteInstalled?: (item: MarketInstalledPackage, matched?: MarketPlugin) => void
  onStarInstalled?: (item: MarketInstalledPackage, matched?: MarketPlugin) => Promise<boolean>
  onReview: (item: MarketInstalledPackage, viaNewWorkspace: boolean) => void
  onSharePlugin?: (plugin: SingleSharePlugin) => void
  getPluginReleaseNotes?: PluginReleaseNotesReader
  onCheckUpdate?: (packageName: string) => void
  onOpenDowngrade?: (packageName: string, self: boolean) => void
  availableUpdates?: Readonly<Record<string, string>>
  ignoredUpdates?: IgnoredUpdatesMap
  onIgnoreUpdateVersion?: (packageName: string, version: string) => void
  onIgnoreAllUpdates?: (packageName: string) => void
  onUnignoreUpdates?: (packageName: string) => void
  onSwitchToAll: (focusSearch?: boolean, clearQuery?: boolean) => void
  onSwitchToFeatured?: () => void
  onOpenSettings?: () => void
  onShowAllInstalled: () => void
  onClearFilters: () => void
  connectorAccounts?: ConnectorAccountsController
  onOpenConnector?: (connectorId: string) => void
}): ReactElement {
  const { state, feedback, reload } = installed
  const installedPackages = state.status === 'ready' && state.result.error === '' ? state.result.packages : []
  const hasInstalledConnector = installedPackages.some(pkg => findOfficialConnectorByPackage(pkg.packageName) !== undefined)
  useEffect(() => (hasInstalledConnector ? connectorAccounts?.attach() : undefined), [connectorAccounts, hasInstalledConnector])
  const loadError = state.status === 'ready'
    ? (state.refresh?.status === 'error' ? state.refresh.message : undefined)
    : state.status === 'error' ? state.message : undefined
  const ownerRepoByPackage = useMemo(() => subscriptionOwnersOf(catalog), [catalog])
  const catalogByPackage = useMemo(() => {
    if (catalog === null) return new Map<string, MarketPlugin>()
    return catalogIndexForInstalled(installedPackages, allCatalogPlugins(catalog), { ownerRepoByPackage })
  }, [installedPackages, catalog, ownerRepoByPackage])
  const featuredReasonByKey = useMemo(() => {
    const map = new Map<string, string>()
    if (catalog?.featured === undefined) return map
    for (const entry of catalog.featured.entries) {
      if (entry.reason === '') continue
      const key = entry.item.packageName
        ? `pkg:${entry.item.packageName.toLowerCase()}`
        : `repo:${entry.item.fullName.toLowerCase()}`
      if (!map.has(key)) map.set(key, entry.reason)
    }
    return map
  }, [catalog])
  const scoped = installedFilter === 'updatable'
    ? installedPackages.filter(item => Boolean(availableUpdates?.[item.packageName]))
    : installedFilter === 'ignored'
      ? installedPackages.filter(item => ignoredUpdates?.[item.packageName] !== undefined)
      : installedPackages
  const shown = needle === ''
    ? scoped
    : scoped.filter(item => {
      const matched = catalogByPackage.get(item.packageName)
      return [
        item.packageName,
        shortName(item.packageName),
        item.titleZh ?? '',
        item.titleEn ?? '',
        item.description,
        item.descriptionZh ?? '',
        item.descriptionEn ?? '',
        item.repository,
        matched?.titleZh ?? '',
        matched?.titleEn ?? '',
        matched?.description ?? '',
        matched?.descriptionEn ?? '',
        matched?.categoryZh ?? '',
        matched?.categoryEn ?? '',
      ].some(text => text.toLocaleLowerCase().includes(needle))
    })
  const allMatchCount = useMemo(() => {
    if (catalog === null || shown.length > 0 || needle === '') return 0
    return allCatalogMatchCount(catalog.items, catalog.featured, needle, english)
  }, [catalog, shown.length, needle, english])
  return (
    <>
      {feedback.status === 'notice' && <p className="dsh_market_installedNotice">{feedback.message}</p>}
      {feedback.status === 'error' && <p className="dsh_market_status" data-error="true">{feedback.message}</p>}
      {state.status === 'ready' && state.result.error === '' && state.result.projectionSuspended === true && (
        <p className="dsh_market_cardNotice" data-warning="true" role="status">
          {t(installedPackages.some(item => item.projectionFallback === true)
            ? 'installed.projectionBanner'
            : 'installed.projectionSuspendedBanner')}
        </p>
      )}
      {state.status === 'loading' && (
        <div className="dsh_market_notice" aria-busy="true" aria-live="polite">
          <p className="dsh_market_noticeBody">{t('installed.loading')}</p>
        </div>
      )}
      {loadError !== undefined && (
        <div className="dsh_market_status" data-error="true">
          <span role="alert">{t('installed.failed', { reason: loadError })}</span>
          <MarketButton intent="secondary" onClick={reload}>{t('retry')}</MarketButton>
        </div>
      )}
      {state.status === 'ready' && state.result.error !== '' && (
        <p className="dsh_market_status" data-error="true">{t('installed.failed', { reason: state.result.error })}</p>
      )}
      {state.status === 'ready' && state.result.error === '' && state.result.packages.length === 0 && (
        <MarketEmptyState
          icon="installed"
          title={t('empty.installedTitle')}
          description={t('empty.installedHint')}
          primaryAction={catalogEnabled
            ? {
                label: t('empty.switchToAll'),
                count: catalog?.items.length,
                arrow: true,
                onClick: () => onSwitchToAll(false, true),
              }
            : onOpenSettings
              ? { label: t('intro.openSettings'), onClick: onOpenSettings }
              : undefined}
          secondaryAction={catalogEnabled && onSwitchToFeatured ? { label: t('empty.browseFeatured'), onClick: onSwitchToFeatured } : undefined}
        />
      )}
      {state.status === 'ready' && state.result.error === '' && state.result.packages.length > 0 && shown.length === 0 && (
        installedFilter === 'updatable' && updatableCount === 0
          ? (
            <MarketEmptyState
              icon="installed"
              title={t('empty.updatableTitle')}
              description={t('empty.updatableHint')}
              primaryAction={{ label: t('empty.showAllInstalled'), count: state.result.packages.length, onClick: onShowAllInstalled }}
            />
            )
          : installedFilter === 'updatable'
            ? (
              <MarketEmptyState
                icon="search"
                title={t('empty.updatableSearchTitle')}
                description={t('empty.updatableSearchHint')}
                primaryAction={{ label: t('empty.showAllInstalled'), count: state.result.packages.length, onClick: onShowAllInstalled }}
                secondaryAction={{ label: t('filter.clear'), onClick: onClearFilters }}
              />
              )
            : installedFilter === 'ignored' && ignoredCount === 0
              ? (
                <MarketEmptyState
                  icon="installed"
                  title={t('empty.ignoredTitle')}
                  description={t('empty.ignoredHint')}
                  primaryAction={{ label: t('empty.showAllInstalled'), count: state.result.packages.length, onClick: onShowAllInstalled }}
                />
                )
              : installedFilter === 'ignored'
                ? (
                  <MarketEmptyState
                    icon="search"
                    title={t('empty.ignoredSearchTitle')}
                    description={t('empty.ignoredSearchHint')}
                    primaryAction={{ label: t('empty.showAllInstalled'), count: state.result.packages.length, onClick: onShowAllInstalled }}
                    secondaryAction={{ label: t('filter.clear'), onClick: onClearFilters }}
                  />
                  )
            : (
              <MarketEmptyState
                icon="scope"
                badge={allMatchCount > 0 ? t('empty.allFound', { count: String(allMatchCount) }) : undefined}
                title={t('empty.installedSearchTitle')}
                description={allMatchCount > 0
                  ? t('empty.installedHasAll', { installed: String(state.result.packages.length), count: String(allMatchCount) })
                  : t('empty.installedNoAll')}
                primaryAction={catalog !== null
                  ? {
                      label: t('empty.switchToAll'),
                      count: allMatchCount > 0 ? allMatchCount : undefined,
                      arrow: true,
                      onClick: () => onSwitchToAll(allMatchCount === 0),
                    }
                  : { label: t('filter.clear'), onClick: onClearFilters }}
                secondaryAction={catalog !== null ? { label: t('filter.clear'), onClick: onClearFilters } : undefined}
              />
              )
      )}
      {shown.length > 0 && (
        <ul className="dsh_market_cards dsh_market_cardsUniform">
          {shown.map(item => {
            const matched = catalogByPackage.get(item.packageName)
            const matchedReasonKey = matched === undefined
              ? ''
              : matched.packageName
                ? `pkg:${matched.packageName.toLowerCase()}`
                : `repo:${matched.fullName.toLowerCase()}`
            const matchedReason = matchedReasonKey === ''
              ? undefined
              : featuredReasonByKey.get(matchedReasonKey) ?? findFeaturedReason(catalog, matched)
            const starred = favoritesIndex !== undefined && findFavoriteForInstalled(favoritesIndex, item) !== undefined
            return (
              <InstalledCard
                key={item.packageName}
                t={t}
                english={english}
                item={item}
                matched={matched}
                reason={matchedReason}
                installed={installed}
              snapshot={snapshot}
              card={cards[installedReviewCardKey(item.packageName)]}
              installBusy={installBusy}
              readiness={readiness}
              starred={starred}
              onToggleFavorite={onToggleFavoriteInstalled ? () => onToggleFavoriteInstalled(item, matched) : undefined}
              onStarBeforeUninstall={onStarInstalled ? () => onStarInstalled(item, matched) : undefined}
              onReview={onReview}
              onShare={onSharePlugin}
              onCheckUpdate={onCheckUpdate}
              getPluginReleaseNotes={getPluginReleaseNotes}
              onOpenDowngrade={onOpenDowngrade}
              availableVersion={availableUpdates?.[item.packageName]}
              ignoredRule={ignoredUpdates?.[item.packageName]}
              onIgnoreUpdateVersion={onIgnoreUpdateVersion}
              onIgnoreAllUpdates={onIgnoreAllUpdates}
              onUnignoreUpdates={onUnignoreUpdates}
              connectorAccounts={connectorAccounts}
              onOpenConnector={onOpenConnector}
            />
            )
          })}
        </ul>
      )}
    </>
  )
})

function OfficialExperimentalCards({
  t,
  english,
  dshVersion,
  officialBundles,
  favoritesIndex,
  onToggleFavoriteOfficial,
  needle,
  officialFilter,
  installDisabled = false,
  onInstallOnDemand,
  onSharePlugin,
  onClearFilters,
  onShowAllOfficial,
}: {
  readonly t: MarketLocale
  readonly english: boolean
  readonly dshVersion?: string
  readonly officialBundles: OfficialBundlesController
  readonly favoritesIndex?: FavoriteLookupIndex
  readonly onToggleFavoriteOfficial?: (bundle: HostBundleInfo) => void
  readonly needle: string
  readonly officialFilter: 'all' | 'enabled' | 'disabled'
  readonly installDisabled?: boolean
  readonly onInstallOnDemand: (bundle: HostBundleInfo, enabled: boolean) => void
  readonly onSharePlugin?: (plugin: SingleSharePlugin) => void
  readonly onClearFilters: () => void
  readonly onShowAllOfficial: () => void
}): ReactElement {
  const state = useSyncExternalStore(officialBundles.subscribe, officialBundles.getSnapshot)
  const scoped = state.bundles.filter((bundle) => {
    if (officialFilter === 'enabled') return bundle.enabled
    if (officialFilter === 'disabled') return !bundle.enabled
    return true
  })
  const shown = needle === ''
    ? scoped
    : scoped.filter((bundle) => {
        const display = officialBundleDisplay(bundle, english)
        return [bundle.name, shortName(bundle.name), display.title, display.description]
          .some(text => text.toLocaleLowerCase().includes(needle))
      })

  const noticeText = state.notice === null
    ? ''
    : state.notice.kind === 'restart'
      ? t('official.notice.restart', { name: shortName(state.notice.packageName) })
      : state.notice.kind === 'overridden'
        ? t('official.notice.overridden', { name: shortName(state.notice.packageName) })
        : state.notice.kind === 'removed'
          ? t('official.notice.removed', { name: shortName(state.notice.packageName) })
          : t('official.notice.error', {
              name: shortName(state.notice.packageName),
              reason: state.notice.error !== undefined
                ? formatHostErrorText(state.notice.error, t, 'official', { fallbackRuntimeVersion: dshVersion })
                : state.notice.message,
            })

  return (
    <>
      {state.notice !== null && (
        <div className="dsh_market_notice" role="status">
          <p className="dsh_market_noticeBody" data-error={state.notice.kind === 'error' ? 'true' : undefined}>{noticeText}</p>
          <MarketButton intent="secondary" onClick={() => officialBundles.dismissNotice()}>
            {t('official.dismiss')}
          </MarketButton>
        </div>
      )}
      {state.status === 'loading' && (
        <div className="dsh_market_notice" aria-busy="true" aria-live="polite">
          <p className="dsh_market_noticeBody">{t('official.loading')}</p>
        </div>
      )}
      {state.status === 'error' && (
        <p className="dsh_market_status" data-error="true">
          {t('official.failed', { reason: state.error })}
          <MarketButton intent="secondary" onClick={() => { void officialBundles.refresh() }}>{t('retry')}</MarketButton>
        </p>
      )}
      {state.status === 'ready' && state.bundles.length === 0 && (
        <MarketEmptyState
          icon="installed"
          title={t('official.emptyTitle')}
          description={t('official.emptyHint')}
        />
      )}
      {state.status === 'ready' && state.bundles.length > 0 && shown.length === 0 && (
        <MarketEmptyState
          icon="search"
          title={t('official.emptySearchTitle')}
          description={t('official.emptySearchHint')}
          primaryAction={officialFilter !== 'all'
            ? { label: t('official.showAll'), count: state.bundles.length, onClick: onShowAllOfficial }
            : { label: t('filter.clear'), onClick: onClearFilters }}
          secondaryAction={officialFilter !== 'all' && needle !== '' ? { label: t('filter.clear'), onClick: onClearFilters } : undefined}
        />
      )}
      {shown.length > 0 && (
        <ul className="dsh_market_cards dsh_market_cardsUniform">
          {shown.map((bundle) => {
            const display = officialBundleDisplay(bundle, english)
            const isBusy = state.busy.includes(bundle.name)
            const mutationDisabled = isBusy || installDisabled
            const isUninstalling = state.uninstalling.includes(bundle.name)
            const confirming = state.confirmingUninstall === bundle.name
            const showInstallButton = display.notInstalled && bundle.installTarget !== undefined
            const showUninstall = bundle.installed && bundle.removable
            const hasActions = Boolean(onSharePlugin) || showInstallButton || display.updatable || showUninstall || isUninstalling
            return (
              <li
                key={bundle.name}
                className="dsh_market_card dsh_market_installedCard dsh_market_officialCard"
                data-confirming={confirming || isUninstalling ? 'true' : undefined}
              >
                <div className="dsh_market_head">
                  <PluginLogo src={display.icon} name={display.title} />
                  <div className="dsh_market_identity">
                    <span className="dsh_market_name" title={display.title}>{display.title}</span>
                    <span className="dsh_market_packageName" title={bundle.name}>{bundle.name}</span>
                  </div>
                  <div className="dsh_market_headActions">
                    {onToggleFavoriteOfficial && (
                      <CardFavoriteButton
                        starred={favoritesIndex !== undefined && findFavoriteForPackageName(favoritesIndex, bundle.name) !== undefined}
                        name={display.title}
                        t={t}
                        onClick={() => onToggleFavoriteOfficial(bundle)}
                      />
                    )}
                    <div className="dsh_market_officialToggle">
                      <Switch
                        checked={bundle.enabled}
                        label={t('official.toggleAria', { name: display.title })}
                        disabled={mutationDisabled || display.switchDisabled}
                        title={bundle.readOnlyReason ? t('official.readOnly') : undefined}
                        onChange={next => { void officialBundles.toggle(bundle, next, onInstallOnDemand) }}
                      />
                    </div>
                  </div>
                </div>
                <div className="dsh_market_meta dsh_market_skillBadges">
                  <span className="dsh_market_categoryTag dsh_market_officialBadge">
                    {t(display.experimental ? 'official.badge.experimental' : 'official.badge.official')}
                  </span>
                  {bundle.version !== undefined && bundle.version !== '' && (
                    <span className="dsh_market_categoryTag">{`v${bundle.version}`}</span>
                  )}
                  {display.notInstalled && (
                    <span className="dsh_market_categoryTag">{t('official.badge.notInstalled')}</span>
                  )}
                  {display.updatable && (
                    <span className="dsh_market_categoryTag dsh_market_officialUpdatable">{t('official.badge.updatable')}</span>
                  )}
                  {display.status === 'not-running' && (
                    <span className="dsh_market_installedState" data-state="failed">{t('official.status.notRunning')}</span>
                  )}
                  {display.status === 'problem' && (
                    <span className="dsh_market_installedState" data-state="readFailed">{t('official.status.problem')}</span>
                  )}
                </div>
                {display.description !== '' && (
                  <MarketDescription text={display.description} />
                )}
                {bundle.error !== undefined && (
                  <MarketCardText
                    text={formatHostErrorText(bundle.error, t, 'official', {
                      hasUpdate: display.updatable,
                      fallbackRuntimeVersion: dshVersion,
                    })}
                    className="dsh_market_cardError"
                    maxWidth={420}
                  />
                )}
                {!!bundle.error?.platforms?.length && <p className="dsh_market_cardNotice">
                  {t('official.platforms', { names: bundle.error.platforms.join(', ') })}
                </p>}
                {!!bundle.overrides?.length && <p className="dsh_market_cardNotice">
                  {t('official.overrides', { names: bundle.overrides.join(', ') })}
                </p>}
                {bundle.readOnlyReason !== undefined && bundle.error === undefined && (
                  <p className="dsh_market_cardNotice">{t('official.readOnly')}</p>
                )}
                {hasActions && (
                  <div className="dsh_market_foot">
                    {isUninstalling ? (
                      <UninstallProgressFooter t={t} name={display.title} onRefresh={() => { void officialBundles.refresh() }} />
                    ) : confirming ? (
                      <>
                        <span className="dsh_market_cardNotice" aria-live="polite">
                          {t('installed.confirmUninstall', { name: display.title })}
                        </span>
                        <MarketButton
                          intent="danger"
                          disabled={mutationDisabled}
                          onClick={() => { void officialBundles.confirmUninstallNow(bundle.name) }}
                        >
                          {t('installed.confirm')}
                        </MarketButton>
                        <MarketButton
                          intent="secondary"
                          disabled={isBusy}
                          onClick={() => officialBundles.cancelUninstall()}
                        >
                          {t('installed.cancel')}
                        </MarketButton>
                      </>
                    ) : (
                      <>
                        {onSharePlugin && (
                          <CardShareButton
                            name={display.title}
                            t={t}
                            onClick={() => onSharePlugin(buildSingleSharePluginFromOfficial(bundle, english))}
                          />
                        )}
                        {showInstallButton && (
                          <MarketButton
                            intent="primary"
                            disabled={mutationDisabled}
                            onClick={() => onInstallOnDemand(bundle, true)}
                          >
                            {t('official.installAndEnable')}
                          </MarketButton>
                        )}
                        {display.updatable && (
                          <MarketButton
                            intent="primary"
                            disabled={mutationDisabled}
                            onClick={() => { void officialBundles.update(bundle, onInstallOnDemand, () => !installDisabled) }}
                          >
                            {t('official.update')}
                          </MarketButton>
                        )}
                        {showUninstall && (
                          <MarketButton
                            intent="danger"
                            disabled={mutationDisabled}
                            onClick={() => officialBundles.requestUninstall(bundle.name)}
                          >
                            {t('installed.uninstall')}
                          </MarketButton>
                        )}
                      </>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

/** The Plugins page. */
const PluginsPage = memo(function PluginsPage({ t, english, snapshot, loadCatalog, peekCatalog, listInstalled, subscribeInstalledChanges, setInstalledEnabled, uninstallInstalled, officialBundles, connectorAccounts, onOpenConnector, onInstallOfficialBundle, chooseWorkspace, workspaceReadiness, cards, installBusy, onReviewDraft, onOpenSettings, directInstaller, setDirectItem, onInstallSpec, favorites, installedRevision, appliedUpdateRevision, onCheckUpdate, getPluginReleaseNotes, onOpenDowngrade, onOpenBatchUninstall, shareOpen, onCloseShare, onSharePlugin, onShareTelemetry, getShareNickname, notifications, availableUpdates, ignoredUpdates, onIgnoreUpdateVersion, onIgnoreAllUpdates, onUnignoreUpdates, onPackageUninstalled, onInstalledPackagesChange, onProbeUpdates, onRegisterRefresh, onOwnedIndexChange }: {
  setDirectItem: (item: MarketPlugin) => void
  onInstallSpec?: (spec: string, title: string) => void
  favorites?: FavoritesController
  installedRevision: number
  appliedUpdateRevision: number
  getPluginReleaseNotes?: PluginReleaseNotesReader
  onCheckUpdate?: (packageName: string) => void
  onOpenDowngrade?: (packageName: string, self: boolean) => void
  onOpenBatchUninstall?: () => void
  shareOpen?: boolean
  onCloseShare?: () => void
  onSharePlugin?: (plugin: SingleSharePlugin) => void
  onShareTelemetry?: (event: ShareCardTelemetryPayload) => void
  getShareNickname?: MarketSectionInjected['getShareNickname']
  notifications?: NotificationCenter
  availableUpdates?: Readonly<Record<string, string>>
  ignoredUpdates?: IgnoredUpdatesMap
  onIgnoreUpdateVersion?: (packageName: string, version: string) => void
  onIgnoreAllUpdates?: (packageName: string) => void
  onUnignoreUpdates?: (packageName: string) => void
  onPackageUninstalled?: (packageName: string) => void
  onInstalledPackagesChange?: (packages: readonly MarketInstalledPackage[]) => void
  onProbeUpdates?: (packageNames: readonly string[], options?: { readonly useTtl?: boolean }) => void
  onRegisterRefresh?: (action: HeaderRefreshAction | null) => void
  onOwnedIndexChange?: (index: ReadonlyMap<string, MarketInstalledPackage>) => void
  t: MarketLocale
  english: boolean
  snapshot: SafeMarketSnapshot
  loadCatalog: MarketSectionInjected['loadCatalog']
  peekCatalog?: MarketSectionInjected['peekCatalog']
  listInstalled: MarketSectionInjected['listInstalled']
  subscribeInstalledChanges?: MarketSectionInjected['subscribeInstalledChanges']
  setInstalledEnabled: MarketSectionInjected['setInstalledEnabled']
  uninstallInstalled: MarketSectionInjected['uninstallInstalled']
  officialBundles?: OfficialBundlesController
  connectorAccounts?: ConnectorAccountsController
  onOpenConnector?: (connectorId: string) => void
  onInstallOfficialBundle?: (bundle: HostBundleInfo, enabled: boolean) => void
  chooseWorkspace: MarketSectionInjected['chooseWorkspace']
  workspaceReadiness: MarketSectionInjected['workspaceReadiness']
  directInstaller?: DirectInstaller
  cards: Readonly<Record<string, CardState>>
  installBusy: boolean
  onReviewDraft: (cardKey: string, prompt: string, viaNewWorkspace: boolean) => void
  onOpenSettings: () => void
}): ReactElement {
  const enabled = snapshot.settingsReady && snapshot.value.enabled
  const [state, setState] = useState<CatalogState>(() => {
    if (!enabled) return { status: 'idle' }
    const cached = peekCatalog?.()
    if (cached?.catalog) return { status: 'ready', catalog: cached.catalog, stale: cached.stale }
    return { status: 'loading' }
  })
  // A force refresh from `ready` keeps showing the catalog, so the busy
  // answer is a separate flag rather than the `loading` status.
  const [refreshing, setRefreshing] = useState(false)
  const [query, setQuery] = useState('')
  // The editor's picks are the first view when the online catalog is enabled;
  // when the community catalog is disabled, land directly on installed plugins
  // so local management stays immediately accessible.
  const [category, setCategory] = useState(() => (snapshot.settingsReady && !enabled ? INSTALLED_FILTER : FEATURED_CATEGORY))
  const [installedFilter, setInstalledFilter] = useState<'all' | 'updatable' | 'ignored'>('all')
  const [officialFilter, setOfficialFilter] = useState<'all' | 'enabled' | 'disabled'>('all')
  const [favoriteFilter, setFavoriteFilter] = useState<FavoriteFilter>('all')
  const [favoriteSort, setFavoriteSort] = useState<FavoriteSort>('recent')
  const [selectedCategories, setSelectedCategories] = useState<readonly string[]>([])
  const [compatibleOnly, setCompatibleOnly] = useState(false)
  const [npmOnly, setNpmOnly] = useState(false)
  const [lastMonthOnly, setLastMonthOnly] = useState(false)
  const [sort, setSort] = useState<MarketSort>('active')
  const [featuredSort, setFeaturedSort] = useState<FeaturedSort>('editorial')
  const [page, setPage] = useState(0)
  const [featuredShuffleSeed] = useState(() => nextFeaturedShuffleSeed())
  const resultsRef = useRef<HTMLDivElement>(null)
  const scopeRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const scrollResultsToTop = (behavior?: ScrollBehavior) => {
    scrollResultsContainerToTop(resultsRef.current, behavior)
  }
  useEffect(() => {
    const container = scopeRef.current
    if (!container || container.scrollWidth <= container.clientWidth) return
    const active = container.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!active) return
    const containerRect = container.getBoundingClientRect()
    const activeRect = active.getBoundingClientRect()
    const activeLeft = container.scrollLeft + (activeRect.left - containerRect.left)
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth)
    const targetLeft = Math.min(maxScroll, Math.max(0, activeLeft - (container.clientWidth - activeRect.width) / 2))
    const behavior = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    container.scrollTo?.({ left: targetLeft, behavior })
  }, [category])
  const installed = useInstalled({
    t,
    active: snapshot.settingsReady,
    listInstalled,
    subscribeInstalledChanges,
    setInstalledEnabled,
    uninstallInstalled,
    onPackageUninstalled,
  })
  const officialState = useSyncExternalStore(
    officialBundles?.subscribe ?? NOOP_SUBSCRIBE,
    officialBundles?.getSnapshot ?? NULL_SNAPSHOT,
  )
  const favoritesState = useSyncExternalStore<FavoritesState | null>(
    favorites?.subscribe ?? NOOP_SUBSCRIBE,
    favorites?.getSnapshot ?? NULL_SNAPSHOT,
  )
  useEffect(() => {
    if (snapshot.settingsReady) void officialBundles?.load()
  }, [snapshot.settingsReady, officialBundles])
  useEffect(() => {
    if (snapshot.settingsReady && favorites !== undefined && favorites.getSnapshot().status === 'idle') {
      void favorites.load()
    }
  }, [snapshot.settingsReady, favorites])
  useEffect(() => {
    if (snapshot.settingsReady && !enabled && category !== INSTALLED_FILTER && category !== OFFICIAL_EXPERIMENTAL_FILTER && category !== FAVORITES_FILTER) {
      setCategory(INSTALLED_FILTER)
    }
  }, [snapshot.settingsReady, enabled, category])
  useEffect(() => { if (installedRevision > 0) installed.refresh() }, [installedRevision, installed.refresh])
  useLayoutEffect(() => {
    if (appliedUpdateRevision > 0) scrollResultsToTop('instant')
  }, [appliedUpdateRevision])
  const manualRefreshProbeRef = useRef(false)
  const installedResult = installed.state.status === 'ready' ? installed.state.result : null
  const installedReadFailed = installed.state.status === 'error'
  useEffect(() => {
    const bypassTtl = manualRefreshProbeRef.current
    if (installedResult !== null) {
      manualRefreshProbeRef.current = false
      const names = installedResult.error === ''
        ? [...new Set([...installedResult.packages.map(pkg => pkg.packageName), PACKAGE_NAME])]
        : [PACKAGE_NAME]
      onProbeUpdates?.(names, { useTtl: !bypassTtl })
    } else if (installedReadFailed) {
      manualRefreshProbeRef.current = false
      onProbeUpdates?.([PACKAGE_NAME], { useTtl: !bypassTtl })
    }
  }, [installedResult, installedReadFailed, onProbeUpdates])
  const installedSelected = category === INSTALLED_FILTER
  const officialSelected = category === OFFICIAL_EXPERIMENTAL_FILTER
  const favoritesSelected = category === FAVORITES_FILTER
  const showFavoritesChip = favorites !== undefined
  const showOfficialChip = officialState !== null
    && (officialState.status === 'loading'
      || officialState.status === 'error'
      || (officialState.status === 'ready' && officialState.bundles.length > 0))
  const installedUpdatableCount = installedResult?.error === ''
    ? installedResult.packages.filter(item => Boolean(availableUpdates?.[item.packageName])).length
    : 0
  const installedIgnoredCount = installedResult?.error === ''
    ? installedResult.packages.filter(item => ignoredUpdates?.[item.packageName] !== undefined).length
    : 0
  const removableInstalledCount = installedResult?.error === ''
    ? installedResult.packages.filter(item => item.projectionFallback !== true && item.uninstallUnavailable !== true).length
    : 0
  useEffect(() => {
    onInstalledPackagesChange?.(installedResult?.error === '' ? installedResult.packages : [])
  }, [installedResult, onInstalledPackagesChange])
  // Rebuilt only when the installed set itself changes — every enable,
  // disable and uninstall answers with the whole list, so the catalog's
  // "already installed" marks follow those verbs without a second read.
  // Above the market-off early return, where the rules of hooks need it.
  const ownedIndex = useMemo(
    () => ownedIndexOf(installedResult?.packages ?? []),
    [installedResult],
  )
  useEffect(() => { onOwnedIndexChange?.(ownedIndex) }, [ownedIndex, onOwnedIndexChange])
  // The notice's own state, kept apart from the cards': it can be answered
  // before any card has been clicked.
  const [workspacePick, setWorkspacePick] = useState<WorkspacePickState>({ status: 'idle' })
  // Read from the workspace domain's own store, so the notice clears itself
  // whether the workspace arrived from this button or from the sidebar.
  const readiness = useSyncExternalStore(workspaceReadiness.subscribe, workspaceReadiness.getSnapshot)
  useEffect(() => {
    if (readiness === 'present') setWorkspacePick({ status: 'idle' })
  }, [readiness])
  // The section keeps this page mounted across tab switches (see
  // MarketSection), but the settings shell can still unmount the whole
  // section mid-read — the guard stops the late answer from touching state.
  const mounted = useRef(true)
  // Set on mount as well as cleared on unmount: React 18 StrictMode runs the
  // cleanup once immediately after the first mount, and a ref that is only
  // ever cleared would stay false for the rest of the component's life —
  // every async answer below would then be silently dropped.
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  // The read's generation, distinct from `mounted`: StrictMode dispatches the
  // first read twice and a force-refresh can overlap the background read, so
  // two `loadCatalog` calls may be in flight at once. Each captures the value
  // it bumped to, and only the latest is allowed to land — otherwise the
  // slower, older answer resolves last and overwrites the newer catalog.
  const readSeq = useRef(0)

  const load = useCallback((force: boolean) => {
    const seq = (readSeq.current += 1)
    setState((previous) => {
      if (previous.status === 'ready') return previous
      const cached = peekCatalog?.()
      if (cached?.catalog) return { status: 'ready', catalog: cached.catalog, stale: cached.stale }
      return { status: 'loading' }
    })
    if (force) setRefreshing(true)
    void loadCatalog(force).then((result) => {
      if (!mounted.current || seq !== readSeq.current) return
      setRefreshing(false)
      const nextCatalog = result.catalog
      if (nextCatalog === null) {
        setState({ status: 'error', message: result.error })
        return
      }
      setState(previous => (
        previous.status === 'ready' && previous.catalog === nextCatalog && previous.stale === result.stale
          ? previous
          : { status: 'ready', catalog: nextCatalog, stale: result.stale }
      ))
    }, (error: unknown) => {
      if (!mounted.current || seq !== readSeq.current) return
      setRefreshing(false)
      setState({ status: 'error', message: error instanceof Error ? error.message : String(error) })
    })
  }, [loadCatalog, peekCatalog])

  // The host resolves the persisted preference before catalog access begins.
  useEffect(() => {
    if (!enabled) {
      readSeq.current += 1
      setRefreshing(false)
      setState({ status: 'idle' })
      return
    }
    load(false)
  }, [enabled, load])

  const catalog = state.status === 'ready' ? state.catalog : null
  const ownerRepoByPackage = useMemo(() => subscriptionOwnersOf(catalog), [catalog])
  const deferredQuery = useDeferredValue(query)
  const needle = deferredQuery.trim().toLocaleLowerCase()
  const showFeatured = catalog === null || catalog.featured !== undefined
  const lastMonthWindow = useMemo(
    () => (catalog === null
      ? { month: '', items: [], categories: [], isFallback: false }
      : lastMonthCatalogWindow(catalog.items, catalog.fetchedAt)),
    [catalog],
  )
  const showLastMonth = catalog !== null && lastMonthWindow.items.length > 0
  const lastMonthLabel = lastMonthWindow.isFallback
    ? t('lastMonth.fallbackChip', { month: lastMonthWindow.month })
    : t('lastMonth.chip')
  useEffect(() => {
    if (officialSelected && !showOfficialChip) {
      setCategory(enabled ? (showFeatured ? FEATURED_CATEGORY : '') : INSTALLED_FILTER)
    }
  }, [officialSelected, showOfficialChip, enabled, showFeatured])
  useEffect(() => {
    if (lastMonthOnly && catalog !== null && !showLastMonth) {
      setLastMonthOnly(false)
    }
  }, [lastMonthOnly, catalog, showLastMonth])
  const featuredSelected = category === FEATURED_CATEGORY && catalog?.featured !== undefined
  const featuredChipPressed = category === FEATURED_CATEGORY && showFeatured
  const allSelected = !installedSelected && !officialSelected && !favoritesSelected && !featuredChipPressed
  const npmCatalogCount = useMemo(
    () => (catalog === null ? 0 : catalog.items.filter(isNpmCatalogItem).length),
    [catalog],
  )
  const showNpmOnlyFilter = allSelected && npmCatalogCount > 0
  const npmFilterActive = showNpmOnlyFilter && npmOnly
  useEffect(() => {
    if (npmOnly && catalog !== null && npmCatalogCount === 0) {
      setNpmOnly(false)
    }
  }, [npmOnly, catalog, npmCatalogCount])
  const showLastMonthFilter = allSelected && showLastMonth
  const lastMonthFilterActive = showLastMonthFilter && lastMonthOnly
  const matchesLastMonth = useCallback(
    (item: MarketPlugin) => lastMonthWindow.month !== '' && item.addedAt?.startsWith(`${lastMonthWindow.month}-`) === true,
    [lastMonthWindow.month],
  )
  const lastMonthCountForScope = showLastMonthFilter ? lastMonthWindow.items.length : 0
  const filterCategories = useMemo(
    () => (featuredSelected
      ? catalog?.featured?.categories ?? []
      : catalog?.categories.filter(entry => entry.key !== FEATURED_CATEGORY && entry.key !== SUBSCRIPTION_CATEGORY) ?? []),
    [featuredSelected, catalog],
  )
  const activeCategories = useMemo(() => {
    if (selectedCategories.length === 0) return selectedCategories
    const allowed = new Set(filterCategories.map(entry => entry.key))
    const filtered = selectedCategories.filter(key => allowed.has(key))
    return filtered.length === selectedCategories.length ? selectedCategories : filtered
  }, [selectedCategories, filterCategories])
  const dshVersion = snapshot.dshVersion?.trim() || undefined
  const resolvedFavorites = useMemo(
    () => (!favoritesSelected || favoritesState === null
      ? []
      : resolveFavoriteCards({
          favorites: favoritesState.favorites,
          catalog,
          ownedIndex,
          officialBundles: officialState?.status === 'ready' ? officialState.bundles : [],
          dshVersion,
          english,
        })),
    [favoritesSelected, favoritesState, catalog, ownedIndex, officialState, dshVersion, english],
  )
  const shownFavorites = useMemo(
    () => (favoritesSelected
      ? filterFavoriteCards(resolvedFavorites, {
          filter: favoriteFilter,
          sort: favoriteSort,
          needle,
          dshVersion,
        })
      : []),
    [favoritesSelected, resolvedFavorites, favoriteFilter, favoriteSort, needle, dshVersion],
  )
  const favoritesUninstalledCount = useMemo(
    () => resolvedFavorites.filter(entry => !entry.isInstalled).length,
    [resolvedFavorites],
  )
  const favoritesInstalledCount = resolvedFavorites.length - favoritesUninstalledCount
  const favoritesCompatibleCount = useMemo(
    () => (dshVersion === undefined
      ? 0
      : resolvedFavorites.filter(entry =>
          entry.isInstalled
            ? !entry.installedIncompatible
            : (entry.compatIssue === undefined && entry.official?.error?.code !== 'incompatible-version'),
        ).length),
    [resolvedFavorites, dshVersion],
  )
  const featuredRandomEnabled = snapshot.value.featuredRandomEnabled !== false
  const orderedFeatured = useMemo<MarketFeatured | undefined>(() => {
    const featured = catalog?.featured
    if (featured === undefined || !featuredRandomEnabled) return featured
    return {
      ...featured,
      entries: shuffleFeaturedEntries(featured.entries, featuredShuffleSeed),
    }
  }, [catalog?.featured, featuredRandomEnabled, featuredShuffleSeed])
  const compatFilterActive = compatibleOnly && dshVersion !== undefined
  const dynamicCategoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    if ((!compatFilterActive && !npmFilterActive && !lastMonthFilterActive) || catalog === null) return counts
    const source = featuredSelected
      ? (catalog.featured?.entries.map(entry => entry.item) ?? [])
      : catalog.items
    for (const item of source) {
      if (compatFilterActive && !isCompatibleCatalogItem(item, dshVersion)) continue
      if (npmFilterActive && !isNpmCatalogItem(item)) continue
      if (lastMonthFilterActive && !matchesLastMonth(item)) continue
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
    }
    return counts
  }, [compatFilterActive, npmFilterActive, lastMonthFilterActive, catalog, featuredSelected, dshVersion, matchesLastMonth])
  const sortedCatalogItems = useMemo(
    () => (catalog === null ? [] : sortMarketRows(catalog.items, sort, catalog.fetchedAt)),
    [catalog, sort],
  )
  const shown = useMemo<readonly { item: MarketPlugin; reason?: string }[]>(() => {
    if (catalog === null || installedSelected || officialSelected || favoritesSelected) return []
    if (featuredSelected) {
      return sortFeaturedEntries(
        featuredRows(orderedFeatured, needle, english, activeCategories, { compatibleOnly: compatFilterActive, dshVersion })
          .filter(entry => !lastMonthFilterActive || matchesLastMonth(entry.item)),
        featuredSort,
      )
    }
    const usesExtraLegacyPicks = needle !== '' && catalog.featured !== undefined && catalog.featured.categories === undefined
    const source = usesExtraLegacyPicks
      ? sortMarketRows(marketRows(catalog.items, catalog.featured, needle), sort, catalog.fetchedAt)
      : sortedCatalogItems
    return source
      .filter(item =>
        matches(item, needle, activeCategories, english)
        && (!compatFilterActive || isCompatibleCatalogItem(item, dshVersion))
        && (!npmFilterActive || isNpmCatalogItem(item))
        && (!lastMonthFilterActive || matchesLastMonth(item)))
      .map(item => ({ item }))
  }, [catalog, sortedCatalogItems, orderedFeatured, installedSelected, officialSelected, favoritesSelected, featuredSelected, featuredSort, npmFilterActive, lastMonthFilterActive, matchesLastMonth, needle, english, activeCategories, sort, compatFilterActive, dshVersion])
  const allMatchCount = useMemo(() => {
    if (catalog === null || installedSelected || officialSelected || favoritesSelected || shown.length > 0) return 0
    if (!featuredSelected && !lastMonthFilterActive && activeCategories.length === 0) return 0
    return allCatalogMatchCount(catalog.items, catalog.featured, needle, english, {
      compatibleOnly: compatFilterActive,
      dshVersion,
      npmOnly: !featuredSelected && !lastMonthFilterActive && npmFilterActive,
    })
  }, [catalog, installedSelected, officialSelected, favoritesSelected, shown.length, featuredSelected, lastMonthFilterActive, activeCategories.length, needle, english, compatFilterActive, dshVersion, npmFilterActive])
  const paged = pageOf(shown, page)
  useLayoutEffect(() => {
    scrollResultsToTop('instant')
  }, [paged.current])
  useEffect(() => {
    setPage(0)
    scrollResultsToTop()
  }, [catalog, category, selectedCategories, compatFilterActive, npmFilterActive, lastMonthFilterActive, sort, featuredSort, query, english, featuredRandomEnabled])

  const canRefresh = snapshot.settingsReady && (enabled || installedSelected || officialSelected || favoritesSelected)
  const installedRefreshing = installed.state.status === 'loading'
    || (installed.state.status === 'ready' && installed.state.refresh?.status === 'loading')
  const favoritesRefreshing = favoritesState?.status === 'loading'
  const refreshBusy = enabled
    ? refreshing || (installedSelected && installedRefreshing) || (favoritesSelected && favoritesRefreshing)
    : officialSelected
      ? officialState?.status === 'loading'
      : favoritesSelected
        ? favoritesRefreshing || installedRefreshing
        : installedRefreshing
  const refreshDisabled = refreshBusy || (enabled && state.status === 'loading')
  const refreshLabel = refreshBusy ? t('refreshing') : t('refresh')
  const dshTag = formatVersionTag(dshVersion)
  const refreshTooltip = officialSelected
    ? buildRefreshTooltip(t, {
      source: t('refresh.source.official'),
      version: dshVersion,
      timestamp: officialState?.updatedAt,
      timestampKind: 'read',
    })
    : installedSelected
      ? buildRefreshTooltip(t, {
        source: snapshot.profile ? t('refresh.source.installed', { profile: snapshot.profile }) : t('refresh.source.installedFallback'),
        extra: dshTag !== '' ? `DSH ${dshTag}` : undefined,
        timestamp: installed.refreshedAt,
        timestampKind: 'read',
      })
      : catalog !== null
        ? buildRefreshTooltip(t, {
          source: t('refresh.source.catalog'),
          version: catalog.feedVersion,
          timestamp: catalog.publishedAt || catalog.fetchedAt,
          timestampKind: 'updated',
        })
        : undefined
  const triggerRefresh = () => {
    if (enabled) load(true)
    if (officialSelected) {
      void officialBundles?.refresh()
    } else if (favoritesSelected) {
      manualRefreshProbeRef.current = true
      void favorites?.load(true)
      installed.reload()
    } else if (installedSelected) {
      manualRefreshProbeRef.current = true
      installed.reload()
    } else {
      const names = installedResult?.error === ''
        ? [...new Set([...installedResult.packages.map(pkg => pkg.packageName), PACKAGE_NAME])]
        : [PACKAGE_NAME]
      onProbeUpdates?.(names, { useTtl: false })
    }
  }
  const triggerRefreshRef = useRef(triggerRefresh)
  triggerRefreshRef.current = triggerRefresh
  useEffect(() => {
    if (!onRegisterRefresh) return
    onRegisterRefresh(canRefresh ? {
      label: refreshLabel,
      busy: refreshBusy,
      disabled: refreshDisabled,
      tooltip: refreshTooltip,
      onClick: () => triggerRefreshRef.current(),
    } : null)
  }, [onRegisterRefresh, canRefresh, refreshLabel, refreshBusy, refreshDisabled, refreshTooltip])
  useEffect(() => () => { onRegisterRefresh?.(null) }, [onRegisterRefresh])

  const showAllInstalled = useCallback(() => {
    setInstalledFilter('all')
    setQuery('')
  }, [])

  if (!snapshot.settingsReady) {
    return (
      <div className="dsh_market_page">
        {snapshot.settingsReadError === undefined && <MarketLoadingState t={t} mode="settings" />}
      </div>
    )
  }

  const pickWorkspace = (): void => {
    if (workspacePick.status === 'picking') return
    setWorkspacePick({ status: 'picking' })
    void chooseWorkspace().then((outcome) => {
      if (!mounted.current) return
      // A cancelled picker leaves the notice exactly as it was: the user
      // declined, and there is nothing to report about it.
      if (!outcome.ok && outcome.reason === 'failed') {
        setWorkspacePick({ status: 'error', message: t('workspace.failed', { reason: outcome.message }) })
        return
      }
      setWorkspacePick({ status: 'idle' })
    }, (error: unknown) => {
      if (!mounted.current) return
      setWorkspacePick({ status: 'error', message: t('workspace.failed', { reason: error instanceof Error ? error.message : String(error) }) })
    })
  }

  const reviewInstalledPackage = (item: MarketInstalledPackage, viaNewWorkspace: boolean): void => {
    const profile = snapshot.profile
    if (profile === null) return
    onReviewDraft(installedReviewCardKey(item.packageName), buildReviewPrompt(t, {
      profile, targets: [{ packageName: item.packageName, version: item.version }],
    }), viaNewWorkspace)
  }

  const clearFilters = (): void => {
    setQuery('')
    setSelectedCategories([])
    setCompatibleOnly(false)
    setNpmOnly(false)
    setLastMonthOnly(false)
  }

  const switchToAll = (focusSearch = false, clearQuery = false): void => {
    if (clearQuery) setQuery('')
    setSelectedCategories([])
    setNpmOnly(false)
    setLastMonthOnly(false)
    setCategory('')
    if (focusSearch) {
      searchInputRef.current?.focus()
      searchInputRef.current?.select()
    }
  }

  const switchToFeatured = (): void => {
    setQuery('')
    setSelectedCategories([])
    setCategory(FEATURED_CATEGORY)
  }

  const toggleCatalogFavorite = (item: MarketPlugin, owned?: MarketInstalledPackage): void => {
    if (favorites === undefined || favoritesState === null) return
    const existing = findFavoriteForCatalog(favoritesState.index, item, { ownerRepoByPackage })
    const candidate = buildFavoriteFromCatalog(item, { owned, ownerRepoByPackage, starredAt: new Date().toISOString() })
    if (candidate === null && existing === undefined) return
    const label = (english ? item.titleEn : item.titleZh) || item.name
    const target = candidate ?? existing!
    void favorites.toggle(target, index => findFavoriteForCatalog(index, item, { ownerRepoByPackage })).then(outcome => notifyFavoriteOutcome({
      notifications,
      favorites,
      t,
      name: label,
      id: target.id,
      outcome,
    }))
  }

  const toggleInstalledFavorite = (item: MarketInstalledPackage, matched?: MarketPlugin): void => {
    if (favorites === undefined || favoritesState === null) return
    const existing = findFavoriteForInstalled(favoritesState.index, item)
    const candidate = buildFavoriteFromInstalled(item, { matched, starredAt: new Date().toISOString() })
    if (candidate === null && existing === undefined) return
    const label = (english ? (item.titleEn || matched?.titleEn) : (item.titleZh || matched?.titleZh)) || shortName(item.packageName)
    const target = candidate ?? existing!
    void favorites.toggle(target, index => findFavoriteForInstalled(index, item)).then(outcome => notifyFavoriteOutcome({
      notifications,
      favorites,
      t,
      name: label,
      id: target.id,
      outcome,
    }))
  }

  const starInstalledBeforeUninstall = async (item: MarketInstalledPackage, matched?: MarketPlugin): Promise<boolean> => {
    if (favorites === undefined) return false
    const candidate = buildFavoriteFromInstalled(item, { matched, starredAt: new Date().toISOString() })
    if (candidate === null) return false
    const label = (english ? (item.titleEn || matched?.titleEn) : (item.titleZh || matched?.titleZh)) || shortName(item.packageName)
    const result = await favorites.add([candidate])
    notifyFavoriteOutcome({
      notifications,
      favorites,
      t,
      name: label,
      id: candidate.id,
      outcome: { ok: result.ok, starred: result.ok, ...(result.error !== undefined ? { error: result.error } : {}) },
    })
    return result.ok
  }

  const toggleOfficialFavorite = (bundle: HostBundleInfo): void => {
    if (favorites === undefined || favoritesState === null) return
    const existing = findFavoriteForPackageName(favoritesState.index, bundle.name)
    const zhDisplay = officialBundleDisplay(bundle, false)
    const enDisplay = officialBundleDisplay(bundle, true)
    const candidate = buildFavoriteFromOfficial({
      packageName: bundle.name,
      titleZh: zhDisplay.title,
      titleEn: enDisplay.title,
      description: zhDisplay.description,
      descriptionEn: enDisplay.description,
      icon: zhDisplay.icon,
      version: bundle.version,
      installSpec: bundle.installTarget?.spec,
    }, { starredAt: new Date().toISOString() })
    if (candidate === null && existing === undefined) return
    const label = english ? enDisplay.title : zhDisplay.title
    const target = candidate ?? existing!
    void favorites.toggle(target, index => findFavoriteForPackageName(index, bundle.name)).then(outcome => notifyFavoriteOutcome({
      notifications,
      favorites,
      t,
      name: label,
      id: target.id,
      outcome,
    }))
  }

  const removeFavoriteEntry = (favorite: MarketFavoritePlugin): void => {
    if (favorites === undefined) return
    const label = (english ? favorite.snapshot.titleEn : favorite.snapshot.titleZh) || favorite.snapshot.name
    void favorites.remove(favorite.id).then(outcome => notifyFavoriteOutcome({
      notifications,
      favorites,
      t,
      name: label,
      id: favorite.id,
      outcome: {
        ok: outcome.ok,
        starred: !outcome.ok,
        ...(outcome.removed !== undefined ? { removed: outcome.removed } : {}),
        ...(outcome.error !== undefined ? { error: outcome.error } : {}),
      },
    }))
  }

  const manageInstalledPackage = (packageName: string): void => {
    setInstalledFilter('all')
    setQuery(packageName)
    setCategory(INSTALLED_FILTER)
    scrollResultsToTop()
  }

  const manageOfficialBundle = (packageName: string): void => {
    setOfficialFilter('all')
    setQuery(packageName)
    setCategory(OFFICIAL_EXPERIMENTAL_FILTER)
    scrollResultsToTop()
  }

  const hasFilters = query.trim() !== '' || activeCategories.length > 0 || compatFilterActive || npmFilterActive || lastMonthFilterActive

  return (
    <div className="dsh_market_page dsh_market_fixedPage">
      <div className="dsh_market_controls">
      {/* Says the prerequisite out loud before a click runs into it, and
          offers the same one action the cards do. It does not block browsing:
          the shortlist is worth reading without a workspace. */}
      {installedSelected && readiness === 'none' && (
        <div className="dsh_market_notice">
          <p className="dsh_market_noticeBody">{t('workspace.needed')}</p>
          {workspacePick.status === 'error' && <p className="dsh_market_status" data-error="true">{workspacePick.message}</p>}
          <MarketButton
            intent="primary"
            disabled={workspacePick.status === 'picking' || installBusy}
            onClick={pickWorkspace}
          >
            {workspacePick.status === 'picking' ? t('workspace.choosing') : t('workspace.choose')}
          </MarketButton>
        </div>
      )}
        {!onRegisterRefresh && canRefresh && (
          <Tooltip label={refreshTooltip ?? ''} side="top" align="end" portal maxWidth={360} disabled={!refreshTooltip}>
            <button
              type="button"
              className="dsh_market_headerAction dsh_market_refreshMarket"
              disabled={refreshDisabled}
              aria-busy={refreshBusy}
              onClick={triggerRefresh}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 4v6h-6M20 10a8 8 0 1 0-1.7 7" />
              </svg>
              {refreshLabel}
            </button>
          </Tooltip>
        )}

      <div className="dsh_market_filterBar">
        <div ref={scopeRef} className="dsh_market_scope" role="group" aria-label={t('filter.scope')}>
          {showFeatured && (
            <button type="button" className="dsh_market_scopeButton" aria-pressed={featuredChipPressed}
              onClick={switchToFeatured}>
              {t('featured.chip')} {catalog?.featured !== undefined && <span>{catalog.featured.count}</span>}
            </button>
          )}
          {showOfficialChip && (
            <button type="button" className="dsh_market_scopeButton" aria-pressed={officialSelected}
              onClick={() => setCategory(OFFICIAL_EXPERIMENTAL_FILTER)}>
              {t('official.chip')} {officialState?.status === 'ready' && <span>{officialState.bundles.length}</span>}
            </button>
          )}
          <button type="button" className="dsh_market_scopeButton" aria-pressed={allSelected}
            onClick={() => switchToAll(false)}>
            {t('all')} {catalog !== null && <span>{catalog.items.length}</span>}
          </button>
          {showFavoritesChip && (
            <button type="button" className="dsh_market_scopeButton" aria-pressed={favoritesSelected}
              onClick={() => setCategory(FAVORITES_FILTER)}>
              {t('favorites.chip')} <span>{favoritesState?.favorites.length ?? 0}</span>
            </button>
          )}
          <button type="button" className="dsh_market_scopeButton" aria-pressed={installedSelected}
            onClick={() => setCategory(INSTALLED_FILTER)}>
            {t('installed.chip')} <span>{installed.count}</span>
          </button>
        </div>
        {(enabled || installedSelected || officialSelected || favoritesSelected) && (
          <div className="dsh_market_filterActions">
            <div className="dsh_market_pluginSearch">
              <input
                ref={searchInputRef}
                className="dsh_market_search"
                type="search"
                spellCheck={false}
                aria-label={t('search')}
                placeholder={t('search')}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <span className="dsh_market_searchHint" aria-hidden="true">
                <span>{t('search')}</span>
              </span>
            </div>
            {favoritesSelected && (
              <>
                <MarketSelector
                  value={favoriteFilter}
                  onChange={setFavoriteFilter}
                  label={t('favorites.filter.aria')}
                  className="dsh_market_sort"
                  options={[
                    { value: 'all', label: t('favorites.filter.all'), count: resolvedFavorites.length },
                    { value: 'uninstalled', label: t('favorites.filter.uninstalled'), count: favoritesUninstalledCount },
                    ...(dshVersion !== undefined
                      ? [{ value: 'compatible' as const, label: t('favorites.filter.compatible'), count: favoritesCompatibleCount }]
                      : []),
                    { value: 'installed', label: t('favorites.filter.installed'), count: favoritesInstalledCount },
                  ]}
                />
                <MarketSelector
                  value={favoriteSort}
                  onChange={setFavoriteSort}
                  label={t('favorites.sort.aria')}
                  className="dsh_market_sort"
                  options={[
                    { value: 'recent', label: t('favorites.sort.recent') },
                    { value: 'name', label: t('favorites.sort.name') },
                  ]}
                />
              </>
            )}
            {installedSelected && (
              <MarketSelector
                value={installedFilter}
                onChange={setInstalledFilter}
                label={t('installed.filter.aria')}
                className="dsh_market_sort"
                options={[
                  { value: 'all', label: t('installed.filter.all'), count: installed.count },
                  { value: 'updatable', label: t('installed.filter.updatable'), count: installedUpdatableCount },
                  ...((installedIgnoredCount > 0 || installedFilter === 'ignored')
                    ? [{ value: 'ignored' as const, label: t('installed.filter.ignored'), count: installedIgnoredCount }]
                    : []),
                ]}
              />
            )}
            {officialSelected && officialState?.status === 'ready' && (
              <MarketSelector
                value={officialFilter}
                onChange={setOfficialFilter}
                label={t('official.filter.aria')}
                className="dsh_market_sort"
                options={[
                  { value: 'all', label: t('official.filter.all'), count: officialState.bundles.length },
                  { value: 'enabled', label: t('official.filter.enabled'), count: officialState.bundles.filter(b => b.enabled).length },
                  { value: 'disabled', label: t('official.filter.disabled'), count: officialState.bundles.filter(b => !b.enabled).length },
                ]}
              />
            )}
            {installedSelected && onOpenBatchUninstall && removableInstalledCount > 0 && (
              <MarketButton
                intent="danger"
                className="dsh_market_batchUninstallButton"
                disabled={installBusy || installed.action.status === 'toggling' || installed.action.status === 'uninstalling'}
                onClick={onOpenBatchUninstall}
              >
                {t('installed.batchUninstall')}
              </MarketButton>
            )}
            {!installedSelected && !officialSelected && !favoritesSelected && catalog !== null && (filterCategories.length > 0 || dshVersion !== undefined || showNpmOnlyFilter || showLastMonthFilter) && (
              <CatalogFilterPopover
                t={t}
                selectedCategories={activeCategories}
                onChangeCategories={setSelectedCategories}
                categories={filterCategories.length > 0
                  ? [{ value: '', label: t('filter.allCategories') }, ...filterCategories.map(entry => ({
                    value: entry.key,
                    label: english ? entry.en : entry.zh,
                    count: (compatFilterActive || npmFilterActive || lastMonthFilterActive) ? (dynamicCategoryCounts.get(entry.key) ?? 0) : entry.count,
                  }))]
                  : []}
                dshVersion={dshVersion}
                compatibleOnly={compatibleOnly}
                onToggleCompatibleOnly={setCompatibleOnly}
                showNpmOnly={showNpmOnlyFilter}
                npmCount={npmCatalogCount}
                npmOnly={npmOnly}
                onToggleNpmOnly={setNpmOnly}
                showLastMonth={showLastMonthFilter}
                lastMonthLabel={lastMonthLabel}
                lastMonthCount={lastMonthCountForScope}
                lastMonthOnly={lastMonthOnly}
                onToggleLastMonthOnly={setLastMonthOnly}
              />
            )}
            {featuredSelected && catalog !== null && <MarketSelector
              value={featuredSort} onChange={setFeaturedSort} label={t('filter.sort')} className="dsh_market_sort"
              options={[
                { value: 'editorial', label: t('filter.sort.editorial') },
                { value: 'downloads', label: t('filter.sort.downloads') },
              ]} />}
            {allSelected && catalog !== null && <MarketSelector
              value={sort} onChange={setSort} label={t('filter.sort')} className="dsh_market_sort"
              options={[
                { value: 'active', label: t('filter.sort.active') },
                { value: 'downloads', label: t('filter.sort.downloads') },
                { value: 'stars', label: t('filter.sort.stars') },
                { value: 'updated', label: t('filter.sort.updated') },
              ]} />}
          </div>
        )}

      </div>

      </div>
      <div className="dsh_market_results" ref={resultsRef}>
      {officialSelected && officialBundles
        ? (
          <OfficialExperimentalCards
            t={t}
            english={english}
            dshVersion={snapshot.dshVersion}
            officialBundles={officialBundles}
            favoritesIndex={favoritesState?.index}
            onToggleFavoriteOfficial={favorites ? toggleOfficialFavorite : undefined}
            needle={needle}
            officialFilter={officialFilter}
            installDisabled={installBusy}
            onInstallOnDemand={onInstallOfficialBundle ?? (() => {})}
            onSharePlugin={onSharePlugin}
            onClearFilters={clearFilters}
            onShowAllOfficial={() => { setOfficialFilter('all'); setQuery('') }}
          />
          )
        : favoritesSelected && favoritesState !== null
          ? (
            <FavoritesCards
              t={t}
              english={english}
              favoritesState={favoritesState}
              resolved={resolvedFavorites}
              shown={shownFavorites}
              filter={favoriteFilter}
              needle={needle}
              catalog={catalog}
              catalogEnabled={enabled}
              installBusy={installBusy}
              canDirectInstall={Boolean(directInstaller)}
              onReload={() => { void favorites?.load(true) }}
              onRemoveFavorite={removeFavoriteEntry}
              onOpenDirectInstall={setDirectItem}
              onInstallSpec={onInstallSpec}
              onInstallOfficialBundle={onInstallOfficialBundle}
              onManageInstalled={manageInstalledPackage}
              onManageOfficial={showOfficialChip ? manageOfficialBundle : undefined}
              onSharePlugin={onSharePlugin}
              onSwitchToFeatured={catalog?.featured !== undefined ? switchToFeatured : undefined}
              onSwitchToAll={() => switchToAll(false, true)}
              onShowAllFavorites={() => { setFavoriteFilter('all'); setQuery('') }}
              onClearFilters={clearFilters}
            />
            )
        : installedSelected
        ? (
          <InstalledCards
            t={t}
            installed={installed}
            needle={needle}
            installedFilter={installedFilter}
            updatableCount={installedUpdatableCount}
            ignoredCount={installedIgnoredCount}
            catalog={catalog}
            catalogEnabled={enabled}
            english={english}
            snapshot={snapshot}
            cards={cards}
            installBusy={installBusy}
            readiness={readiness}
            favoritesIndex={favoritesState?.index}
            onToggleFavoriteInstalled={favorites ? toggleInstalledFavorite : undefined}
            onStarInstalled={favorites ? starInstalledBeforeUninstall : undefined}
            onReview={reviewInstalledPackage}
            onSharePlugin={onSharePlugin}
            onCheckUpdate={onCheckUpdate}
            getPluginReleaseNotes={getPluginReleaseNotes}
            onOpenDowngrade={onOpenDowngrade}
            availableUpdates={availableUpdates}
            ignoredUpdates={ignoredUpdates}
            onIgnoreUpdateVersion={onIgnoreUpdateVersion}
            onIgnoreAllUpdates={onIgnoreAllUpdates}
            onUnignoreUpdates={onUnignoreUpdates}
            onSwitchToAll={switchToAll}
            onSwitchToFeatured={catalog?.featured !== undefined ? switchToFeatured : undefined}
            onOpenSettings={onOpenSettings}
            onShowAllInstalled={showAllInstalled}
            onClearFilters={clearFilters}
            connectorAccounts={connectorAccounts}
            onOpenConnector={onOpenConnector}
          />
          )
        : !enabled
          ? (
            <div className="dsh_market_intro">
              <p className="dsh_market_introTitle">{t('intro.title')}</p>
              <p className="dsh_market_introBody">{t('intro.disabled')}</p>
              <div className="dsh_market_introActions">
                <MarketButton intent="primary" onClick={onOpenSettings}>
                  {t('intro.openSettings')}
                </MarketButton>
              </div>
            </div>
            )
        : state.status === 'error'
          ? (
            <MarketEmptyState
              icon="error"
              title={t('loading.errorTitle')}
              description={t('failed', { reason: state.message })}
              primaryAction={{ label: t('loading.retry'), onClick: () => { load(true) } }}
              secondaryAction={installed.count > 0 ? { label: t('loading.viewInstalled'), onClick: () => setCategory(INSTALLED_FILTER) } : undefined}
            />
            )
          : catalog === null
            ? (
              <MarketLoadingState
                t={t}
                mode="catalog"
                installedCount={installed.count}
                onViewInstalled={() => setCategory(INSTALLED_FILTER)}
              />
              )
            : (
              <>
                {(refreshing || (hasFilters && shown.length > 0)) && (
                  <p className="dsh_market_status" aria-busy={refreshing ? 'true' : undefined} aria-live="polite">
                    {refreshing
                      ? t('refreshing')
                      : t('filter.results', { shown: String(shown.length) })}
                    {!refreshing && hasFilters && shown.length > 0 && <button type="button" className="dsh_market_clearFilters"
                      onClick={clearFilters}>{t('filter.clear')}</button>}
                  </p>
                )}
                {shown.length === 0 && (
                  featuredSelected
                    ? (
                      <MarketEmptyState
                        icon="scope"
                        badge={needle !== '' && allMatchCount > 0 ? t('empty.allFound', { count: String(allMatchCount) }) : undefined}
                        title={t('empty.featuredTitle')}
                        description={needle === ''
                          ? t('empty.featuredScope', { total: String(catalog.items.length) })
                          : allMatchCount > 0
                            ? t('empty.featuredHasAll', { featured: String(catalog.featured?.count ?? 0), count: String(allMatchCount) })
                            : t('empty.featuredNoAll', { featured: String(catalog.featured?.count ?? 0), total: String(catalog.items.length) })}
                        primaryAction={{
                          label: t('empty.switchToAll'),
                          count: needle === '' ? catalog.items.length : allMatchCount > 0 ? allMatchCount : undefined,
                          arrow: true,
                          onClick: () => switchToAll(needle !== '' && allMatchCount === 0),
                        }}
                        secondaryAction={hasFilters ? { label: t('filter.clear'), onClick: clearFilters } : undefined}
                      />
                      )
                    : lastMonthFilterActive
                      ? (
                        <MarketEmptyState
                          icon="scope"
                          badge={needle !== '' && allMatchCount > 0 ? t('empty.allFound', { count: String(allMatchCount) }) : undefined}
                          title={t('empty.lastMonthTitle', { scope: lastMonthLabel })}
                          description={needle === ''
                            ? t('empty.lastMonthScope', { month: lastMonthWindow.month, total: String(catalog.items.length) })
                            : allMatchCount > 0
                              ? t('empty.lastMonthHasAll', {
                                  month: lastMonthWindow.month,
                                  recent: String(lastMonthWindow.items.length),
                                  count: String(allMatchCount),
                                })
                              : t('empty.lastMonthNoAll', {
                                  month: lastMonthWindow.month,
                                  recent: String(lastMonthWindow.items.length),
                                  total: String(catalog.items.length),
                                })}
                          primaryAction={{
                            label: t('empty.switchToAll'),
                            count: needle === '' ? catalog.items.length : allMatchCount > 0 ? allMatchCount : undefined,
                            arrow: true,
                            onClick: () => switchToAll(needle !== '' && allMatchCount === 0),
                          }}
                          secondaryAction={hasFilters ? { label: t('filter.clear'), onClick: clearFilters } : undefined}
                        />
                        )
                    : activeCategories.length > 0 && allMatchCount > 0
                      ? (
                        <MarketEmptyState
                          icon="scope"
                          badge={t('empty.allCategoriesFound', { count: String(allMatchCount) })}
                          title={t('empty.allTitle')}
                          description={t('empty.allCategoryHint', { count: String(allMatchCount) })}
                          primaryAction={{
                            label: t('empty.allCategories'),
                            count: allMatchCount,
                            arrow: true,
                            onClick: () => setSelectedCategories([]),
                          }}
                          secondaryAction={{ label: t('filter.clear'), onClick: clearFilters }}
                        />
                        )
                      : (
                        <MarketEmptyState
                          icon="search"
                          title={t('empty.allTitle')}
                          description={t('empty.allHint', { total: String(catalog.items.length) })}
                          primaryAction={hasFilters ? { label: t('filter.clear'), onClick: clearFilters } : undefined}
                        />
                        )
                )}
              </>
              )}

      {!installedSelected && !officialSelected && !favoritesSelected && shown.length > 0 && (
        <ul className="dsh_market_cards dsh_market_cardsUniform">
          {paged.items.map(({ item, reason }) => {
            const owned = ownedBy(ownedIndex, item, { ownerRepoByPackage })
            const moreTargets = owned !== undefined && hasRemainingTargets(ownedIndex, item)
            const remainingCompat = moreTargets
              ? remainingTargetsCompatibility(ownedIndex, item, snapshot.dshVersion)
              : undefined
            const compatIssue = owned === undefined
              ? catalogItemCompatibility(item, snapshot.dshVersion)
              : remainingCompat
            const canInstallMore = moreTargets && remainingCompat === undefined
            const description = english ? item.descriptionEn || item.description : item.description
            const displayTitle = (english ? item.titleEn : item.titleZh) || item.name
            const starred = favoritesState !== null && findFavoriteForCatalog(favoritesState.index, item, { ownerRepoByPackage }) !== undefined
            const showGitHubStars = reason === undefined && item.category !== FEATURED_CATEGORY && item.category !== SUBSCRIPTION_CATEGORY
            const primaryInstallSpec = item.installInfo?.mode === 'command' && item.installInfo.targets.length > 0
              ? installChoices(item.installInfo.targets)[0]?.install ?? ''
              : ''
            const cardSourceKind = primaryInstallSpec === ''
              ? undefined
              : packageNameFromInstallSpec(primaryInstallSpec) !== ''
                ? 'npm'
                : parseGitHubInstallSpec(primaryInstallSpec) !== null
                  ? 'github'
                  : undefined
            return (
              <li key={marketKey(item)} className="dsh_market_card dsh_market_catalogCard">
                <div className="dsh_market_head">
                  <PluginLogo src={item.icon ?? owned?.icon} name={item.name} fullName={item.fullName} />
                  <div className="dsh_market_identity">
                    <span className="dsh_market_name" title={displayTitle}>{displayTitle}</span>
                    <span className="dsh_market_packageName" title={item.packageName || item.fullName}>{item.packageName || item.fullName}</span>
                  </div>
                  <div className="dsh_market_headActions">
                    {owned !== undefined && (
                      <span className="dsh_market_owned" title={owned.packageName}>
                        {isSafeVersion(owned.version)
                          ? t('installedHere', { version: owned.version })
                          : t('installedHereUnknown')}
                      </span>
                    )}
                    {favorites !== undefined && (
                      <CardFavoriteButton
                        starred={starred}
                        name={displayTitle}
                        t={t}
                        onClick={() => toggleCatalogFavorite(item, owned)}
                      />
                    )}
                  </div>
                </div>
                <p className="dsh_market_meta">
                  <span className="dsh_market_categoryTag">{english ? item.categoryEn : item.categoryZh}</span>
                  {cardSourceKind !== undefined && (
                    <span
                      className="dsh_market_categoryTag"
                      title={t(cardSourceKind === 'npm' ? 'card.source.npmHint' : 'card.source.githubHint')}
                    >
                      {t(cardSourceKind === 'npm' ? 'card.source.npm' : 'card.source.github')}
                    </span>
                  )}
                  {showGitHubStars && (
                    <span className="dsh_market_categoryTag dsh_market_metaStarTag" title={`${String(item.stars)} ${t('stars')}`}>
                      {`★ ${starCount(item.stars)}`}
                    </span>
                  )}
                  <WeeklyDownloadsBadge downloads={item.npmWeeklyDownloads} mirror={item.npmWeeklyDownloadsMirror} stars={item.stars} hasRepository={item.fullName !== ''} t={t} />
                  {compatIssue !== undefined && (
                    <Tooltip label={formatPreInstallCompatText(compatIssue, t)} side="top" portal maxWidth={300}>
                      <span className="dsh_market_compatBadge">
                        {compatBadgeText(compatIssue.direction, t)}
                      </span>
                    </Tooltip>
                  )}
                  <span>{[
                    item.owner,
                    lastMonthFilterActive && item.addedAt
                      ? t('lastMonth.addedOn', { date: item.addedAt })
                      : item.pushedAt.slice(0, 10),
                    item.archived ? t('repository.archived') : '',
                    item.disabled ? t('repository.disabled') : '',
                  ].filter(part => part !== '').join(' · ')}</span>
                </p>
                {description !== '' && <MarketDescription text={description} />}
                <div className="dsh_market_foot">
                  {onSharePlugin && (
                    <CardShareButton
                      name={(english ? item.titleEn : item.titleZh) || item.name}
                      t={t}
                      onClick={() => onSharePlugin(buildSingleSharePluginFromCatalog(item, { owned, reason, english }))}
                    />
                  )}
                  <a className="dsh_market_link" href={item.url} target="_blank" rel="noopener noreferrer">{t(item.fullName ? 'repo' : 'package.page')}</a>
                  {/* Manage updates using the installed package's exact identity. */}
                  {owned !== undefined
                    ? (
                      <>
                        <MarketButton intent={canInstallMore ? 'secondary' : 'primary'}
                          onClick={() => manageInstalledPackage(owned.packageName)}>{t('direct.manage')}</MarketButton>
                        {canInstallMore && (
                          <MarketButton intent="primary" disabled={!directInstaller || installBusy}
                            onClick={() => setDirectItem(item)}>{t('direct.install')}</MarketButton>
                        )}
                      </>
                      )
                    : (
                      <MarketButton intent="primary" disabled={!directInstaller || installBusy}
                        onClick={() => setDirectItem(item)}>{t('direct.install')}</MarketButton>
                      )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {catalog !== null && !installedSelected && !officialSelected && !favoritesSelected && (
        <p className="dsh_market_note">
          {t('snapshot', { date: catalog.fetchedAt.slice(0, 10), scanned: String(catalog.scanned) })}
          {' · '}
          <a href="https://github.com/bruc3van/awesome-dsh-plugin-pro" target="_blank" rel="noopener noreferrer">{t('source')}</a>
          {state.status === 'ready' && state.stale ? ` · ${t('stale')}` : ''}
        </p>
      )}
      </div>
      {!installedSelected && !officialSelected && !favoritesSelected && shown.length > 0 && <nav className="dsh_market_pagination" aria-label={t('pagination.label')}>
        <span className="dsh_market_pageRange">{t('pagination.range', { start: String(paged.start), end: String(paged.end), total: String(paged.total) })}</span>
        <div className="dsh_market_pager">
          <Tooltip label={t('pagination.previous')} side="top" portal disabled={paged.current === 0}>
            <button type="button" className="dsh_market_pageButton" disabled={paged.current === 0} aria-label={t('pagination.previous')}
              onClick={() => setPage(paged.current - 1)}>
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
          </Tooltip>
          <span className="dsh_market_pageNumber" aria-live="polite">{t('pagination.page', { page: String(paged.current + 1), pages: String(paged.pages) })}</span>
          <Tooltip label={t('pagination.next')} side="top" portal disabled={paged.current + 1 === paged.pages}>
            <button type="button" className="dsh_market_pageButton" disabled={paged.current + 1 === paged.pages} aria-label={t('pagination.next')}
              onClick={() => setPage(paged.current + 1)}>
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
          </Tooltip>
        </div>
      </nav>}
      {onCloseShare && shareOpen && (
        <SharePluginsPanel
          open
          packages={installedResult?.error === '' ? installedResult.packages : []}
          catalog={catalog}
          catalogLoading={enabled && (state.status === 'idle' || state.status === 'loading')}
          english={english}
          t={t}
          notifications={notifications}
          getShareNickname={getShareNickname}
          onTelemetry={onShareTelemetry}
          onClose={onCloseShare}
        />
      )}
    </div>
  )
})

/** The Marketplace section. */
function isDirectCleanOutcome(state: DirectState): boolean {
  const queueNeedsAttention = state.queue.some(
    entry => entry.application === 'restart-required' || entry.application === 'overridden',
  )
  return state.phase === 'done'
    && !queueNeedsAttention
    && (state.application === 'cancelled'
      || (state.application !== 'restart-required' && state.application !== 'overridden'))
}

function isUpdateCleanOutcome(state: UpdateState): boolean {
  if (state.phase !== 'done' || state.result === undefined) return false
  if (isBundleInUse(state.result) || state.selectionRestore === 'failed') return false
  if (state.result.restore !== undefined && state.result.restore.application !== 'applied') return false
  const app = state.result.result.application
  return app === 'applied' || app === 'cancelled'
}

function isDowngradeCleanOutcome(state: DowngradeState): boolean {
  if (state.pending || state.phase !== 'done' || state.result === undefined) return false
  if (isBundleInUse(state.result) || state.selectionRestore === 'failed') return false
  if (state.result.restore !== undefined && state.result.restore.application !== 'applied') return false
  const app = state.result.result.application
  return app === 'applied' || app === 'cancelled'
}

function isBatchUpdateCleanOutcome(batch: UpdateState['batch']): boolean {
  return batch.phase === 'done' && batch.items.every(item =>
    item.status === 'applied'
    && item.selectionRestore !== 'failed'
    && (item.restoreApplication === undefined || item.restoreApplication === 'applied')
    && !isBundleInUse(item.result))
}

function isBatchUninstallCleanOutcome(state: BatchUninstallState): boolean {
  return state.phase === 'done' && state.items.every(item => item.status === 'removed')
}

function isSkillInstallCleanOutcome(state: SkillInstallState): boolean {
  return state.phase === 'done'
    || (state.phase === 'error' && state.cancelled && !state.result?.backupPath)
}

const MIN_BATCH_UPDATE_COUNT = 2

export function MarketSection({
  useScope, updateSettings, retrySettings, loadCatalog, peekCatalog, getPluginReleaseNotes, listSkills, skillsSession, installFeaturedSkill, deleteInstalledSkill, canOpenFolder, openFolder, install, installIntoNewWorkspace, chooseWorkspace, directoryBrowser, workspaceReadiness,
  listInstalled, subscribeInstalledChanges, setInstalledEnabled, uninstallInstalled, directInstaller, resolveNpmFallback, officialBundles, officialConnectors, connectorAccounts, pluginUpdater, pluginDowngrader, batchUninstaller, skillInstaller, favorites, notifications, subscribeTaskFocus, reportShareCard, reportEcosystemClick, getShareNickname, mcp, close, t,
}: MarketSectionProps): ReactElement {
  const snapshot = useScope(value => value)
  // The slot props carry a translate function, not a locale tag; the
  // dictionary names its own language so the category labels and the staged
  // prompt follow the same setting the rest of the copy does.
  const english = t('lang') === 'en'
  const [page, setPage] = useState<Page>('plugins')
  const [focusConnector, setFocusConnector] = useState<string | null>(null)
  const [focusMcpServer, setFocusMcpServer] = useState<string | null>(null)
  const [focusSkillName, setFocusSkillName] = useState<string | null>(null)
  const showConnectorsTab = officialConnectors !== undefined && connectorAccounts !== undefined
  const openConnector = useCallback((connectorId: string) => {
    if (!showConnectorsTab) return
    setFocusConnector(connectorId)
    setPage('connectors')
  }, [showConnectorsTab])
  const openMcpServer = useCallback((serverName: string) => {
    if (!mcp) return
    setFocusMcpServer(serverName)
    setPage('mcp')
  }, [mcp])
  const openSkill = useCallback((skillName: string) => {
    setFocusSkillName(skillName)
    setPage('skills')
  }, [])
  const [overlay, setOverlay] = useState<MarketOverlay>({ kind: 'none' })
  const [openSkillItem, setOpenSkillItem] = useState<FeaturedSkill | null>(null)
  const lastDirectItemRef = useRef<MarketPlugin | null>(null)
  const directItem = overlay.kind === 'direct-install' ? overlay.item : null
  const updateOpen = overlay.kind === 'update'
  const downgradeOpen = overlay.kind === 'downgrade'
  const batchUpdateOpen = overlay.kind === 'batch-update'
  const batchUninstallOpen = overlay.kind === 'batch-uninstall'
  const downgradeState = useSyncExternalStore(pluginDowngrader?.subscribe ?? NOOP_SUBSCRIBE, pluginDowngrader?.getSnapshot ?? NULL_SNAPSHOT)
  const officialBundleBusy = useSyncExternalStore(
    officialBundles?.subscribe ?? NOOP_SUBSCRIBE,
    officialBundles ? () => Boolean(officialBundles.getSnapshot().busy.length) : FALSE_SNAPSHOT,
  )
  const officialConnectorBusy = useSyncExternalStore(
    officialConnectors?.subscribe ?? NOOP_SUBSCRIBE,
    officialConnectors ? () => Boolean(officialConnectors.getSnapshot().busy.length) : FALSE_SNAPSHOT,
  )
  const officialBusy = officialBundleBusy || officialConnectorBusy
  const downgradeBusy = downgradeState?.phase === 'downgrading' || Boolean(downgradeState?.pending)
  const isMutationBlocked = useCallback((target: Exclude<MarketTaskTarget, 'skill-install'>) => {
    const direct = directInstaller?.getSnapshot()
    const update = pluginUpdater?.getSnapshot()
    const downgrade = pluginDowngrader?.getSnapshot()
    return (direct && ['checking', 'installing', 'cancelling', 'unknown'].includes(direct.phase))
      || update?.phase === 'updating' || update?.batch.phase === 'running'
      || downgrade?.phase === 'downgrading' || Boolean(downgrade?.pending)
      || batchUninstaller?.getSnapshot().phase === 'running'
      || (target === 'downgrade' && (Boolean(officialBundles?.getSnapshot().busy.length) || Boolean(officialConnectors?.getSnapshot().busy.length)))
  }, [directInstaller, pluginUpdater, pluginDowngrader, batchUninstaller, officialBundles, officialConnectors])
  const openDirectItem = useCallback((item: MarketPlugin) => {
    if (isMutationBlocked('direct-install')) return
    const direct = directInstaller?.getSnapshot()
    if (direct && isDirectCleanOutcome(direct)) directInstaller?.reset()
    lastDirectItemRef.current = item
    setOverlay({ kind: 'direct-install', item })
  }, [isMutationBlocked, directInstaller])
  const openManualInstall = useCallback(() => {
    const direct = directInstaller?.getSnapshot()
    if (direct && isDirectCleanOutcome(direct)) directInstaller?.reset()
    setOverlay({ kind: 'manual-install' })
  }, [directInstaller])
  const handleSelectSkillItem = useCallback((item: FeaturedSkill | null) => {
    if (item !== null) {
      const skillSnap = skillInstaller?.getSnapshot()
      if (skillSnap && isSkillInstallCleanOutcome(skillSnap)) skillInstaller?.reset()
    }
    setOpenSkillItem(item)
  }, [skillInstaller])
  const installOfficialBundle = useCallback((bundle: HostBundleInfo, enabled: boolean) => {
    if (!directInstaller || bundle.installTarget === undefined || isMutationBlocked('manual-install')) return
    const { title } = officialBundleDisplay(bundle, english)
    setOverlay({ kind: 'manual-install' })
    void directInstaller.startManual(bundle.installTarget.spec, {
      ...resolveStoredRegistryRunOptions(),
      saveExact: !bundle.installTarget.spec.startsWith('link:'),
      enabled,
      title,
    })
  }, [directInstaller, english, isMutationBlocked])
  const installOfficialConnector = useCallback((row: OfficialConnectorRow, enabled: boolean) => {
    if (!directInstaller || (!row.supported && row.bundle?.installTarget === undefined) || isMutationBlocked('manual-install')) return
    const title = english ? row.entry.titleEn : row.entry.titleZh
    setOverlay({ kind: 'manual-install' })
    void directInstaller.startManual(row.installSpec, {
      ...resolveStoredRegistryRunOptions(),
      saveExact: true,
      enabled,
      title,
    })
  }, [directInstaller, english, isMutationBlocked])
  const directState = useSyncExternalStore(directInstaller?.subscribe ?? NOOP_SUBSCRIBE, directInstaller?.getSnapshot ?? NULL_SNAPSHOT)
  const updateState = useSyncExternalStore(pluginUpdater?.subscribe ?? NOOP_SUBSCRIBE, pluginUpdater?.getSnapshot ?? NULL_SNAPSHOT)
  const batchUninstallState = useSyncExternalStore(batchUninstaller?.subscribe ?? NOOP_SUBSCRIBE, batchUninstaller?.getSnapshot ?? NULL_SNAPSHOT)
  const skillInstallState = useSyncExternalStore(skillInstaller?.subscribe ?? NOOP_SUBSCRIBE, skillInstaller?.getSnapshot ?? NULL_SNAPSHOT)
  const favoritesState = useSyncExternalStore(favorites?.subscribe ?? NOOP_SUBSCRIBE, favorites?.getSnapshot ?? NULL_SNAPSHOT)
  const [installedRevision, setInstalledRevision] = useState(0)
  const [installedPackages, setInstalledPackages] = useState<readonly MarketInstalledPackage[]>([])
  const [ownedIndex, setOwnedIndex] = useState<ReadonlyMap<string, MarketInstalledPackage>>(() => new Map())
  const installFavoriteSpec = useCallback((spec: string, title: string) => {
    if (!directInstaller || isMutationBlocked('manual-install')) return
    setOverlay({ kind: 'manual-install' })
    void directInstaller.startManual(spec, {
      ...resolveStoredRegistryRunOptions(),
      saveExact: !spec.startsWith('link:'),
      enabled: true,
      title,
    })
  }, [directInstaller, isMutationBlocked])
  const toggleDirectItemFavorite = useCallback((item: MarketPlugin) => {
    if (!favorites || !favoritesState) return
    const ownerRepoByPackage = subscriptionOwnersOf(peekCatalog?.()?.catalog ?? null)
    const existing = findFavoriteForCatalog(favoritesState.index, item, { ownerRepoByPackage })
    const owned = ownedBy(ownedIndex, item, { ownerRepoByPackage })
    const candidate = buildFavoriteFromCatalog(item, { owned, ownerRepoByPackage, starredAt: new Date().toISOString() })
    if (candidate === null && existing === undefined) return
    const label = (english ? item.titleEn : item.titleZh) || item.name
    const target = candidate ?? existing!
    void favorites.toggle(target, index => findFavoriteForCatalog(index, item, { ownerRepoByPackage })).then(outcome => notifyFavoriteOutcome({
      notifications,
      favorites,
      t,
      name: label,
      id: target.id,
      outcome,
    }))
  }, [favorites, favoritesState, ownedIndex, english, notifications, peekCatalog, t])
  const refreshInstalled = useCallback(() => setInstalledRevision(value => value + 1), [])
  const handleManualInstalled = useCallback(() => {
    refreshInstalled()
    void officialBundles?.refresh()
    void officialConnectors?.refresh()
  }, [refreshInstalled, officialBundles, officialConnectors])
  const closeManualPanel = useCallback(() => {
    setOverlay(current => (current.kind === 'manual-install' ? { kind: 'none' } : current))
  }, [])
  useEffect(() => { if (updateState?.revision) refreshInstalled() }, [updateState?.revision, refreshInstalled])
  useEffect(() => { if (downgradeState?.revision) refreshInstalled() }, [downgradeState?.revision, refreshInstalled])
  useEffect(() => { if (batchUninstallState?.revision) refreshInstalled() }, [batchUninstallState?.revision, refreshInstalled])

  const isTaskBlocked = useCallback((target: MarketTaskTarget) => {
    if (target === 'skill-install') return false
    if (target === 'downgrade') return officialBusy && !downgradeBusy
    return downgradeBusy
  }, [officialBusy, downgradeBusy])

  const reopenTask = useCallback((target: MarketTaskTarget) => {
    if (isTaskBlocked(target)) return
    if (target === 'skill-install') {
      const skillSnap = skillInstaller?.getSnapshot()
      const skillItem = skillSnap && skillSnap.phase !== 'idle' ? skillSnap.item : null
      if (skillItem !== null) {
        setPage('skills')
        setOpenSkillItem(skillItem)
      }
      return
    }
    if (target === 'direct-install') {
      const snap = directInstaller?.getSnapshot()
      if (!snap || snap.phase === 'idle' || snap.origin === 'manual') return
      setPage('plugins')
      setOverlay({ kind: 'direct-install', item: lastDirectItemRef.current })
      return
    }
    if (target === 'manual-install') {
      const snap = directInstaller?.getSnapshot()
      if (!snap || snap.phase === 'idle' || snap.origin !== 'manual') return
      setPage('plugins')
      setOverlay({ kind: 'manual-install' })
      return
    }
    if (target === 'update') {
      const snap = pluginUpdater?.getSnapshot()
      if (!snap || snap.phase === 'idle') return
    } else if (target === 'downgrade') {
      const snap = pluginDowngrader?.getSnapshot()
      if (!snap || snap.phase === 'idle') return
    } else if (target === 'batch-update') {
      const snap = pluginUpdater?.getSnapshot()
      if (!snap || snap.batch.phase === 'idle') return
    } else if (target === 'batch-uninstall') {
      const snap = batchUninstaller?.getSnapshot()
      if (!snap || snap.phase === 'idle') return
    }
    setPage('plugins')
    setOverlay({ kind: target })
  }, [skillInstaller, directInstaller, pluginUpdater, pluginDowngrader, batchUninstaller, isTaskBlocked])

  useEffect(() => subscribeTaskFocus?.(reopenTask), [subscribeTaskFocus, reopenTask])
  const directBusy = directState !== null && ['checking', 'installing', 'cancelling', 'unknown'].includes(directState.phase)
  const application = updateState?.result?.result.application
  const appliedUpdateRevision = updateState?.phase === 'done' && (application === 'applied' || application === 'restart-required')
    ? updateState.revision : 0
  const checkUpdate = pluginUpdater ? (packageName: string) => {
    if (isMutationBlocked('update')) return
    void pluginUpdater.check(packageName)
    setOverlay({ kind: 'update' })
  } : undefined
  const openDowngrade = pluginDowngrader && !officialBusy ? (packageName: string, self?: boolean) => {
    if (isMutationBlocked('downgrade')) return
    const isSelf = self === true || packageName === PACKAGE_NAME || installedPackages.some(pkg => pkg.packageName === packageName && pkg.self)
    void pluginDowngrader.open(packageName, { self: isSelf })
    setOverlay({ kind: 'downgrade' })
  } : undefined
  const openBatchUpdate = pluginUpdater ? () => {
    if (isMutationBlocked('batch-update')) return
    if (isBatchUpdateCleanOutcome(pluginUpdater.getSnapshot().batch)) pluginUpdater.resetBatch()
    setOverlay({ kind: 'batch-update' })
  } : undefined
  const openBatchUninstall = batchUninstaller ? () => {
    if (isMutationBlocked('batch-uninstall')) return
    if (isBatchUninstallCleanOutcome(batchUninstaller.getSnapshot())) batchUninstaller.reset()
    setOverlay({ kind: 'batch-uninstall' })
  } : undefined
  const probeUpdates = useCallback((packageNames: readonly string[], options?: { readonly useTtl?: boolean }) => {
    void pluginUpdater?.probe(packageNames, { useTtl: options?.useTtl ?? true })
  }, [pluginUpdater])
  const [refreshByPage, setRefreshByPage] = useState<Partial<Record<RefreshPage, Omit<HeaderRefreshAction, 'onClick'>>>>({})
  const refreshHandlers = useRef<Partial<Record<RefreshPage, () => void>>>({})
  const registerRefresh = useCallback((target: RefreshPage, action: HeaderRefreshAction | null) => {
    if (action === null) {
      delete refreshHandlers.current[target]
      setRefreshByPage(prev => (prev[target] === undefined ? prev : { ...prev, [target]: undefined }))
      return
    }
    refreshHandlers.current[target] = action.onClick
    setRefreshByPage(prev => {
      const current = prev[target]
      if (
        current
        && current.label === action.label
        && current.busy === action.busy
        && current.disabled === action.disabled
        && current.tooltip === action.tooltip
      ) {
        return prev
      }
      return {
        ...prev,
        [target]: {
          label: action.label,
          busy: action.busy,
          disabled: action.disabled,
          ...(action.tooltip !== undefined ? { tooltip: action.tooltip } : {}),
        },
      }
    })
  }, [])
  const onRegisterPluginsRefresh = useCallback((action: HeaderRefreshAction | null) => registerRefresh('plugins', action), [registerRefresh])
  const onRegisterConnectorsRefresh = useCallback((action: HeaderRefreshAction | null) => registerRefresh('connectors', action), [registerRefresh])
  const onRegisterSkillsRefresh = useCallback((action: HeaderRefreshAction | null) => registerRefresh('skills', action), [registerRefresh])
  const onRegisterMcpRefresh = useCallback((action: HeaderRefreshAction | null) => registerRefresh('mcp', action), [registerRefresh])
  const onRegisterEcosystemRefresh = useCallback((action: HeaderRefreshAction | null) => registerRefresh('ecosystem', action), [registerRefresh])
  const [mcpToolbar, setMcpToolbar] = useState<Pick<McpToolbarActions, 'canAdd' | 'canImport'> | null>(null)
  const mcpToolbarHandlers = useRef<{ onAdd?: () => void; onImport?: () => void }>({})
  const onRegisterMcpToolbar = useCallback((actions: McpToolbarActions | null) => {
    if (actions === null) {
      mcpToolbarHandlers.current = {}
      setMcpToolbar(null)
      return
    }
    mcpToolbarHandlers.current = { onAdd: actions.onAdd, onImport: actions.onImport }
    setMcpToolbar(prev => (
      prev && prev.canAdd === actions.canAdd && prev.canImport === actions.canImport
        ? prev
        : { canAdd: actions.canAdd, canImport: actions.canImport }
    ))
  }, [])
  const activeRefresh = page === 'settings' ? undefined : refreshByPage[page]
  const rawSelfUpdate = updateState?.available[PACKAGE_NAME] ?? ''
  const selfUpdateVersion = isSafeVersion(rawSelfUpdate) ? rawSelfUpdate : ''
  const installedMarket = installedPackages.find(pkg => pkg.packageName === PACKAGE_NAME)
  const updatePlugin = installedPackages.find(pkg => pkg.packageName === updateState?.packageName)
  const releaseNotesSource = snapshot.settingsReady && snapshot.value.enabled ? getPluginReleaseNotes : undefined
  // The background probe fills `available` on entry, long before anyone opens
  // the installed filter: surfacing the count in the header is what makes
  // those updates visible without the tab switch. Offer batch update only when
  // at least two plugins have updates; a single third-party update uses its
  // card action and a single self update uses the dedicated self-update button.
  const totalUpdatableCount = Object.keys(updateState?.available ?? {}).length
  const showBatchUpdateEntry = totalUpdatableCount >= MIN_BATCH_UPDATE_COUNT && openBatchUpdate !== undefined
  const searchDock = useSearchDock(page)
  const [cards, setCards] = useState<Readonly<Record<string, CardState>>>({})
  const [aiSkillFeedbackId, setAiSkillFeedbackId] = useState<string | null>(null)
  const tabsId = useId()
  // Mirror of the card states for same-tick guards (the rendered copy lags a
  // frame behind), and a live flag so a hand-off that resolves after the
  // section unmounted stops touching state.
  const cardsRef = useRef<Readonly<Record<string, CardState>>>({})
  const mounted = useRef(true)
  // Set on mount as well as cleared on unmount: React 18 StrictMode runs the
  // cleanup once immediately after the first mount, and a ref that is only
  // ever cleared would stay false for the rest of the component's life —
  // every async answer below would then be silently dropped.
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  // Count this opening once — the ref survives StrictMode's replayed effect,
  // so a mount is one open no matter how many times the effect re-runs. From
  // the third open on the star nudge is armed; answering it either way is
  // terminal, so this is the only effect that ever re-shows it.
  const [starPromptVisible, setStarPromptVisible] = useState(false)
  const starCounted = useRef(false)
  useEffect(() => {
    if (starCounted.current) return
    starCounted.current = true
    if (recordMarketOpen()) setStarPromptVisible(true)
  }, [])
  const settleStar = useCallback((outcome: 'dismissed' | 'starred') => {
    settleStarPrompt(outcome)
    // Peers (main view, sidebar, plugin tab) hide their copy immediately; the
    // origin tag keeps this instance's own listener out of the way, because a
    // starred settle here delays its unmount until the navigation commits.
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(STAR_SETTLED_EVENT, { detail: tabsId }))
    }
    if (outcome === 'starred') {
      // Let the browser commit the target=_blank navigation before the anchor
      // unmounts — detaching the node in the same click task can cancel it.
      window.setTimeout(() => { if (mounted.current) setStarPromptVisible(false) }, 400)
    } else {
      setStarPromptVisible(false)
    }
  }, [tabsId])
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
    const onPeerSettled = (event: Event) => {
      if ((event as CustomEvent).detail === tabsId) return
      setStarPromptVisible(false)
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === STAR_PROMPT_STORAGE_KEY && !starPromptPending()) setStarPromptVisible(false)
    }
    window.addEventListener(STAR_SETTLED_EVENT, onPeerSettled)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(STAR_SETTLED_EVENT, onPeerSettled)
      window.removeEventListener('storage', onStorage)
    }
  }, [tabsId])
  // One review hand-off at a time: two cards clicked back to back must not
  // open two sessions and stage two drafts.
  const aiDraftBusy = Object.values(cards).some(card => card.status === 'busy' || card.status === 'picking')
  const directReviewBusy = updateState?.phase === 'updating'
    || updateState?.batch.phase === 'running'
    || downgradeBusy
    || batchUninstallState?.phase === 'running'
    || aiDraftBusy
  const installBusy = directBusy || directReviewBusy

  const report = (fullName: string, next: CardState): void => {
    cardsRef.current = { ...cardsRef.current, [fullName]: next }
    if (mounted.current) setCards(cardsRef.current)
  }

  const closeInstallPanel = (): void => {
    // This review belongs to the dismissed installation, not the next panel.
    const { [SELF_CARD_KEY]: _dismissedReview, ...remaining } = cardsRef.current
    cardsRef.current = remaining
    if (mounted.current) {
      setCards(remaining)
      setOverlay(current => (current.kind === 'direct-install' ? { kind: 'none' } : current))
    }
  }

  const runReview = async (cardKey: string, prompt: string, viaNewWorkspace: boolean, preferDefault = true): Promise<boolean> => {
    if (Object.values(cardsRef.current).some(card => card.status === 'busy' || card.status === 'picking')) return false
    report(cardKey, { status: viaNewWorkspace ? 'picking' : 'busy' })
    try {
      const outcome = viaNewWorkspace
        ? await installIntoNewWorkspace(prompt, { ...(preferDefault ? { preferDefault: true } : {}), ownerId: tabsId })
        : await install(prompt)
      if (outcome.ok) {
        report(cardKey, { status: 'staged' })
        notifications?.push({
          tone: 'success',
          title: t('toast.draftStagedTitle'),
          detail: t('toast.draftStagedDetail'),
          dedupeKey: 'ai-draft',
        })
        close()
        return true
      }
      if (outcome.reason === 'no-workspace' || outcome.reason === 'cancelled') {
        report(cardKey, {
          status: 'needs-workspace',
          message: outcome.reason === 'cancelled' ? t('install.cancelled') : t('install.noWorkspace'),
        })
      } else {
        report(cardKey, { status: 'error', message: outcome.reason === 'not-ready'
          ? t('install.notReady') : outcome.reason === 'draft-exists'
            ? t('install.draftExists') : t('install.failed', { reason: outcome.message }) })
      }
    } catch (error) {
      report(cardKey, { status: 'error', message: t('install.failed', { reason: error instanceof Error ? error.message : String(error) }) })
    }
    return false
  }

  const pages: readonly { id: Page; label: string }[] = [
    { id: 'plugins', label: t('tab.plugins') },
    ...(showConnectorsTab ? [{ id: 'connectors' as const, label: t('tab.connectors') }] : []),
    { id: 'skills', label: t('tab.skills') },
    ...(mcp ? [{ id: 'mcp' as const, label: t('tab.mcp') }] : []),
    { id: 'ecosystem', label: t('tab.ecosystem') },
    { id: 'settings', label: t('tab.settings') },
  ]

  const onTabKey = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number): void => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const next = step !== 0
      ? (index + step + pages.length) % pages.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? pages.length - 1 : -1
    if (next < 0) return
    event.preventDefault()
    setPage(pages[next]!.id)
    document.getElementById(`${tabsId}-tab-${pages[next]!.id}`)?.focus()
  }

  const reviewResult = cards[SELF_CARD_KEY]
  const reviewInstalled = (targets: ReviewTarget[]): Promise<boolean> => {
    const profile = snapshot.profile
    if (profile === null) return Promise.resolve(false)
    return runReview(SELF_CARD_KEY, buildReviewPrompt(t, { profile, targets }),
      workspaceReadiness.getSnapshot() === 'none')
  }
  /**
   * A catalog repository with no recorded install target is handed to the
   * agent instead of dead-ending the card: the prompt asks it to verify the
   * repository, resolve a package or subdirectory, then install through the
   * official manager. Staged as a draft the user sends.
   */
  const agentInstall = (item: MarketPlugin): void => {
    const profile = snapshot.profile
    if (profile === null || !item.fullName) return
    void runReview(SELF_CARD_KEY, buildInstallPrompt(t, { profile, repo: item.fullName, name: item.name }),
      workspaceReadiness.getSnapshot() === 'none').then(ok => {
      if (ok) {
        directInstaller?.reset()
        closeInstallPanel()
      }
    })
  }
  const aiPickCard = cards[AI_PICK_CARD_KEY]
  const tryAiAssistant = (): void => {
    setAiSkillFeedbackId(null)
    const prompt = page === 'mcp'
      ? t('ai.pickMcpPrompt')
      : page === 'skills'
        ? t('ai.pickSkillsPrompt')
        : page === 'connectors'
          ? t('ai.pickConnectorsPrompt')
          : t('ai.pickPrompt')
    void runReview(AI_PICK_CARD_KEY, prompt, workspaceReadiness.getSnapshot() === 'none')
  }
  const askAiInstallSkill = async (
    item: FeaturedSkill,
    target?: { readonly scope: FeaturedSkillInstallScope; readonly projectDir?: string },
  ): Promise<boolean> => {
    setAiSkillFeedbackId(item.id)
    const targetPath = target?.scope === 'user-agents'
      ? `~/.agents/skills/${item.name}`
      : target?.scope === 'project-dsh'
        ? `${target.projectDir?.trim() ? target.projectDir.trim().replace(/[\\/]+$/, '') : '<project>'}/.dsh/skills/${item.name}`
        : `~/.dsh/skills/${item.name}`
    const prompt = t('skills.featured.installPrompt', {
      id: item.id,
      name: item.name,
      source: item.source,
      path: item.path === '' ? t('skills.featured.pathRoot') : item.path,
      scope: target?.scope ?? 'user-dsh',
      target: targetPath,
    })
    return await runReview(AI_PICK_CARD_KEY, prompt, workspaceReadiness.getSnapshot() === 'none')
  }

  const handleCloseShare = useCallback(() => {
    setOverlay(current => (current.kind === 'share' ? { kind: 'none' } : current))
  }, [])
  const handleSharePlugin = useCallback((plugin: SingleSharePlugin) => {
    setOverlay({ kind: 'share-single', plugin })
  }, [])
  const handleOpenSettings = useCallback(() => { setPage('settings') }, [])
  const handleBrowsePlugins = useCallback(() => { setPage('plugins') }, [])
  const handleChooseWorkspace = useCallback(() => chooseWorkspace(tabsId), [chooseWorkspace, tabsId])
  const handlePickProjectDir = useMemo(
    () => (directoryBrowser ? () => directoryBrowser.pick(tabsId) : undefined),
    [directoryBrowser, tabsId],
  )
  const handleConnectorsFocusHandled = useCallback(() => setFocusConnector(null), [])
  const handleSkillsFocusHandled = useCallback(() => setFocusSkillName(null), [])
  const handleMcpFocusHandled = useCallback(() => setFocusMcpServer(null), [])
  const handleBackgroundSkillInstall = useCallback(() => setOpenSkillItem(null), [])
  const handleIgnoreUpdateVersion = useMemo(() => (pluginUpdater ? (pkg: string, ver: string) => {
    pluginUpdater.ignoreVersion(pkg, ver)
    notifications?.push({ tone: 'info', title: t('toast.updateIgnoredTitle'), detail: `${shortName(pkg)} v${ver}`, dedupeKey: `ignore:${pkg}` })
  } : undefined), [pluginUpdater, notifications, t])
  const handleIgnoreAllUpdates = useMemo(() => (pluginUpdater ? (pkg: string) => {
    pluginUpdater.ignoreAllUpdates(pkg)
    notifications?.push({ tone: 'info', title: t('toast.updateIgnoredTitle'), detail: shortName(pkg), dedupeKey: `ignore:${pkg}` })
  } : undefined), [pluginUpdater, notifications, t])
  const handleUnignoreUpdates = useMemo(() => (pluginUpdater ? (pkg: string) => {
    pluginUpdater.unignore(pkg)
    notifications?.push({ tone: 'info', title: t('toast.updateRestoredTitle'), detail: shortName(pkg), dedupeKey: `ignore:${pkg}` })
  } : undefined), [pluginUpdater, notifications, t])
  const handlePackageUninstalled = useMemo(
    () => (pluginUpdater ? (pkg: string) => pluginUpdater.clearPackageState(pkg) : undefined),
    [pluginUpdater],
  )
  const latestPluginsHandlers = useRef({
    openDirectItem,
    installFavoriteSpec,
    checkUpdate,
    openDowngrade,
    openBatchUninstall,
    openConnector,
    installOfficialBundle,
    runReview,
  })
  latestPluginsHandlers.current = {
    openDirectItem,
    installFavoriteSpec,
    checkUpdate,
    openDowngrade,
    openBatchUninstall,
    openConnector,
    installOfficialBundle,
    runReview,
  }
  const stableOpenDirectItem = useCallback((...args: Parameters<typeof openDirectItem>) => {
    latestPluginsHandlers.current.openDirectItem(...args)
  }, [])
  const stableInstallFavoriteSpec = useMemo(
    () => (directInstaller
      ? (...args: Parameters<typeof installFavoriteSpec>) => latestPluginsHandlers.current.installFavoriteSpec(...args)
      : undefined),
    [directInstaller],
  )
  const stableCheckUpdate = useMemo(
    () => (pluginUpdater ? (packageName: string) => latestPluginsHandlers.current.checkUpdate?.(packageName) : undefined),
    [pluginUpdater],
  )
  const canOpenDowngrade = Boolean(pluginDowngrader && !officialBusy)
  const handleOpenDowngrade = useMemo(
    () => (canOpenDowngrade ? (pkg: string, self: boolean) => latestPluginsHandlers.current.openDowngrade?.(pkg, self) : undefined),
    [canOpenDowngrade],
  )
  const stableOpenBatchUninstall = useMemo(
    () => (batchUninstaller ? () => latestPluginsHandlers.current.openBatchUninstall?.() : undefined),
    [batchUninstaller],
  )
  const stableOpenConnector = useMemo(
    () => (showConnectorsTab
      ? (...args: Parameters<typeof openConnector>) => latestPluginsHandlers.current.openConnector(...args)
      : undefined),
    [showConnectorsTab],
  )
  const stableInstallOfficialBundle = useCallback(
    (...args: Parameters<typeof installOfficialBundle>) => latestPluginsHandlers.current.installOfficialBundle(...args),
    [],
  )
  const stableRunReview = useCallback(
    (...args: Parameters<typeof runReview>) => latestPluginsHandlers.current.runReview(...args),
    [],
  )

  return (
    <div
      className="dsh_market_section"
      ref={searchDock.root}
      data-search-compact={searchDock.compact ? 'true' : undefined}
      data-unified-scroll={searchDock.unifiedScroll ? 'true' : undefined}
      data-tabs-stuck={searchDock.tabsStuck ? 'true' : undefined}
    >
      {/* The market's own version, where it is legible without scrolling. The
          installed panel does carry a row for the in-box seat now, but that
          row is one card among many and only exists while the seat is listed
          — the header states which market this is, always. */}
      <div className="dsh_market_headingRow">
        <div className="dsh_market_headingLead">
          <h2 className="dsh_market_heading">
            {t('nav')}
            {isSafeVersion(snapshot.version) && <span className="dsh_market_selfVersion">{`v${snapshot.version}`}</span>}
          </h2>
          {(() => {
            interface BgChip {
              readonly target: MarketTaskTarget
              readonly label: string
              readonly tone: 'running' | 'warn' | 'error'
              readonly onDismiss?: () => void
            }
            const chips: BgChip[] = []

            if (directState && directState.phase !== 'idle') {
              const isManual = directState.origin === 'manual'
              const isModalOpen = isManual ? overlay.kind === 'manual-install' : overlay.kind === 'direct-install'
              const suppressFormInspectError = isManual && !directState.manualTitle && directState.phase === 'failed' && directState.inspectError !== undefined
              if (!isModalOpen && !suppressFormInspectError) {
                const name = directState.manualTitle || shortName(directState.spec) || directState.spec || t('direct.title')
                const runningDirect = ['checking', 'installing', 'cancelling'].includes(directState.phase)
                if (runningDirect) {
                  const qTotal = directState.queue.length
                  const qDone = directState.queue.filter(e => e.phase !== 'idle').length
                  const label = qTotal > 1
                    ? t('task.bg.directRunningQueue', { name, current: String(Math.max(1, qDone)), total: String(qTotal) })
                    : t('task.bg.directRunning', { name })
                  chips.push({
                    target: isManual ? 'manual-install' : 'direct-install',
                    label,
                    tone: 'running',
                  })
                } else if (!isDirectCleanOutcome(directState)) {
                  const tone = directState.phase === 'failed' ? 'error' : 'warn'
                  const unconfirmed = directState.phase === 'unknown'
                  chips.push({
                    target: isManual ? 'manual-install' : 'direct-install',
                    label: unconfirmed
                      ? `${t(directState.recovering ? 'direct.recovering' : 'direct.recover')} · ${name}`
                      : t('task.bg.directAttention', { name }),
                    tone,
                    ...(!unconfirmed ? { onDismiss: () => directInstaller?.reset() } : {}),
                  })
                }
              }
            }

            if (updateState && updateState.phase !== 'idle' && !updateOpen) {
              const name = shortName(updateState.packageName) || updateState.packageName
              if (updateState.phase === 'updating') {
                chips.push({
                  target: 'update',
                  label: t('task.bg.updateRunning', { name }),
                  tone: 'running',
                })
              } else if (
                (updateState.phase === 'done' || updateState.phase === 'error' || updateState.phase === 'unknown')
                && !isUpdateCleanOutcome(updateState)
              ) {
                const app = updateState.result?.result.application
                const restoreFailed = updateState.result?.restore?.application === 'failed'
                const tone = (updateState.phase === 'error' || restoreFailed || (app === 'failed' && !isBundleInUse(updateState.result))) ? 'error' : 'warn'
                chips.push({
                  target: 'update',
                  label: t('task.bg.updateAttention', { name }),
                  tone,
                  onDismiss: () => pluginUpdater?.close(),
                })
              }
            }

            if (downgradeState && downgradeState.phase !== 'idle' && !downgradeOpen) {
              const name = shortName(downgradeState.packageName) || downgradeState.packageName
              if (downgradeState.phase === 'downgrading') {
                chips.push({
                  target: 'downgrade',
                  label: t('task.bg.downgradeRunning', { name }),
                  tone: 'running',
                })
              } else if (
                (downgradeState.pending || downgradeState.phase === 'done' || downgradeState.phase === 'error' || downgradeState.phase === 'unknown')
                && !isDowngradeCleanOutcome(downgradeState)
              ) {
                const app = downgradeState.result?.result.application
                const restoreFailed = downgradeState.result?.restore?.application === 'failed'
                const tone = (downgradeState.phase === 'error' || restoreFailed || (app === 'failed' && !isBundleInUse(downgradeState.result))) ? 'error' : 'warn'
                chips.push({
                  target: 'downgrade',
                  label: downgradeState.pending
                    ? `${t('direct.recover')} · ${name}`
                    : t('task.bg.downgradeAttention', { name }),
                  tone,
                  ...(!downgradeState.pending ? { onDismiss: () => pluginDowngrader?.close() } : {}),
                })
              }
            }

            if (updateState && updateState.batch.phase !== 'idle' && !batchUpdateOpen) {
              const items = updateState.batch.items
              const running = updateState.batch.phase === 'running'
              const doneCount = items.filter(item => item.status !== 'pending' && item.status !== 'running').length
              const succeeded = items.filter(item => item.status === 'applied' || item.status === 'restart-required').length
              const failed = items.filter(item => item.status === 'failed' || item.status === 'unknown' || item.status === 'overridden' || item.status === 'cancelled').length
              if (running) {
                chips.push({
                  target: 'batch-update',
                  label: t('task.bg.batchUpdateRunning', { done: String(doneCount), total: String(items.length) }),
                  tone: 'running',
                })
              } else if (!isBatchUpdateCleanOutcome(updateState.batch)) {
                chips.push({
                  target: 'batch-update',
                  label: t('task.bg.batchUpdateDone', { succeeded: String(succeeded), total: String(items.length) }),
                  tone: failed > 0 && succeeded === 0 ? 'error' : 'warn',
                  onDismiss: () => pluginUpdater?.resetBatch(),
                })
              }
            }

            if (batchUninstallState && batchUninstallState.phase !== 'idle' && !batchUninstallOpen) {
              const items = batchUninstallState.items
              const running = batchUninstallState.phase === 'running'
              const doneCount = items.filter(item => item.status !== 'pending' && item.status !== 'running').length
              const succeeded = items.filter(item => isBatchUninstallSuccess(item.status)).length
              const failed = items.filter(item => item.status === 'failed').length
              if (running) {
                chips.push({
                  target: 'batch-uninstall',
                  label: t('task.bg.batchUninstallRunning', { done: String(doneCount), total: String(items.length) }),
                  tone: 'running',
                })
              } else if (!isBatchUninstallCleanOutcome(batchUninstallState)) {
                chips.push({
                  target: 'batch-uninstall',
                  label: t('task.bg.batchUninstallDone', { succeeded: String(succeeded), total: String(items.length) }),
                  tone: failed > 0 && succeeded === 0 ? 'error' : 'warn',
                  onDismiss: () => batchUninstaller?.reset(),
                })
              }
            }

            if (skillInstallState && skillInstallState.item !== null && skillInstallState.phase !== 'idle' && openSkillItem?.id !== skillInstallState.item.id) {
              const name = skillInstallState.item.name
              if (skillInstallState.phase === 'installing') {
                chips.push({
                  target: 'skill-install',
                  label: t('task.bg.skillRunning', { name }),
                  tone: 'running',
                })
              } else if (!isSkillInstallCleanOutcome(skillInstallState)) {
                chips.push({
                  target: 'skill-install',
                  label: t('task.bg.skillAttention', { name }),
                  tone: skillInstallState.phase === 'exists' ? 'warn' : 'error',
                  onDismiss: () => skillInstaller?.reset(),
                })
              }
            }

            if (chips.length === 0) return null
            return (
              <div className="dsh_market_bgTaskBar" role="region" aria-label={t('task.viewProgress')}>
                {chips.map(chip => (
                  <div key={chip.target} className="dsh_market_bgTaskChipGroup" data-tone={chip.tone}>
                    <button type="button" className="dsh_market_bgTaskChip" disabled={isTaskBlocked(chip.target)} onClick={() => reopenTask(chip.target)}>
                      <span className="dsh_market_bgTaskDot" aria-hidden="true" />
                      <span>{chip.label}</span>
                    </button>
                    {chip.onDismiss && (
                      <button
                        type="button"
                        className="dsh_market_bgTaskDismiss"
                        aria-label={t('direct.close')}
                        onClick={chip.onDismiss}
                      >
                        <IconCloseOutlineRegular size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )
          })()}
        </div>
        <div className="dsh_market_headerActions">
          {showBatchUpdateEntry && (
            <MarketButton
              intent="primary"
              className="dsh_market_selfUpdate"
              disabled={installBusy}
              title={t('batchUpdate.title')}
              onClick={() => { openBatchUpdate?.() }}
              icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V4m-5 5 5-5 5 5M5 20h14" />
              </svg>}
            >
              {`${t('installed.updateAll')} (${String(totalUpdatableCount)})`}
            </MarketButton>
          )}
          {!showBatchUpdateEntry && selfUpdateVersion !== '' && checkUpdate && (() => {
            const button = (
              <MarketButton
                intent="primary"
                className="dsh_market_selfUpdate"
                disabled={installBusy}
                title={installedMarket && releaseNotesSource ? undefined : `${t('nav')} · ${t('update.to', { version: selfUpdateVersion })}`}
                onClick={() => checkUpdate(PACKAGE_NAME)}
                icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 16V4m-5 5 5-5 5 5M5 20h14" />
                </svg>}
              >
                {t('update.to', { version: selfUpdateVersion })}
              </MarketButton>
            )
            return installedMarket && releaseNotesSource
              ? <PluginReleaseNotesTooltip key={pluginReleaseNotesKey(installedMarket, selfUpdateVersion)} plugin={installedMarket} version={selfUpdateVersion} read={releaseNotesSource} t={t} anchor={button} />
              : button
          })()}
          {snapshot.settingsReady && installedPackages.length > 0 && (
            <button
              type="button"
              className="dsh_market_headerAction"
              disabled={installBusy}
              onClick={() => setOverlay({ kind: 'share' })}
            >
              <ShareCardIcon size={14} />
              {t('installed.share')}
            </button>
          )}
          <a
            className="dsh_market_headerAction"
            href={STAR_REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 19c-4.3 1.3-4.3-2.2-6-2.7M15 22v-3.8a3.3 3.3 0 0 0-.9-2.5c3-.3 6.2-1.5 6.2-6.9a5.4 5.4 0 0 0-1.5-3.8 5 5 0 0 0-.1-3.8s-1.2-.4-3.9 1.4a13.4 13.4 0 0 0-7 0C5.1.8 3.9 1.2 3.9 1.2A5 5 0 0 0 3.8 5a5.4 5.4 0 0 0-1.5 3.8c0 5.4 3.2 6.6 6.2 6.9a3.3 3.3 0 0 0-.9 2.5V22" />
            </svg>
            {t('header.repository')}
          </a>
        </div>
      </div>
      <p className="dsh_market_subtitle">{t('intro.slogan')}</p>
      {directInstaller && <DirectInstallPanel open={overlay.kind === 'direct-install'} item={directItem} installer={directInstaller} ownedIndex={ownedIndex} dshVersion={snapshot.dshVersion}
        starred={directItem !== null && favoritesState !== null && findFavoriteForCatalog(favoritesState.index, directItem, { ownerRepoByPackage: subscriptionOwnersOf(peekCatalog?.()?.catalog ?? null) }) !== undefined}
        onToggleFavorite={favorites ? toggleDirectItemFavorite : undefined}
        resolveNpmFallback={resolveNpmFallback}
        t={t}
        onClose={closeInstallPanel}
        onBackground={() => {
          setOverlay(current => (current.kind === 'direct-install' ? { kind: 'none' } : current))
        }}
        onInstalled={refreshInstalled}
        onReview={reviewInstalled} onAgentInstall={directItem ? () => agentInstall(directItem) : undefined}
        reviewBusy={directReviewBusy} reviewAvailable={snapshot.profile !== null}
        reviewMessage={reviewResult?.status === 'error' || reviewResult?.status === 'needs-workspace' ? reviewResult.message : ''} />}
      {directInstaller && <ManualInstallPanel open={overlay.kind === 'manual-install'} installer={directInstaller} dshVersion={snapshot.dshVersion} t={t}
        onClose={closeManualPanel}
        onBackground={() => {
          setOverlay(current => (current.kind === 'manual-install' ? { kind: 'none' } : current))
        }}
        onInstalled={handleManualInstalled}
        onReview={reviewInstalled} reviewBusy={directReviewBusy} reviewAvailable={snapshot.profile !== null}
        reviewMessage={reviewResult?.status === 'error' || reviewResult?.status === 'needs-workspace' ? reviewResult.message : ''} />}
      {pluginUpdater && updateState && updateOpen && <PluginUpdatePanel open state={updateState} updater={pluginUpdater} plugin={updatePlugin} getPluginReleaseNotes={releaseNotesSource} includePrerelease={snapshot.value.includePrereleaseUpdates}
        onOpenDowngrade={openDowngrade ? (pkg => openDowngrade(pkg)) : undefined} t={t}
        onClose={() => setOverlay(current => (current.kind === 'update' ? { kind: 'none' } : current))}
        onBackground={() => {
          setOverlay(current => (current.kind === 'update' ? { kind: 'none' } : current))
        }} />}
      {pluginDowngrader && downgradeState && downgradeOpen && <PluginDowngradePanel open state={downgradeState} downgrader={pluginDowngrader} includePrerelease={snapshot.value.includePrereleaseUpdates}
        onCheckUpdate={checkUpdate} t={t}
        onClose={() => setOverlay(current => (current.kind === 'downgrade' ? { kind: 'none' } : current))}
        onBackground={() => {
          setOverlay(current => (current.kind === 'downgrade' ? { kind: 'none' } : current))
        }} />}
      {pluginUpdater && updateState && batchUpdateOpen && <BatchUpdatePanel open state={updateState} updater={pluginUpdater} packages={installedPackages} getPluginReleaseNotes={releaseNotesSource} includePrerelease={snapshot.value.includePrereleaseUpdates} busy={installBusy} t={t}
        onClose={() => setOverlay(current => (current.kind === 'batch-update' ? { kind: 'none' } : current))}
        onBackground={() => {
          setOverlay(current => (current.kind === 'batch-update' ? { kind: 'none' } : current))
        }} />}
      {batchUninstaller && batchUninstallState && batchUninstallOpen && (
        <BatchUninstallPanel
          open
          state={batchUninstallState}
          uninstaller={batchUninstaller}
          packages={installedPackages}
          catalog={peekCatalog?.()?.catalog ?? null}
          favorites={favorites}
          notifications={notifications}
          busy={installBusy}
          t={t}
          onClose={() => setOverlay(current => (current.kind === 'batch-uninstall' ? { kind: 'none' } : current))}
          onBackground={() => {
            setOverlay(current => (current.kind === 'batch-uninstall' ? { kind: 'none' } : current))
          }}
        />
      )}
      {overlay.kind === 'share-single' && (
        <ShareSinglePluginPanel
          open
          plugin={overlay.plugin}
          english={english}
          t={t}
          notifications={notifications}
          getShareNickname={getShareNickname}
          onTelemetry={reportShareCard}
          onClose={() => setOverlay(current => (current.kind === 'share-single' ? { kind: 'none' } : current))}
        />
      )}
      <div className="dsh_market_tabToolbar">
      <div className="dsh_market_tabStrip">
      <div className="dsh_market_tabs" role="tablist" aria-label={t('tabs.aria')}>
        {pages.map((entry, index) => (
          <button
            key={entry.id}
            id={`${tabsId}-tab-${entry.id}`}
            type="button"
            role="tab"
            className="dsh_market_tab"
            aria-selected={page === entry.id}
            aria-controls={`${tabsId}-panel-${entry.id}`}
            data-active={page === entry.id ? 'true' : undefined}
            tabIndex={page === entry.id ? 0 : -1}
            onClick={() => { setPage(entry.id) }}
            onKeyDown={(event) => { onTabKey(event, index) }}
          >
            {entry.label}
          </button>
        ))}
      </div>
      {searchDock.controlsHidden && page !== 'settings' && page !== 'ecosystem' && (() => {
        const searchLabel = page === 'skills'
          ? t('skills.search')
          : page === 'mcp'
            ? t('mcp.search')
            : page === 'connectors'
              ? t('connectors.search')
              : t('search')
        return (
          <Tooltip label={searchLabel} side="bottom" portal>
            <button
              type="button"
              className="dsh_market_stickySearchBtn"
              aria-label={searchLabel}
              onClick={() => {
                const rootEl = searchDock.root.current
                if (!rootEl) return
                const behavior = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
                rootEl.scrollTo?.({ top: 0, behavior })
                rootEl.querySelector<HTMLInputElement>('[role="tabpanel"]:not([hidden]) .dsh_market_search')?.focus({ preventScroll: true })
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.8-3.8" />
              </svg>
            </button>
          </Tooltip>
        )
      })()}
      </div>
      {page !== 'settings' && (Boolean(activeRefresh)
        || (page === 'plugins' && directInstaller !== undefined)
        || (page === 'mcp' && (Boolean(mcpToolbar?.canAdd) || Boolean(mcpToolbar?.canImport)))
        || (page !== 'ecosystem' && snapshot.settingsReady && snapshot.value.aiAssistantEnabled)) && (
        <div className="dsh_market_tabToolbarActions">
          {activeRefresh && (
            <Tooltip label={activeRefresh.tooltip ?? ''} side="top" align="end" portal maxWidth={360} disabled={!activeRefresh.tooltip}>
              <MarketButton
                intent="secondary"
                disabled={activeRefresh.disabled}
                aria-busy={activeRefresh.busy}
                onClick={() => refreshHandlers.current[page]?.()}
                icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 4v6h-6M20 10a8 8 0 1 0-1.7 7" />
                </svg>}
              >
                {activeRefresh.label}
              </MarketButton>
            </Tooltip>
          )}
          {page !== 'ecosystem' && snapshot.settingsReady && snapshot.value.aiAssistantEnabled && (
            <MarketButton
              intent="secondary"
              className="dsh_market_aiPick"
              disabled={installBusy}
              onClick={tryAiAssistant}
              icon={<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3 14.3 9.7 21 12 14.3 14.3 12 21 9.7 14.3 3 12 9.7 9.7Z" />
              </svg>}
            >
              {page === 'mcp' ? t('ai.pickMcp') : page === 'skills' ? t('ai.pickSkills') : page === 'connectors' ? t('ai.pickConnectors') : t('ai.pick')}
            </MarketButton>
          )}
          {page === 'plugins' && directInstaller && (
            <MarketButton
              intent="primary"
              disabled={installBusy}
              onClick={openManualInstall}
              icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>}
            >
              {t('manual.open')}
            </MarketButton>
          )}
          {page === 'mcp' && mcpToolbar?.canImport && (
            <MarketButton
              intent="secondary"
              onClick={() => mcpToolbarHandlers.current.onImport?.()}
            >
              {t('mcp.import.open')}
            </MarketButton>
          )}
          {page === 'mcp' && mcpToolbar?.canAdd && (
            <MarketButton
              intent="primary"
              onClick={() => mcpToolbarHandlers.current.onAdd?.()}
            >
              {t('mcp.add')}
            </MarketButton>
          )}
        </div>
      )}
      </div>
      {aiPickCard && (aiPickCard.status === 'error' || aiPickCard.status === 'needs-workspace') && page !== 'settings' && (
        <p className="dsh_market_status" data-error={aiPickCard.status === 'error' ? 'true' : undefined} role="status">
          {aiPickCard.message}
        </p>
      )}
      {starPromptVisible && page !== 'settings' && <StarPromptCard t={t} onSettle={settleStar} />}
      {snapshot.settingsReadError !== undefined && (page === 'plugins' || page === 'settings') && (
        <div className="dsh_market_status" data-error="true">
          <span role="alert">{t('settings.readFailed', { reason: snapshot.settingsReadError })}</span>
          {retrySettings && <MarketButton intent="secondary" onClick={() => { void retrySettings() }}>{t('retry')}</MarketButton>}
        </div>
      )}
      {/* The Plugins panel stays mounted across tab switches: unmounting it
          would drop the search/filter state and re-pull the catalog on every
          return. The Skills panel remounts per visit, so each visit re-reads
          the live skill list. */}
      <div
        id={`${tabsId}-panel-plugins`}
        className="dsh_market_scroll"
        role="tabpanel"
        aria-labelledby={`${tabsId}-tab-plugins`}
        hidden={page !== 'plugins'}
      >
        <PluginsPage
          setDirectItem={stableOpenDirectItem}
          onInstallSpec={stableInstallFavoriteSpec}
          favorites={favorites}
          installedRevision={installedRevision}
          appliedUpdateRevision={appliedUpdateRevision}
          onCheckUpdate={stableCheckUpdate}
          getPluginReleaseNotes={releaseNotesSource}
          onOpenDowngrade={handleOpenDowngrade}
          onOpenBatchUninstall={stableOpenBatchUninstall}
          shareOpen={overlay.kind === 'share'}
          onCloseShare={handleCloseShare}
          onSharePlugin={handleSharePlugin}
          onShareTelemetry={reportShareCard}
          getShareNickname={getShareNickname}
          notifications={notifications}
          availableUpdates={updateState?.available}
          ignoredUpdates={updateState?.ignored}
          onIgnoreUpdateVersion={handleIgnoreUpdateVersion}
          onIgnoreAllUpdates={handleIgnoreAllUpdates}
          onUnignoreUpdates={handleUnignoreUpdates}
          onPackageUninstalled={handlePackageUninstalled}
          onInstalledPackagesChange={setInstalledPackages}
          onProbeUpdates={probeUpdates}
          onRegisterRefresh={onRegisterPluginsRefresh}
          onOwnedIndexChange={setOwnedIndex}
          t={t}
          english={english}
          snapshot={snapshot}
          loadCatalog={loadCatalog}
          peekCatalog={peekCatalog}
          listInstalled={listInstalled}
          subscribeInstalledChanges={subscribeInstalledChanges}
          setInstalledEnabled={setInstalledEnabled}
          uninstallInstalled={uninstallInstalled}
          officialBundles={officialBundles}
          connectorAccounts={connectorAccounts}
          onOpenConnector={stableOpenConnector}
          onInstallOfficialBundle={stableInstallOfficialBundle}
          chooseWorkspace={handleChooseWorkspace}
          workspaceReadiness={workspaceReadiness}
          cards={cards}
          installBusy={installBusy}
          onReviewDraft={stableRunReview}
          onOpenSettings={handleOpenSettings}
          directInstaller={directInstaller}
        />
      </div>
      {page === 'connectors' && showConnectorsTab && (
        <div
          id={`${tabsId}-panel-connectors`}
          className="dsh_market_scroll"
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-connectors`}
        >
          <ConnectorsView
            t={t}
            english={english}
            connectors={officialConnectors}
            accounts={connectorAccounts}
            pluginVersion={snapshot.version}
            installBusy={installBusy}
            onInstallConnector={installOfficialConnector}
            onOpenMcp={mcp ? openMcpServer : undefined}
            onOpenSkill={openSkill}
            onSharePlugin={handleSharePlugin}
            onRegisterRefresh={onRegisterConnectorsRefresh}
            focusConnector={focusConnector}
            onFocusHandled={handleConnectorsFocusHandled}
          />
        </div>
      )}
      {page === 'skills' && (
        <div
          id={`${tabsId}-panel-skills`}
          className="dsh_market_scroll"
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-skills`}
        >
          <SkillsView
            t={t}
            listSkills={listSkills}
            skillsSession={skillsSession}
            installFeaturedSkill={installFeaturedSkill}
            skillInstaller={skillInstaller}
            deleteInstalledSkill={deleteInstalledSkill}
            pickProjectDir={handlePickProjectDir}
            canOpenFolder={canOpenFolder}
            openFolder={openFolder}
            pluginVersion={snapshot.version}
            onRegisterRefresh={onRegisterSkillsRefresh}
            onAskAiInstall={askAiInstallSkill}
            aiInstallBusy={aiDraftBusy}
            aiInstallFeedback={aiSkillFeedbackId !== null && (aiPickCard?.status === 'error' || aiPickCard?.status === 'needs-workspace')
              ? { skillId: aiSkillFeedbackId, status: aiPickCard.status, message: aiPickCard.message }
              : null}
            openSkillItem={openSkillItem}
            onOpenSkillItemChange={handleSelectSkillItem}
            onBackgroundSkillInstall={handleBackgroundSkillInstall}
            focusInstalled={focusSkillName}
            onFocusHandled={handleSkillsFocusHandled}
          />
        </div>
      )}
      {page === 'mcp' && mcp && (
        <div
          id={`${tabsId}-panel-mcp`}
          className="dsh_market_scroll"
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-mcp`}
        >
          <McpView
            t={t}
            controller={mcp}
            pluginVersion={snapshot.version}
            notifications={notifications}
            connectorAccounts={connectorAccounts}
            onOpenConnector={showConnectorsTab ? openConnector : undefined}
            focusConfigured={focusMcpServer}
            onFocusHandled={handleMcpFocusHandled}
            onBrowsePlugins={handleBrowsePlugins}
            onRegisterRefresh={onRegisterMcpRefresh}
            onRegisterToolbarActions={onRegisterMcpToolbar}
          />
        </div>
      )}
      {page === 'ecosystem' && (
        <div
          id={`${tabsId}-panel-ecosystem`}
          className="dsh_market_scroll"
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-ecosystem`}
        >
          <EcosystemView
            t={t}
            english={english}
            catalogEnabled={snapshot.settingsReady && snapshot.value.enabled}
            loadCatalog={loadCatalog}
            peekCatalog={peekCatalog}
            onRegisterRefresh={onRegisterEcosystemRefresh}
            onEcosystemClick={reportEcosystemClick}
          />
        </div>
      )}
      {page === 'settings' && (
        <div
          id={`${tabsId}-panel-settings`}
          className="dsh_market_scroll"
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-settings`}
        >
          <SettingsView
            t={t}
            settings={snapshot.value}
            settingsReady={snapshot.settingsReady}
            telemetrySuppressedByEnv={snapshot.telemetrySuppressedByEnv === true}
            notifications={notifications}
            updateSettings={updateSettings}
            onTryAssistant={tryAiAssistant}
            tryBusy={installBusy}
            tryMessage={aiPickCard?.status === 'error' || aiPickCard?.status === 'needs-workspace' ? aiPickCard.message : ''}
            onStarred={() => settleStar('starred')}
          />
        </div>
      )}
      {directoryBrowser && <DirectoryBrowserPanel controller={directoryBrowser} ownerId={tabsId} notifications={notifications} t={t} />}
      <BackToTop root={searchDock.root} page={page} label={t('backToTop')} unifiedScroll={searchDock.unifiedScroll} />
    </div>
  )
}
