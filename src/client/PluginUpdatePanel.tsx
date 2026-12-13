import { MarketButton } from './MarketButton.tsx'
import { useBusyModalGuard } from './modalGuard.ts'
import { useId } from 'react'
import { IconCloseOutlineRegular, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import { formatUpdateChoiceBlocked } from './compatCopy.ts'
import type { MarketLocale } from './copy.ts'
import { isBundleInUse, type PluginUpdater, type UpdateState } from './pluginUpdates.ts'
import { normalizeIgnoredVersion } from './updateIgnore.ts'
import { pickDefaultUpdateChoice } from '../updateCandidate.ts'
import type { MarketInstalledPackage, PluginReleaseNotesReader } from '../contract.ts'
import { pluginReleaseNotesKey, PluginReleaseNotes } from './PluginReleaseNotes.tsx'

/** Checking is read-only; only the version confirmation invokes updateBundle. */
export function PluginUpdatePanel({ open, state, updater, plugin, getPluginReleaseNotes, includePrerelease = false, onOpenDowngrade, t, onClose, onBackground }: {
  open: boolean; state: UpdateState; updater: PluginUpdater; plugin?: MarketInstalledPackage | undefined; getPluginReleaseNotes?: PluginReleaseNotesReader | undefined; includePrerelease?: boolean; onOpenDowngrade?: (packageName: string) => void; t: MarketLocale; onClose: () => void; onBackground?: () => void
}) {
  const id = useId()
  const updating = state.phase === 'updating'
  const { guardHintVisible, notifyBlockedClose } = useBusyModalGuard(updating)
  const close = () => { if (!updating) { updater.close(); onClose() } }
  const handleModalClose = () => {
    if (updating) {
      notifyBlockedClose()
      return
    }
    close()
  }
  const selected = state.choices.find(version => version.version === state.selected)
  const recommended = pickDefaultUpdateChoice(state.choices, includePrerelease)?.version
  const result = state.result
  const pending = result ? updater.pendingBuilds(result) : []
  const restore = result?.restore
  const ignoredRule = state.packageName ? state.ignored[state.packageName] : undefined
  const ignoreTarget = state.phase === 'ready' ? (state.selected || recommended || '') : ''
  const targetVersionClean = normalizeIgnoredVersion(ignoreTarget)
  const versionAlreadyIgnored = ignoredRule?.mode === 'all'
    || (ignoredRule?.mode === 'version' && targetVersionClean !== '' && ignoredRule.version === targetVersionClean)
  const showIgnoreActions = !updating && state.phase !== 'checking' && state.phase !== 'done' && state.packageName !== ''
  return <Modal open={open} headless title={`${t('update.title')} · ${state.packageName}`} className="dsh_market_modal" onClose={handleModalClose}>
  <div className="dsh_market_directPanel dsh_market_updateDialog">
    <div className="dsh_market_directHead">
      <div className="dsh_market_installHeading"><span>{t('update.title')}</span><h3>{state.packageName}</h3></div>
      <button type="button" className="dsh_market_directClose" disabled={updating} aria-label={t('direct.close')} onClick={close}>
        <IconCloseOutlineRegular size={16} />
      </button>
    </div>
    <div className="dsh_market_updateBody">
      {result ? <p>{t('update.transition', { from: result.from, to: result.to })}</p>
        : state.installed && <p>{t('update.installed', { version: state.installed })}</p>}
      {ignoredRule !== undefined && state.phase !== 'done' && (
        <div className="dsh_market_updateIgnoreBanner" role="status">
          <span>
            {ignoredRule.mode === 'all'
              ? t('update.ignoredAllNotice')
              : t('update.ignoredVersionNotice', { version: ignoredRule.version })}
          </span>
          <MarketButton size="sm" intent="secondary" disabled={updating} onClick={() => updater.unignore(state.packageName)}>
            {t('update.restorePrompt')}
          </MarketButton>
        </div>
      )}
      {state.phase === 'checking' && <p role="status" aria-busy="true">{t('update.checking')}</p>}
      {state.phase === 'ready' && <>
        <p>{t(state.choices.length ? 'update.available' : state.kind === 'git' ? 'update.noGitUpdate' : 'update.latest')}</p>
        {state.choices.length > 0 && <fieldset className="dsh_market_installChoices">
          <legend>{t('update.choose')}</legend>
          <div className="dsh_market_updateChoiceList">
            {state.choices.map(choice => <label className="dsh_market_installChoice" key={choice.version}>
              <input type="radio" name={id} value={choice.version} checked={choice.version === state.selected} disabled={!!choice.blocked}
                onChange={() => updater.select(choice.version)} />
              <span><strong>{choice.version}</strong>
                {choice.version === recommended && <em className="dsh_market_updateBadge">{t('update.recommended')}</em>}
                {choice.prerelease && <> · {t('update.prerelease')}</>}
                {choice.deprecated !== undefined && <p>{t('update.deprecated', { reason: choice.deprecated })}</p>}
                {choice.blocked && <p>{formatUpdateChoiceBlocked(choice, t)}</p>}
              </span>
            </label>)}
          </div>
        </fieldset>}
        {state.omitted > 0 && <p>{t('update.omitted', { count: String(state.omitted) })}</p>}
        {selected && (() => {
          const source = 'registry' in selected.source ? selected.source.registry : selected.source.spec
          return <>
            <p>{t('update.confirm', { from: state.installed, to: selected.version })}</p>
            {source && <p>{t('update.source')}: {source}</p>}
            {selected.prerelease && (
              <p className="dsh_market_batchPrereleaseNotice" role="status">
                {t('update.prereleaseNotice')}
              </p>
            )}
            <p>{t('update.notice')}</p>
            {open && plugin && getPluginReleaseNotes && (
              <PluginReleaseNotes key={pluginReleaseNotesKey(plugin, selected.version)} plugin={plugin} version={selected.version} read={getPluginReleaseNotes} t={t} />
            )}
          </>
        })()}
      </>}
      {updating && <p role="status" aria-busy="true">{t(`update.${state.step ?? 'checking'}`)}</p>}
      {state.phase === 'unknown' && <p role="alert">{t('update.unknown')} {state.message}</p>}
      {state.phase === 'error' && <p role="alert">{t('update.failed', { reason: state.message })}</p>}
      {state.phase === 'done' && result && <>
        <p role="status">{t(isBundleInUse(result) ? 'update.inUse' : result.result.application === 'failed' ? 'update.failedResult' : `update.${result.result.application}`)}</p>
        {state.selectionRestore && <p role={state.selectionRestore === 'failed' ? 'alert' : undefined}>
          {t(state.selectionRestore === 'restored' ? 'update.selectionRestored' : 'update.selectionRestoreFailed')}
        </p>}
        {restore && <p>{t(restore.application === 'applied' ? 'update.restored' : restore.application === 'restart-required' ? 'update.restoreRestart' : 'update.restoreFailed')}</p>}
        {open && plugin && getPluginReleaseNotes && (result.result.application === 'applied' || result.result.application === 'restart-required') && (
          <PluginReleaseNotes key={pluginReleaseNotesKey(plugin, result.to)} plugin={plugin} version={result.to} read={getPluginReleaseNotes} t={t} />
        )}
        {pending.length > 0 && <>
          <p role="alert">{t('update.buildWarning', { names: pending.join(', ') })}</p>
          <MarketButton intent="primary" onClick={() => { void updater.confirm(result) }}>{t('update.approveBuilds')}</MarketButton>
        </>}
        <details className="dsh_market_installDetails"><summary>{t('direct.diagnostic')}</summary>
          <pre className="dsh_market_directMessage">{JSON.stringify(result, null, 2).slice(-12000)}</pre>
        </details>
      </>}
      {state.warnings.length > 0 && <p role="alert">{t('update.partial')} {state.warnings.join('\n')}</p>}
      {guardHintVisible && (
        <p className="dsh_market_modalGuardHint" role="status">
          {t(onBackground ? 'modal.busyGuardBackground' : 'modal.busyGuard')}
        </p>
      )}
    </div>
    <div className="dsh_market_updateActions">
      {showIgnoreActions && (
        <div className="dsh_market_updateIgnoreActions">
          {targetVersionClean !== '' && !versionAlreadyIgnored && (
            <MarketButton size="md" intent="quiet" onClick={() => { updater.ignoreVersion(state.packageName, ignoreTarget); close() }}>
              {t('update.ignoreVersionItem', { version: targetVersionClean })}
            </MarketButton>
          )}
          {ignoredRule?.mode !== 'all' && (
            <MarketButton size="md" intent="quiet" onClick={() => { updater.ignoreAllUpdates(state.packageName); close() }}>
              {t('update.ignoreAll')}
            </MarketButton>
          )}
        </div>
      )}
      <div className="dsh_market_updatePrimaryActions">
        <MarketButton size="md" intent="secondary" disabled={updating} onClick={close}>{t('direct.close')}</MarketButton>
        {updating && onBackground && (
          <MarketButton size="md" intent="primary" onClick={onBackground}>{t('task.runInBackground')}</MarketButton>
        )}
        {!updating && state.phase === 'ready' && state.kind === 'registry' && onOpenDowngrade && (
          <MarketButton size="md" intent="quiet" onClick={() => {
            const target = state.packageName
            close()
            onOpenDowngrade(target)
          }}>
            {t('downgrade.openFromUpdate')}
          </MarketButton>
        )}
        {!updating && state.phase !== 'checking' && state.packageName !== '' && <MarketButton size="md" intent="secondary" onClick={() => { void updater.check(state.packageName) }}>{t('update.recheck')}</MarketButton>}
        {state.phase === 'ready' && state.selected && <MarketButton size="md" intent="primary" onClick={() => { void updater.confirm() }}>{t('update.action')}</MarketButton>}
      </div>
    </div>
  </div>
  </Modal>
}
