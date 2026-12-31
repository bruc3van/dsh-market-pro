import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactElement } from 'react'
import { IconCloseOutlineRegular, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { MarketCatalog, MarketInstalledPackage } from '../contract.ts'
import { buildFavoriteFromInstalled, findFavoriteForInstalled } from '../favorites.ts'
import { PACKAGE_NAME } from '../shapes.ts'
import {
  isBatchUninstallSuccess,
  orderBatchUninstallTargets,
  type BatchUninstallItem,
  type BatchUninstallItemStatus,
  type BatchUninstallState,
  type BatchUninstallTarget,
  type BatchUninstaller,
} from './batchUninstall.ts'
import type { MarketLocale } from './copy.ts'
import type { FavoritesController } from './favoritesController.ts'
import { MarketButton } from './MarketButton.tsx'
import { useBusyModalGuard } from './modalGuard.ts'
import type { NotificationCenter } from './notifications.ts'
import { allCatalogPlugins, catalogIndexForInstalled, shortName, subscriptionOwnersOf } from './owned.ts'

const NOOP_FAVORITES_SUBSCRIBE = () => () => {}
const NULL_FAVORITES_SNAPSHOT = () => null

function itemTone(status: BatchUninstallItemStatus): 'ok' | 'warn' | 'error' | 'active' | 'muted' {
  if (status === 'removed') return 'ok'
  if (status === 'restart-required' || status === 'removed-with-faults' || status === 'skipped') return 'warn'
  if (status === 'failed') return 'error'
  if (status === 'running') return 'active'
  return 'muted'
}

function statusText(t: MarketLocale, item: BatchUninstallItem, elapsed: number): string {
  if (item.status === 'running') {
    return elapsed >= 3 ? `${t('installed.uninstalling')} ${String(elapsed)}s` : t('installed.uninstalling')
  }
  return t(`batchUninstall.status.${item.status}`)
}

function useItemElapsedSeconds(active: boolean, resetKey: number): number {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!active) {
      setSeconds(0)
      return
    }
    const startedAt = Date.now()
    setSeconds(0)
    const timer = window.setInterval(() => {
      setSeconds(Math.max(1, Math.floor((Date.now() - startedAt) / 1000)))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [active, resetKey])
  return seconds
}

/** Three-stage sequential batch uninstaller: confirm selection -> run sequentially -> summary. */
export function BatchUninstallPanel({ open, state, uninstaller, packages, catalog = null, favorites, notifications, busy = false, t, onClose, onBackground }: {
  open: boolean
  state: BatchUninstallState
  uninstaller: BatchUninstaller
  packages: readonly MarketInstalledPackage[]
  catalog?: MarketCatalog | null
  favorites?: FavoritesController
  notifications?: NotificationCenter
  busy?: boolean
  t: MarketLocale
  onClose: () => void
  onBackground?: () => void
}): ReactElement {
  const candidates = useMemo<readonly BatchUninstallTarget[]>(
    () => orderBatchUninstallTargets(
      packages.map(pkg => ({
        packageName: pkg.packageName,
        version: pkg.version,
        self: pkg.self,
        inBox: pkg.inBox,
        unregistered: pkg.unregistered,
      })),
      PACKAGE_NAME,
    ),
    [packages],
  )
  const [selected, setSelected] = useState<readonly string[]>([])
  const [starBeforeUninstall, setStarBeforeUninstall] = useState(false)
  const [starring, setStarring] = useState(false)
  const initializedSelection = useRef(false)
  const mountedRef = useRef(true)
  const openRef = useRef(open)
  openRef.current = open
  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])
  const favoritesState = useSyncExternalStore(
    favorites?.subscribe ?? NOOP_FAVORITES_SUBSCRIBE,
    favorites?.getSnapshot ?? NULL_FAVORITES_SNAPSHOT,
  )

  useEffect(() => {
    if (!open || state.phase !== 'idle') {
      initializedSelection.current = false
      if (!open) setStarring(false)
      return
    }
    if (!initializedSelection.current) {
      initializedSelection.current = true
      setSelected([])
      setStarBeforeUninstall(false)
      setStarring(false)
    }
  }, [open, state.phase])

  const selectedSet = useMemo(() => new Set(selected), [selected])
  const chosenTargets = useMemo(
    () => candidates.filter(item => selectedSet.has(item.packageName)),
    [candidates, selectedSet],
  )
  const chosenCount = chosenTargets.length
  const selectedHasSelf = chosenTargets.some(item => item.self)
  const packageByName = useMemo(
    () => new Map(packages.map(pkg => [pkg.packageName, pkg] as const)),
    [packages],
  )
  const unstarredChosenPackages = useMemo(() => {
    if (favorites === undefined || favoritesState === null) return []
    const out: MarketInstalledPackage[] = []
    for (const target of chosenTargets) {
      const pkg = packageByName.get(target.packageName)
      if (pkg === undefined) continue
      if (findFavoriteForInstalled(favoritesState.index, pkg) === undefined) {
        out.push(pkg)
      }
    }
    return out
  }, [favorites, favoritesState, chosenTargets, packageByName])

  const selectableForSelectAll = useMemo(() => {
    const nonSelf = candidates.filter(item => !item.self).map(item => item.packageName)
    return nonSelf.length > 0 ? nonSelf : candidates.map(item => item.packageName)
  }, [candidates])
  const allSelected = selectableForSelectAll.length > 0
    && selectableForSelectAll.every(name => selectedSet.has(name))

  const running = state.phase === 'running'
  const modalLocked = running || starring
  const { guardHintVisible, notifyBlockedClose } = useBusyModalGuard(modalLocked)
  const elapsed = useItemElapsedSeconds(running, state.currentIndex)

  const close = () => {
    if (modalLocked) {
      notifyBlockedClose()
      return
    }
    uninstaller.reset()
    onClose()
  }

  const runInBackground = () => {
    (onBackground ?? onClose)()
  }

  const toggle = (packageName: string) => {
    setSelected(previous => (
      previous.includes(packageName)
        ? previous.filter(name => name !== packageName)
        : [...previous, packageName]
    ))
  }

  const toggleSelectAll = () => {
    setSelected(allSelected ? [] : selectableForSelectAll)
  }

  const start = async () => {
    if (busy || starring || chosenTargets.length === 0) return
    if (starBeforeUninstall && favorites !== undefined && unstarredChosenPackages.length > 0) {
      const catalogIndex = catalog !== null
        ? catalogIndexForInstalled(unstarredChosenPackages, allCatalogPlugins(catalog), { ownerRepoByPackage: subscriptionOwnersOf(catalog) })
        : new Map()
      const starredAt = new Date().toISOString()
      const records = unstarredChosenPackages
        .map(pkg => buildFavoriteFromInstalled(pkg, { matched: catalogIndex.get(pkg.packageName), starredAt }))
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      if (records.length > 0) {
        setStarring(true)
        try {
          const result = await favorites.add(records)
          if (!mountedRef.current || !openRef.current) return
          if (result.ok) {
            notifications?.push({
              tone: 'success',
              title: t('favorites.toastBatchAddedTitle', { count: String(records.length) }),
              dedupeKey: 'favorites:batch-add',
            })
          } else {
            notifications?.push({
              tone: 'error',
              title: t('favorites.toastFailedTitle'),
              detail: result.error || undefined,
              dedupeKey: 'favorites:error',
            })
            return
          }
        } finally {
          if (mountedRef.current) setStarring(false)
        }
      }
    }
    if (!mountedRef.current || !openRef.current) return
    void uninstaller.start(chosenTargets)
  }

  const total = state.items.length
  const succeeded = state.items.filter(item => isBatchUninstallSuccess(item.status)).length
  const failed = state.items.filter(item => item.status === 'failed').length
  const skipped = state.items.filter(item => item.status === 'skipped').length
  const finishedCount = succeeded + failed + skipped
  const remaining = Math.max(0, total - finishedCount)
  const restartCount = state.items.filter(item => item.status === 'restart-required').length
  const faultsCount = state.items.filter(item => item.status === 'removed-with-faults').length

  const currentPackageSet = useMemo(() => new Set(packages.map(pkg => pkg.packageName)), [packages])
  const retryableTargets: BatchUninstallTarget[] = state.items
    .filter(item => item.status === 'failed' && currentPackageSet.has(item.packageName))
    .map(item => ({
      packageName: item.packageName,
      version: item.version,
      self: item.self,
      inBox: item.inBox,
      unregistered: item.unregistered,
    }))

  const currentStepNumber = state.currentIndex >= 0 ? Math.min(total, state.currentIndex + 1) : total
  const percent = total > 0 ? Math.round((finishedCount / total) * 100) : 0

  const title = state.phase === 'running'
    ? t('batchUninstall.runningTitle', { current: String(currentStepNumber), total: String(total) })
    : state.phase === 'done'
      ? t('batchUninstall.doneTitle')
      : t('batchUninstall.title')

  return (
    <Modal open={open} headless title={title} className="dsh_market_modal" onClose={close}>
      <div className="dsh_market_directPanel dsh_market_updateDialog">
        <div className="dsh_market_directHead">
          <div className="dsh_market_installHeading">
            <span>{t('installed.chip')}</span>
            <h3>{title}</h3>
          </div>
          <button type="button" className="dsh_market_directClose" disabled={modalLocked} aria-label={t('direct.close')} onClick={close}>
            <IconCloseOutlineRegular size={16} />
          </button>
        </div>

        <div className="dsh_market_updateBody">
          {state.phase === 'idle' && (
            <>
              <p>{t('batchUninstall.subtitle')}</p>
              {candidates.length > 0 ? (
                <>
                  <div className="dsh_market_batchSelectBar">
                    <span>{t('batchUninstall.selectedCount', { selected: String(chosenCount), total: String(candidates.length) })}</span>
                    <MarketButton size="sm" intent="quiet" disabled={starring} onClick={toggleSelectAll}>
                      {allSelected ? t('batchUninstall.deselectAll') : t('batchUninstall.selectAll')}
                    </MarketButton>
                  </div>
                  <fieldset className="dsh_market_installChoices" disabled={starring}>
                    <div className="dsh_market_updateChoiceList">
                      {candidates.map(item => (
                        <label className="dsh_market_installChoice dsh_market_batchChoice" key={item.packageName}>
                          <input
                            type="checkbox"
                            checked={selectedSet.has(item.packageName)}
                            onChange={() => toggle(item.packageName)}
                          />
                          <span className="dsh_market_batchChoiceMain">
                            <span className="dsh_market_batchNameRow">
                              <strong title={item.packageName}>{shortName(item.packageName)}</strong>
                              {item.self && <em className="dsh_market_updateBadge">{t('batchUninstall.selfLast')}</em>}
                              {item.inBox && <em className="dsh_market_updateBadge">{t('installed.inBox')}</em>}
                              {item.unregistered && <em className="dsh_market_updateBadge">{t('installed.unregistered')}</em>}
                            </span>
                            {item.version !== '' && (
                              <small className="dsh_market_batchTransition">{`v${item.version}`}</small>
                            )}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {selectedHasSelf && (
                    <p className="dsh_market_batchWarn" role="note">{t('batchUninstall.selfWarning')}</p>
                  )}
                  {favorites !== undefined && unstarredChosenPackages.length > 0 && (
                    <label className="dsh_market_batchStarOption">
                      <input
                        type="checkbox"
                        checked={starBeforeUninstall}
                        disabled={starring}
                        onChange={(event) => setStarBeforeUninstall(event.target.checked)}
                      />
                      <span>{t('favorites.starBeforeBatchUninstall', { count: String(unstarredChosenPackages.length) })}</span>
                    </label>
                  )}
                </>
              ) : (
                <p>{t('installed.empty')}</p>
              )}
              <p>{t('batchUninstall.notice')}</p>
            </>
          )}

          {state.phase === 'running' && (
            <>
              <div className="dsh_market_batchProgress">
                <div className="dsh_market_batchProgressTrack" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                  <div className="dsh_market_batchProgressFill dsh_market_batchProgressFillDanger" style={{ transform: `scaleX(${String(Math.max(0, Math.min(1, percent / 100)))})` }} />
                </div>
                <p className="dsh_market_batchProgressText" role="status" aria-live="polite">
                  {t('batchUninstall.progress', { done: String(succeeded), failed: String(failed), remaining: String(remaining) })}
                </p>
              </div>
              {elapsed >= 15 && (
                <p className="dsh_market_cardNotice" aria-live="polite">{t('installed.uninstallingSlow')}</p>
              )}
              <ul className="dsh_market_installQueue dsh_market_batchQueue" aria-label={t('batchUninstall.title')}>
                {state.items.map(item => (
                  <li key={item.packageName}>
                    <div className="dsh_market_batchRowHead">
                      <span className="dsh_market_batchRowName" title={item.packageName}>
                        <strong>{shortName(item.packageName)}</strong>
                        {item.self && <em className="dsh_market_updateBadge">{t('batchUninstall.selfLast')}</em>}
                      </span>
                      <span className="dsh_market_batchState" data-tone={itemTone(item.status)}>
                        {statusText(t, item, elapsed)}
                      </span>
                    </div>
                    {item.version !== '' && <small>{`v${item.version}`}</small>}
                  </li>
                ))}
              </ul>
            </>
          )}

          {state.phase === 'done' && (
            <>
              <div className="dsh_market_installStatus" role="status" aria-live="polite">
                <strong>
                  {skipped > 0
                    ? t('batchUninstall.summarySkipped', { total: String(total), succeeded: String(succeeded), failed: String(failed), skipped: String(skipped) })
                    : t('batchUninstall.summary', { total: String(total), succeeded: String(succeeded), failed: String(failed) })}
                </strong>
                {restartCount > 0 && <p>{t('batchUninstall.restartHint', { count: String(restartCount) })}</p>}
                {faultsCount > 0 && <p>{t('batchUninstall.faultsHint', { count: String(faultsCount) })}</p>}
              </div>
              <ul className="dsh_market_installQueue dsh_market_batchQueue" aria-label={t('batchUninstall.doneTitle')}>
                {state.items.map(item => (
                  <li key={item.packageName}>
                    <div className="dsh_market_batchRowHead">
                      <span className="dsh_market_batchRowName" title={item.packageName}>
                        <strong>{shortName(item.packageName)}</strong>
                        {item.self && <em className="dsh_market_updateBadge">{t('batchUninstall.selfLast')}</em>}
                      </span>
                      <span className="dsh_market_batchState" data-tone={itemTone(item.status)}>
                        {statusText(t, item, 0)}
                      </span>
                    </div>
                    {item.version !== '' && <small>{`v${item.version}`}</small>}
                    {item.notice !== undefined && item.notice !== '' && (
                      <small>{item.notice}</small>
                    )}
                    {item.status === 'failed' && item.message !== undefined && item.message !== '' && (
                      <details className="dsh_market_installDiagnostic">
                        <summary>{t('direct.diagnostic')}</summary>
                        <pre className="dsh_market_directMessage">{item.message}</pre>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {guardHintVisible && (
            <p className="dsh_market_modalGuardHint" role="status">
              {t('modal.busyGuardBackground')}
            </p>
          )}
        </div>

        <div className="dsh_market_updateActions">
          {state.phase === 'idle' && (
            <>
              <MarketButton size="md" intent="secondary" disabled={starring} onClick={close}>{t('direct.dismiss')}</MarketButton>
              <MarketButton size="md" intent="danger" disabled={chosenCount === 0 || busy || starring} onClick={() => { void start() }}>
                {t('batchUninstall.start', { count: String(chosenCount) })}
              </MarketButton>
            </>
          )}
          {state.phase === 'running' && (
            <>
              <MarketButton
                size="md"
                intent="secondary"
                disabled={state.stopRequested}
                onClick={() => uninstaller.requestStop()}
              >
                {state.stopRequested ? t('batchUninstall.stopping') : t('batchUninstall.stopAfter')}
              </MarketButton>
              <MarketButton size="md" intent="primary" onClick={runInBackground}>
                {t('task.runInBackground')}
              </MarketButton>
            </>
          )}
          {state.phase === 'done' && (
            <>
              {retryableTargets.length > 0 && (
                <MarketButton size="md" intent="danger" disabled={busy} onClick={() => { if (!busy) void uninstaller.start(retryableTargets) }}>
                  {t('batchUninstall.retryFailed', { count: String(retryableTargets.length) })}
                </MarketButton>
              )}
              <MarketButton size="md" intent="primary" onClick={close}>{t('direct.finish')}</MarketButton>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
