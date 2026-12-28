import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { MarketLocale } from './copy.ts'
import { formatCompactCount, isAnomalousDownloads, isTrustedHotDownloads } from './rows.ts'

export function WeeklyDownloadsBadge({
  downloads,
  mirror,
  stars,
  hasRepository = true,
  t,
}: {
  readonly downloads: number | undefined
  readonly mirror: number | undefined
  readonly stars: number | undefined
  readonly hasRepository?: boolean
  readonly t: MarketLocale
}) {
  if (typeof downloads !== 'number' || !Number.isFinite(downloads) || downloads <= 0) return null
  const safeMirror = typeof mirror === 'number' && Number.isFinite(mirror)
    ? Math.min(downloads, Math.max(0, mirror))
    : undefined
  const baseLabel = safeMirror !== undefined
    ? t('downloads.weeklyTooltipBreakdown', {
      total: downloads.toLocaleString(),
      npm: Math.max(0, downloads - safeMirror).toLocaleString(),
      mirror: safeMirror.toLocaleString(),
    })
    : t('downloads.weeklyTooltipNpmOnly', {
      total: downloads.toLocaleString(),
    })
  const opts = { hasRepository }
  const anomalous = isAnomalousDownloads(downloads, safeMirror, stars ?? 0, opts)
  const label = anomalous ? `${baseLabel}${t('downloads.weeklyTooltipAdjusted')}` : baseLabel
  const isHot = isTrustedHotDownloads(downloads, safeMirror, stars ?? 0, opts)
  return (
    <Tooltip label={label} side="top" portal maxWidth={320}>
      <span className={isHot ? 'dsh_market_downloads dsh_market_downloadsHot' : 'dsh_market_downloads'}>
        {t('downloads.weeklyCompact', { count: formatCompactCount(downloads) })}
      </span>
    </Tooltip>
  )
}
