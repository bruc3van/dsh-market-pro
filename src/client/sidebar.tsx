import { useEffect, useRef, useState, useSyncExternalStore, type ReactElement } from 'react'
import { MarketButton } from './MarketButton.tsx'
import { FavoriteStarIcon } from './FavoritesCards.tsx'
import { notifyFavoriteOutcome } from './favoritesController.ts'
import { ShareSinglePluginPanel } from './ShareSinglePluginPanel.tsx'
import { officialBundleDisplay, type HostBundleInfo } from './officialBundles.ts'
import { buildSingleSharePluginFromOfficial, resolveSingleSharePluginForPackage, type SingleSharePlugin } from './shareCardSingle.ts'
import { buildFavoriteFromInstalled, buildFavoriteFromOfficial, findFavoriteForPackageName } from '../favorites.ts'
import { allCatalogPlugins, catalogIndexForInstalled, shortName, subscriptionOwnersOf } from './owned.ts'
import { buildReviewPrompt } from './reviewPrompt.ts'
import type { Context } from '@deepseek-ai/cordis'
import type { PropsRuntime, PropsLocale, InjectFace } from '@deepseek-ai/dsh-client-ui-slots'
import type { SidebarRightTabDefinition } from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import { MarketSection, type MarketSectionInjected } from './MarketSection.tsx'
import { MarketErrorBoundary } from './MarketErrorBoundary.tsx'

export const MARKET_TAB_ID = 'dsh-market-pro'
const NS = 'settings.dshMarketPro'

type MarketSidebarProps = PropsRuntime<'sidebar.right.pane.tab'>
  & InjectFace<MarketSectionInjected> & PropsLocale<typeof NS>

/** Reuse the market face; the tab owns dismissal after a successful hand-off. */
export function MarketSidebar({ useTabInfo, ...props }: MarketSidebarProps) {
  const { tab } = useTabInfo()
  return <div className="dsh_market_sidebar">
    <MarketErrorBoundary t={props.t} surface="sidebar">
      <MarketSection {...props} close={() => tab.actions.close()} />
    </MarketErrorBoundary>
  </div>
}

type MarketMainProps = PropsRuntime<'main'>
  & InjectFace<MarketSectionInjected & { close: () => void }> & PropsLocale<typeof NS>

/** The global page shares the shared install hand-off. */
export function MarketMain(props: MarketMainProps) {
  return <div className="dsh_market_main">
    <MarketErrorBoundary t={props.t} surface="main"><MarketSection {...props} /></MarketErrorBoundary>
  </div>
}

type PluginTabInjected = Omit<MarketSectionInjected, 'install'> & {
  stageReview: MarketSectionInjected['install']
  close: () => void
}

type PluginTabOwnerExtras = {
  readonly page?: unknown
  readonly openPage?: unknown
  readonly closePage?: unknown
}

/** The owner's install verb is distinct from the market's review-draft verb. */
export function MarketPluginTab({
  install: _install,
  update: _update,
  openPackage: _openPackage,
  page: _page,
  openPage: _openPage,
  closePage: _closePage,
  stageReview,
  ...props
}: PropsRuntime<'plugins.tab'> & PluginTabOwnerExtras & InjectFace<PluginTabInjected> & PropsLocale<typeof NS>) {
  return <div className="dsh_market_pluginTab">
    <MarketErrorBoundary t={props.t} surface="plugins.tab"><MarketSection {...props} install={stageReview} /></MarketErrorBoundary>
  </div>
}

type DetailProps = PropsRuntime<'plugins.detail.actions'> & InjectFace<PluginTabInjected> & PropsLocale<typeof NS>

const NOOP_FAVORITES_SUBSCRIBE = () => () => {}
const NULL_FAVORITES_SNAPSHOT = () => null

export function MarketDetailActions({ subject, useScope, t, stageReview, close, listInstalled, officialBundles, favorites, peekCatalog,
  getShareNickname, notifications, reportShareCard }: DetailProps) {
  const [plugin, setPlugin] = useState<SingleSharePlugin | null>(null)
  const [busy, setBusy] = useState(false)
  const favoritesState = useSyncExternalStore(
    favorites?.subscribe ?? NOOP_FAVORITES_SUBSCRIBE,
    favorites?.getSnapshot ?? NULL_FAVORITES_SNAPSHOT,
  )
  const profile = useScope(snapshot => snapshot.profile)
  const subjectName = subject.kind === 'bundle' ? subject.pkg.name : ''
  const mountedRef = useRef(true)
  const activeNameRef = useRef(subjectName)
  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])
  useEffect(() => {
    if (activeNameRef.current !== subjectName) {
      activeNameRef.current = subjectName
      setPlugin(null)
      setBusy(false)
    }
  }, [subjectName])
  if (subject.kind !== 'bundle') return null
  const { name, installed, version, official, availability } = subject.pkg
  if (!official && !installed) return null
  const english = t('lang') === 'en'
  const existingFavorite = favoritesState !== null ? findFavoriteForPackageName(favoritesState.index, name) : undefined
  const starred = existingFavorite !== undefined
  const run = async (action: 'share' | 'review' | 'favorite') => {
    if (busy) return
    const targetName = name
    setBusy(true)
    try {
      if (action === 'favorite') {
        if (!favorites) return
        if (existingFavorite !== undefined) {
          const outcome = await favorites.remove(existingFavorite.id)
          if (!mountedRef.current || activeNameRef.current !== targetName) return
          if (!outcome.ok) throw new Error(outcome.error ?? name)
          notifyFavoriteOutcome({
            notifications,
            favorites,
            t,
            name: shortName(name),
            id: existingFavorite.id,
            outcome: {
              ok: true,
              starred: false,
              ...(outcome.removed !== undefined ? { removed: outcome.removed } : {}),
            },
          })
          return
        }
        const starredAt = new Date().toISOString()
        let candidate = null
        if (official) {
          if (officialBundles?.getSnapshot().status === 'idle') {
            await officialBundles.load()
            if (!mountedRef.current || activeNameRef.current !== targetName) return
          }
          const fallback: HostBundleInfo = { name, version, installed, availability, official, enabled: subject.pkg.enabled, optional: false, removable: false, rows: [] }
          const bundle = officialBundles?.getSnapshot().bundles.find(item => item.name === name) ?? fallback
          const zhDisplay = officialBundleDisplay(bundle, false)
          const enDisplay = officialBundleDisplay(bundle, true)
          candidate = buildFavoriteFromOfficial({
            packageName: bundle.name,
            titleZh: zhDisplay.title,
            titleEn: enDisplay.title,
            description: zhDisplay.description,
            descriptionEn: enDisplay.description,
            icon: zhDisplay.icon,
            version: bundle.version,
            installSpec: bundle.installTarget?.spec,
          }, { starredAt })
        } else {
          const result = await listInstalled()
          if (!mountedRef.current || activeNameRef.current !== targetName) return
          if (result.error) throw new Error(result.error)
          const pkg = result.packages.find(entry => entry.packageName === name)
          if (pkg !== undefined) {
            const catalog = peekCatalog?.()?.catalog ?? null
            const matched = catalog !== null
              ? catalogIndexForInstalled([pkg], allCatalogPlugins(catalog), { ownerRepoByPackage: subscriptionOwnersOf(catalog) }).get(pkg.packageName)
              : undefined
            candidate = buildFavoriteFromInstalled(pkg, { matched, starredAt })
          }
        }
        if (candidate === null) return
        const outcome = await favorites.add([candidate])
        if (!mountedRef.current || activeNameRef.current !== targetName) return
        if (!outcome.ok) throw new Error(outcome.error ?? name)
        notifyFavoriteOutcome({
          notifications,
          favorites,
          t,
          name: shortName(name),
          id: candidate.id,
          outcome: { ok: true, starred: true },
        })
        return
      }
      if (action === 'share') {
        let share: SingleSharePlugin | null = null
        if (official) {
          await officialBundles?.refresh()
          if (!mountedRef.current || activeNameRef.current !== targetName) return
          const fallback: HostBundleInfo = { name, version, installed, availability, official, enabled: subject.pkg.enabled, optional: false, removable: false, rows: [] }
          const bundle = officialBundles?.getSnapshot().bundles.find(item => item.name === name) ?? fallback
          share = buildSingleSharePluginFromOfficial(bundle, english)
        } else {
          const result = await listInstalled()
          if (!mountedRef.current || activeNameRef.current !== targetName) return
          if (result.error) throw new Error(result.error)
          share = resolveSingleSharePluginForPackage(name, result.packages, peekCatalog?.()?.catalog ?? null, english)
        }
        if (!share) throw new Error(t('installed.failed', { reason: name }))
        setPlugin(share)
        return
      }
      if (!profile) return
      const result = await stageReview(buildReviewPrompt(t, { profile, targets: [{ packageName: name, version }] }))
      if (!mountedRef.current || activeNameRef.current !== targetName) return
      if (result.ok) {
        notifications?.push({ tone: 'success', title: t('toast.draftStagedTitle'), detail: t('toast.draftStagedDetail'), dedupeKey: 'ai-draft' })
        close()
      } else if (result.reason !== 'cancelled') {
        throw new Error(result.reason === 'failed' ? result.message : t(result.reason === 'draft-exists'
          ? 'install.draftExists' : result.reason === 'no-workspace' ? 'install.noWorkspace' : 'install.notReady'))
      }
    } catch (error) {
      if (!mountedRef.current || activeNameRef.current !== targetName) return
      notifications?.push({ tone: 'error', title: t('toast.actionFailedTitle'), detail: error instanceof Error ? error.message : String(error), dedupeKey: 'detail:' + name })
    } finally {
      if (mountedRef.current && activeNameRef.current === targetName) setBusy(false)
    }
  }
  return <>
    {favorites && (
      <MarketButton
        disabled={busy}
        icon={<FavoriteStarIcon filled={starred} size={14} />}
        onClick={() => { void run('favorite') }}
      >
        {t(starred ? 'favorites.starred' : 'favorites.star')}
      </MarketButton>
    )}
    <MarketButton disabled={busy} onClick={() => { void run('share') }}>{t('installed.share')}</MarketButton>
    {installed && availability !== 'missing' && <MarketButton disabled={busy || !profile} onClick={() => { void run('review') }}>
      {t('installed.review')}
    </MarketButton>}
    {plugin && <ShareSinglePluginPanel open plugin={plugin} t={t} english={english} notifications={notifications}
      getShareNickname={getShareNickname} onTelemetry={reportShareCard} onClose={() => setPlugin(null)} />}
  </>
}

/** Optional on older hosts: wait for the actual Plugins page slot declaration. */
export function registerMarketPluginTab(ctx: Context, injectMarket: () => MarketSectionInjected): void {
  ctx.inject(['layout'], panelCtx => {
    const t = panelCtx.locale.bind(NS)
    const inject = () => {
      const { install, ...market } = injectMarket()
      return { ...market, stageReview: install, close: () => panelCtx.layout.selectPanel(null) }
    }
    panelCtx.effect(() => panelCtx.slots.inject('plugins.detail.actions', () => panelCtx.slots.register({
      name: 'plugins.detail.actions', id: MARKET_TAB_ID, order: 60, locale: NS, inject,
    }, MarketDetailActions)), 'dsh-market-pro: plugin detail')
    panelCtx.effect(() => panelCtx.slots.inject('plugins.tab', () => panelCtx.slots.register({
      name: 'plugins.tab', id: MARKET_TAB_ID, order: 60, label: () => t('nav'), locale: NS,
      inject,
    }, MarketPluginTab)), 'dsh-market-pro: plugins tab')
  })
}

const NOOP_UPDATER_SUBSCRIBE = () => () => {}
const NULL_UPDATER_SNAPSHOT = () => null

interface TrailingSlotFace {
  inject(name: string, factory: () => () => void): () => void
  register(
    meta: { readonly name: string; readonly id: string; readonly order?: number; readonly locale?: typeof NS; readonly inject?: () => { readonly pluginUpdater?: MarketSectionInjected['pluginUpdater'] } },
    component: (props: { readonly wide?: boolean; readonly active?: boolean; readonly pluginUpdater?: MarketSectionInjected['pluginUpdater']; readonly t: PropsLocale<typeof NS>['t'] }) => ReactElement | null,
  ): () => void
}

/** Non-interactive update count rendered in DSH 0.4 `sidebar.panellist.trailing`. */
export function MarketNavUpdateBadge({ wide, pluginUpdater, t }: {
  readonly wide?: boolean
  readonly active?: boolean
  readonly pluginUpdater?: MarketSectionInjected['pluginUpdater']
  readonly t: PropsLocale<typeof NS>['t']
}) {
  const updateState = useSyncExternalStore(
    pluginUpdater?.subscribe ?? NOOP_UPDATER_SUBSCRIBE,
    pluginUpdater?.getSnapshot ?? NULL_UPDATER_SNAPSHOT,
  )
  const count = Object.keys(updateState?.available ?? {}).length
  if (count <= 0) return null
  const display = count > 99 ? '99+' : String(count)
  return (
    <span
      className="dsh_market_navBadge"
      data-wide={wide ? 'true' : 'false'}
    >
      <span aria-hidden="true">{display}</span>
      <span className="dsh_market_srOnly">{t('nav.updatesBadge', { count: String(count) })}</span>
    </span>
  )
}

/** Publish the navigation row only while its destination slot is available. */
export function registerMarketNavigation(
  ctx: Context,
  injectMarket: () => MarketSectionInjected,
  onOpenPanelReady?: (open: (() => void) | null) => void,
): void {
  ctx.inject(['layout'], (panelCtx) => {
    const t = panelCtx.locale.bind(NS)
    panelCtx.effect(() => panelCtx.slots.inject('main', () => {
      onOpenPanelReady?.(() => { panelCtx.layout.selectPanel(MARKET_TAB_ID as never) })
      const disposeMain = panelCtx.slots.register({
        name: 'main', key: MARKET_TAB_ID, locale: NS,
        inject: () => ({ ...injectMarket(), close: () => panelCtx.layout.selectPanel(null) }),
      }, MarketMain)
      const disposeRow = panelCtx.slots.inject('sidebar.panellist', () => panelCtx.slots.register({
        name: 'sidebar.panellist', id: MARKET_TAB_ID, order: 60, label: () => t('nav'),
      }, MarketIcon))
      const trailingSlots = panelCtx.slots as unknown as TrailingSlotFace
      const disposeTrailing = trailingSlots.inject('sidebar.panellist.trailing', () => trailingSlots.register({
        name: 'sidebar.panellist.trailing',
        id: MARKET_TAB_ID,
        order: 60,
        locale: NS,
        inject: () => ({ pluginUpdater: injectMarket().pluginUpdater }),
      }, MarketNavUpdateBadge))
      return () => {
        onOpenPanelReady?.(null)
        disposeTrailing()
        disposeRow()
        disposeMain()
      }
    }), 'dsh-market-pro: left navigation')
  })
}

function MarketIcon({ size = 24, className }: { size?: number; className?: string }) {
  return <svg width={size} height={size} className={className} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="6" height="6" rx="1.4" />
    <rect x="14" y="4" width="6" height="6" rx="1.4" />
    <rect x="4" y="14" width="6" height="6" rx="1.4" />
    <path d="M17 12.5 18.3 15.7 21.5 17 18.3 18.3 17 21.5 15.7 18.3 12.5 17 15.7 15.7Z" fill="currentColor" stroke="none" />
  </svg>
}

/** An optional child fiber keeps left navigation available without the right Sidebar. */
export function registerMarketSidebar(ctx: Context, injectMarket: () => MarketSectionInjected): void {
  ctx.inject(['sidebarRightTabs'], (sidebarCtx) => {
    const t = sidebarCtx.locale.bind(NS)
    const definition: SidebarRightTabDefinition = {
      id: MARKET_TAB_ID,
      kind: MARKET_TAB_ID,
      title: () => t('nav'),
      guide: [{ id: MARKET_TAB_ID, order: 60, title: () => t('nav'), description: () => t('sidebar.description'), icon: MarketIcon }],
    }
    sidebarCtx.effect(() => sidebarCtx.sidebarRightTabs.register(definition), 'dsh-market-pro: sidebar type')
    sidebarCtx.effect(() => sidebarCtx.slots.inject('sidebar.right.pane.tab', () => sidebarCtx.slots.register({
      name: 'sidebar.right.pane.tab', key: MARKET_TAB_ID, locale: NS, inject: injectMarket,
    }, MarketSidebar)), 'dsh-market-pro: sidebar body')
  })
}
