/**
 * Credential-free account status and action panel for a DSH official connector
 * or OAuth MCP server, backed by `ConnectorAccountsController`.
 */
import { IconCloseOutlineRegular, Modal, StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import {
  pickConnectorText,
  type ConnectorAccountButton,
  type ConnectorAccountEntry,
  type ConnectorAccountPhase,
  type ConnectorAccountsController,
} from './connectorAccounts.ts'
import type { MarketLocale } from './copy.ts'
import { MarketButton } from './MarketButton.tsx'

function dotStateOf(phase: ConnectorAccountPhase): 'done' | 'ongoing' | 'warning' | 'idle' {
  switch (phase) {
    case 'connected': return 'done'
    case 'checking':
    case 'connecting': return 'ongoing'
    case 'unavailable': return 'warning'
    default: return 'idle'
  }
}

export function ConnectorAccountBox({
  t,
  english,
  account,
  controller,
  busy = false,
  compact = false,
}: {
  readonly t: MarketLocale
  readonly english: boolean
  readonly account: ConnectorAccountEntry
  readonly controller: ConnectorAccountsController
  readonly busy?: boolean
  readonly compact?: boolean
}): ReactElement {
  const [confirming, setConfirming] = useState<ConnectorAccountButton | null>(null)
  const [localError, setLocalError] = useState('')
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  useEffect(() => {
    setLocalError('')
    setConfirming(null)
  }, [account.key, account.display.phase])
  const { display, copy } = account
  const statusText = pickConnectorText(display.status, english)
  const detailText = pickConnectorText(display.detail, english)
  const hintText = pickConnectorText(copy.hint, english)
  const failureText = display.failure ? pickConnectorText(display.failure.text, english) : ''

  const execute = async (button: ConnectorAccountButton): Promise<void> => {
    setLocalError('')
    const err = await controller.runCommand(account, button.command)
    if (mounted.current && err !== '') setLocalError(err)
  }

  const handleButtonClick = (button: ConnectorAccountButton): void => {
    if (button.confirm !== undefined) {
      setConfirming(button)
      return
    }
    void execute(button)
  }

  return (
    <div className={compact ? 'dsh_market_accountBox dsh_market_accountBoxCompact' : 'dsh_market_accountBox'} data-phase={display.phase}>
      <div className="dsh_market_accountBoxHead">
        <div className="dsh_market_accountBoxStatus">
          <StateDot
            state={dotStateOf(display.phase)}
            size={compact ? 10 : 12}
            className="dsh_market_stateDot"
          />
          <span className="dsh_market_accountBoxStatusText">{statusText}</span>
        </div>
        {display.buttons.length > 0 && (
          <div className="dsh_market_accountBoxActions">
            {display.buttons.map((button, index) => {
              const label = pickConnectorText(button.label, english)
              const intent = button.variant === 'primary' ? 'primary' : 'secondary'
              return (
                <MarketButton
                  key={`${button.command.kind}-${index}-${label}`}
                  intent={intent}
                  disabled={busy}
                  onClick={() => handleButtonClick(button)}
                >
                  {label}
                </MarketButton>
              )
            })}
          </div>
        )}
      </div>

      {detailText !== '' && (
        <p className="dsh_market_accountBoxDetail">{detailText}</p>
      )}

      {!compact && display.notes.length > 0 && (
        <ul className="dsh_market_accountBoxNotes">
          {display.notes.map((note, index) => {
            const text = pickConnectorText(note.text, english)
            return (
              <li key={`${index}-${text}`} className="dsh_market_accountBoxNoteRow">
                <span>{text}</span>
                {note.button !== undefined && (
                  <MarketButton
                    intent={note.button.variant === 'primary' ? 'primary' : 'secondary'}
                    disabled={busy}
                    onClick={() => handleButtonClick(note.button!)}
                  >
                    {pickConnectorText(note.button.label, english)}
                  </MarketButton>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {failureText !== '' && (
        <div className="dsh_market_accountBoxError" role="alert">
          <p>{failureText}</p>
          {!compact && display.failure?.details && display.failure.details.length > 0 && (
            <ul className="dsh_market_accountBoxErrorDetails">
              {display.failure.details.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {localError !== '' && (
        <p className="dsh_market_cardError" role="alert">{localError}</p>
      )}

      {!compact && hintText !== '' && (
        <p className="dsh_market_accountBoxHint">{hintText}</p>
      )}

      {confirming !== null && confirming.confirm !== undefined && (
        <Modal
          open
          headless
          title={pickConnectorText(confirming.confirm.title, english)}
          className="dsh_market_modal"
          onClose={() => setConfirming(null)}
        >
          <div className="dsh_market_directPanel">
            <div className="dsh_market_directHead">
              <div className="dsh_market_installHeading">
                <h3>{pickConnectorText(confirming.confirm.title, english)}</h3>
              </div>
              <button
                type="button"
                className="dsh_market_directClose"
                aria-label={t('direct.close')}
                onClick={() => setConfirming(null)}
              >
                <IconCloseOutlineRegular size={16} />
              </button>
            </div>
            <p className="dsh_market_installSummary">{pickConnectorText(confirming.confirm.body, english)}</p>
            <div className="dsh_market_installFooter">
              <MarketButton size="md" intent="secondary" onClick={() => setConfirming(null)}>
                {t('installed.cancel')}
              </MarketButton>
              <MarketButton
                size="md"
                intent="danger"
                disabled={busy}
                onClick={() => {
                  const target = confirming
                  setConfirming(null)
                  void execute(target)
                }}
              >
                {pickConnectorText(confirming.confirm.label, english)}
              </MarketButton>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
