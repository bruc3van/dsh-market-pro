import { MarketButton } from './MarketButton.tsx'
import { FavoriteStarIcon } from './FavoritesCards.tsx'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { IconCloseOutlineRegular, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import { evaluateTargetsCompatibility } from '../compatibility.ts'
import type {
  MarketInstalledPackage,
  MarketPlugin,
  ResolveNpmFallbackRequest,
  VerifiedNpmFallbackResult,
} from '../contract.ts'
import { packageNameFromInstallSpec, parseGitHubInstallSpec } from '../installInfo.ts'
import { isPublicNpmRegistryUrl } from '../registryPolicy.ts'
import { isSafeVersion } from '../shapes.ts'
import type { MarketLocale } from './copy.ts'
import {
  compatBadgeText,
  formatFallbackNoticeText,
  formatInstallIncompatHeading,
  formatPreInstallCompatText,
} from './compatCopy.ts'
import { InstallStatusBanner } from './InstallStatusBanner.tsx'
import { installChoices, installLabel } from './installTargets.ts'
import { useBusyModalGuard } from './modalGuard.ts'
import { ownedByTarget } from './owned.ts'
import {
  classifyDirectFailureHint,
  reconcileSelectedTargets,
  shouldRefreshInstalledAfterDirect,
  type DirectInstaller,
} from './directInstall.ts'
import {
  NPMMIRROR_REGISTRY,
  OFFICIAL_NPM_REGISTRY,
  isNpmmirrorRegistryUrl,
  readStoredRegistry,
  resolveStoredRegistryRunOptions,
  writeStoredRegistry,
} from './registryMemory.ts'
import { installedReviewTargets, type ReviewTarget } from './reviewPrompt.ts'
import { PluginLogo } from './PluginLogo.tsx'

/** One shared installation remains observable if the recommendation page remounts. */
export function DirectInstallPanel({ open: openProp, item, installer, ownedIndex, dshVersion, starred = false, onToggleFavorite, resolveNpmFallback, t, onClose, onBackground, onInstalled, onReview, onAgentInstall, reviewBusy, reviewAvailable, reviewMessage }: {
  open?: boolean
  item: MarketPlugin | null; installer: DirectInstaller
  ownedIndex?: ReadonlyMap<string, MarketInstalledPackage>
  dshVersion?: string
  starred?: boolean
  onToggleFavorite?: (item: MarketPlugin) => void
  resolveNpmFallback?: (request: ResolveNpmFallbackRequest, signal?: AbortSignal) => Promise<VerifiedNpmFallbackResult>
  t: MarketLocale
  onClose: () => void; onBackground?: () => void; onInstalled: () => void
  onReview: (targets: ReviewTarget[]) => Promise<boolean>
  onAgentInstall?: () => void
  reviewBusy: boolean; reviewAvailable: boolean; reviewMessage: string
}) {
  const state = useSyncExternalStore(installer.subscribe, installer.getSnapshot)
  const [selected, setSelected] = useState<number[]>([0])
  const [submitted, setSubmitted] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [npmFallback, setNpmFallback] = useState<Extract<VerifiedNpmFallbackResult, { status: 'found' }> | null>(null)
  const ownedIndexRef = useRef(ownedIndex)
  ownedIndexRef.current = ownedIndex
  const dshVersionRef = useRef(dshVersion)
  dshVersionRef.current = dshVersion
  const userTouchedRef = useRef(false)
  const id = useId()
  const open = openProp !== undefined
    ? openProp
    : !dismissed && (item !== null || (state.phase !== 'idle' && state.origin !== 'manual'))
  const busy = ['checking', 'installing', 'cancelling', 'unknown'].includes(state.phase)
  const itemTargets = installChoices(item?.installInfo?.targets ?? [])
  const itemPackageLower = item?.packageName?.toLowerCase() ?? ''
  const matchesItemSpec = (spec: string): boolean =>
    spec !== '' && (
      itemTargets.some(target => target.install === spec)
      || (itemPackageLower !== '' && packageNameFromInstallSpec(spec).toLowerCase() === itemPackageLower)
    )
  const catalogStateMatchesItem = state.origin !== 'manual'
    && state.phase !== 'idle'
    && item !== null
    && (
      matchesItemSpec(state.spec)
      || state.queue.some(entry =>
        matchesItemSpec(entry.spec)
        || (entry.originalSpec !== undefined && matchesItemSpec(entry.originalSpec)))
    )
  const visibleItem = busy && !submitted && !catalogStateMatchesItem ? null : item
  const dismiss = () => { setDismissed(true); installer.reset(); onClose() }
  const info = visibleItem?.installInfo
  const targets = installChoices(info?.targets ?? [])
  const showResult = submitted || catalogStateMatchesItem || busy || state.phase === 'unavailable' || !item
  useEffect(() => {
    userTouchedRef.current = false
    const initialTargets = installChoices(item?.installInfo?.targets ?? [])
    setSelected(reconcileSelectedTargets(initialTargets, [], ownedIndexRef.current, false, dshVersionRef.current, item?.installInfo?.requirements))
    setSubmitted(false)
    if (item) setDismissed(false)
  }, [item])
  useEffect(() => {
    if (showResult || !item) return
    const itemTargets = installChoices(item.installInfo?.targets ?? [])
    setSelected(previous => reconcileSelectedTargets(itemTargets, previous, ownedIndex, userTouchedRef.current, dshVersion, item.installInfo?.requirements))
  }, [item, ownedIndex, showResult, dshVersion])
  useEffect(() => {
    if (state.origin !== 'manual' && shouldRefreshInstalledAfterDirect(state)) onInstalled()
  }, [state, onInstalled])
  const targetOwned = (spec: string): MarketInstalledPackage | undefined =>
    ownedIndex ? ownedByTarget(ownedIndex, spec) : undefined
  const targetsEval = evaluateTargetsCompatibility(targets, dshVersion, info?.requirements)
  const chosen = targets.filter((target, i) =>
    selected.includes(i) && (showResult || (targetOwned(target.install) === undefined && targetsEval.targetIssues[i] === undefined)))
  const available = info?.mode === 'command' && targets.length > 0
  const singleAlreadyInstalled = !showResult && available && targets.length === 1
    ? targetOwned(targets[0]!.install)
    : undefined
  const allAlreadyInstalled = !showResult && available && targets.length > 0
    && targets.every(target => targetOwned(target.install) !== undefined)
  const remainingEntries = !showResult && available
    ? targets
      .map((target, index) => ({ target, issue: targetsEval.targetIssues[index] }))
      .filter(({ target }) => targetOwned(target.install) === undefined)
    : []
  const remainingCompatIssue = remainingEntries.length > 0 && remainingEntries.every(entry => entry.issue !== undefined)
    ? evaluateTargetsCompatibility(
      remainingEntries.map(entry => entry.target),
      dshVersion,
      targets.length === 1 ? info?.requirements : undefined,
    ).blockingIssue
    : undefined
  const allRemainingIncompatible = !showResult && available && !allAlreadyInstalled && remainingCompatIssue !== undefined
  const fallbackTargets = remainingEntries
    .filter(entry => entry.issue === undefined && entry.target.compatFallback !== undefined)
    .map(entry => entry.target)
  const detailTargets = singleAlreadyInstalled !== undefined || (targets.length === 1 && remainingCompatIssue !== undefined) ? targets : chosen
  const manual = available ? '' : info?.manual
  const showDetails = detailTargets.length > 0 || Boolean(info?.requirements.length || info?.note || manual)
  const needsApproval = showResult && state.phase === 'failed' && state.pendingBuilds.length > 0
  const isIncompatFailure = showResult && state.phase === 'failed' && state.errorCode === 'incompatible-version'
  const failureHint = showResult ? classifyDirectFailureHint(state) : undefined
  const inspectedRegistries = state.inspectError?.registries?.filter(
    (entry): entry is string => typeof entry === 'string' && entry.trim() !== '',
  )
  const effectiveFailedRegistry = state.registry !== undefined && state.registry !== null && state.registry.trim() !== ''
    ? state.registry
    : (inspectedRegistries?.length === 1 ? inspectedRegistries[0] : state.registry)
  const alternateRegistry = failureHint === 'npm-network'
    ? (isNpmmirrorRegistryUrl(effectiveFailedRegistry) ? OFFICIAL_NPM_REGISTRY : NPMMIRROR_REGISTRY)
    : undefined
  const finished = showResult && state.phase === 'done'
  const canDismiss = !busy || (state.phase === 'unknown' && !state.recovering)
  const { guardHintVisible, notifyBlockedClose } = useBusyModalGuard(!canDismiss || reviewBusy)
  const start = () => {
    if (!chosen.length) return
    setSubmitted(true)
    setNpmFallback(null)
    void installer.start(chosen.map(target => target.install), resolveStoredRegistryRunOptions())
  }
  const canProbeNpmFallback = open
    && showResult
    && state.phase === 'failed'
    && (failureHint === 'git-network' || failureHint === 'git-missing')
    && parseGitHubInstallSpec(state.spec) !== null
    && resolveNpmFallback !== undefined
  const fallbackPackageName = visibleItem?.packageName
  useEffect(() => {
    if (!canProbeNpmFallback) {
      setNpmFallback(null)
      return
    }
    const controller = new AbortController()
    let active = true
    setNpmFallback(null)
    void resolveNpmFallback({
      spec: state.spec,
      ...(fallbackPackageName ? { packageName: fallbackPackageName } : {}),
    }, controller.signal).then((result) => {
      if (!active || controller.signal.aborted) return
      setNpmFallback(result.status === 'found' ? result : null)
    }).catch(() => {
      if (active) setNpmFallback(null)
    })
    return () => {
      active = false
      controller.abort()
    }
  }, [canProbeNpmFallback, state.spec, fallbackPackageName, resolveNpmFallback])
  const reviewTargets = showResult && !busy ? installedReviewTargets(state) : []
  const showAgentFallback = showResult
    && state.phase === 'failed'
    && (failureHint === 'git-network' || failureHint === 'git-missing')
    && Boolean(visibleItem?.fullName)
    && onAgentInstall !== undefined
  const reviewButton = reviewTargets.length > 0 ? <MarketButton
    size="md"
    intent="secondary"
    disabled={reviewBusy || !reviewAvailable}
    title={!reviewAvailable ? t('install.profilePending') : undefined}
    onClick={() => { void onReview(reviewTargets).then(ok => { if (ok) dismiss() }) }}
  >
    {reviewBusy ? t('installing') : t('audit.action')}
  </MarketButton> : null
  const english = t('lang') === 'en'
  const description = english ? visibleItem?.descriptionEn || visibleItem?.description : visibleItem?.description
  const heading = (english ? visibleItem?.titleEn : visibleItem?.titleZh) || visibleItem?.name || state.spec || t('direct.title')
  return <Modal open={open} headless title={heading} className="dsh_market_modal"
    onClose={() => {
      if (!canDismiss || reviewBusy) {
        notifyBlockedClose()
        return
      }
      dismiss()
    }}>
  <div className="dsh_market_directPanel">
    <div className="dsh_market_directHead">
      {visibleItem && <PluginLogo src={visibleItem.icon} name={visibleItem.name} fullName={visibleItem.fullName} />}
      <div className="dsh_market_installHeading">
        <span>{t('direct.title')}</span>
        <h3>{heading}</h3>
        {visibleItem && <small>{visibleItem.packageName || visibleItem.fullName}</small>}
      </div>
      {canDismiss && <button type="button" disabled={reviewBusy} className="dsh_market_directClose" aria-label={t('direct.close')} onClick={dismiss}>
        <IconCloseOutlineRegular size={16} />
      </button>}
    </div>
    {visibleItem && !showResult && description && <p className="dsh_market_installSummary">{description}</p>}
    {singleAlreadyInstalled !== undefined && <div className="dsh_market_installStatus" role="status" aria-live="polite">
      <strong>
        {isSafeVersion(singleAlreadyInstalled.version)
          ? t('installedHere', { version: singleAlreadyInstalled.version })
          : t('installedHereUnknown')}
      </strong>
    </div>}
    {remainingCompatIssue !== undefined && (
      <div className="dsh_market_compatBanner" role="alert">
        <strong>{formatInstallIncompatHeading(remainingCompatIssue.direction, t)}</strong>
        <p>{formatPreInstallCompatText(remainingCompatIssue, t)}</p>
      </div>
    )}
    {fallbackTargets.length > 0 && fallbackTargets.map(target => (
      <div key={`fb-${target.install}`} className="dsh_market_compatBanner" data-tone="info" role="status">
        <strong>{t('compat.fallbackTitle')}</strong>
        <p>{formatFallbackNoticeText(target.compatFallback!, dshVersion, t)}</p>
      </div>
    ))}
    {showResult && (
      <InstallStatusBanner
        phase={state.phase}
        application={state.application}
        errorCode={state.errorCode}
        incompatible={state.incompatible}
        pendingBuilds={state.pendingBuilds}
        message={state.message}
        queueLength={state.queue.length}
        dshVersion={dshVersion}
        failureHint={failureHint}
        t={t}
      />
    )}
    {npmFallback !== null && showResult && state.phase === 'failed' && (
      <div className="dsh_market_compatBanner" data-tone="info" role="status">
        <strong>{t('direct.npmFallbackTitle')}</strong>
        <p>
          {npmFallback.versionDiffers && npmFallback.expectedVersion
            ? t('direct.npmFallbackVersionDiff', {
              spec: npmFallback.spec,
              version: npmFallback.version,
              expected: npmFallback.expectedVersion,
            })
            : t('direct.npmFallbackFound', { spec: npmFallback.spec })}
        </p>
      </div>
    )}
    {showResult && state.queue.length > 1 && <ul className="dsh_market_installQueue" aria-label={t('direct.progress')}>
      {state.queue.map(entry => <li key={entry.originalSpec ?? entry.spec}>
        <span>{installLabel(entry.spec)}</span>
        <small>{entry.phase === 'idle' ? t('direct.notStarted') : entry.application && entry.application !== 'failed'
          ? t(`direct.${entry.application as 'applied' | 'restart-required' | 'overridden' | 'cancelled'}`) : t(`direct.${entry.phase}`)}</small>
        {entry.message && entry.spec !== state.spec && <details><summary>{t('direct.diagnostic')}</summary><pre className="dsh_market_directMessage">{entry.message}</pre></details>}
      </li>)}
    </ul>}
    {visibleItem && !available && <div className="dsh_market_installUnavailable">
      <p>{t('direct.noTarget')}</p>
      <p>{t('direct.agentHint')}</p>
      {reviewMessage && <p role="status">{reviewMessage}</p>}
    </div>}
    {visibleItem && available && !showResult && targets.length > 1 && <fieldset className="dsh_market_installChoices" disabled={busy || showResult}>
      <legend>{t('direct.target')}</legend><p>{t('direct.multiHint')}</p>
      {targets.map((entry, i) => {
        const alreadyInstalled = targetOwned(entry.install)
        const compatIssue = alreadyInstalled === undefined ? targetsEval.targetIssues[i] : undefined
        const choiceDisabled = alreadyInstalled !== undefined || compatIssue !== undefined
        return <label key={entry.install} className="dsh_market_installChoice"
          data-installed={alreadyInstalled ? 'true' : undefined}
          data-incompatible={compatIssue ? compatIssue.direction : undefined}>
          <input type="checkbox" name={`${id}-component`} value={i} disabled={choiceDisabled}
            checked={!choiceDisabled && selected.includes(i)}
            onChange={() => {
              userTouchedRef.current = true
              setSelected(previous => previous.includes(i) ? previous.filter(index => index !== i) : [...previous, i])
              setSubmitted(false)
            }} />
          <span>{installLabel(entry.install)}</span>
          {alreadyInstalled !== undefined && (
            <span className="dsh_market_owned dsh_market_choiceOwned" title={alreadyInstalled.packageName}>
              {isSafeVersion(alreadyInstalled.version)
                ? t('installedHere', { version: alreadyInstalled.version })
                : t('installedHereUnknown')}
            </span>
          )}
          {compatIssue !== undefined && (
            <span className="dsh_market_choiceCompat" title={formatPreInstallCompatText(compatIssue, t)}>
              {compatBadgeText(compatIssue.direction, t)}
            </span>
          )}
        </label>
      })}
    </fieldset>}
    {visibleItem && showDetails && <details className="dsh_market_installDetails" key={visibleItem.packageName || visibleItem.fullName} open={available}>
      <summary>{t('direct.more')}<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></summary>
      <div className="dsh_market_installDetailsBody">
        {detailTargets.map(target => {
          const sourceLabel = packageNameFromInstallSpec(target.install) !== ''
            ? t('direct.source.npm')
            : parseGitHubInstallSpec(target.install) !== null
              ? t('direct.source.github')
              : ''
          return (
            <div key={target.install} className="dsh_market_installTarget">
              <code>{target.install}</code>
              {sourceLabel !== '' && <p>{sourceLabel}</p>}
              {target.note && <p>{target.note}</p>}
            </div>
          )
        })}
        {info?.requirements.length ? <ul className="dsh_market_installRequirements">{info.requirements.map((r, i) => <li key={i}>{r}</li>)}</ul> : null}
        {info?.note && <p>{info.note}</p>}
        {manual && <p>{manual}</p>}
      </div>
    </details>}
    {(reviewTargets.length > 0 || showAgentFallback) && reviewMessage && <p role="status">{reviewMessage}</p>}
    {guardHintVisible && (
      <p className="dsh_market_modalGuardHint" role="status">
        {t(onBackground && busy && state.phase !== 'unknown' ? 'modal.busyGuardBackground' : 'modal.busyGuard')}
      </p>
    )}
    <fieldset className="dsh_market_installFooter" disabled={reviewBusy}>
      {needsApproval ? <>
        <MarketButton size="md" intent="secondary" onClick={dismiss}>{t('direct.decline')}</MarketButton>
        <MarketButton size="md" intent="primary" onClick={() => { void installer.approve() }}>{t('direct.allowContinue')}</MarketButton>
      </> : finished ? <>
        {reviewButton}
        <MarketButton size="md" intent="primary" onClick={dismiss}>{t('direct.finish')}</MarketButton>
      </>
        : state.phase === 'unavailable' ? <>
          {reviewButton}
          <MarketButton size="md" intent="primary" onClick={dismiss}>{t('direct.finishUnconfirmed')}</MarketButton>
        </>
        : state.phase === 'unknown' ? <MarketButton size="md" intent="primary" disabled={state.recovering} aria-busy={state.recovering} onClick={() => { void installer.recover() }}>{state.recovering ? t('direct.recovering') : t('direct.recover')}</MarketButton>
        : busy ? <>
          <MarketButton size="md" intent="secondary" disabled={state.phase !== 'installing'} onClick={() => { void installer.cancel() }}>{t('direct.cancel')}</MarketButton>
          {onBackground && <MarketButton size="md" intent="primary" onClick={onBackground}>{t('task.runInBackground')}</MarketButton>}
        </>
        : allAlreadyInstalled ? <MarketButton size="md" intent="primary" onClick={dismiss}>{t('direct.close')}</MarketButton>
        : (available || (showResult && state.phase === 'failed')) ? <>
          {visibleItem && (allRemainingIncompatible || isIncompatFailure) && (
            <a className="dsh_market_link" href={visibleItem.url} target="_blank" rel="noopener noreferrer">
              {t(visibleItem.fullName ? 'repo' : 'package.page')}
            </a>
          )}
          {visibleItem && (allRemainingIncompatible || isIncompatFailure) && onToggleFavorite && (
            <MarketButton
              size="md"
              intent={starred ? 'secondary' : 'primary'}
              icon={<FavoriteStarIcon filled={starred} size={14} />}
              onClick={() => onToggleFavorite(visibleItem)}
            >
              {t(starred ? 'favorites.starred' : 'favorites.starIncompatAction')}
            </MarketButton>
          )}
          <MarketButton size="md" intent="secondary" onClick={dismiss}>{t(showResult ? 'direct.close' : 'direct.dismiss')}</MarketButton>
          {reviewButton}
          {alternateRegistry !== undefined && (
            <MarketButton
              size="md"
              intent="secondary"
              onClick={() => {
                const targetRegistry = alternateRegistry
                void installer.retry({ registry: targetRegistry }).then(() => {
                  const latest = installer.getSnapshot()
                  if (
                    latest.origin !== 'manual'
                    && latest.phase === 'done'
                    && (latest.application === 'applied' || latest.application === 'restart-required')
                  ) {
                    const settledRegistry = typeof latest.registry === 'string' && latest.registry.trim() !== ''
                      ? latest.registry.trim()
                      : targetRegistry
                    writeStoredRegistry({ kind: 'offered', registry: settledRegistry })
                  }
                })
              }}
            >
              {t(isNpmmirrorRegistryUrl(alternateRegistry) ? 'direct.retryNpmmirror' : 'direct.retryOfficial')}
            </MarketButton>
          )}
          {showAgentFallback && (
            <MarketButton
              size="md"
              intent="secondary"
              disabled={reviewBusy || !reviewAvailable}
              title={!reviewAvailable ? t('install.profilePending') : undefined}
              onClick={() => { if (canDismiss) onAgentInstall!() }}
            >
              {reviewBusy ? t('installing') : t('direct.agentInstall')}
            </MarketButton>
          )}
          {npmFallback !== null && showResult && state.phase === 'failed' && !isIncompatFailure && (
            <MarketButton
              size="md"
              intent="primary"
              onClick={() => {
                const candidate = npmFallback
                const stored = readStoredRegistry()
                setNpmFallback(null)
                void installer.retry({
                  spec: candidate.spec,
                  registry: candidate.registry,
                  autoFallbackRegistry: stored?.kind !== 'custom' && isPublicNpmRegistryUrl(candidate.registry),
                }).then(() => {
                  const latest = installer.getSnapshot()
                  if (
                    latest.origin !== 'manual'
                    && latest.phase === 'done'
                    && (latest.application === 'applied' || latest.application === 'restart-required')
                  ) {
                    const settledRegistry = typeof latest.registry === 'string' && latest.registry.trim() !== ''
                      ? latest.registry.trim()
                      : candidate.registry
                    if (readStoredRegistry()?.kind !== 'custom' && isPublicNpmRegistryUrl(settledRegistry)) {
                      writeStoredRegistry({ kind: 'offered', registry: settledRegistry })
                    }
                  }
                })
              }}
            >
              {t('direct.retryNpmFallback')}
            </MarketButton>
          )}
          {!isIncompatFailure && !allRemainingIncompatible && (
            <MarketButton size="md" intent={npmFallback !== null && showResult && state.phase === 'failed' ? 'secondary' : 'primary'} disabled={!chosen.length && !showResult} onClick={showResult && state.phase === 'failed' ? () => { void installer.retry() } : start}>{showResult && state.phase === 'failed' ? t('direct.retry') : `${t('direct.confirm')}${chosen.length > 1 ? ` (${chosen.length})` : ''}`}</MarketButton>
          )}
        </>
        : <>
          {visibleItem && <a className="dsh_market_link" href={visibleItem.url} target="_blank" rel="noopener noreferrer">{t(visibleItem.fullName ? 'repo' : 'package.page')}</a>}
          <MarketButton size="md" intent="secondary" onClick={dismiss}>{t('direct.close')}</MarketButton>
          {visibleItem && onAgentInstall && <MarketButton size="md" intent="primary" disabled={reviewBusy}
            onClick={() => { if (canDismiss) onAgentInstall() }}>{reviewBusy ? t('installing') : t('direct.agentInstall')}</MarketButton>}
        </>}
    </fieldset>
  </div>
  </Modal>
}
