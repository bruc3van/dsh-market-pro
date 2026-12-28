import type { MarketPlugin } from './contract.ts'

const DAY_MS = 86_400_000
const ACTIVE_DECAY_DAYS = 45
const ACTIVE_DECAY_EXPONENT = 1.2
const ISO_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/

// Monotonic mirror-to-npm ceiling (healthy high-star P99 ≈ 2.4).
// High-star plugins with established npmjs traffic get a wider 5x domestic mirror allowance.
const MIRROR_TRUST_MULTIPLIER = 3
const MIRROR_ESTABLISHED_MULTIPLIER = 5
const MIRROR_ESTABLISHED_MIN_STARS = 100
const MIRROR_ESTABLISHED_MIN_NPM = 500
const MIRROR_MIN_TRUSTED = 1_000

// Star-anchored soft cap for weekly downloads (healthy high-star P99 total/stars ≈ 381).
// Gives new projects a +5 star cold-start floor and compresses extreme excess by square root.
const STAR_CAP_VIRTUAL_STARS = 5
const STAR_CAP_MULTIPLIER = 400
const DOWNLOAD_WEIGHT = 32
const STAR_WEIGHT = 18
const HOT_DOWNLOADS_THRESHOLD = 1_000
const TRUSTED_HOT_RATIO = 0.5

export interface EffectiveDownloadOptions {
  /** Set false for repository-less subscription packages so stars=0 does not cap npm traffic. */
  readonly hasRepository?: boolean
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31
}

export function parseDayMs(value: string): number {
  const match = ISO_DAY_PATTERN.exec(value)
  if (match !== null) {
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return Number.NaN
    return Date.UTC(year, month - 1, day)
  }
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) return Number.NaN
  return ms
}

export function safeStars(stars: number): number {
  return Number.isFinite(stars) && stars > 0 ? Math.floor(stars) : 0
}

export function safeWeeklyDownloads(downloads: number | undefined): number {
  return typeof downloads === 'number' && Number.isFinite(downloads) && downloads > 0 ? Math.floor(downloads) : 0
}

/**
 * Compute tamper-resistant effective weekly downloads for ranking:
 * 1) Caps single-sided npmmirror spikes monotonically w.r.t. npmjs downloads.
 * 2) Applies a star-anchored soft cap with square-root compression above the ceiling
 *    when the package is backed by a GitHub repository (`hasRepository !== false`).
 */
export function effectiveWeeklyDownloads(
  downloads: number | undefined,
  mirrorDownloads: number | undefined,
  stars: number,
  options?: EffectiveDownloadOptions,
): number {
  const total = safeWeeklyDownloads(downloads)
  if (total === 0) return 0
  const normalizedStars = safeStars(stars)

  let clean = total
  if (typeof mirrorDownloads === 'number' && Number.isFinite(mirrorDownloads) && mirrorDownloads > 0) {
    const safeMirror = Math.min(total, Math.floor(mirrorDownloads))
    const npm = Math.max(0, total - safeMirror)
    const multiplier = normalizedStars >= MIRROR_ESTABLISHED_MIN_STARS && npm >= MIRROR_ESTABLISHED_MIN_NPM
      ? MIRROR_ESTABLISHED_MULTIPLIER
      : MIRROR_TRUST_MULTIPLIER
    const trustedMirror = Math.min(safeMirror, Math.max(MIRROR_MIN_TRUSTED, npm * multiplier))
    clean = npm + trustedMirror
  }

  if (options?.hasRepository === false) return clean
  const softCap = (normalizedStars + STAR_CAP_VIRTUAL_STARS) * STAR_CAP_MULTIPLIER
  return clean <= softCap ? clean : softCap + Math.sqrt(clean - softCap)
}

/**
 * Whether a plugin's reported weekly downloads show severe anomaly compression
 * (effective volume dropped below half of reported 1,000+ weekly downloads).
 */
export function isAnomalousDownloads(
  downloads: number | undefined,
  mirrorDownloads: number | undefined,
  stars: number,
  options?: EffectiveDownloadOptions,
): boolean {
  const total = safeWeeklyDownloads(downloads)
  if (total < HOT_DOWNLOADS_THRESHOLD) return false
  const eff = effectiveWeeklyDownloads(total, mirrorDownloads, stars, options)
  return eff < total * TRUSTED_HOT_RATIO
}

/**
 * Whether a plugin's weekly downloads qualify for the highlighted "hot" badge:
 * must reach 1,000+ effective weekly downloads without severe anomaly compression.
 */
export function isTrustedHotDownloads(
  downloads: number | undefined,
  mirrorDownloads: number | undefined,
  stars: number,
  options?: EffectiveDownloadOptions,
): boolean {
  const total = safeWeeklyDownloads(downloads)
  if (total < HOT_DOWNLOADS_THRESHOLD) return false
  const eff = effectiveWeeklyDownloads(total, mirrorDownloads, stars, options)
  return eff >= HOT_DOWNLOADS_THRESHOLD && eff >= total * TRUSTED_HOT_RATIO
}

/**
 * Combine tamper-resistant weekly downloads with repository stars and update recency,
 * preserving a Star-only fallback for Git-only plugins and sinking archived or disabled repositories.
 */
export function activeHeatScore(
  item: Pick<MarketPlugin, 'archived' | 'disabled' | 'fullName' | 'npmWeeklyDownloads' | 'npmWeeklyDownloadsMirror' | 'pushedAt' | 'stars'>,
  referenceMs: number,
): number {
  const downloads = safeWeeklyDownloads(item.npmWeeklyDownloads)
  const stars = safeStars(item.stars)
  if (item.archived || item.disabled || (downloads === 0 && stars === 0) || !Number.isFinite(referenceMs)) return 0
  const pushedMs = parseDayMs(item.pushedAt)
  if (!Number.isFinite(pushedMs)) return 0
  const starPart = Math.log10(1 + stars) * STAR_WEIGHT
  const hasRepository = item.fullName !== ''
  const effDownloads = effectiveWeeklyDownloads(downloads, item.npmWeeklyDownloadsMirror, stars, { hasRepository })
  const base = effDownloads > 0
    ? Math.log10(1 + effDownloads) * DOWNLOAD_WEIGHT + starPart
    : starPart
  const ageDays = Math.max(0, (referenceMs - pushedMs) / DAY_MS)
  return base / ((1 + ageDays / ACTIVE_DECAY_DAYS) ** ACTIVE_DECAY_EXPONENT)
}
