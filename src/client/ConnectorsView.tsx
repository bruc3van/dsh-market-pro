/**
 * Top-level Official Connectors tab: unified management for all 7 official
 * DSH connectors (4 CLI + skill connectors and 3 OAuth managed MCP connectors)
 * with live bundle installation, enable/disable, uninstall, account sign-in,
 * and cross-tab navigation to MCP and Skills.
 */
import { IconCloseOutlineRegular, Switch, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactElement } from 'react'
import { formatHostErrorText } from './compatCopy.ts'
import { ConnectorAccountBox } from './ConnectorAccountBox.tsx'
import {
  pickConnectorText,
  type ConnectorAccountEntry,
  type ConnectorAccountsController,
} from './connectorAccounts.ts'
import type { MarketLocale } from './copy.ts'
import { MarketSelector } from './InstallModeSelector.tsx'
import { MarketButton } from './MarketButton.tsx'
import { MarketCardText, MarketDescription } from './MarketDescription.tsx'
import type { HeaderRefreshAction } from './MarketSection.tsx'
import {
  filterOfficialConnectorRows,
  type ConnectorStateFilter,
  type OfficialConnectorRow,
  type OfficialConnectorsController,
} from './officialConnectors.ts'
import { PluginLogo } from './PluginLogo.tsx'
import { shortName } from './owned.ts'
import { buildRefreshTooltip } from './refreshTooltip.ts'
import type { SingleSharePlugin } from './shareCardSingle.ts'

function buildSingleSharePluginFromConnector(
  row: OfficialConnectorRow,
  english: boolean,
): SingleSharePlugin {
  const { entry } = row
  const title = english ? entry.titleEn : entry.titleZh
  const description = english ? entry.descriptionEn : entry.descriptionZh
  const category = english ? 'Official Connector' : '官方连接器'
  const badges: string[] = [
    english ? 'Official' : '官方',
    entry.kind === 'mcp-oauth'
      ? (english ? 'Managed MCP' : '托管 MCP')
      : (english ? 'CLI + Skill' : 'CLI + 技能'),
  ]
  if (row.installed && row.enabled) {
    badges.push(english ? 'Enabled' : '已启用')
  }
  return {
    id: `connector:${entry.id}`,
    title,
    identifier: entry.packageName,
    description,
    category,
    author: '@deepseek-ai',
    ...(row.installedVersion !== '' ? { version: row.installedVersion } : {}),
    icon: entry.icon,
    installKind: 'command',
    installTargets: [row.installSpec],
    tasks: [],
    requirements: [],
    keywords: [...entry.keywords].slice(0, 6),
    badges,
  }
}

export function ConnectorsView({
  t,
  english,
  connectors,
  accounts,
  pluginVersion,
  installBusy,
  onInstallConnector,
  onOpenMcp,
  onOpenSkill,
  onSharePlugin,
  onRegisterRefresh,
  focusConnector,
  onFocusHandled,
}: {
  readonly t: MarketLocale
  readonly english: boolean
  readonly connectors: OfficialConnectorsController
  readonly accounts: ConnectorAccountsController
  readonly pluginVersion?: string
  readonly installBusy: boolean
  readonly onInstallConnector: (row: OfficialConnectorRow, enabled: boolean) => void
  readonly onOpenMcp?: (serverName: string) => void
  readonly onOpenSkill?: (skillName: string) => void
  readonly onSharePlugin?: (plugin: SingleSharePlugin) => void
  readonly onRegisterRefresh?: (action: HeaderRefreshAction | null) => void
  readonly focusConnector?: string | null
  readonly onFocusHandled?: () => void
}): ReactElement {
  const state = useSyncExternalStore(connectors.subscribe, connectors.getSnapshot)
  const accountsState = useSyncExternalStore(accounts.subscribe, accounts.getSnapshot)
  const [stateFilter, setStateFilter] = useState<ConnectorStateFilter>('all')
  const [query, setQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => accounts.attach(), [accounts])
  useEffect(() => { void connectors.load() }, [connectors])

  useEffect(() => {
    if (!focusConnector) return
    setStateFilter('all')
    setQuery(focusConnector)
    onFocusHandled?.()
  }, [focusConnector, onFocusHandled])

  const refresh = async (): Promise<void> => {
    setRefreshing(true)
    try {
      await connectors.refresh()
    } finally {
      if (mounted.current) setRefreshing(false)
    }
  }
  const refreshRef = useRef(refresh)
  refreshRef.current = refresh

  const loading = state.status === 'idle' || state.status === 'loading'
  const refreshBusy = loading || refreshing
  const refreshLabel = refreshBusy ? t('refreshing') : t('connectors.refresh')
  const refreshTooltip = buildRefreshTooltip(t, {
    source: t('refresh.source.connectors'),
    version: pluginVersion,
    timestamp: state.updatedAt,
    timestampKind: 'read',
  })

  useEffect(() => {
    if (!onRegisterRefresh) return
    onRegisterRefresh({
      label: refreshLabel,
      busy: refreshBusy,
      disabled: refreshBusy,
      tooltip: refreshTooltip,
      onClick: () => { void refreshRef.current() },
    })
  }, [onRegisterRefresh, refreshLabel, refreshBusy, refreshTooltip])
  useEffect(() => () => { onRegisterRefresh?.(null) }, [onRegisterRefresh])

  const accountOf = (row: OfficialConnectorRow): ConnectorAccountEntry | undefined =>
    (row.installed && row.enabled)
      ? (accountsState.byPackageName.get(row.entry.packageName) ?? accountsState.byKey.get(row.entry.accountKey))
      : undefined

  const installedCount = state.rows.filter(row => row.installed).length
  const connectedCount = state.rows.filter(row => accountOf(row)?.display.phase === 'connected').length
  const enabledCount = state.rows.filter(row => row.enabled).length
  const disabledCount = state.rows.length - enabledCount

  const filteredRows = useMemo(
    () => filterOfficialConnectorRows(
      state.rows,
      { state: stateFilter, query },
    ),
    [state.rows, stateFilter, query],
  )

  const hasFilters = stateFilter !== 'all' || query.trim() !== ''
  const clearFilters = (): void => {
    setStateFilter('all')
    setQuery('')
  }

  return (
    <div className="dsh_market_page dsh_market_fixedPage">
      <div className="dsh_market_controls">
        {!onRegisterRefresh && (
          <Tooltip label={refreshTooltip ?? ''} side="top" align="end" portal maxWidth={360} disabled={!refreshTooltip}>
            <button
              className="dsh_market_headerAction dsh_market_refreshMarket"
              type="button"
              disabled={refreshBusy}
              aria-busy={refreshBusy}
              onClick={() => { void refresh() }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4v6h-6M20 10a8 8 0 1 0-1.7 7" /></svg>
              {refreshLabel}
            </button>
          </Tooltip>
        )}
        <div className="dsh_market_filterBar">
          <div className="dsh_market_filterActions">
            <input
              className="dsh_market_search dsh_market_filterSearch"
              type="search"
              spellCheck={false}
              value={query}
              aria-label={t('connectors.search')}
              placeholder={t('connectors.search')}
              onChange={event => setQuery(event.target.value)}
            />
            <MarketSelector
              value={stateFilter}
              onChange={setStateFilter}
              label={t('connectors.filter.aria')}
              className="dsh_market_sort"
              options={[
                { value: 'all', label: t('connectors.filter.all'), count: state.rows.length },
                { value: 'enabled', label: t('connectors.filter.enabled'), count: enabledCount },
                { value: 'disabled', label: t('connectors.filter.disabled'), count: disabledCount },
              ]}
            />
          </div>
        </div>
        <div className="dsh_market_mcpSummaryBar">
          <p className="dsh_market_meta">
            {t('connectors.summary', {
              total: String(state.rows.length),
              installed: String(installedCount),
              connected: String(connectedCount),
            })}
          </p>
          {hasFilters && (
            <button type="button" className="dsh_market_clearFilters" onClick={clearFilters}>
              {t('filter.clear')}
            </button>
          )}
        </div>
      </div>

      <div className="dsh_market_results" aria-busy={loading}>
        {!state.supported && state.dshVersion !== '' && (
          <div className="dsh_market_notice" role="status">
            <p className="dsh_market_noticeBody">
              {t('connectors.unsupportedDsh', { version: state.dshVersion })}
            </p>
          </div>
        )}
        {state.status === 'error' && state.error !== '' && (
          <p className="dsh_market_status" role="alert" data-error="true">
            {t('connectors.loadFailed', { reason: state.error })}
          </p>
        )}
        {state.notice !== null && (
          <div className="dsh_market_mcpNoticeRow" role="status">
            <p className="dsh_market_noticeBody">
              {state.notice.kind === 'restart'
                ? t('official.notice.restart', { name: shortName(state.notice.packageName) })
                : state.notice.kind === 'overridden'
                  ? t('official.notice.overridden', { name: shortName(state.notice.packageName) })
                  : state.notice.kind === 'removed'
                    ? t('official.notice.removed', { name: shortName(state.notice.packageName) })
                    : t('official.notice.error', {
                        name: shortName(state.notice.packageName),
                        reason: state.notice.error !== undefined
                          ? formatHostErrorText(state.notice.error, t, 'official', { fallbackRuntimeVersion: state.dshVersion })
                          : state.notice.message,
                      })}
            </p>
            <button
              type="button"
              className="dsh_market_directClose"
              aria-label={t('direct.close')}
              onClick={() => connectors.dismissNotice()}
            >
              <IconCloseOutlineRegular size={14} />
            </button>
          </div>
        )}

        {filteredRows.length === 0 ? (
          <div className="dsh_market_empty" role="status">
            <h3 className="dsh_market_emptyTitle">{t('connectors.emptyTitle')}</h3>
            <p className="dsh_market_emptyDesc">{t('connectors.emptyDesc')}</p>
            {hasFilters && (
              <div className="dsh_market_emptyActions">
                <MarketButton intent="secondary" onClick={clearFilters}>{t('filter.clear')}</MarketButton>
              </div>
            )}
          </div>
        ) : (
          <ul className="dsh_market_cards dsh_market_cardsUniform">
            {filteredRows.map((row) => {
              const { entry } = row
              const title = english ? entry.titleEn : entry.titleZh
              const description = english ? entry.descriptionEn : entry.descriptionZh
              const account = accountOf(row)
              const isBusy = state.busy.includes(entry.packageName)
              const isUninstalling = state.uninstalling.includes(entry.packageName)
              const isConfirming = state.confirmingUninstall === entry.packageName
              const accountBusy = account !== undefined && accountsState.busyKeys.has(account.key)
              const mutationDisabled = isBusy || installBusy
              const accountBadge = account?.display.badge
                ? pickConnectorText(account.display.badge, english)
                : ''
              const badgePhase = account?.display.phase
              const statusText = accountBadge !== ''
                ? accountBadge
                : !row.installed
                  ? t('connectors.state.notInstalled')
                  : row.enabled
                    ? t('installed.running')
                    : t('installed.disabled')
              const statusAttr = badgePhase === 'connected'
                ? 'running'
                : badgePhase === 'connecting' || badgePhase === 'checking'
                  ? 'installed'
                  : badgePhase === 'unavailable'
                    ? 'failed'
                    : badgePhase === 'disconnected' || !row.installed || !row.enabled
                      ? 'disabled'
                      : 'running'

              return (
                <li
                  key={entry.id}
                  className="dsh_market_card dsh_market_connectorCard"
                  data-confirming={isConfirming ? 'true' : undefined}
                >
                  <div className="dsh_market_head">
                    <PluginLogo src={entry.icon} name={title} />
                    <div className="dsh_market_identity">
                      <span className="dsh_market_name" title={title}>{title}</span>
                      <span className="dsh_market_packageName" title={entry.packageName}>{entry.packageName}</span>
                    </div>
                    <span className="dsh_market_installedState" data-state={statusAttr}>{statusText}</span>
                    <Switch
                      checked={row.enabled}
                      disabled={mutationDisabled || row.switchDisabled}
                      label={title}
                      onChange={(next: boolean) => {
                        void connectors.toggle(row, next, onInstallConnector)
                      }}
                    />
                  </div>

                  <div className="dsh_market_meta dsh_market_skillBadges">
                    <span className="dsh_market_categoryTag">
                      {entry.kind === 'mcp-oauth' ? t('connectors.kind.mcp') : t('connectors.kind.cli')}
                    </span>
                    {entry.cliProgram && (
                      <span className="dsh_market_categoryTag">{`CLI: ${entry.cliProgram}`}</span>
                    )}
                    {entry.mcpServerName && (
                      <span className="dsh_market_categoryTag">{`MCP: ${entry.mcpServerName}`}</span>
                    )}
                    {row.installedVersion !== '' && (
                      <span className="dsh_market_categoryTag">{`v${row.installedVersion}`}</span>
                    )}
                  </div>

                  <MarketDescription text={description} />

                  {row.error !== undefined && (
                    <MarketCardText
                      text={formatHostErrorText(row.error, t, 'installed', { fallbackRuntimeVersion: state.dshVersion })}
                      className="dsh_market_cardError"
                      maxWidth={420}
                    />
                  )}

                  {row.installed && row.enabled && account !== undefined && (
                    <ConnectorAccountBox
                      t={t}
                      english={english}
                      account={account}
                      controller={accounts}
                      busy={accountBusy || mutationDisabled}
                    />
                  )}

                  {row.installed && row.enabled && account === undefined && accountsState.status === 'connecting' && (
                    <p className="dsh_market_meta">{t('connectors.account.loading')}</p>
                  )}

                  <div className="dsh_market_foot">
                    {isUninstalling ? (
                      <span className="dsh_market_cardNotice" aria-live="polite">
                        {t('installed.uninstalling', { name: title })}
                      </span>
                    ) : isConfirming ? (
                      <>
                        <span className="dsh_market_cardNotice" aria-live="polite">
                          {t('installed.confirmUninstall', { name: title })}
                        </span>
                        <MarketButton
                          intent="danger"
                          disabled={mutationDisabled}
                          onClick={() => { void connectors.confirmUninstallNow(entry.packageName) }}
                        >
                          {t('installed.confirm')}
                        </MarketButton>
                        <MarketButton
                          intent="secondary"
                          disabled={isBusy}
                          onClick={() => connectors.cancelUninstall()}
                        >
                          {t('installed.cancel')}
                        </MarketButton>
                      </>
                    ) : (
                      <>
                        {onSharePlugin && (
                          <MarketButton
                            intent="secondary"
                            className="dsh_market_cardShareBtn"
                            aria-label={t('share.cardButtonAria', { name: title })}
                            onClick={() => onSharePlugin(buildSingleSharePluginFromConnector(row, english))}
                          >
                            {t('share.cardButton')}
                          </MarketButton>
                        )}
                        {row.installed && row.enabled && entry.mcpServerName && onOpenMcp && (
                          <MarketButton
                            intent="secondary"
                            onClick={() => onOpenMcp(entry.mcpServerName!)}
                          >
                            {t('connectors.viewMcp')}
                          </MarketButton>
                        )}
                        {row.installed && row.enabled && entry.skillName && onOpenSkill && (
                          <MarketButton
                            intent="secondary"
                            onClick={() => onOpenSkill(entry.skillName!)}
                          >
                            {t('connectors.viewSkill')}
                          </MarketButton>
                        )}
                        {!row.installed && (
                          <MarketButton
                            intent="primary"
                            disabled={mutationDisabled || !row.supported}
                            title={!row.supported ? t('connectors.unsupportedHint') : undefined}
                            onClick={() => onInstallConnector(row, true)}
                          >
                            {t('official.installAndEnable')}
                          </MarketButton>
                        )}
                        {row.updatable && (
                          <MarketButton
                            intent="primary"
                            disabled={mutationDisabled}
                            onClick={() => onInstallConnector(row, row.enabled)}
                          >
                            {t('update.to', { version: row.targetVersion })}
                          </MarketButton>
                        )}
                        {row.removable && (
                          <MarketButton
                            intent="danger"
                            disabled={mutationDisabled}
                            onClick={() => connectors.requestUninstall(entry.packageName)}
                          >
                            {t('installed.uninstall')}
                          </MarketButton>
                        )}
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
