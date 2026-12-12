import { useId } from 'react'
import { IconCloseOutlineRegular, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import { isBundleInUse } from '../pluginUpdateRecovery.ts'
import { pickDefaultUpdateChoice } from '../updateCandidate.ts'
import { formatUpdateChoiceBlocked } from './compatCopy.ts'
import type { MarketLocale } from './copy.ts'
import { MarketButton } from './MarketButton.tsx'
import { useBusyModalGuard } from './modalGuard.ts'
import type { DowngradeState, PluginDowngrader } from './pluginDowngrade.ts'

/** Inspect recent npm releases and downgrade an installed npm plugin through the official Host manager. */
export function PluginDowngradePanel({
  open,
  state,
  downgrader,
  includePrerelease = false,
  onCheckUpdate,
  t,
  onClose,
  onBackground,
}: {
  open: boolean
  state: DowngradeState
  downgrader: PluginDowngrader
  includePrerelease?: boolean
  onCheckUpdate?: (packageName: string) => void
  t: MarketLocale
  onClose: () => void
  onBackground?: () => void
}) {
  const id = useId()
  const downgrading = state.phase === 'downgrading'
  const pending = state.phase === 'unknown' && Boolean(state.pending)
  const busy = downgrading || pending
  const unknownHint = state.pending?.failedInstall ? 'downgrade.restorePending'
    : pending ? 'downgrade.pending'
    : state.installed ? 'downgrade.verifyActivation' : 'downgrade.unknown'
  const { guardHintVisible, notifyBlockedClose } = useBusyModalGuard(busy)
  const close = () => {
    if (!busy) {
      downgrader.close()
      onClose()
    }
  }
  const handleModalClose = () => {
    if (busy) {
      notifyBlockedClose()
      return
    }
    close()
  }
  const selectableChoices = state.choices.filter(choice => choice.selectable)
  const recommended = state.isSelf ? undefined : pickDefaultUpdateChoice(selectableChoices, includePrerelease)?.version
  const selected = state.choices.find(choice => choice.version === state.selected && choice.selectable)
  const hasNewer = state.choices.some(choice => choice.relation === 'newer' && choice.bundle && !choice.blocked)
  const result = state.result
  const restore = result?.restore

  return (
    <Modal open={open} headless title={`${t('downgrade.title')} · ${state.packageName}`} className="dsh_market_modal" onClose={handleModalClose}>
      <div className="dsh_market_directPanel dsh_market_updateDialog">
        <div className="dsh_market_directHead">
          <div className="dsh_market_installHeading">
            <span>{t('downgrade.title')}</span>
            <h3>{state.packageName}</h3>
          </div>
          <button type="button" className="dsh_market_directClose" disabled={busy} aria-label={t('direct.close')} onClick={close}>
            <IconCloseOutlineRegular size={16} />
          </button>
        </div>

        <div className="dsh_market_updateBody">
          {result ? (
            <p>{t('downgrade.transition', { from: result.from, to: result.to })}</p>
          ) : (
            state.installed && <p>{t('update.installed', { version: state.installed })}</p>
          )}

          {state.phase === 'loading' && <p role="status" aria-busy="true">{t('downgrade.loading')}</p>}

          {state.phase === 'ready' && (
            <>
              <p>{t('downgrade.recentHint', { count: String(state.choices.length) })}</p>
              {state.isSelf && (
                <div className="dsh_market_downgradeNotice" role="status">
                  <p>{t('downgrade.selfNotice')}</p>
                  <code className="dsh_market_downgradeCmd">
                    {`dsh plugin remove ${state.packageName} && dsh plugin add ${state.packageName}@<version> --save-exact`}
                  </code>
                </div>
              )}
              {state.choices.length > 0 ? (
                <fieldset className="dsh_market_installChoices">
                  <legend>{t('downgrade.choose')}</legend>
                  <div className="dsh_market_updateChoiceList">
                    {state.choices.map((choice) => (
                      <label className="dsh_market_installChoice" key={choice.version}>
                        <input
                          type="radio"
                          name={id}
                          value={choice.version}
                          checked={choice.version === state.selected}
                          disabled={!choice.selectable}
                          onChange={() => downgrader.select(choice.version)}
                        />
                        <span>
                          <span className="dsh_market_versionMeta">
                            <strong>{choice.version}</strong>
                            {choice.relation === 'current' && (
                              <em className="dsh_market_updateBadge">{t('downgrade.currentBadge')}</em>
                            )}
                            {choice.relation === 'newer' && (
                              <em className="dsh_market_updateBadge">{t('downgrade.newerBadge')}</em>
                            )}
                            {choice.version === recommended && (
                              <em className="dsh_market_updateBadge">{t('downgrade.recommended')}</em>
                            )}
                            {choice.prerelease && (
                              <em className="dsh_market_updateBadge dsh_market_prereleaseBadge">{t('update.prerelease')}</em>
                            )}
                            {choice.tags.map(tag => (
                              <span key={tag} className="dsh_market_versionTag">{tag}</span>
                            ))}
                            {choice.publishedAt && (
                              <span className="dsh_market_versionDate">{choice.publishedAt.slice(0, 10)}</span>
                            )}
                          </span>
                          {choice.deprecated !== undefined && <p>{t('update.deprecated', { reason: choice.deprecated })}</p>}
                          {choice.blocked && <p>{formatUpdateChoiceBlocked(choice, t)}</p>}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <p>{t('downgrade.empty')}</p>
              )}

              {!state.isSelf && selectableChoices.length === 0 && (
                <div className="dsh_market_downgradeNotice" role="status">
                  <p>{t('downgrade.noOlder')}</p>
                  {hasNewer && onCheckUpdate && (
                    <MarketButton
                      size="sm"
                      intent="secondary"
                      onClick={() => {
                        const target = state.packageName
                        close()
                        onCheckUpdate(target)
                      }}
                    >
                      {t('downgrade.checkUpdate')}
                    </MarketButton>
                  )}
                </div>
              )}

              {selected && (
                <>
                  <p>{t('downgrade.confirm', { from: state.installed, to: selected.version })}</p>
                  {state.registry && <p>{t('downgrade.source')}: {state.registry}</p>}
                  {selected.prerelease && (
                    <p className="dsh_market_batchPrereleaseNotice" role="status">
                      {t('update.prereleaseNotice')}
                    </p>
                  )}
                  <p>{t('downgrade.notice')}</p>
                </>
              )}
            </>
          )}

          {downgrading && <p role="status" aria-busy="true">{t(`downgrade.${state.step ?? 'checking'}`)}</p>}
          {state.phase === 'unknown' && <p role="alert">{t(unknownHint)} {state.message}</p>}
          {state.phase === 'error' && <p role="alert">{t('downgrade.failed', { reason: state.message })}</p>}
          {state.phase === 'done' && result && (
            <>
              <p role="status">
                {t(
                  isBundleInUse(result)
                    ? 'downgrade.inUse'
                    : result.result.application === 'failed'
                      ? 'downgrade.failedResult'
                      : `downgrade.${result.result.application}`,
                )}
              </p>
              {state.selectionRestore && (
                <p role={state.selectionRestore === 'failed' ? 'alert' : undefined}>
                  {t(state.selectionRestore === 'restored' ? 'update.selectionRestored' : 'update.selectionRestoreFailed')}
                </p>
              )}
              {restore && (
                <p>
                  {t(
                    restore.application === 'applied'
                      ? 'update.restored'
                      : restore.application === 'restart-required'
                        ? 'update.restoreRestart'
                        : 'update.restoreFailed',
                  )}
                </p>
              )}
              <details className="dsh_market_installDetails">
                <summary>{t('direct.diagnostic')}</summary>
                <pre className="dsh_market_directMessage">{JSON.stringify(result, null, 2).slice(-12000)}</pre>
              </details>
            </>
          )}
          {guardHintVisible && (
            <p className="dsh_market_modalGuardHint" role="status">
              {t(pending ? 'downgrade.guard' : onBackground ? 'modal.busyGuardBackground' : 'modal.busyGuard')}
            </p>
          )}
        </div>

        <div className="dsh_market_updateActions">
          <div className="dsh_market_updatePrimaryActions">
            {pending ? (
              <MarketButton size="md" intent="secondary" onClick={() => {
                downgrader.close({ discardPending: true })
                onClose()
              }}>
                {t('downgrade.discard')}
              </MarketButton>
            ) : (
              <MarketButton size="md" intent="secondary" disabled={downgrading} onClick={close}>
                {t('direct.close')}
              </MarketButton>
            )}
            {pending && onBackground && (
              <MarketButton size="md" intent="secondary" onClick={onBackground}>
                {t('downgrade.later')}
              </MarketButton>
            )}
            {downgrading && onBackground && (
              <MarketButton size="md" intent="primary" onClick={onBackground}>
                {t('task.runInBackground')}
              </MarketButton>
            )}
            {pending && (
              <MarketButton size="md" intent="primary" onClick={() => { void downgrader.recover() }}>
                {t('direct.recover')}
              </MarketButton>
            )}
            {!busy && state.phase !== 'loading' && state.packageName !== '' && (
              <MarketButton
                size="md"
                intent="secondary"
                onClick={() => { void downgrader.open(state.packageName, { self: state.isSelf }) }}
              >
                {t('downgrade.recheck')}
              </MarketButton>
            )}
            {state.phase === 'ready' && selected && !state.isSelf && (
              <MarketButton size="md" intent="primary" onClick={() => { void downgrader.confirm() }}>
                {t('downgrade.action')}
              </MarketButton>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
