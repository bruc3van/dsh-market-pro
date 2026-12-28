/**
 * Modal for scanning local third-party developer tool configs (Codex, Claude
 * Code, Kimi Code, ZCode, Antigravity) and importing MCP servers into DSH's
 * `dsh-mcp-manager` Settings namespace.
 */
import { IconCloseOutlineRegular, IconInfoOutlineRegular, Modal, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import type { McpImportBlock, McpImportItemResult, McpImportResult, McpImportScanResult, McpImportSourceKind } from '../contract.ts'
import type { MarketLocale } from './copy.ts'
import { MarketButton } from './MarketButton.tsx'
import type { McpController } from './mcpController.ts'
import {
  buildMcpImportPicks,
  defaultMcpImportPicks,
  findClashingImportNames,
  groupImportSourceServers,
  importableCountOf,
  initialMcpImportSource,
  MCP_IMPORT_TOOL_LABELS,
  normalizeImportName,
  selectedImportCommands,
  toggleMcpImportPick,
} from './mcpImportModel.ts'
import { useBusyModalGuard } from './modalGuard.ts'
import type { NotificationCenter } from './notifications.ts'

const MAX_MCP_IMPORT_PICKS_PER_BATCH = 200

type ModalPhase =
  | { readonly status: 'scanning' }
  | { readonly status: 'scan-error'; readonly message: string }
  | { readonly status: 'ready'; readonly scan: McpImportScanResult }
  | { readonly status: 'importing'; readonly scan: McpImportScanResult }
  | { readonly status: 'done'; readonly scan: McpImportScanResult; readonly result: McpImportResult }

function blockReasonText(t: MarketLocale, block: McpImportBlock): string {
  switch (block.kind) {
    case 'entry': return t('mcp.import.block.entry', { detail: block.detail })
    case 'transport': return t('mcp.import.block.transport', { detail: block.detail })
    case 'environment': return t('mcp.import.block.environment', { detail: block.detail })
    case 'name-taken': return t('mcp.import.block.nameTaken', { detail: block.detail })
    case 'app-entry': return t('mcp.import.block.appEntry')
    case 'template': return t('mcp.import.block.template')
    case 'secret': return t('mcp.import.block.secret')
    case 'name': return t('mcp.import.block.name')
    case 'url': return t('mcp.import.block.url')
    case 'command': return t('mcp.import.block.command')
    case 'directory': return t('mcp.import.block.directory')
  }
}

export function McpImportModal({
  t,
  controller,
  notifications,
  onClose,
  onImported,
}: {
  readonly t: MarketLocale
  readonly controller: McpController
  readonly notifications?: NotificationCenter
  readonly onClose: () => void
  readonly onImported?: () => void
}): ReactElement {
  const [phase, setPhase] = useState<ModalPhase>({ status: 'scanning' })
  const [activeKind, setActiveKind] = useState<McpImportSourceKind>('codex')
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set())
  const [trustChecked, setTrustChecked] = useState(false)
  const [rescanNotice, setRescanNotice] = useState('')
  const tabsId = useId()
  const tabRefs = useRef<Partial<Record<McpImportSourceKind, HTMLButtonElement | null>>>({})
  const mounted = useRef(true)
  const scanGenRef = useRef(0)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const runScan = async (options?: { readonly notice?: string }): Promise<void> => {
    const gen = ++scanGenRef.current
    setPhase({ status: 'scanning' })
    setTrustChecked(false)
    setRescanNotice(options?.notice ?? '')
    try {
      const scan = await controller.scanLocalImports()
      if (!mounted.current || gen !== scanGenRef.current) return
      if (scan.error) {
        setPhase({ status: 'scan-error', message: scan.error })
        return
      }
      setActiveKind(initialMcpImportSource(scan.sources))
      setSelected(defaultMcpImportPicks(scan.sources))
      setPhase({ status: 'ready', scan })
    } catch (error) {
      if (!mounted.current || gen !== scanGenRef.current) return
      setPhase({ status: 'scan-error', message: error instanceof Error ? error.message : String(error) })
    }
  }

  useEffect(() => {
    void runScan()
  }, [controller])

  const busy = phase.status === 'scanning' || phase.status === 'importing'
  const { guardHintVisible, notifyBlockedClose } = useBusyModalGuard(busy)
  const sources = phase.status === 'ready' || phase.status === 'importing' || phase.status === 'done'
    ? phase.scan.sources
    : []
  const activeSource = sources.find(source => source.kind === activeKind) ?? sources[0]
  const groups = useMemo(
    () => (activeSource ? groupImportSourceServers(activeSource) : []),
    [activeSource],
  )
  const clashingNames = useMemo(
    () => findClashingImportNames(sources, selected),
    [sources, selected],
  )
  const commands = useMemo(
    () => selectedImportCommands(sources, selected),
    [sources, selected],
  )
  const selectedCount = selected.size
  const canImport = phase.status === 'ready'
    && phase.scan.writable
    && selectedCount > 0
    && (commands.length === 0 || trustChecked)

  const handleClose = (): void => {
    if (busy) {
      notifyBlockedClose()
      return
    }
    onClose()
  }

  const submitImport = async (): Promise<void> => {
    if (phase.status !== 'ready' || !canImport) return
    const picks = buildMcpImportPicks(phase.scan.sources, selected)
    if (picks.length === 0) return
    setPhase({ status: 'importing', scan: phase.scan })
    const allResults: McpImportItemResult[] = []
    let importedCount = 0
    let batchError: string | undefined
    for (let offset = 0; offset < picks.length; offset += MAX_MCP_IMPORT_PICKS_PER_BATCH) {
      const batch = picks.slice(offset, offset + MAX_MCP_IMPORT_PICKS_PER_BATCH)
      try {
        const result = await controller.importLocalServers({ picks: batch })
        if (!mounted.current) return
        importedCount += result.importedCount
        allResults.push(...result.results)
        if (result.error) {
          batchError = result.error
          break
        }
      } catch (error) {
        if (!mounted.current) return
        const message = error instanceof Error ? error.message : String(error)
        batchError = message
        for (const pick of picks.slice(offset)) {
          allResults.push({ id: pick.id, status: 'failed', message })
        }
        break
      }
    }
    if (!mounted.current) return
    if (
      importedCount === 0
      && batchError === undefined
      && allResults.length > 0
      && allResults.every(item => item.status === 'skipped')
    ) {
      const notice = t('mcp.import.allSkippedDetail')
      notifications?.push({
        tone: 'info',
        title: t('mcp.import.allSkippedTitle'),
        detail: notice,
        dedupeKey: 'mcp-import-skipped',
      })
      void runScan({ notice })
      return
    }
    const finalResult: McpImportResult = {
      importedCount,
      results: allResults,
      ...(batchError !== undefined ? { error: batchError } : {}),
    }
    setPhase({ status: 'done', scan: phase.scan, result: finalResult })
    if (importedCount > 0) {
      notifications?.push({
        tone: 'success',
        title: t('toast.mcpImportedTitle'),
        detail: t('mcp.import.doneSummary', { count: String(importedCount) }),
        dedupeKey: 'mcp-import',
      })
      onImported?.()
    }
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (sources.length === 0) return
    let nextIndex = index
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % sources.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + sources.length) % sources.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = sources.length - 1
    else return
    event.preventDefault()
    const nextSource = sources[nextIndex]
    if (!nextSource) return
    setActiveKind(nextSource.kind)
    tabRefs.current[nextSource.kind]?.focus()
  }

  return (
    <Modal open headless title={t('mcp.import.title')} className="dsh_market_modal" onClose={handleClose}>
      <div className="dsh_market_directPanel dsh_market_importDialog">
        <div className="dsh_market_directHead">
          <div className="dsh_market_installHeading">
            <h3>{t('mcp.import.title')}</h3>
            <small>{t('mcp.import.subtitle')}</small>
          </div>
          <button
            type="button"
            className="dsh_market_directClose"
            aria-label={t('mcp.editor.close')}
            disabled={busy}
            onClick={handleClose}
          >
            <IconCloseOutlineRegular size={16} />
          </button>
        </div>

        <p className="dsh_market_meta">{t('mcp.import.securityNote')}</p>

        {phase.status === 'scanning' && (
          <>
            <p className="dsh_market_status" role="status">{t('mcp.import.scanning')}</p>
            {guardHintVisible && (
              <p className="dsh_market_modalGuardHint" role="status">{t('modal.busyGuard')}</p>
            )}
          </>
        )}

        {phase.status === 'scan-error' && (
          <div className="dsh_market_importBody">
            <p className="dsh_market_cardError" role="alert">{t('mcp.import.scanFailed', { reason: phase.message })}</p>
            <div className="dsh_market_installFooter">
              <MarketButton size="md" intent="secondary" onClick={handleClose}>{t('mcp.editor.close')}</MarketButton>
              <MarketButton size="md" intent="primary" onClick={() => { void runScan() }}>{t('retry')}</MarketButton>
            </div>
          </div>
        )}

        {(phase.status === 'ready' || phase.status === 'importing') && (
          <>
            {rescanNotice !== '' && (
              <p className="dsh_market_cardNotice" role="status">{rescanNotice}</p>
            )}
            {!phase.scan.writable && (
              <p className="dsh_market_cardError" role="alert">{t('mcp.readonly')}</p>
            )}

            <div className="dsh_market_scope dsh_market_importTabs" role="tablist" aria-label={t('mcp.import.sourcesAria')}>
              {sources.map((source, index) => {
                const count = importableCountOf(source)
                const active = source.kind === activeSource?.kind
                return (
                  <button
                    key={source.kind}
                    ref={(node) => { tabRefs.current[source.kind] = node }}
                    id={`${tabsId}-tab-${source.kind}`}
                    type="button"
                    role="tab"
                    className="dsh_market_scopeButton"
                    aria-selected={active}
                    aria-controls={`${tabsId}-panel`}
                    tabIndex={active ? 0 : -1}
                    disabled={busy}
                    onKeyDown={event => handleTabKeyDown(event, index)}
                    onClick={() => setActiveKind(source.kind)}
                  >
                    {MCP_IMPORT_TOOL_LABELS[source.kind]}
                    {source.state === 'read' && <span>{count}</span>}
                  </button>
                )
              })}
            </div>

            {activeSource !== undefined && (
              <div
                id={`${tabsId}-panel`}
                role="tabpanel"
                aria-labelledby={`${tabsId}-tab-${activeSource.kind}`}
                className="dsh_market_importBody"
              >
                <p className="dsh_market_importPath" title={activeSource.path}>{activeSource.path}</p>

                {activeSource.state === 'missing' && (
                  <p className="dsh_market_meta">{t('mcp.import.state.missing')}</p>
                )}

                {activeSource.state === 'unreadable' && (
                  <p className="dsh_market_cardError" role="alert">
                    {activeSource.reason === 'syntax'
                      ? t('mcp.import.state.syntax')
                      : t('mcp.import.state.access')}
                  </p>
                )}

                {activeSource.state === 'read' && (
                  <>
                    {activeSource.held > 0 && (
                      <p className="dsh_market_meta">
                        {t('mcp.import.heldCount', { count: String(activeSource.held) })}
                      </p>
                    )}

                    {activeSource.servers.length === 0 ? (
                      <p className="dsh_market_meta">
                        {activeSource.held > 0 ? t('mcp.import.allHeld') : t('mcp.import.noServers')}
                      </p>
                    ) : (
                      <div className="dsh_market_importList">
                        {groups.map(group => (
                          <div key={group.project ?? '__user__'} className="dsh_market_importGroup">
                            {group.project !== null && (
                              <p className="dsh_market_importGroupHead" title={group.project}>
                                {t('mcp.import.projectGroup', { path: group.project })}
                              </p>
                            )}
                            <ul className="dsh_market_importItems">
                              {group.items.map((item) => {
                                const blocked = item.blocked !== undefined
                                const checked = !blocked && selected.has(item.id)
                                const clashing = checked && clashingNames.has(normalizeImportName(item.name))
                                return (
                                  <li key={item.id} className="dsh_market_importRow" data-blocked={blocked ? 'true' : undefined}>
                                    <label className="dsh_market_importLabel">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        disabled={blocked || busy || !phase.scan.writable}
                                        onChange={() => {
                                          setSelected(current => toggleMcpImportPick(current, item.id, phase.scan.sources))
                                          setTrustChecked(false)
                                        }}
                                      />
                                      <div className="dsh_market_importRowMain">
                                        <div className="dsh_market_importRowHead">
                                          <span className="dsh_market_name">{item.name}</span>
                                          {item.transport && (
                                            <span className="dsh_market_categoryTag">
                                              {item.transport === 'stdio' ? t('mcp.transport.stdio') : t('mcp.transport.http')}
                                            </span>
                                          )}
                                          {item.disabled && (
                                            <span className="dsh_market_categoryTag">{t('mcp.import.disabledTag')}</span>
                                          )}
                                          {clashing && (
                                            <span className="dsh_market_categoryTag dsh_market_mcpFeaturedTagWarn">
                                              {t('mcp.import.clashTag')}
                                            </span>
                                          )}
                                          {blocked && item.blocked !== undefined && (
                                            <span className="dsh_market_categoryTag dsh_market_mcpFeaturedTagWarn">
                                              {t('mcp.import.blockedTag')}
                                              <Tooltip label={blockReasonText(t, item.blocked)} side="top" portal openOnClick maxWidth={300}>
                                                <span className="dsh_market_hint" tabIndex={0} aria-label={blockReasonText(t, item.blocked)}>
                                                  <IconInfoOutlineRegular size={13} />
                                                </span>
                                              </Tooltip>
                                            </span>
                                          )}
                                        </div>
                                        {item.targetPreview && (
                                          <code className="dsh_market_importPreview">{item.targetPreview}</code>
                                        )}
                                        {blocked && item.blocked !== undefined && (
                                          <span className="dsh_market_meta">{blockReasonText(t, item.blocked)}</span>
                                        )}
                                      </div>
                                    </label>
                                  </li>
                                )
                              })}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {clashingNames.size > 0 && (
              <p className="dsh_market_cardNotice" data-warning="true" role="status">
                {t('mcp.import.clashHint')}
              </p>
            )}

            {commands.length > 0 && (
              <div className="dsh_market_mcpRisk">
                <p className="dsh_market_meta">{t('mcp.import.riskTitle')}</p>
                <ul className="dsh_market_importCmdList">
                  {commands.map(cmd => (
                    <li key={cmd.id}>
                      <strong>{cmd.name}</strong>: <code>{cmd.command}</code>
                    </li>
                  ))}
                </ul>
                <label className="dsh_market_mcpCheck">
                  <input
                    type="checkbox"
                    checked={trustChecked}
                    disabled={busy}
                    onChange={event => setTrustChecked(event.target.checked)}
                  />
                  <span>{t('mcp.import.riskConfirm')}</span>
                </label>
              </div>
            )}

            {guardHintVisible && (
              <p className="dsh_market_modalGuardHint" role="status">{t('modal.busyGuard')}</p>
            )}

            <div className="dsh_market_installFooter dsh_market_mcpModalFooter">
              <MarketButton size="md" intent="secondary" disabled={busy} onClick={() => { void runScan() }}>
                {t('mcp.import.rescan')}
              </MarketButton>
              <div className="dsh_market_mcpModalFooterRight">
                <MarketButton size="md" intent="secondary" disabled={busy} onClick={handleClose}>
                  {t('mcp.cancel')}
                </MarketButton>
                <MarketButton size="md" intent="primary" disabled={!canImport || busy} onClick={() => { void submitImport() }}>
                  {phase.status === 'importing'
                    ? t('mcp.import.importing')
                    : t('mcp.import.submit', { count: String(selectedCount) })}
                </MarketButton>
              </div>
            </div>
          </>
        )}

        {phase.status === 'done' && (
          <div className="dsh_market_importBody">
            <p className="dsh_market_status" role="status">
              {t('mcp.import.doneSummary', { count: String(phase.result.importedCount) })}
            </p>
            {phase.result.error && (
              <p className="dsh_market_cardError" role="alert">{phase.result.error}</p>
            )}
            <ul className="dsh_market_importResultList">
              {phase.result.results.map(item => (
                <li key={item.id} className="dsh_market_importResultRow" data-status={item.status}>
                  <span>{(() => {
                    try {
                      const parsed = JSON.parse(item.id) as [string, string | null, string]
                      return `${MCP_IMPORT_TOOL_LABELS[parsed[0] as McpImportSourceKind] ?? parsed[0]} · ${parsed[2]}`
                    } catch {
                      return item.id
                    }
                  })()}</span>
                  <span className="dsh_market_categoryTag">
                    {item.status === 'imported'
                      ? t('mcp.import.status.imported')
                      : item.status === 'skipped'
                        ? t('mcp.import.status.skipped')
                        : t('mcp.import.status.failed')}
                  </span>
                  {item.message && <span className="dsh_market_cardError">{item.message}</span>}
                </li>
              ))}
            </ul>
            <div className="dsh_market_installFooter">
              <MarketButton size="md" intent="secondary" onClick={() => { void runScan() }}>
                {t('mcp.import.rescan')}
              </MarketButton>
              <MarketButton size="md" intent="primary" onClick={onClose}>
                {t('mcp.editor.close')}
              </MarketButton>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
