import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import type { MarketCatalog, TelemetryEcosystemLinkKind } from '../contract.ts'
import { ECOSYSTEM_FALLBACK } from '../ecosystemFallback.ts'
import type { MarketLocale } from './copy.ts'
import { MarketFullDescription } from './MarketDescription.tsx'
import type { HeaderRefreshAction } from './MarketSection.tsx'
import { PluginLogo } from './PluginLogo.tsx'
import { buildRefreshTooltip } from './refreshTooltip.ts'
import { starCount } from './rows.ts'

export interface EcosystemViewProps {
  readonly t: MarketLocale
  readonly english: boolean
  readonly catalogEnabled: boolean
  readonly loadCatalog: (force: boolean) => Promise<{ catalog: MarketCatalog | null; stale: boolean; error: string }>
  readonly peekCatalog?: () => { catalog: MarketCatalog | null; stale: boolean; error: string } | null
  readonly onRegisterRefresh?: (action: HeaderRefreshAction | null) => void
  readonly onEcosystemClick?: (event: { readonly target: string; readonly linkKind: TelemetryEcosystemLinkKind }) => void
}

export function EcosystemView({
  t,
  english,
  catalogEnabled,
  loadCatalog,
  peekCatalog,
  onRegisterRefresh,
  onEcosystemClick,
}: EcosystemViewProps): ReactElement {
  const [catalog, setCatalog] = useState<MarketCatalog | null>(() => peekCatalog?.()?.catalog ?? null)
  const [loading, setLoading] = useState(false)
  const [refreshError, setRefreshError] = useState('')
  const mountedRef = useRef(true)
  const readSeqRef = useRef(0)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const refresh = useCallback(async (force: boolean) => {
    if (!catalogEnabled) return
    const seq = ++readSeqRef.current
    setLoading(true)
    if (force) setRefreshError('')
    try {
      const result = await loadCatalog(force)
      if (!mountedRef.current || seq !== readSeqRef.current) return
      if (result.catalog) setCatalog(result.catalog)
      if (force && result.error) setRefreshError(result.error)
    } catch (error) {
      if (!mountedRef.current || seq !== readSeqRef.current) return
      if (force) setRefreshError(error instanceof Error ? error.message : String(error))
    } finally {
      if (mountedRef.current && seq === readSeqRef.current) setLoading(false)
    }
  }, [catalogEnabled, loadCatalog])

  useEffect(() => {
    const cached = peekCatalog?.()?.catalog ?? null
    if (cached) setCatalog(cached)
    if (catalogEnabled && !cached?.ecosystem) {
      void refresh(false)
    }
  }, [catalogEnabled, peekCatalog, refresh])

  useEffect(() => {
    if (!onRegisterRefresh) return
    if (!catalogEnabled) {
      onRegisterRefresh(null)
      return
    }
    const tooltip = catalog
      ? buildRefreshTooltip(t, {
        source: t('refresh.source.catalog'),
        version: catalog.feedVersion,
        timestamp: catalog.publishedAt || catalog.fetchedAt,
        timestampKind: 'updated',
      })
      : undefined
    onRegisterRefresh({
      label: loading ? t('refreshing') : t('refresh'),
      busy: loading,
      disabled: loading,
      ...(tooltip !== undefined ? { tooltip } : {}),
      onClick: () => { void refresh(true) },
    })
    return () => onRegisterRefresh(null)
  }, [onRegisterRefresh, catalogEnabled, loading, t, catalog, refresh])

  const ecosystem = catalog?.ecosystem ?? ECOSYSTEM_FALLBACK

  return (
    <div className="dsh_market_catalogBody">
      {refreshError && (
        <p className="dsh_market_status" data-error="true" role="status">
          {refreshError}
        </p>
      )}

      <div className="dsh_market_results">
        <p className="dsh_market_note">{t('ecosystem.subtitle')}</p>

        <ul className="dsh_market_cards dsh_market_cardsUniform">
          {ecosystem.entries.map(entry => {
            const role = english ? entry.roleEn : entry.roleZh
            const summary = english ? entry.summaryEn : entry.summaryZh
            const noticeText = entry.notice ? (english ? entry.notice.en : entry.notice.zh) : ''
            const metaParts = [
              entry.license ?? '',
              ...(entry.platforms ?? []),
              entry.archived ? t('repository.archived') : '',
            ].filter(part => part !== '')
            return (
              <li key={entry.fullName} className="dsh_market_card dsh_market_catalogCard dsh_market_ecosystemCard">
                <div className="dsh_market_head">
                  <PluginLogo src={entry.icon} name={entry.name} fullName={entry.fullName} />
                  <div className="dsh_market_identity">
                    <span className="dsh_market_name" title={entry.name}>{entry.name}</span>
                    <span className="dsh_market_packageName" title={entry.fullName}>{entry.fullName}</span>
                  </div>
                  <span className="dsh_market_stars" title={`${String(entry.stars)} ${t('stars')}`}>
                    {`★ ${starCount(entry.stars)}`}
                  </span>
                </div>

                <p className="dsh_market_meta">
                  <span className="dsh_market_categoryTag">{role}</span>
                  {metaParts.length > 0 && <span>{metaParts.join(' · ')}</span>}
                </p>

                <MarketFullDescription text={summary} />

                {entry.notice && (
                  <p
                    className="dsh_market_ecosystemNotice"
                    data-level={entry.notice.level}
                    role="note"
                  >
                    {entry.notice.level === 'info' ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 16v-4" />
                        <path d="M12 8h.01" />
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 9v4" />
                        <path d="M12 17h.01" />
                        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                      </svg>
                    )}
                    <span>{noticeText}</span>
                  </p>
                )}

                <div className="dsh_market_foot">
                  {entry.homepage && (
                    <a
                      className="dsh_market_link"
                      href={entry.homepage}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => onEcosystemClick?.({ target: entry.fullName, linkKind: 'homepage' })}
                      onAuxClick={(event) => {
                        if (event.button === 1) onEcosystemClick?.({ target: entry.fullName, linkKind: 'homepage' })
                      }}
                    >
                      {t('ecosystem.openHomepage')}
                    </a>
                  )}
                  <a
                    className="dsh_market_ecosystemAction dsh_market_ecosystemActionPrimary"
                    href={entry.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onEcosystemClick?.({ target: entry.fullName, linkKind: 'github' })}
                    onAuxClick={(event) => {
                      if (event.button === 1) onEcosystemClick?.({ target: entry.fullName, linkKind: 'github' })
                    }}
                  >
                    {t('ecosystem.openGithub')}
                  </a>
                </div>
              </li>
            )
          })}
        </ul>

        <p className="dsh_market_note">
          <a href="https://github.com/bruc3van/awesome-dsh-plugin-pro/blob/main/data/ecosystem.json" target="_blank" rel="noopener noreferrer">
            {t('ecosystem.contribute')}
          </a>
        </p>
      </div>
    </div>
  )
}
