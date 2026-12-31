import { useMemo, useState, type ReactElement } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type {
  MarketCatalog,
  MarketFavoritePlugin,
  MarketInstalledPackage,
  MarketPlugin,
} from '../contract.ts'
import {
  buildCatalogLookupForFavorites,
  findCatalogItemForFavorite,
  findInstalledForFavorite,
  matchesFavoriteQuery,
  type FavoriteFilter,
  type FavoriteSort,
} from '../favorites.ts'
import { isSafeVersion } from '../shapes.ts'
import {
  catalogItemCompatibility,
  compatBadgeText,
  formatPreInstallCompatText,
  remainingTargetsCompatibility,
} from './compatCopy.ts'
import type { MarketLocale } from './copy.ts'
import type { FavoritesState } from './favoritesController.ts'
import { MarketButton } from './MarketButton.tsx'
import { MarketDescription } from './MarketDescription.tsx'
import { officialBundleDisplay, type HostBundleInfo } from './officialBundles.ts'
import { findFeaturedReason, hasRemainingTargets, shortName, subscriptionOwnersOf } from './owned.ts'
import { PluginLogo } from './PluginLogo.tsx'
import { starCount, stateOf } from './rows.ts'
import { WeeklyDownloadsBadge } from './WeeklyDownloadsBadge.tsx'
import {
  buildSingleSharePluginFromCatalog,
  buildSingleSharePluginFromInstalled,
  buildSingleSharePluginFromOfficial,
  type SingleSharePlugin,
} from './shareCardSingle.ts'

export function FavoriteStarIcon({ filled, size = 15 }: { readonly filled: boolean; readonly size?: number }): ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 2.8 2.85 5.77 6.37.93-4.61 4.49 1.09 6.34L12 17.34l-5.7 2.99 1.09-6.34-4.61-4.49 6.37-.93Z" />
    </svg>
  )
}

export function CardFavoriteButton({
  starred,
  name,
  disabled = false,
  t,
  onClick,
}: {
  readonly starred: boolean
  readonly name: string
  readonly disabled?: boolean
  readonly t: MarketLocale
  readonly onClick: () => void
}): ReactElement {
  const [popping, setPopping] = useState(false)
  const label = starred ? t('favorites.unstarAria', { name }) : t('favorites.starAria', { name })
  const tooltip = starred ? t('favorites.unstar') : t('favorites.star')
  return (
    <Tooltip label={tooltip} side="top" portal>
      <button
        type="button"
        className="dsh_market_favoriteBtn"
        data-starred={starred ? 'true' : undefined}
        data-star-pop={popping ? 'true' : undefined}
        aria-pressed={starred}
        aria-label={label}
        disabled={disabled}
        onClick={() => {
          if (!starred) setPopping(true)
          onClick()
        }}
        onAnimationEnd={() => setPopping(false)}
      >
        <FavoriteStarIcon filled={starred} />
      </button>
    </Tooltip>
  )
}

export function ShareCardIcon({ size = 13 }: { readonly size?: number }): ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V3m0 0-4 4m4-4 4 4" />
      <path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" />
    </svg>
  )
}

export interface ResolvedFavoriteCard {
  readonly favorite: MarketFavoritePlugin
  readonly catalogItem?: MarketPlugin
  readonly installed?: MarketInstalledPackage
  readonly official?: HostBundleInfo
  readonly isInstalled: boolean
  readonly officialInstalled: boolean
  readonly installedVersion?: string
  readonly installedIncompatible: boolean
  readonly displayName: string
  readonly subtitle: string
  readonly description: string
  readonly categoryLabel: string
  readonly icon?: string
  readonly url?: string
  readonly repoSlug: string
  readonly compatIssue: ReturnType<typeof catalogItemCompatibility>
  readonly canInstallMore: boolean
  readonly reinstallSpec?: string
}

export function resolveFavoriteCards(options: {
  readonly favorites: readonly MarketFavoritePlugin[]
  readonly catalog: MarketCatalog | null
  readonly ownedIndex: ReadonlyMap<string, MarketInstalledPackage>
  readonly officialBundles: readonly HostBundleInfo[]
  readonly dshVersion?: string
  readonly english: boolean
}): readonly ResolvedFavoriteCard[] {
  const { favorites, catalog, ownedIndex, officialBundles, dshVersion, english } = options
  if (favorites.length === 0) return []
  const catalogLookup = buildCatalogLookupForFavorites(catalog)
  const ownerRepoByPackage = subscriptionOwnersOf(catalog)
  const officialByPackage = new Map(officialBundles.map(bundle => [bundle.name.toLowerCase(), bundle] as const))

  return favorites.map((favorite) => {
    const catalogItem = findCatalogItemForFavorite(catalogLookup, favorite)
    const installed = findInstalledForFavorite(ownedIndex, favorite, catalogItem, { ownerRepoByPackage })
    const official = favorite.packageName ? officialByPackage.get(favorite.packageName.toLowerCase()) : undefined
    const officialDisplay = official !== undefined ? officialBundleDisplay(official, english) : undefined
    const officialInstalled = official !== undefined && officialDisplay !== undefined && !officialDisplay.notInstalled
    const isInstalled = installed !== undefined || officialInstalled
    const installedVersion = installed?.version || (officialInstalled ? official?.version : undefined)
    const installedIncompatible = (installed !== undefined && stateOf(installed) === 'incompatible')
      || (officialInstalled && official?.error?.code === 'incompatible-version')

    const moreTargets = installed !== undefined && catalogItem !== undefined && hasRemainingTargets(ownedIndex, catalogItem)
    const remainingCompat = moreTargets
      ? remainingTargetsCompatibility(ownedIndex, catalogItem, dshVersion)
      : undefined
    const compatIssue = !isInstalled
      ? (catalogItem !== undefined ? catalogItemCompatibility(catalogItem, dshVersion) : undefined)
      : remainingCompat
    const canInstallMore = moreTargets && remainingCompat === undefined

    const displayName = (english
      ? (installed?.titleEn || officialDisplay?.title || catalogItem?.titleEn || favorite.snapshot.titleEn)
      : (installed?.titleZh || officialDisplay?.title || catalogItem?.titleZh || favorite.snapshot.titleZh))
      || catalogItem?.name
      || (installed ? shortName(installed.packageName) : '')
      || favorite.snapshot.name
    const subtitle = installed?.packageName
      || official?.name
      || catalogItem?.packageName
      || favorite.packageName
      || catalogItem?.fullName
      || favorite.repository
      || favorite.id
    const description = (english
      ? (installed?.descriptionEn || officialDisplay?.description || catalogItem?.descriptionEn || favorite.snapshot.descriptionEn)
      : (installed?.descriptionZh || officialDisplay?.description || catalogItem?.description || favorite.snapshot.description))
      || installed?.description
      || favorite.snapshot.description
      || ''
    const categoryLabel = english
      ? (catalogItem?.categoryEn || favorite.snapshot.categoryEn || '')
      : (catalogItem?.categoryZh || favorite.snapshot.categoryZh || '')
    const repoSlug = installed?.repository || catalogItem?.fullName || favorite.repository || ''
    const url = catalogItem?.url || favorite.snapshot.url || (repoSlug !== '' ? `https://github.com/${repoSlug}` : undefined)
    const icon = installed?.icon ?? officialDisplay?.icon ?? catalogItem?.icon ?? favorite.snapshot.icon
    // Never fall back to favorite.packageName: local installs deliberately omit installSpec.
    const reinstallSpec = favorite.snapshot.installSpec

    return {
      favorite,
      ...(catalogItem !== undefined ? { catalogItem } : {}),
      ...(installed !== undefined ? { installed } : {}),
      ...(official !== undefined ? { official } : {}),
      isInstalled,
      officialInstalled,
      ...(installedVersion !== undefined && installedVersion !== '' ? { installedVersion } : {}),
      installedIncompatible,
      displayName,
      subtitle,
      description,
      categoryLabel,
      ...(icon !== undefined ? { icon } : {}),
      ...(url !== undefined ? { url } : {}),
      repoSlug,
      compatIssue,
      canInstallMore,
      ...(reinstallSpec !== undefined ? { reinstallSpec } : {}),
    }
  })
}

export function filterFavoriteCards(
  resolved: readonly ResolvedFavoriteCard[],
  options: {
    readonly filter: FavoriteFilter
    readonly sort: FavoriteSort
    readonly needle: string
    readonly dshVersion?: string
  },
): readonly ResolvedFavoriteCard[] {
  const { filter, sort, needle, dshVersion } = options
  const filtered = resolved.filter((entry) => {
    if (filter === 'uninstalled' && entry.isInstalled) return false
    if (filter === 'installed' && !entry.isInstalled) return false
    if (filter === 'compatible' && dshVersion !== undefined) {
      if (entry.isInstalled) {
        if (entry.installedIncompatible) return false
      } else if (entry.compatIssue !== undefined || entry.official?.error?.code === 'incompatible-version') {
        return false
      }
    }
    if (needle !== '' && !matchesFavoriteQuery(entry.favorite, entry.catalogItem, entry.installed, needle)) {
      return false
    }
    return true
  })

  if (sort === 'name') {
    return [...filtered].sort((a, b) =>
      a.displayName.localeCompare(b.displayName, undefined, { sensitivity: 'base' })
      || b.favorite.starredAt.localeCompare(a.favorite.starredAt))
  }
  return filtered
}

export function FavoritesCards({
  t,
  english,
  favoritesState,
  resolved,
  shown,
  filter,
  needle,
  catalog,
  catalogEnabled,
  installBusy,
  canDirectInstall,
  onReload,
  onRemoveFavorite,
  onOpenDirectInstall,
  onInstallSpec,
  onInstallOfficialBundle,
  onManageInstalled,
  onManageOfficial,
  onSharePlugin,
  onSwitchToFeatured,
  onSwitchToAll,
  onShowAllFavorites,
  onClearFilters,
}: {
  readonly t: MarketLocale
  readonly english: boolean
  readonly favoritesState: FavoritesState
  readonly resolved: readonly ResolvedFavoriteCard[]
  readonly shown: readonly ResolvedFavoriteCard[]
  readonly filter: FavoriteFilter
  readonly needle: string
  readonly catalog: MarketCatalog | null
  readonly catalogEnabled: boolean
  readonly installBusy: boolean
  readonly canDirectInstall: boolean
  readonly onReload: () => void
  readonly onRemoveFavorite: (favorite: MarketFavoritePlugin) => void
  readonly onOpenDirectInstall: (item: MarketPlugin) => void
  readonly onInstallSpec?: (spec: string, title: string) => void
  readonly onInstallOfficialBundle?: (bundle: HostBundleInfo, enabled: boolean) => void
  readonly onManageInstalled: (packageName: string) => void
  readonly onManageOfficial?: (packageName: string) => void
  readonly onSharePlugin?: (plugin: SingleSharePlugin) => void
  readonly onSwitchToFeatured?: () => void
  readonly onSwitchToAll: () => void
  readonly onShowAllFavorites: () => void
  readonly onClearFilters: () => void
}): ReactElement {
  const sharePayloadOf = useMemo(() => (entry: ResolvedFavoriteCard): SingleSharePlugin | null => {
    if (entry.official !== undefined) return buildSingleSharePluginFromOfficial(entry.official, english)
    if (entry.installed !== undefined) {
      return buildSingleSharePluginFromInstalled(entry.installed, {
        matched: entry.catalogItem,
        reason: findFeaturedReason(catalog, entry.catalogItem),
        english,
      })
    }
    if (entry.catalogItem !== undefined) {
      return buildSingleSharePluginFromCatalog(entry.catalogItem, {
        reason: findFeaturedReason(catalog, entry.catalogItem),
        english,
      })
    }
    return null
  }, [catalog, english])

  return (
    <>
      {favoritesState.status === 'ready' && !favoritesState.durable && (
        <p className="dsh_market_cardNotice" role="status">{t('favorites.memoryOnlyNotice')}</p>
      )}
      {favoritesState.status === 'loading' && resolved.length === 0 && (
        <div className="dsh_market_notice" aria-busy="true" aria-live="polite">
          <p className="dsh_market_noticeBody">{t('favorites.loading')}</p>
        </div>
      )}
      {favoritesState.status === 'error' && favoritesState.error !== '' && (
        <div className="dsh_market_status" data-error="true">
          <span role="alert">{t('favorites.failed', { reason: favoritesState.error })}</span>
          <MarketButton intent="secondary" onClick={onReload}>{t('retry')}</MarketButton>
        </div>
      )}
      {favoritesState.status !== 'loading' && resolved.length === 0 && favoritesState.error === '' && (
        <div className="dsh_market_empty" role="status">
          <div className="dsh_market_emptyIcon" aria-hidden="true">
            <FavoriteStarIcon filled={false} size={22} />
          </div>
          <h3 className="dsh_market_emptyTitle">{t('favorites.emptyTitle')}</h3>
          <p className="dsh_market_emptyDesc">{t('favorites.emptyHint')}</p>
          {catalogEnabled && (
            <div className="dsh_market_emptyActions">
              {onSwitchToFeatured && (
                <MarketButton intent="primary" onClick={onSwitchToFeatured}>
                  {t('empty.browseFeatured')}
                </MarketButton>
              )}
              <MarketButton intent={onSwitchToFeatured ? 'secondary' : 'primary'} onClick={onSwitchToAll}>
                {t('empty.switchToAll')}
              </MarketButton>
            </div>
          )}
        </div>
      )}
      {resolved.length > 0 && shown.length === 0 && (
        <div className="dsh_market_empty" role="status">
          <div className="dsh_market_emptyIcon" aria-hidden="true">
            <FavoriteStarIcon filled={false} size={22} />
          </div>
          <h3 className="dsh_market_emptyTitle">{t('favorites.emptyFilterTitle')}</h3>
          <p className="dsh_market_emptyDesc">{t('favorites.emptyFilterHint')}</p>
          <div className="dsh_market_emptyActions">
            {filter !== 'all' && (
              <MarketButton intent="primary" onClick={onShowAllFavorites}>
                {t('favorites.showAll')}
              </MarketButton>
            )}
            {needle !== '' && (
              <MarketButton intent={filter === 'all' ? 'primary' : 'secondary'} onClick={onClearFilters}>
                {t('filter.clear')}
              </MarketButton>
            )}
          </div>
        </div>
      )}
      {shown.length > 0 && (
        <ul className="dsh_market_cards dsh_market_cardsUniform">
          {shown.map((entry) => {
            const { favorite, catalogItem, installed, official, isInstalled, officialInstalled, installedVersion, installedIncompatible, compatIssue, canInstallMore } = entry
            const sharePayload = onSharePlugin ? sharePayloadOf(entry) : null
            const showLastVersion = !isInstalled
              && favorite.snapshot.lastVersion !== undefined
              && isSafeVersion(favorite.snapshot.lastVersion)
            const officialDisplay = official !== undefined ? officialBundleDisplay(official, english) : undefined

            return (
              <li key={favorite.id} className="dsh_market_card dsh_market_catalogCard">
                <div className="dsh_market_head">
                  <PluginLogo src={entry.icon} name={entry.displayName} fullName={entry.repoSlug || undefined} />
                  <div className="dsh_market_identity">
                    <span className="dsh_market_name" title={entry.displayName}>{entry.displayName}</span>
                    <span className="dsh_market_packageName" title={entry.subtitle}>{entry.subtitle}</span>
                  </div>
                  <div className="dsh_market_headActions">
                    {isInstalled && (
                      <span className="dsh_market_owned" title={installed?.packageName ?? official?.name ?? entry.subtitle}>
                        {installedVersion !== undefined && isSafeVersion(installedVersion)
                          ? t('installedHere', { version: installedVersion })
                          : t('installedHereUnknown')}
                      </span>
                    )}
                    <CardFavoriteButton
                      starred
                      name={entry.displayName}
                      t={t}
                      onClick={() => onRemoveFavorite(favorite)}
                    />
                  </div>
                </div>
                <p className="dsh_market_meta">
                  {officialDisplay !== undefined && (
                    <span className="dsh_market_categoryTag dsh_market_officialBadge">
                      {t(officialDisplay.experimental ? 'official.badge.experimental' : 'official.badge.official')}
                    </span>
                  )}
                  {entry.categoryLabel !== '' && (
                    <span className="dsh_market_categoryTag">{entry.categoryLabel}</span>
                  )}
                  {catalogItem !== undefined && catalogItem.stars > 0 && (
                    <span className="dsh_market_categoryTag dsh_market_metaStarTag" title={`${String(catalogItem.stars)} ${t('stars')}`}>
                      {`★ ${starCount(catalogItem.stars)}`}
                    </span>
                  )}
                  {catalogItem !== undefined && (
                    <WeeklyDownloadsBadge
                      downloads={catalogItem.npmWeeklyDownloads}
                      mirror={catalogItem.npmWeeklyDownloadsMirror}
                      stars={catalogItem.stars}
                      hasRepository={catalogItem.fullName !== ''}
                      t={t}
                    />
                  )}
                  {showLastVersion && (
                    <span className="dsh_market_categoryTag">
                      {t('favorites.lastVersion', { version: favorite.snapshot.lastVersion! })}
                    </span>
                  )}
                  {catalogItem === undefined && official === undefined && !isInstalled && (
                    <span className="dsh_market_categoryTag">{t('favorites.offlineSnapshot')}</span>
                  )}
                  {installedIncompatible && (
                    <span className="dsh_market_compatBadge">{t('installed.incompatibleState')}</span>
                  )}
                  {compatIssue !== undefined && (
                    <Tooltip label={formatPreInstallCompatText(compatIssue, t)} side="top" portal maxWidth={300}>
                      <span className="dsh_market_compatBadge">
                        {compatBadgeText(compatIssue.direction, t)}
                      </span>
                    </Tooltip>
                  )}
                  {catalogItem !== undefined && (
                    <span>{[
                      catalogItem.owner,
                      catalogItem.pushedAt.slice(0, 10),
                      catalogItem.archived ? t('repository.archived') : '',
                      catalogItem.disabled ? t('repository.disabled') : '',
                    ].filter(part => part !== '').join(' · ')}</span>
                  )}
                </p>
                {entry.description !== '' && <MarketDescription text={entry.description} />}
                <div className="dsh_market_foot">
                  {sharePayload !== null && onSharePlugin && (
                    <MarketButton
                      intent="secondary"
                      className="dsh_market_cardShareBtn"
                      aria-label={t('share.cardButtonAria', { name: entry.displayName })}
                      icon={<ShareCardIcon />}
                      onClick={() => onSharePlugin(sharePayload)}
                    >
                      {t('share.cardButton')}
                    </MarketButton>
                  )}
                  {entry.url !== undefined && (
                    <a className="dsh_market_link" href={entry.url} target="_blank" rel="noopener noreferrer">
                      {t(entry.repoSlug !== '' ? 'repo' : 'package.page')}
                    </a>
                  )}
                  {installed !== undefined ? (
                    <>
                      <MarketButton
                        intent={canInstallMore ? 'secondary' : 'primary'}
                        onClick={() => onManageInstalled(installed.packageName)}
                      >
                        {t('direct.manage')}
                      </MarketButton>
                      {canInstallMore && catalogItem !== undefined && (
                        <MarketButton
                          intent="primary"
                          disabled={!canDirectInstall || installBusy}
                          onClick={() => onOpenDirectInstall(catalogItem)}
                        >
                          {t('direct.install')}
                        </MarketButton>
                      )}
                    </>
                  ) : officialInstalled && official !== undefined ? (
                    onManageOfficial && (
                      <MarketButton
                        intent="primary"
                        onClick={() => onManageOfficial(official.name)}
                      >
                        {t('direct.manage')}
                      </MarketButton>
                    )
                  ) : official !== undefined && officialDisplay?.notInstalled && official.installTarget !== undefined && onInstallOfficialBundle ? (
                    <MarketButton
                      intent="primary"
                      disabled={installBusy}
                      onClick={() => onInstallOfficialBundle(official, true)}
                    >
                      {t('official.installAndEnable')}
                    </MarketButton>
                  ) : catalogItem !== undefined ? (
                    <MarketButton
                      intent="primary"
                      disabled={!canDirectInstall || installBusy}
                      onClick={() => onOpenDirectInstall(catalogItem)}
                    >
                      {t('direct.install')}
                    </MarketButton>
                  ) : entry.reinstallSpec !== undefined && onInstallSpec !== undefined ? (
                    <MarketButton
                      intent="primary"
                      disabled={!canDirectInstall || installBusy}
                      onClick={() => onInstallSpec(entry.reinstallSpec!, entry.displayName)}
                    >
                      {t('favorites.reinstall')}
                    </MarketButton>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
