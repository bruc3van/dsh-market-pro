import { IconCloseOutlineRegular, IconInfoOutlineRegular, Modal, StateDot, TextShimmer, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { MarketSelector } from './InstallModeSelector.tsx'
import { MarketButton } from './MarketButton.tsx'
import { PluginLogo } from './PluginLogo.tsx'
import { MarketDescription } from './MarketDescription.tsx'
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactElement } from 'react'
import { useBusyModalGuard } from './modalGuard.ts'
import type { SkillInstaller } from './skillInstaller.ts'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type {
  DeleteInstalledSkillRequest,
  DeleteInstalledSkillResult,
  FeaturedSkillInstallScope,
  InstallFeaturedSkillRequest,
  InstallFeaturedSkillResult,
  MarketSkill,
  MarketSkillsResult,
} from '../contract.ts'
import {
  FEATURED_SKILL_CATEGORIES,
  featuredSkillGithubUrl,
  featuredSkillIconUrlFromMap,
  featuredSkillSkillsShUrl,
  formatSkillInstalls,
  indexInstalledFeaturedSkills,
  isDeletableSkillPath,
  matchesFeaturedSkill,
  matchesFeaturedSkillOrigin,
  type FeaturedSkill,
  type FeaturedSkillCategory,
  type FeaturedSkillOriginFilter,
} from '../skillsFeaturedLogic.ts'
import { ensureFeaturedSkillsLoaded, getFeaturedSkillsSnapshot, subscribeFeaturedSkills } from './featuredCatalog.ts'
import { watchSkills, type SkillsSessionSource } from './skillsSubscription.ts'
import type { MarketLocale } from './copy.ts'
import type { HeaderRefreshAction } from './MarketSection.tsx'
import { buildRefreshTooltip } from './refreshTooltip.ts'
import { matchesSkill, pageOf } from './rows.ts'
import { scrollResultsContainerToTop } from './BackToTop.tsx'

const SKILLS_NOOP_SUBSCRIBE = () => () => {}
const SKILLS_NULL_SNAPSHOT = () => null
const EMPTY_SKILLS: readonly MarketSkill[] = []

function resolveFeaturedForSkill(skill: Pick<MarketSkill, 'featuredId'>): FeaturedSkill | undefined {
  const key = skill.featuredId?.trim().toLowerCase() ?? ''
  return key === '' ? undefined : getFeaturedSkillsSnapshot().byId.get(key)
}

function resolveFeaturedSkillIconUrl(item: Pick<FeaturedSkill, 'source'>): string | undefined {
  return featuredSkillIconUrlFromMap(item, getFeaturedSkillsSnapshot().ownerAvatarIds)
}

export const NO_SESSION = 'no-session'
export const SESSIONS_PENDING = 'sessions-pending'

type SkillsSubTab = 'featured' | 'installed'

type SkillsState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly result: MarketSkillsResult }
  | { readonly status: 'error'; readonly message: string }

type SkillsViewModel =
  | { readonly status: 'loading' }
  | { readonly status: 'no-session' }
  | { readonly status: 'failed'; readonly message: string; readonly writerHeld: boolean }
  | { readonly status: 'ready'; readonly result: MarketSkillsResult }

function resolveSkillsView(state: SkillsState): SkillsViewModel {
  if (state.status === 'loading') return { status: 'loading' }
  if (state.status === 'error') {
    const message = state.message === '' ? 'unknown error' : state.message
    return { status: 'failed', message, writerHeld: message.startsWith('session/writer-held:') }
  }
  const { result } = state
  if (result.error === SESSIONS_PENDING) return { status: 'loading' }
  if (result.error === NO_SESSION) return { status: 'no-session' }
  if (result.error !== '') {
    return { status: 'failed', message: result.error, writerHeld: result.error.startsWith('session/writer-held:') }
  }
  return { status: 'ready', result }
}

interface SkillsActions {
  listSkills: () => Promise<MarketSkillsResult>
  skillsSession: SkillsSessionSource
  deleteInstalledSkill?: (request: DeleteInstalledSkillRequest) => Promise<DeleteInstalledSkillResult>
  canOpenFolder: () => Promise<boolean>
  openFolder: (path: string) => Promise<void>
}

type SkillDeleteModalState =
  | { readonly status: 'closed' }
  | { readonly status: 'confirming'; readonly skill: MarketSkill; readonly error?: string }
  | { readonly status: 'deleting'; readonly skill: MarketSkill }

type SkillDeleteFeedback =
  | { readonly status: 'none' }
  | { readonly status: 'notice'; readonly message: string }
  | { readonly status: 'error'; readonly message: string }

function skillRowKey(skill: MarketSkill): string {
  return `${skill.name}::${skill.host ?? ''}::${skill.sourcePath ?? skill.sourceDirectory ?? skill.provider}`
}

function canDeleteInstalledSkill(skill: MarketSkill): boolean {
  const kind = originOf(skill)
  if (kind === 'bundled' || kind === 'runtime') return false
  if (skill.deletable !== undefined) return skill.deletable
  return isDeletableSkillPath(skill.sourcePath)
}

const origins = ['project', 'runtime', 'user', 'custom', 'bundled', 'other'] as const
type Origin = typeof origins[number]

function originOf(skill: MarketSkill): Origin {
  switch (skill.source) {
    case 'project-dsh':
    case 'project-agents': return 'project'
    case 'runtime': return 'runtime'
    case 'user-dsh':
    case 'user-agents': return 'user'
    case 'custom': return 'custom'
    case 'bundled': return 'bundled'
    default: return 'other'
  }
}

export function ProjectSkillsView(props: SkillsActions & PropsLocale<'settings.dshMarketPro'>): ReactElement {
  return <SkillsView {...props} project />
}

export interface SkillAiInstallFeedback {
  readonly skillId: string
  readonly status: 'error' | 'needs-workspace'
  readonly message: string
}

export function SkillsView({
  t,
  listSkills,
  skillsSession,
  installFeaturedSkill,
  skillInstaller,
  deleteInstalledSkill,
  pickProjectDir,
  canOpenFolder,
  openFolder,
  project = false,
  pluginVersion,
  onRegisterRefresh,
  onAskAiInstall,
  aiInstallBusy = false,
  aiInstallFeedback = null,
  openSkillItem,
  onOpenSkillItemChange,
  onBackgroundSkillInstall,
  focusInstalled,
  onFocusHandled,
}: SkillsActions & {
  t: MarketLocale
  project?: boolean
  pluginVersion?: string
  installFeaturedSkill?: (request: InstallFeaturedSkillRequest, signal?: AbortSignal) => Promise<InstallFeaturedSkillResult>
  skillInstaller?: SkillInstaller
  pickProjectDir?: () => Promise<string | null>
  onRegisterRefresh?: (action: HeaderRefreshAction | null) => void
  onAskAiInstall?: (
    item: FeaturedSkill,
    target?: { readonly scope: FeaturedSkillInstallScope; readonly projectDir?: string },
  ) => Promise<boolean>
  aiInstallBusy?: boolean
  aiInstallFeedback?: SkillAiInstallFeedback | null
  openSkillItem?: FeaturedSkill | null
  onOpenSkillItemChange?: (item: FeaturedSkill | null) => void
  onBackgroundSkillInstall?: () => void
  focusInstalled?: string | null
  onFocusHandled?: () => void
}): ReactElement {
  const [subTab, setSubTab] = useState<SkillsSubTab>(project ? 'installed' : 'featured')
  const [featuredQuery, setFeaturedQuery] = useState('')
  const [featuredCategory, setFeaturedCategory] = useState<FeaturedSkillCategory | 'all'>('all')
  const [featuredOrigin, setFeaturedOrigin] = useState<FeaturedSkillOriginFilter>('all')
  const [featuredPage, setFeaturedPage] = useState(0)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [localSelectedFeatured, setLocalSelectedFeatured] = useState<FeaturedSkill | null>(null)
  const selectedFeatured = openSkillItem !== undefined ? openSkillItem : localSelectedFeatured
  const setSelectedFeatured = onOpenSkillItemChange ?? setLocalSelectedFeatured
  const skillInstallState = useSyncExternalStore(
    skillInstaller?.subscribe ?? SKILLS_NOOP_SUBSCRIBE,
    skillInstaller?.getSnapshot ?? SKILLS_NULL_SNAPSHOT,
  )
  const initialInstallRevRef = useRef(skillInstallState?.revision ?? 0)
  useEffect(() => {
    const rev = skillInstallState?.revision ?? 0
    if (rev > initialInstallRevRef.current) {
      initialInstallRevRef.current = rev
      setRefresh(value => value + 1)
    }
  }, [skillInstallState?.revision])
  const [state, setState] = useState<SkillsState>({ status: 'loading' })
  const [refreshedAt, setRefreshedAt] = useState('')
  const [query, setQuery] = useState('')
  const [origin, setOrigin] = useState<Origin | 'all'>('all')
  const [refresh, setRefresh] = useState(0)
  const [folderAvailable, setFolderAvailable] = useState(false)
  const [actionError, setActionError] = useState('')
  const [deleteModal, setDeleteModal] = useState<SkillDeleteModalState>({ status: 'closed' })
  const [deleteFeedback, setDeleteFeedback] = useState<SkillDeleteFeedback>({ status: 'none' })
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (!focusInstalled) return
    setSubTab('installed')
    setOrigin('all')
    setQuery(focusInstalled)
    onFocusHandled?.()
  }, [focusInstalled, onFocusHandled])

  useEffect(() => {
    let live = true
    void canOpenFolder().then(ok => { if (live) setFolderAvailable(ok) }, () => undefined)
    return () => { live = false }
  }, [canOpenFolder])

  useEffect(() => watchSkills(skillsSession, listSkills, {
    loading: () => {
      setActionError('')
      setState({ status: 'loading' })
    },
    result: result => {
      setState({ status: 'ready', result })
      if (result.error === '') setRefreshedAt(new Date().toISOString())
    },
    error: error => {
      const raw = error instanceof Error ? error.message : String(error)
      setState({ status: 'error', message: raw === '' ? 'unknown error' : raw })
    },
  }), [listSkills, skillsSession, refresh])

  const view = resolveSkillsView(state)
  const busy = view.status === 'loading'
  const available = view.status === 'ready'
  const readyResult = view.status === 'ready' ? view.result : null
  const remoteHost = state.status === 'ready' ? state.result.host : undefined
  const lastProjectDirRef = useRef<string | undefined>(undefined)
  const computedProjectDir = !remoteHost && (available || view.status === 'no-session') ? readyResult?.cwd ?? '' : undefined
  if (remoteHost) lastProjectDirRef.current = undefined
  else if (computedProjectDir !== undefined) lastProjectDirRef.current = computedProjectDir
  const defaultProjectDir = state.status === 'loading' ? lastProjectDirRef.current : computedProjectDir
  const hasFailure = view.status === 'failed'
  const featuredCatalog = useSyncExternalStore(subscribeFeaturedSkills, getFeaturedSkillsSnapshot, getFeaturedSkillsSnapshot)
  const featuredSkills = featuredCatalog.items
  const retry = () => {
    if (featuredCatalog.status !== 'ready') void ensureFeaturedSkillsLoaded()
    setRefresh(value => value + 1)
  }
  useEffect(() => {
    void ensureFeaturedSkillsLoaded()
  }, [])
  const deferredQuery = useDeferredValue(query)
  const deferredFeaturedQuery = useDeferredValue(featuredQuery)
  const needle = deferredQuery.trim().toLocaleLowerCase()
  const installedSkills = readyResult?.skills ?? EMPTY_SKILLS
  const { groups, count } = useMemo(() => {
    const nextGroups = origins.map(id => ({ id, items: [] as MarketSkill[], total: 0 }))
    for (const skill of installedSkills) {
      const group = nextGroups[origins.indexOf(originOf(skill))]!
      group.total += 1
      if (subTab !== 'installed') continue
      if (origin !== 'all' && origin !== group.id) continue
      const featured = resolveFeaturedForSkill(skill)
      const extra = featured === undefined
        ? []
        : [
            featured.source,
            featured.descriptionZh,
            featured.descriptionEn,
            t(`skills.featured.category.${featured.category}`),
            ...(featured.keywords ?? []),
          ]
      if (matchesSkill(skill, needle, extra)) group.items.push(skill)
    }
    return {
      groups: nextGroups,
      count: nextGroups.reduce((sum, group) => sum + group.items.length, 0),
    }
  }, [installedSkills, featuredCatalog, subTab, origin, needle, t])

  const featuredMatches = useMemo(() => {
    const byId = indexInstalledFeaturedSkills(installedSkills)
    return new Map(featuredSkills.map(item => [item.id, byId.get(item.id.toLowerCase()) ?? null]))
  }, [featuredSkills, installedSkills])
  const featuredItems = useMemo(
    () => (subTab === 'featured'
      ? featuredSkills.filter(item => matchesFeaturedSkill(item, deferredFeaturedQuery, featuredCategory, featuredOrigin))
      : []),
    [subTab, featuredSkills, deferredFeaturedQuery, featuredCategory, featuredOrigin],
  )
  const featuredPaged = pageOf(featuredItems, featuredPage, 50)
  useEffect(() => { setFeaturedPage(0) }, [featuredQuery, featuredCategory, featuredOrigin, subTab])
  const setFeaturedPageTop = (next: number) => {
    setFeaturedPage(next)
    scrollResultsContainerToTop(resultsRef.current)
  }
  const featuredOriginCounts = useMemo(() => {
    let all = 0
    let official = 0
    for (const item of featuredSkills) {
      if (featuredCategory !== 'all' && item.category !== featuredCategory) continue
      all += 1
      if (item.official) official += 1
    }
    return { all, official }
  }, [featuredSkills, featuredCategory])
  const featuredCategoryCounts = useMemo(() => {
    const counts = new Map<FeaturedSkillCategory | 'all', number>()
    let all = 0
    for (const item of featuredSkills) {
      if (!matchesFeaturedSkillOrigin(item, featuredOrigin)) continue
      all += 1
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
    }
    counts.set('all', all)
    return counts
  }, [featuredSkills, featuredOrigin])
  const featuredOriginCount = (filter: FeaturedSkillOriginFilter) => featuredOriginCounts[filter]
  const featuredCategoryCount = (value: FeaturedSkillCategory | 'all') => featuredCategoryCounts.get(value) ?? 0

  const viewInstalledSkill = (name: string) => {
    setSelectedFeatured(null)
    setSubTab('installed')
    setOrigin('all')
    setQuery(name)
  }

  const openSkillFolder = async (path: string) => {
    setActionError('')
    try {
      await openFolder(path)
    } catch (error) {
      if (!mounted.current) return
      setActionError(t('skills.openFailed', { reason: error instanceof Error ? error.message : String(error) }))
    }
  }

  const confirmDeleteSkill = async (skill: MarketSkill) => {
    if (!deleteInstalledSkill || !skill.sourcePath) return
    setActionError('')
    setDeleteFeedback({ status: 'none' })
    setDeleteModal({ status: 'deleting', skill })
    try {
      const result = await deleteInstalledSkill({ name: skill.name, sourcePath: skill.sourcePath })
      if (!mounted.current) return
      if (result.ok) {
        setDeleteModal({ status: 'closed' })
        setDeleteFeedback({ status: 'notice', message: t('skills.deleted', { name: skill.name }) })
        setRefresh(value => value + 1)
      } else {
        setDeleteModal({
          status: 'confirming',
          skill,
          error: t('skills.deleteFailed', { reason: result.error || 'unknown error' }),
        })
      }
    } catch (error) {
      if (!mounted.current) return
      setDeleteModal({
        status: 'confirming',
        skill,
        error: t('skills.deleteFailed', { reason: error instanceof Error ? error.message : String(error) }),
      })
    }
  }

  const showFeatured = !project && subTab === 'featured'
  const refreshTooltip = buildRefreshTooltip(t, showFeatured
    ? {
      source: t('refresh.source.skillsFeatured'),
      version: pluginVersion,
      timestamp: refreshedAt,
      timestampKind: 'read',
    }
    : {
      source: t('refresh.source.skillsLocal'),
      timestamp: refreshedAt,
      timestampKind: 'read',
    })
  const retryRef = useRef(retry)
  retryRef.current = retry
  const refreshLabel = busy ? t('refreshing') : t('skills.refresh')
  const showHeaderRefresh = !hasFailure || (!project && subTab === 'featured')
  useEffect(() => {
    if (!onRegisterRefresh) return
    onRegisterRefresh(showHeaderRefresh ? {
      label: refreshLabel,
      busy,
      disabled: busy,
      tooltip: refreshTooltip,
      onClick: () => retryRef.current(),
    } : null)
  }, [onRegisterRefresh, showHeaderRefresh, refreshLabel, busy, refreshTooltip])
  useEffect(() => () => { onRegisterRefresh?.(null) }, [onRegisterRefresh])

  const refreshButton = showHeaderRefresh ? (
    <Tooltip label={refreshTooltip ?? ''} side="top" align="end" portal maxWidth={360} disabled={!refreshTooltip}>
      <button
        className={project ? 'dsh_market_headerAction' : 'dsh_market_headerAction dsh_market_refreshMarket'}
        type="button"
        disabled={busy}
        aria-busy={busy}
        onClick={retry}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 4v6h-6M20 10a8 8 0 1 0-1.7 7" />
        </svg>
        {refreshLabel}
      </button>
    </Tooltip>
  ) : null

  return (
    <div className={project ? 'dsh_market_projectSkills' : 'dsh_market_page dsh_market_fixedPage'}>
      <div className="dsh_market_controls dsh_market_skillsControls">
        {!project && !onRegisterRefresh && refreshButton}
        {project && (
          <div className="dsh_market_skillsHeading">
            <h2>{t('skills.title')}</h2>
            {refreshButton}
          </div>
        )}
        {!project ? (
          <>
            <div className="dsh_market_filterBar">
              <div className="dsh_market_scope" role="group" aria-label={t('skills.subtab.aria')}>
                <button
                  type="button"
                  className="dsh_market_scopeButton"
                  aria-pressed={subTab === 'featured'}
                  onClick={() => setSubTab('featured')}
                >
                  {t('skills.subtab.featured')} {featuredCatalog.status === 'ready' && <span>{featuredSkills.length}</span>}
                </button>
                <button
                  type="button"
                  className="dsh_market_scopeButton"
                  aria-pressed={subTab === 'installed'}
                  onClick={() => setSubTab('installed')}
                >
                  {t('skills.subtab.installed')} {readyResult !== null && <span>{readyResult.skills.length}</span>}
                </button>
              </div>
              {showFeatured ? (
                <div className="dsh_market_filterActions">
                  <input
                    className="dsh_market_search dsh_market_filterSearch"
                    type="search"
                    spellCheck={false}
                    value={featuredQuery}
                    aria-label={t('skills.featured.search')}
                    placeholder={t('skills.featured.search')}
                    onChange={event => setFeaturedQuery(event.target.value)}
                  />
                  <MarketSelector
                    value={featuredCategory}
                    onChange={setFeaturedCategory}
                    label={t('skills.featured.category.aria')}
                    className="dsh_market_category"
                    options={[
                      { value: 'all', label: t('filter.allCategories'), count: featuredCategoryCount('all') },
                      ...FEATURED_SKILL_CATEGORIES.map(value => ({
                        value,
                        label: t(`skills.featured.category.${value}`),
                        count: featuredCategoryCount(value),
                      })),
                    ]}
                  />
                  <MarketSelector
                    value={featuredOrigin}
                    onChange={setFeaturedOrigin}
                    label={t('skills.featured.filter.aria')}
                    className="dsh_market_sort"
                    options={[
                      { value: 'all', label: t('skills.featured.filter.allLabel'), count: featuredOriginCount('all') },
                      { value: 'official', label: t('skills.featured.filter.official'), count: featuredOriginCount('official') },
                    ]}
                  />
                </div>
              ) : ((available || busy) && (
                <div className="dsh_market_filterActions">
                  <input
                    className="dsh_market_search dsh_market_filterSearch"
                    type="search"
                    spellCheck={false}
                    value={query}
                    aria-label={t('skills.search')}
                    placeholder={t('skills.search')}
                    onChange={event => setQuery(event.target.value)}
                  />
                  <MarketSelector
                    value={origin}
                    onChange={setOrigin}
                    label={t('skills.origin')}
                    className="dsh_market_category"
                    options={[
                      { value: 'all', label: t('skills.origin.allLabel'), ...(readyResult ? { count: readyResult.skills.length } : {}) },
                      ...groups.map(group => ({
                        value: group.id,
                        label: t(`skills.origin.${group.id}`),
                        ...(readyResult ? { count: group.total } : {}),
                      })),
                    ]}
                  />
                </div>
              ))}
            </div>
          </>
        ) : ((available || busy) && (
          <div className="dsh_market_filterBar">
            <div className="dsh_market_filterActions">
              <input
                className="dsh_market_search dsh_market_filterSearch"
                type="search"
                spellCheck={false}
                value={query}
                aria-label={t('skills.search')}
                placeholder={t('skills.search')}
                onChange={event => setQuery(event.target.value)}
              />
              <MarketSelector
                value={origin}
                onChange={setOrigin}
                label={t('skills.origin')}
                className="dsh_market_category"
                options={[
                  { value: 'all', label: t('skills.origin.allLabel'), ...(readyResult ? { count: readyResult.skills.length } : {}) },
                  ...groups.map(group => ({
                    value: group.id,
                    label: t(`skills.origin.${group.id}`),
                    ...(readyResult ? { count: group.total } : {}),
                  })),
                ]}
              />
            </div>
          </div>
        ))}
      </div>
      <div ref={resultsRef} className={project ? 'dsh_market_projectSkillsResults' : 'dsh_market_results'} aria-busy={!showFeatured && busy}>
        {showFeatured ? (
          <>
            {(featuredQuery.trim() !== '' || featuredCategory !== 'all' || featuredOrigin !== 'all') && featuredItems.length > 0 && (
              <p className="dsh_market_status" aria-live="polite">
                {t('filter.results', { shown: String(featuredItems.length) })}
                <button
                  type="button"
                  className="dsh_market_clearFilters"
                  onClick={() => {
                    setFeaturedQuery('')
                    setFeaturedCategory('all')
                    setFeaturedOrigin('all')
                  }}
                >
                  {t('filter.clear')}
                </button>
              </p>
            )}
            {featuredItems.length === 0 ? (
              featuredCatalog.status === 'idle' || featuredCatalog.status === 'loading' ? (
                <p className="dsh_market_status" role="status">{t('skills.loading')}</p>
              ) : featuredCatalog.status === 'error' ? (
                <div className="dsh_market_notice dsh_market_skillsNotice" role="alert">
                  <p className="dsh_market_noticeBody">{t('skills.failed')}</p>
                  <MarketButton intent="primary" onClick={() => { void ensureFeaturedSkillsLoaded() }}>{t('skills.retry')}</MarketButton>
                </div>
              ) : (
                <p className="dsh_market_status">{t('skills.featured.noMatch')}</p>
              )
            ) : (
              <ul className="dsh_market_cards dsh_market_cardsUniform">
                {featuredPaged.items.map(item => (
                  <FeaturedSkillCard
                    key={item.id}
                    t={t}
                    item={item}
                    installed={featuredMatches.get(item.id) ?? null}
                    onOpenDetail={() => setSelectedFeatured(item)}
                    onViewInstalled={viewInstalledSkill}
                  />
                ))}
              </ul>
            )}
            {featuredCatalog.status === 'ready' && (
              <p className="dsh_market_note">
                {t('skills.featured.sourceNote', { total: String(featuredSkills.length) })}
                {' · '}
                <a href="https://skills.sh" target="_blank" rel="noreferrer">skills.sh All Time</a>
              </p>
            )}
          </>
        ) : (
          <>
            {view.status === 'loading' && <p className="dsh_market_status" role="status">{t('skills.loading')}</p>}
            {view.status === 'no-session' && <p className="dsh_market_status">{t('skills.noSession')}</p>}
            {view.status === 'failed' && (
              <div className="dsh_market_notice dsh_market_skillsNotice">
                <div role="alert">
                  <h3>{t(view.writerHeld ? 'skills.writerHeld' : 'skills.failed')}</h3>
                  <p className="dsh_market_noticeBody">{t(view.writerHeld ? 'skills.writerHeldHint' : 'skills.failedHint')}</p>
                </div>
                <MarketButton intent="primary" onClick={retry}>{t('skills.retry')}</MarketButton>
                <details className="dsh_market_installDetails" key={view.message}>
                  <summary>{t('skills.diagnostic')}<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></summary>
                  <pre className="dsh_market_directMessage">{view.message}</pre>
                </details>
              </div>
            )}
            {readyResult?.host && <p className="dsh_market_status">{t('skills.remote', { host: readyResult.host })}</p>}
            {readyResult && !readyResult.complete && <p className="dsh_market_status" role="status" data-error="true">{t('skills.incomplete')}</p>}
            {actionError && <p className="dsh_market_status" role="alert" data-error="true">{actionError}</p>}
            {deleteFeedback.status === 'notice' && <p className="dsh_market_installedNotice" role="status">{deleteFeedback.message}</p>}
            {deleteFeedback.status === 'error' && <p className="dsh_market_status" role="alert" data-error="true">{deleteFeedback.message}</p>}
            {readyResult && (count === 0 || project || needle !== '' || origin !== 'all') && (
              <p className="dsh_market_status" role="status">
                {count > 0 ? t('skills.count', { count: String(count) })
                  : origin === 'project' && groups[0].total === 0 && readyResult.complete ? t('skills.noProject')
                    : readyResult.skills.length === 0 && readyResult.complete ? t('skills.empty') : t('skills.noMatches')}
              </p>
            )}
            {!project && readyResult && readyResult.skills.length === 0 && readyResult.complete && (
              <div className="dsh_market_mcpEmptyActions">
                <MarketButton intent="primary" onClick={() => setSubTab('featured')}>{t('skills.emptyFeatured')}</MarketButton>
              </div>
            )}
            {groups.filter(group => group.items.length > 0).map(group => (
              <section key={group.id} className="dsh_market_skillGroup" aria-label={t(`skills.origin.${group.id}`)}>
                <div className="dsh_market_skillGroupHead">
                  <h3>{t(`skills.origin.${group.id}`)}</h3>
                  <span className="dsh_market_skillGroupCount">{group.items.length}</span>
                </div>
                <ul className="dsh_market_cards dsh_market_cardsUniform">
                  {group.items.map(skill => (
                    <InstalledSkillCard
                      key={skillRowKey(skill)}
                      t={t}
                      skill={skill}
                      originId={group.id}
                      folderAvailable={folderAvailable}
                      deletingAny={deleteModal.status === 'deleting'}
                      deletable={deleteInstalledSkill !== undefined && canDeleteInstalledSkill(skill)}
                      onOpenFolder={path => { void openSkillFolder(path) }}
                      onDelete={() => {
                        setDeleteFeedback({ status: 'none' })
                        setDeleteModal({ status: 'confirming', skill })
                      }}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
      {showFeatured && featuredItems.length > 0 && featuredPaged.pages > 1 && (
        <nav className="dsh_market_pagination" aria-label={t('pagination.label')}>
          <span className="dsh_market_pageRange">{t('pagination.range', { start: String(featuredPaged.start), end: String(featuredPaged.end), total: String(featuredPaged.total) })}</span>
          <div className="dsh_market_pager">
            <Tooltip label={t('pagination.previous')} side="top" portal disabled={featuredPaged.current === 0}>
              <button type="button" className="dsh_market_pageButton" disabled={featuredPaged.current === 0} aria-label={t('pagination.previous')}
                onClick={() => setFeaturedPageTop(featuredPaged.current - 1)}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
              </button>
            </Tooltip>
            <span className="dsh_market_pageNumber" aria-live="polite">{t('pagination.page', { page: String(featuredPaged.current + 1), pages: String(featuredPaged.pages) })}</span>
            <Tooltip label={t('pagination.next')} side="top" portal disabled={featuredPaged.current + 1 === featuredPaged.pages}>
              <button type="button" className="dsh_market_pageButton" disabled={featuredPaged.current + 1 === featuredPaged.pages} aria-label={t('pagination.next')}
                onClick={() => setFeaturedPageTop(featuredPaged.current + 1)}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              </button>
            </Tooltip>
          </div>
        </nav>
      )}
      {!project && selectedFeatured !== null && (
        <FeaturedSkillModal
          key={JSON.stringify([selectedFeatured.id, remoteHost])}
          t={t}
          item={selectedFeatured}
          installed={featuredMatches.get(selectedFeatured.id) ?? null}
          runtimeShadow={installedSkills.some(
            skill => skill.source === 'runtime' && skill.name.trim().toLowerCase() === selectedFeatured.name.trim().toLowerCase(),
          )}
          remoteHost={remoteHost}
          defaultProjectDir={defaultProjectDir}
          folderAvailable={folderAvailable}
          aiInstallBusy={aiInstallBusy}
          aiInstallFeedback={aiInstallFeedback}
          skillInstaller={skillInstaller}
          onClose={() => setSelectedFeatured(null)}
          onBackground={onBackgroundSkillInstall}
          onViewInstalled={viewInstalledSkill}
          onInstalled={retry}
          onOpenFolder={openSkillFolder}
          onDirectInstall={installFeaturedSkill}
          onPickProjectDir={pickProjectDir}
          onAskAiInstall={onAskAiInstall}
        />
      )}
      {deleteModal.status !== 'closed' && (
        <SkillDeleteModal
          t={t}
          skill={deleteModal.skill}
          deleting={deleteModal.status === 'deleting'}
          error={deleteModal.status === 'confirming' ? deleteModal.error : undefined}
          onConfirm={() => { void confirmDeleteSkill(deleteModal.skill) }}
          onClose={() => {
            if (deleteModal.status !== 'deleting') setDeleteModal({ status: 'closed' })
          }}
        />
      )}
    </div>
  )
}

function featuredSkillDescription(t: MarketLocale, featured: FeaturedSkill | undefined): string {
  if (featured === undefined) return ''
  return t('lang') === 'zh' ? featured.descriptionZh : featured.descriptionEn
}

function InstalledSkillCard({ t, skill, originId, folderAvailable, deletingAny, deletable, onOpenFolder, onDelete }: {
  t: MarketLocale
  skill: MarketSkill
  originId: Origin
  folderAvailable: boolean
  deletingAny: boolean
  deletable: boolean
  onOpenFolder: (path: string) => void
  onDelete: () => void
}): ReactElement {
  const { sourcePath } = skill
  const source = skill.sourceDirectory ?? skill.provider
  const featured = resolveFeaturedForSkill(skill)
  const subtitle = skill.host ? `${skill.host} · ${source}` : featured !== undefined ? featured.source : source
  const subtitleTitle = skill.host
    ? `${skill.host} · ${sourcePath ?? source}`
    : featured !== undefined
      ? (sourcePath ? `${featured.source} · ${sourcePath}` : featured.source)
      : (sourcePath ?? source)
  const description = featuredSkillDescription(t, featured)
    || skill.description
    || skill.whenToUse
    || t('skills.card.desc.empty')
  const details = [
    description,
    skill.description !== '' && skill.description !== description ? skill.description : '',
    skill.whenToUse !== '' && skill.whenToUse !== description ? skill.whenToUse : '',
  ].filter(part => part !== '').join('\n\n')
  const hasExtraDetails = details !== description
  const originTip = sourcePath ?? source
  return (
    <li className="dsh_market_card dsh_market_skillCard">
      <div className="dsh_market_head">
        <PluginLogo
          src={featured !== undefined ? resolveFeaturedSkillIconUrl(featured) : undefined}
          name={skill.name}
          fullName={featured?.source}
        />
        <div className="dsh_market_identity">
          <span className="dsh_market_name" title={skill.name}>{skill.name}</span>
          {subtitle !== '' && <span className="dsh_market_packageName" title={subtitleTitle}>{subtitle}</span>}
        </div>
        {originTip !== ''
          ? (
            <Tooltip label={originTip} side="top" portal openOnClick maxWidth={320}>
              <span
                className="dsh_market_installedState"
                data-state={originId === 'bundled' || originId === 'runtime' ? 'installed' : 'running'}
                tabIndex={0}
                aria-label={`${t(`skills.origin.${originId}`)}: ${originTip}`}
              >
                {t(`skills.origin.${originId}`)}
              </span>
            </Tooltip>
            )
          : (
            <span
              className="dsh_market_installedState"
              data-state={originId === 'bundled' || originId === 'runtime' ? 'installed' : 'running'}
            >
              {t(`skills.origin.${originId}`)}
            </span>
            )}
      </div>
      <div className="dsh_market_meta dsh_market_skillBadges">
        {featured !== undefined && (
          <span className="dsh_market_categoryTag">{t(`skills.featured.category.${featured.category}`)}</span>
        )}
        {skill.modelInvocable && !skill.userInvocable && (
          <span className="dsh_market_categoryTag">{t('skills.modelOnly')}</span>
        )}
        {skill.modelInvocable && skill.userInvocable && (
          <span className="dsh_market_categoryTag">{t('skills.model')}</span>
        )}
        {skill.userInvocable && (
          <Tooltip label={'/' + skill.name} side="top" portal>
            <span className="dsh_market_categoryTag">{t('skills.user')}</span>
          </Tooltip>
        )}
        {!skill.modelInvocable && !skill.userInvocable && (
          <span className="dsh_market_categoryTag">{t('skills.invocation.restricted')}</span>
        )}
        {hasExtraDetails && (
          <span className="dsh_market_categoryTag">
            {t('skills.card.details')}
            <Tooltip label={details} side="top" portal openOnClick maxWidth={320}>
              <span className="dsh_market_hint" tabIndex={0} aria-label={details}>
                <IconInfoOutlineRegular size={13} />
              </span>
            </Tooltip>
          </span>
        )}
      </div>
      <MarketDescription text={description} />
      <div className="dsh_market_foot">
        {folderAvailable && sourcePath && (
          <Tooltip label={sourcePath} side="top" portal maxWidth={320}>
            <MarketButton
              intent="secondary"
              disabled={deletingAny}
              onClick={() => onOpenFolder(sourcePath)}
            >
              {t('skills.openFolder')}
            </MarketButton>
          </Tooltip>
        )}
        {deletable && (
          <MarketButton
            intent="danger"
            disabled={deletingAny}
            onClick={onDelete}
          >
            {t('skills.delete')}
          </MarketButton>
        )}
      </div>
    </li>
  )
}

function SkillDeleteModal({ t, skill, deleting, error, onConfirm, onClose }: {
  t: MarketLocale
  skill: MarketSkill
  deleting: boolean
  error?: string
  onConfirm: () => void
  onClose: () => void
}): ReactElement {
  const { guardHintVisible, notifyBlockedClose } = useBusyModalGuard(deleting)
  const handleClose = () => {
    if (deleting) {
      notifyBlockedClose()
      return
    }
    onClose()
  }
  const title = t('skills.deleteModal.title')
  return (
    <Modal open headless title={title} className="dsh_market_modal" onClose={handleClose}>
      <div className="dsh_market_directPanel dsh_market_mcpEditor">
        <div className="dsh_market_directHead">
          <div className="dsh_market_installHeading">
            <h3>{title}</h3>
            <small>{skill.name}</small>
          </div>
          <button
            type="button"
            className="dsh_market_directClose"
            aria-label={t('skills.featured.close')}
            disabled={deleting}
            onClick={handleClose}
          >
            <IconCloseOutlineRegular size={16} />
          </button>
        </div>

        <p className="dsh_market_installSummary">{t('skills.confirmDelete', { name: skill.name })}</p>

        {skill.sourcePath && (
          <div className="dsh_market_skillDetailMeta">
            <div className="dsh_market_skillDetailRow">
              <span>{t('skills.deleteModal.pathLabel')}</span>
              <code>{skill.sourcePath}</code>
            </div>
          </div>
        )}

        {deleting && (
          <div className="dsh_market_mcpInstallPanel">
            <div className="dsh_market_mcpInstallStatusRow">
              <StateDot state="ongoing" className="dsh_market_stateDot" />
              <p role="status">
                <TextShimmer active>{t('skills.deletingHint', { name: skill.name })}</TextShimmer>
              </p>
            </div>
          </div>
        )}

        {error && (
          <p className="dsh_market_status" data-error="true" role="alert">
            {error}
          </p>
        )}

        {guardHintVisible && (
          <p className="dsh_market_modalGuardHint" role="status">
            {t('modal.busyGuard')}
          </p>
        )}

        <div className="dsh_market_installFooter">
          <MarketButton size="md" intent="secondary" disabled={deleting} onClick={handleClose}>
            {t('installed.cancel')}
          </MarketButton>
          <MarketButton size="md" intent="danger" disabled={deleting} onClick={onConfirm}>
            {deleting ? t('skills.deleting') : t('skills.confirmDeleteBtn')}
          </MarketButton>
        </div>
      </div>
    </Modal>
  )
}

function FeaturedSkillCard({ t, item, installed, onOpenDetail, onViewInstalled }: {
  t: MarketLocale
  item: FeaturedSkill
  installed: MarketSkill | null
  onOpenDetail: () => void
  onViewInstalled: (name: string) => void
}): ReactElement {
  const isZh = t('lang') === 'zh'
  const description = isZh ? item.descriptionZh : item.descriptionEn
  const installsCompact = formatSkillInstalls(item.installs)
  const metaParts = [
    item.official ? t('skills.featured.officialBadge') : '',
    installsCompact !== '' ? t('skills.featured.installsShort', { count: installsCompact }) : '',
  ].filter(part => part !== '')
  return (
    <li className="dsh_market_card dsh_market_catalogCard">
      <div className="dsh_market_head">
        <PluginLogo src={resolveFeaturedSkillIconUrl(item)} name={item.name} fullName={item.source} />
        <div className="dsh_market_identity">
          <span className="dsh_market_name" title={item.name}>{item.name}</span>
          <span className="dsh_market_packageName" title={item.source}>{item.source}</span>
        </div>
        {installed !== null && (
          <span className="dsh_market_owned" title={installed.sourceDirectory ?? installed.provider}>
            {t('skills.featured.installedBadge')}
          </span>
        )}
      </div>
      <p className="dsh_market_meta">
        <span className="dsh_market_categoryTag">{t(`skills.featured.category.${item.category}`)}</span>
        {metaParts.length > 0 && (
          <span title={t('skills.featured.installsTitle', { count: item.installs.toLocaleString() })}>
            {metaParts.join(' · ')}
          </span>
        )}
      </p>
      <MarketDescription text={description} />
      <div className="dsh_market_foot">
        <a className="dsh_market_link" href={featuredSkillGithubUrl(item)} target="_blank" rel="noreferrer">
          {t('skills.featured.github')}
        </a>
        {installed !== null ? (
          <MarketButton intent="primary" onClick={() => onViewInstalled(installed.name)}>
            {t('direct.manage')}
          </MarketButton>
        ) : (
          <MarketButton intent="primary" onClick={onOpenDetail}>
            {t('direct.install')}
          </MarketButton>
        )}
      </div>
    </li>
  )
}

type DirectSkillInstallState =
  | { readonly status: 'idle' }
  | { readonly status: 'installing' }
  | { readonly status: 'done'; readonly result: InstallFeaturedSkillResult }
  | { readonly status: 'exists'; readonly targetPath: string }
  | { readonly status: 'error'; readonly message: string }

function skillInstallErrorText(t: MarketLocale, result: InstallFeaturedSkillResult): string {
  if (result.backupPath) {
    return t('skills.featured.installError.rollback', { path: result.backupPath, reason: result.error })
  }
  switch (result.code) {
    case 'invalid-project-dir': return t('skills.featured.installError.invalidProjectDir')
    case 'download-failed': return t('skills.featured.installError.downloadFailed', { reason: result.error })
    case 'invalid-skill': return t('skills.featured.installError.invalidSkill')
    case 'cancelled': return result.error || t('skills.featured.installError.cancelled')
    case 'write-failed':
      if (/\b(?:EPERM|EACCES)\b/i.test(result.error)) {
        return t('skills.featured.installError.permission', { reason: result.error })
      }
      return t('skills.featured.installFailed', { reason: result.error || 'unknown error' })
    default: return t('skills.featured.installFailed', { reason: result.error || 'unknown error' })
  }
}

function FeaturedSkillModal({
  t,
  item,
  installed,
  runtimeShadow = false,
  remoteHost,
  defaultProjectDir,
  folderAvailable,
  aiInstallBusy,
  aiInstallFeedback,
  skillInstaller,
  onClose,
  onBackground,
  onViewInstalled,
  onInstalled,
  onOpenFolder,
  onDirectInstall,
  onPickProjectDir,
  onAskAiInstall,
}: {
  t: MarketLocale
  item: FeaturedSkill
  installed: MarketSkill | null
  runtimeShadow?: boolean
  remoteHost?: string
  defaultProjectDir: string | undefined
  folderAvailable: boolean
  aiInstallBusy: boolean
  aiInstallFeedback: SkillAiInstallFeedback | null
  skillInstaller?: SkillInstaller
  onClose: () => void
  onBackground?: () => void
  onViewInstalled: (name: string) => void
  onInstalled: () => void
  onOpenFolder: (path: string) => Promise<void>
  onDirectInstall?: (request: InstallFeaturedSkillRequest, signal?: AbortSignal) => Promise<InstallFeaturedSkillResult>
  onPickProjectDir?: () => Promise<string | null>
  onAskAiInstall?: (
    item: FeaturedSkill,
    target?: { readonly scope: FeaturedSkillInstallScope; readonly projectDir?: string },
  ) => Promise<boolean>
}): ReactElement {
  const isZh = t('lang') === 'zh'
  const scopeRadioName = useId()
  const sharedState = useSyncExternalStore(
    skillInstaller?.subscribe ?? SKILLS_NOOP_SUBSCRIBE,
    skillInstaller?.getSnapshot ?? SKILLS_NULL_SNAPSHOT,
  )
  const isSharedForItem = sharedState !== null && sharedState.item?.id === item.id && sharedState.phase !== 'idle'
  const otherSkillInstalling = sharedState !== null && sharedState.phase === 'installing' && sharedState.item?.id !== item.id
  const [scope, setScope] = useState<FeaturedSkillInstallScope>(isSharedForItem ? sharedState.scope : 'user-dsh')
  const projectUnavailable = scope === 'project-dsh' && defaultProjectDir === undefined
  const [projectDir, setProjectDir] = useState(() => (
    isSharedForItem && sharedState.projectDir !== '' ? sharedState.projectDir : defaultProjectDir ?? ''
  ))
  const projectDirDirtyRef = useRef(false)
  const [targetAction, setTargetAction] = useState<'idle' | 'picking' | 'asking'>('idle')
  const [localInstallState, setLocalInstallState] = useState<DirectSkillInstallState>({ status: 'idle' })
  const [localValidationError, setLocalValidationError] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      // Local fallback only; root-owned skillInstaller intentionally survives modal unmount.
      if (skillInstaller === undefined) abortRef.current?.abort()
    }
  }, [skillInstaller])
  useEffect(() => {
    if (!projectDirDirtyRef.current && projectDir === '' && defaultProjectDir?.trim()) {
      setProjectDir(defaultProjectDir)
    }
  }, [defaultProjectDir, projectDir])

  const installState: DirectSkillInstallState = isSharedForItem
    ? sharedState.phase === 'installing'
      ? { status: 'installing' }
      : sharedState.phase === 'done' && sharedState.result !== undefined
        ? { status: 'done', result: sharedState.result }
        : sharedState.phase === 'exists'
          ? { status: 'exists', targetPath: sharedState.targetPath ?? '' }
          : {
              status: 'error',
              message: sharedState.result !== undefined
                ? skillInstallErrorText(t, sharedState.result)
                : sharedState.cancelled
                  ? t('skills.featured.installError.cancelled')
                  : t('skills.featured.installFailed', { reason: sharedState.message || 'unknown error' }),
            }
    : localValidationError !== ''
      ? { status: 'error', message: localValidationError }
      : localInstallState

  const installing = installState.status === 'installing'
  const asking = targetAction === 'asking'
  const busy = installing || targetAction !== 'idle'
  const { guardHintVisible, notifyBlockedClose } = useBusyModalGuard(busy)
  const installsCompact = formatSkillInstalls(item.installs)

  const handleClose = () => {
    if (busy) {
      notifyBlockedClose()
      return
    }
    if (isSharedForItem) skillInstaller?.reset()
    onClose()
  }

  const clearNonRunningResult = () => {
    setLocalValidationError('')
    if (isSharedForItem && sharedState.phase !== 'installing') {
      skillInstaller?.reset()
    } else {
      setLocalInstallState(current => (current.status === 'exists' || current.status === 'error' ? { status: 'idle' } : current))
    }
  }

  const changeScope = (next: FeaturedSkillInstallScope) => {
    if (busy) return
    setScope(next)
    clearNonRunningResult()
  }

  const pickProjectFolder = async () => {
    if (!onPickProjectDir || busy) return
    setTargetAction('picking')
    try {
      const picked = await onPickProjectDir()
      if (!mounted.current || picked === null || picked.trim() === '') return
      projectDirDirtyRef.current = true
      setProjectDir(picked.trim())
      clearNonRunningResult()
    } catch (error) {
      if (mounted.current) {
        clearNonRunningResult()
        setLocalInstallState({
          status: 'error',
          message: t('skills.featured.projectDirPickFailed', { reason: error instanceof Error ? error.message : String(error) }),
        })
      }
    } finally {
      if (mounted.current) setTargetAction('idle')
    }
  }

  const runDirectInstall = async (overwrite: boolean) => {
    if (busy || otherSkillInstalling || projectUnavailable) return
    if (scope === 'project-dsh' && projectDir.trim() === '') {
      setLocalValidationError(t('skills.featured.projectDirRequired'))
      return
    }
    setLocalValidationError('')
    if (skillInstaller !== undefined) {
      void skillInstaller.start(item, {
        scope,
        ...(scope === 'project-dsh' ? { projectDir: projectDir.trim() } : {}),
        ...(overwrite ? { overwrite: true } : {}),
      })
      return
    }
    if (!onDirectInstall || abortRef.current !== null) return
    const controller = new AbortController()
    abortRef.current = controller
    setLocalInstallState({ status: 'installing' })
    try {
      const result = await onDirectInstall({
        id: item.id,
        scope,
        ...(scope === 'project-dsh' ? { projectDir: projectDir.trim() } : {}),
        ...(overwrite ? { overwrite: true } : {}),
      }, controller.signal)
      if (!mounted.current) return
      if (result.ok) {
        setLocalInstallState({ status: 'done', result })
        onInstalled()
      } else if (result.code === 'already-exists') {
        setLocalInstallState({ status: 'exists', targetPath: result.targetPath })
      } else {
        setLocalInstallState({ status: 'error', message: skillInstallErrorText(t, result) })
      }
    } catch (error) {
      if (!mounted.current) return
      setLocalInstallState({
        status: 'error',
        message: controller.signal.aborted
          ? t('skills.featured.installError.cancelled')
          : t('skills.featured.installFailed', { reason: error instanceof Error ? error.message : String(error) }),
      })
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const cancelDirectInstall = () => {
    if (skillInstaller !== undefined) {
      skillInstaller.cancel()
    } else {
      abortRef.current?.abort()
    }
  }

  const askAi = async () => {
    if (!onAskAiInstall || busy || aiInstallBusy || projectUnavailable) return
    setTargetAction('asking')
    try {
      const ok = await onAskAiInstall(item, {
        scope,
        ...(scope === 'project-dsh' && projectDir.trim() !== '' ? { projectDir: projectDir.trim() } : {}),
      })
      if (ok && mounted.current) onClose()
    } finally {
      if (mounted.current) setTargetAction('idle')
    }
  }

  const canDirectInstall = skillInstaller !== undefined || onDirectInstall !== undefined
  const scopeOptions: readonly {
    readonly value: FeaturedSkillInstallScope
    readonly title: string
    readonly desc: string
  }[] = [
    {
      value: 'user-dsh',
      title: t('skills.featured.scope.userDsh'),
      desc: t('skills.featured.scope.userDshDesc', { name: item.name }),
    },
    {
      value: 'user-agents',
      title: t('skills.featured.scope.userAgents'),
      desc: t('skills.featured.scope.userAgentsDesc', { name: item.name }),
    },
    {
      value: 'project-dsh',
      title: t('skills.featured.scope.projectDsh'),
      desc: t('skills.featured.scope.projectDshDesc', { name: item.name }),
    },
  ]

  return (
    <Modal open headless title={item.name} className="dsh_market_modal" onClose={handleClose}>
      <div className="dsh_market_directPanel dsh_market_mcpEditor">
        <div className="dsh_market_directHead">
          <PluginLogo src={resolveFeaturedSkillIconUrl(item)} name={item.name} fullName={item.source} />
          <div className="dsh_market_installHeading">
            <h3>{item.name}</h3>
            <small>
              {item.source}
              {item.official ? ` · ${t('skills.featured.officialBadge')}` : ''}
              {installsCompact !== '' ? ` · ${installsCompact}` : ''}
            </small>
          </div>
          <button
            type="button"
            className="dsh_market_directClose"
            aria-label={t('skills.featured.close')}
            disabled={busy}
            onClick={handleClose}
          >
            <IconCloseOutlineRegular size={16} />
          </button>
        </div>

        <p className="dsh_market_installSummary">{isZh ? item.descriptionZh : item.descriptionEn}</p>

        <div className="dsh_market_skillDetailMeta">
          <div className="dsh_market_skillDetailRow">
            <span>{t('skills.featured.repoLabel')}</span>
            <div className="dsh_market_skillDetailLinks">
              <a className="dsh_market_inlineLink" href={featuredSkillGithubUrl(item)} target="_blank" rel="noreferrer">
                {item.source}
              </a>
              <span className="dsh_market_skillDetailSep" aria-hidden="true">·</span>
              <a className="dsh_market_inlineLink" href={featuredSkillSkillsShUrl(item)} target="_blank" rel="noreferrer">
                {t('skills.featured.skillsSh')}
              </a>
            </div>
          </div>
          <div className="dsh_market_skillDetailRow">
            <span>{t('skills.featured.pathLabel')}</span>
            <code>{item.path === '' ? t('skills.featured.pathRoot') : item.path}</code>
          </div>
        </div>

        {installState.status === 'done' ? (
          <div className="dsh_market_mcpInstallPanel" data-tone="success">
            <div className="dsh_market_mcpInstallStatusRow">
              <StateDot state="done" appearance="step" size={16} className="dsh_market_stateDot" />
              <div>
                <p role="status">
                  {t('skills.featured.installSuccess', {
                    path: installState.result.targetPath,
                    count: String(installState.result.fileCount),
                  })}
                </p>
                {installState.result.hasScripts && (
                  <p className="dsh_market_meta">{t('skills.featured.installSuccessScripts')}</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <fieldset className="dsh_market_skillTargetGroup" disabled={busy}>
              <legend>{t('skills.featured.targetLabel')}</legend>
              {remoteHost && <p role="status">{t('skills.remote', { host: remoteHost })}</p>}
              {runtimeShadow && (scope === 'user-dsh' || scope === 'user-agents') && (
                <p className="dsh_market_cardNotice" data-warning="true" role="status">
                  {t('skills.featured.runtimeShadowHint', { name: item.name })}
                </p>
              )}
              {scopeOptions.filter(option => defaultProjectDir !== undefined || option.value !== 'project-dsh').map(option => (
                <div
                  key={option.value}
                  className="dsh_market_skillTargetOption"
                  data-selected={scope === option.value ? 'true' : undefined}
                >
                  <label className="dsh_market_skillTargetHeader">
                    <input
                      type="radio"
                      name={scopeRadioName}
                      value={option.value}
                      checked={scope === option.value}
                      onChange={() => changeScope(option.value)}
                    />
                    <div className="dsh_market_skillTargetCopy">
                      <span className="dsh_market_skillTargetTitle">{option.title}</span>
                      <span className="dsh_market_skillTargetDesc">{option.desc}</span>
                    </div>
                  </label>
                  {option.value === 'project-dsh' && scope === 'project-dsh' && (
                    <div className="dsh_market_skillProjectRow">
                      <input
                        type="text"
                        value={projectDir}
                        spellCheck={false}
                        placeholder={t('skills.featured.projectDirPlaceholder')}
                        aria-label={t('skills.featured.scope.projectDsh')}
                        onChange={event => {
                          projectDirDirtyRef.current = true
                          setProjectDir(event.target.value)
                          clearNonRunningResult()
                        }}
                      />
                      {onPickProjectDir && (
                        <MarketButton
                          intent="secondary"
                          disabled={busy}
                          onClick={() => { void pickProjectFolder() }}
                        >
                          {t('skills.featured.chooseProjectDir')}
                        </MarketButton>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </fieldset>

            {installState.status === 'installing' && (
              <div className="dsh_market_mcpInstallPanel">
                <div className="dsh_market_mcpInstallStatusRow">
                  <StateDot state="ongoing" className="dsh_market_stateDot" />
                  <p role="status">
                    <TextShimmer active>{t('skills.featured.installingHint')}</TextShimmer>
                  </p>
                </div>
              </div>
            )}

            {installState.status === 'exists' && (
              <p className="dsh_market_status" role="status">
                {t('skills.featured.installExists', { path: installState.targetPath })}
              </p>
            )}

            {installState.status === 'error' && (
              <p className="dsh_market_status" data-error="true" role="status">
                {installState.message}
              </p>
            )}

            <div className="dsh_market_mcpRisk" role="note">
              <p className="dsh_market_meta">{t('skills.featured.safetyNote')}</p>
            </div>

            {aiInstallFeedback && aiInstallFeedback.skillId === item.id && (
              <p
                className="dsh_market_status"
                data-error={aiInstallFeedback.status === 'error' ? 'true' : undefined}
                role="status"
              >
                {aiInstallFeedback.message}
              </p>
            )}
          </>
        )}

        {guardHintVisible && (
          <p className="dsh_market_modalGuardHint" role="status">
            {t(installing && onBackground ? 'modal.busyGuardBackground' : 'modal.busyGuard')}
          </p>
        )}

        <div className="dsh_market_installFooter dsh_market_skillModalFooter">
          {installState.status === 'done' ? (
            <>
              {folderAvailable ? (
                <MarketButton
                  size="md"
                  intent="secondary"
                  onClick={() => { void onOpenFolder(installState.result.targetPath) }}
                >
                  {t('skills.featured.openInstalledDir')}
                </MarketButton>
              ) : <span />}
              <div className="dsh_market_skillModalFooterRight">
                <MarketButton size="md" intent="secondary" onClick={() => { if (isSharedForItem) skillInstaller?.reset(); onViewInstalled(item.name) }}>
                  {t('skills.featured.viewInstalled')}
                </MarketButton>
                <MarketButton size="md" intent="primary" onClick={handleClose}>
                  {t('skills.featured.done')}
                </MarketButton>
              </div>
            </>
          ) : installing ? (
            <>
              <span />
              <div className="dsh_market_skillModalFooterRight">
                <MarketButton size="md" intent="secondary" onClick={cancelDirectInstall}>
                  {t('skills.featured.cancel')}
                </MarketButton>
                {onBackground && (
                  <MarketButton size="md" intent="primary" onClick={onBackground}>
                    {t('task.runInBackground')}
                  </MarketButton>
                )}
              </div>
            </>
          ) : (
            <>
              {onAskAiInstall ? (
                <MarketButton size="md" intent="secondary" disabled={busy || aiInstallBusy || projectUnavailable} onClick={() => { void askAi() }}>
                  {asking || aiInstallBusy ? t('skills.featured.askingAi') : t('skills.featured.askAi')}
                </MarketButton>
              ) : <span />}
              <div className="dsh_market_skillModalFooterRight">
                <MarketButton size="md" intent="secondary" disabled={busy} onClick={handleClose}>{t('skills.featured.close')}</MarketButton>
                {canDirectInstall ? (
                  installState.status === 'exists' ? (
                    <MarketButton size="md" intent="primary" disabled={busy || otherSkillInstalling || projectUnavailable} onClick={() => { void runDirectInstall(true) }}>
                      {t('skills.featured.overwriteInstall')}
                    </MarketButton>
                  ) : (
                    <MarketButton
                      size="md"
                      intent="primary"
                      disabled={busy || otherSkillInstalling || projectUnavailable || (scope === 'project-dsh' && projectDir.trim() === '')}
                      onClick={() => { void runDirectInstall(false) }}
                    >
                      {t('skills.featured.installNow')}
                    </MarketButton>
                  )
                ) : installed !== null && (
                  <MarketButton size="md" intent="primary" onClick={() => onViewInstalled(installed.name)}>
                    {t('skills.featured.viewInstalled')}
                  </MarketButton>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
