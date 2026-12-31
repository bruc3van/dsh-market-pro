/**
 * Pure read-only catalog search, detail lookup, and environment summary for
 * the built-in `dsh_market_pro` Agent tool.
 *
 * All remote catalog fields are third-party untrusted text: every string is
 * normalized and tightly bounded here, and base64 icons are stripped so model
 * context stays small and clean.
 */
import type {
  MarketCatalog,
  MarketInstalledPackage,
  MarketInstalledResult,
  MarketPlugin,
  McpHostContext,
} from './contract.ts'
import {
  evaluateTargetsCompatibility,
  type CompatibilityDirection,
} from './compatibility.ts'
import { activeHeatScore, daysInMonth, effectiveWeeklyDownloads, isAnomalousDownloads, parseDayMs, safeStars, safeWeeklyDownloads } from './activeHeat.ts'
import { clip, INVISIBLE_INJECTION_PATTERN, sanitizeUntrustedText } from './aiSanitize.ts'
import type { AiOfficialConnectorsReport } from './aiConnectors.ts'
import { buildAiEnvironment, type AiEnvironmentResult } from './aiEnvironment.ts'
import { orderInstallTargets, packageNameFromInstallSpec } from './installInfo.ts'
import { isBetterCatalogCandidate, ownedBy, ownedIndexOf, subscriptionOwnersOf } from './ownedMatch.ts'
import { FEATURED_CATEGORY, SUBSCRIPTION_CATEGORY } from './shapes.ts'

export { INVISIBLE_INJECTION_PATTERN, sanitizeUntrustedText, buildAiEnvironment, type AiEnvironmentResult }

export type AiSearchScope = 'all' | 'featured'
export type AiSearchSort = 'relevance' | 'active' | 'downloads' | 'stars' | 'updated'
export type AiInstallStatus = 'command' | 'manual' | 'none'
export type AiLang = 'zh' | 'en'

export interface AiInstallTargetSummary {
  readonly install: string
  readonly note?: string
}

export interface AiCatalogEntrySummary {
  readonly fullName: string
  readonly packageName?: string
  readonly name: string
  readonly titleZh?: string
  readonly titleEn?: string
  readonly url?: string
  readonly category: string
  readonly categoryZh?: string
  readonly categoryEn?: string
  readonly stars: number
  readonly npmWeeklyDownloads?: number
  readonly npmWeeklyDownloadsMirror?: number
  readonly downloadsAnomalous?: true
  readonly pushedAt: string
  readonly language?: string
  readonly license?: string
  readonly archived?: true
  readonly disabled?: true
  readonly featured?: true
  readonly reason?: string
  readonly description: string
  readonly descriptionEn?: string
  readonly installStatus: AiInstallStatus
  readonly installTargets?: readonly AiInstallTargetSummary[]
  readonly hasExtraDetails?: true
  readonly compatibility?: {
    readonly status: CompatibilityDirection | 'fallback'
    readonly required?: string
    readonly selectedVersion?: string
    readonly latestVersion?: string
  }
  readonly installed: boolean
  readonly installedVersion?: string
}

export interface AiCatalogEntryDetail extends AiCatalogEntrySummary {
  readonly url: string
  readonly defaultBranch: string
  readonly keywords?: readonly string[]
  readonly tasks?: readonly string[]
  readonly requirements?: readonly string[]
  readonly note?: string
  readonly manual?: string
  readonly installedEnabled?: boolean
}

export interface AiSearchOptions {
  readonly query?: string
  readonly queries?: readonly string[]
  readonly category?: string
  readonly scope?: AiSearchScope
  readonly installableOnly?: boolean
  readonly excludeInstalled?: boolean
  readonly includeArchived?: boolean
  readonly lang?: AiLang
  readonly sort?: AiSearchSort
  readonly offset?: number
  readonly limit?: number
  readonly dshVersion?: string
}

export interface AiSearchResult {
  readonly total: number
  readonly offset: number
  readonly limit: number
  readonly nextOffset: number | null
  readonly matchMode: 'all' | 'exact' | 'broad'
  readonly stale: boolean
  readonly invalidCategory?: true
  readonly availableCategories?: readonly { readonly key: string; readonly zh: string; readonly en: string }[]
  readonly entries: readonly AiCatalogEntrySummary[]
}

export interface AiOverviewResult {
  readonly profile: string
  readonly fetchedAt: string
  readonly scanned: number
  readonly stale: boolean
  readonly totalRepositories: number
  readonly featuredCount: number
  readonly installableCount: number
  readonly categories: readonly { readonly key: string; readonly zh: string; readonly en: string; readonly count: number }[]
  readonly installedCount: number
  readonly installedPackages: readonly { readonly packageName: string; readonly version: string; readonly enabled: boolean; readonly self?: true }[]
  readonly mcpServerCount: number
  readonly mcpToolCount: number
  readonly officialConnectors?: {
    readonly supported: boolean
    readonly total: number
    readonly installedCount: number
    readonly connectedCount: number
    readonly installed: readonly {
      readonly id: string
      readonly packageName: string
      readonly enabled: boolean
      readonly accountPhase?: string
    }[]
  }
}

export const DEFAULT_AI_LIMIT = 8
export const MAX_AI_LIMIT = 25
export const MAX_AI_QUERIES = 6
export const MAX_AI_DETAIL_TARGETS = 5

const ISO_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/

function pushedDayOf(value: string): string {
  const match = ISO_DAY_PATTERN.exec(value)
  if (match !== null) {
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return ''
    return value.slice(0, 10)
  }
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) return ''
  const date = new Date(ms)
  const year = date.getUTCFullYear()
  if (year < 0 || year > 9999) return ''
  return `${String(year).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

function heatScore(item: MarketPlugin, referenceMs: number): number {
  return activeHeatScore(item, referenceMs)
}

export function installStatusOf(item: MarketPlugin): AiInstallStatus {
  const status = item.installStatus ?? item.installInfo?.mode ?? 'none'
  if (status === 'manual') return item.installInfo?.mode === 'manual' ? 'manual' : 'none'
  if (status === 'command') {
    return item.installInfo?.mode === 'command' && item.installInfo.targets.length > 0 ? 'command' : 'none'
  }
  return 'none'
}

type InstalledLookup = ReadonlyMap<string, MarketInstalledPackage>

function buildInstalledLookup(packages: readonly MarketInstalledPackage[]): InstalledLookup {
  return ownedIndexOf(packages)
}

function matchInstalled(
  lookup: InstalledLookup,
  item: MarketPlugin,
  ownerRepoByPackage?: ReadonlyMap<string, string>,
): MarketInstalledPackage | undefined {
  return ownedBy(lookup, item, { allowNameFallback: false, ownerRepoByPackage })
}

function hasExtraDetailsOf(item: MarketPlugin, maxTargets: number): boolean {
  const info = item.installInfo
  if (info === undefined) return false
  return info.requirements.length > 0
    || info.note.trim() !== ''
    || info.manual.trim() !== ''
    || info.targets.length > maxTargets
}

function summarizeCatalogCompatibility(
  item: MarketPlugin,
  dshVersion?: string,
): AiCatalogEntrySummary['compatibility'] | undefined {
  if (!dshVersion || item.installInfo?.mode !== 'command' || item.installInfo.targets.length === 0) {
    return undefined
  }
  const evaluation = evaluateTargetsCompatibility(
    item.installInfo.targets,
    dshVersion,
    item.installInfo.requirements,
  )
  if (evaluation.blockingIssue !== undefined) {
    return {
      status: evaluation.blockingIssue.direction,
      required: clip(`DSH ${evaluation.blockingIssue.requiredRange}`, 120),
    }
  }
  const firstFallbackIdx = evaluation.fallbackIndices[0]
  if (firstFallbackIdx !== undefined) {
    const fallbackTarget = item.installInfo.targets[firstFallbackIdx]!.compatFallback!
    return {
      status: 'fallback',
      selectedVersion: clip(fallbackTarget.selectedVersion, 60),
      latestVersion: clip(fallbackTarget.latestVersion, 60),
      ...(fallbackTarget.latestEngine ? { required: clip(`DSH ${fallbackTarget.latestEngine}`, 120) } : {}),
    }
  }
  return undefined
}

function toSummary(
  item: MarketPlugin,
  lookup: InstalledLookup,
  featuredReason?: string,
  maxTargets = 2,
  lang?: AiLang,
  isDetail = false,
  dshVersion?: string,
  ownerRepoByPackage?: ReadonlyMap<string, string>,
): AiCatalogEntrySummary {
  const status = installStatusOf(item)
  const owned = matchInstalled(lookup, item, ownerRepoByPackage)
  const targets = status === 'command' && item.installInfo !== undefined
    ? orderInstallTargets(item.installInfo.targets).slice(0, maxTargets).map(target => {
      const note = clip(target.note, 100)
      return note === '' ? { install: target.install } : { install: target.install, note }
    })
    : undefined
  const titleZh = clip(item.titleZh, 70)
  const titleEn = clip(item.titleEn, 70)
  const descZh = clip(item.description, 200)
  const descEn = clip(item.descriptionEn, 200)
  const reason = clip(featuredReason, 160)
  const language = clip(item.language, 40)
  const license = clip(item.license, 40)
  const category = clip(item.category, 60)
  const categoryZh = clip(item.categoryZh, 50)
  const categoryEn = clip(item.categoryEn, 50)
  const canonicalGithub = item.fullName !== '' && item.url === `https://github.com/${item.fullName}`
  const description = lang === 'en' ? (descEn || descZh) : (descZh || descEn)
  const includeDescEn = lang === undefined && descEn !== '' && descEn !== description
  const includeTitleZh = titleZh !== '' && (lang !== 'en' || titleEn === '')
  const includeTitleEn = titleEn !== '' && (lang !== 'zh' || titleZh === '')
  const includeCategoryZh = categoryZh !== '' && (lang !== 'en' || categoryEn === '')
  const includeCategoryEn = categoryEn !== '' && (lang !== 'zh' || categoryZh === '')
  const hasExtraDetails = !isDetail && hasExtraDetailsOf(item, maxTargets)
  const compatibility = summarizeCatalogCompatibility(item, dshVersion)
  const weeklyDownloads = safeWeeklyDownloads(item.npmWeeklyDownloads)
  const mirrorDownloads = isDetail
    && weeklyDownloads > 0
    && typeof item.npmWeeklyDownloadsMirror === 'number'
    && Number.isFinite(item.npmWeeklyDownloadsMirror)
    ? Math.min(weeklyDownloads, Math.max(0, Math.floor(item.npmWeeklyDownloadsMirror)))
    : undefined
  const downloadsAnomalous = weeklyDownloads > 0 && isAnomalousDownloads(
    weeklyDownloads,
    item.npmWeeklyDownloadsMirror,
    item.stars,
    { hasRepository: item.fullName !== '' },
  )
  return {
    fullName: item.fullName,
    ...(item.packageName ? { packageName: item.packageName } : {}),
    name: clip(item.name, 70),
    ...(includeTitleZh ? { titleZh } : {}),
    ...(includeTitleEn ? { titleEn } : {}),
    ...(isDetail || !canonicalGithub ? { url: item.url } : {}),
    category,
    ...(includeCategoryZh ? { categoryZh } : {}),
    ...(includeCategoryEn ? { categoryEn } : {}),
    stars: safeStars(item.stars),
    ...(weeklyDownloads > 0 ? { npmWeeklyDownloads: weeklyDownloads } : {}),
    ...(mirrorDownloads !== undefined ? { npmWeeklyDownloadsMirror: mirrorDownloads } : {}),
    ...(downloadsAnomalous ? { downloadsAnomalous: true as const } : {}),
    pushedAt: pushedDayOf(item.pushedAt),
    ...(language !== '' ? { language } : {}),
    ...(license !== '' ? { license } : {}),
    ...(item.archived ? { archived: true as const } : {}),
    ...(item.disabled ? { disabled: true as const } : {}),
    ...(featuredReason !== undefined ? { featured: true as const } : {}),
    ...(reason !== '' ? { reason } : {}),
    description,
    ...(includeDescEn ? { descriptionEn: descEn } : {}),
    installStatus: status,
    ...(targets !== undefined && targets.length > 0 ? { installTargets: targets } : {}),
    ...(hasExtraDetails ? { hasExtraDetails: true as const } : {}),
    ...(compatibility !== undefined ? { compatibility } : {}),
    installed: owned !== undefined,
    ...(owned !== undefined && owned.version !== '' ? { installedVersion: clip(owned.version, 60) } : {}),
  }
}

const CJK_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u
const CJK_RUN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu
const CJK_SPLIT = /([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+)/u
const ALNUM_CHAR = /[\p{L}\p{N}]/u

function cjkBigrams(term: string): string[] {
  const grams = new Set<string>()
  for (const run of term.match(CJK_RUN) ?? []) {
    const chars = [...run]
    if (chars.length < 3) continue
    for (let i = 0; i < chars.length - 1; i += 1) {
      grams.add(`${chars[i]!}${chars[i + 1]!}`)
    }
  }
  return [...grams].slice(0, 12)
}

function tokenizeQuery(query: string): string[] {
  const normalized = query.trim().toLowerCase()
  if (normalized === '') return []
  const tokens: string[] = []
  const seen = new Set<string>()
  const push = (token: string): void => {
    if (token === '' || seen.has(token)) return
    seen.add(token)
    tokens.push(token)
  }
  const trimEdgePunct = (raw: string): string =>
    raw.replace(/^[.,:：·・()（）【】[\]'"!?！？]+|[.,:：·・()（）【】[\]'"!?！？]+$/g, '')
  for (const chunk of normalized.split(/[\s,，、;；/]+/)) {
    if (chunk === '') continue
    if (!CJK_CHAR.test(chunk)) {
      const cleaned = trimEdgePunct(chunk)
      push(cleaned !== '' ? cleaned : chunk)
      continue
    }
    for (const part of chunk.split(CJK_SPLIT)) {
      if (part === '') continue
      if (CJK_CHAR.test(part)) {
        push(part)
      } else {
        const trimmed = part.replace(/^[-_.:：·・()（）【】[\]]+|[-_.:：·・()（）【】[\]]+$/g, '')
        if (trimmed !== '' && ALNUM_CHAR.test(trimmed)) push(trimmed)
      }
    }
  }
  return tokens.slice(0, 12)
}

interface CandidateRow {
  readonly item: MarketPlugin
  readonly featuredReason?: string
}

interface PreparedCandidateRow extends CandidateRow {
  readonly fullNameLower: string
  readonly pkgLower: string
  readonly nameLower: string
  readonly titlesLower: string
  readonly keywordsLower: string
  readonly targetsLower: string
  readonly proseLower: string
  readonly metaLower: string
  readonly combinedLower: string
  readonly categoryLower: string
  readonly categoryZhLower: string
  readonly categoryEnLower: string
}

interface PreparedCatalogPools {
  readonly featured: readonly PreparedCandidateRow[]
  readonly all: readonly PreparedCandidateRow[]
}

const preparedCatalogPoolsCache = new WeakMap<MarketCatalog, PreparedCatalogPools>()

function prepareCandidateRow(row: CandidateRow): PreparedCandidateRow {
  const { item, featuredReason } = row
  const fullNameLower = item.fullName.toLowerCase()
  const pkgLower = (item.packageName ?? '').toLowerCase()
  const nameLower = item.name.toLowerCase()
  const titlesLower = `${item.titleZh ?? ''} ${item.titleEn ?? ''}`.toLowerCase()
  const keywordsLower = (item.keywords ?? []).join(' ').toLowerCase()
  const targetsLower = (item.installInfo?.targets.map(t => t.install).join(' ') ?? '').toLowerCase()
  const proseLower = `${item.description} ${item.descriptionEn ?? ''} ${featuredReason ?? ''} ${item.installInfo?.tasks.join(' ') ?? ''}`.toLowerCase()
  const metaLower = `${item.category} ${item.categoryZh} ${item.categoryEn} ${item.language}`.toLowerCase()
  return {
    ...row,
    fullNameLower,
    pkgLower,
    nameLower,
    titlesLower,
    keywordsLower,
    targetsLower,
    proseLower,
    metaLower,
    combinedLower: `${titlesLower} ${keywordsLower} ${proseLower} ${metaLower}`,
    categoryLower: item.category.toLowerCase(),
    categoryZhLower: item.categoryZh.toLowerCase(),
    categoryEnLower: item.categoryEn.toLowerCase(),
  }
}

function getPreparedCatalogPools(catalog: MarketCatalog): PreparedCatalogPools {
  const cached = preparedCatalogPoolsCache.get(catalog)
  if (cached !== undefined) return cached
  const built: PreparedCatalogPools = {
    featured: buildFeaturedPool(catalog).map(prepareCandidateRow),
    all: buildAllCatalogPool(catalog).map(prepareCandidateRow),
  }
  preparedCatalogPoolsCache.set(catalog, built)
  return built
}

function candidateIdentity(item: MarketPlugin): string {
  if (item.packageName) return `package:${item.packageName.toLowerCase()}`
  if (item.fullName !== '') return `repo:${item.fullName.toLowerCase()}`
  return ''
}

function mergeFeaturedWithRepoRow(
  featuredItem: MarketPlugin,
  repoRow: MarketPlugin,
  preferRepoCategory: boolean,
): MarketPlugin {
  const featuredHasInstall = installStatusOf(featuredItem) !== 'none'
  const repoHasInstall = installStatusOf(repoRow) !== 'none'
  const installInfo = featuredHasInstall
    ? featuredItem.installInfo
    : repoHasInstall
      ? repoRow.installInfo
      : (featuredItem.installInfo ?? repoRow.installInfo)
  const installStatus = featuredHasInstall
    ? (featuredItem.installStatus ?? featuredItem.installInfo?.mode)
    : repoHasInstall
      ? (repoRow.installStatus ?? repoRow.installInfo?.mode)
      : (featuredItem.installStatus ?? repoRow.installStatus)
  const mergedKeywords = featuredItem.keywords !== undefined || repoRow.keywords !== undefined
    ? [...new Set([...(featuredItem.keywords ?? []), ...(repoRow.keywords ?? [])])]
    : undefined
  const useRepoCategory = repoRow.category !== '' && (
    preferRepoCategory
    || featuredItem.category === ''
    || featuredItem.category === FEATURED_CATEGORY
    || featuredItem.category === SUBSCRIPTION_CATEGORY
  )
  const packageName = featuredItem.packageName || repoRow.packageName
  const titleZh = featuredItem.titleZh || repoRow.titleZh
  const titleEn = featuredItem.titleEn || repoRow.titleEn
  const descriptionEn = featuredItem.descriptionEn || repoRow.descriptionEn
  const archived = featuredItem.archived || repoRow.archived
  const disabled = featuredItem.disabled || repoRow.disabled
  // Keep download total and mirror paired: a monorepo subscription package with its own
  // npmWeeklyDownloads must never inherit the repository-level mirror count from repoRow.
  const hasOwnDownloads = featuredItem.npmWeeklyDownloads !== undefined
  const npmWeeklyDownloads = hasOwnDownloads ? featuredItem.npmWeeklyDownloads : repoRow.npmWeeklyDownloads
  const npmWeeklyDownloadsMirror = hasOwnDownloads
    ? featuredItem.npmWeeklyDownloadsMirror
    : repoRow.npmWeeklyDownloadsMirror
  const merged: MarketPlugin = {
    ...repoRow,
    ...featuredItem,
    fullName: featuredItem.fullName !== '' ? featuredItem.fullName : repoRow.fullName,
    owner: featuredItem.owner !== '' ? featuredItem.owner : repoRow.owner,
    name: featuredItem.name !== '' ? featuredItem.name : repoRow.name,
    url: featuredItem.url !== '' ? featuredItem.url : repoRow.url,
    stars: safeStars(featuredItem.stars) > 0 ? featuredItem.stars : repoRow.stars,
    pushedAt: featuredItem.pushedAt !== '' ? featuredItem.pushedAt : repoRow.pushedAt,
    language: featuredItem.language !== '' ? featuredItem.language : repoRow.language,
    license: featuredItem.license !== '' ? featuredItem.license : repoRow.license,
    defaultBranch: featuredItem.defaultBranch !== '' ? featuredItem.defaultBranch : repoRow.defaultBranch,
    category: useRepoCategory ? repoRow.category : featuredItem.category,
    categoryZh: useRepoCategory ? repoRow.categoryZh : featuredItem.categoryZh,
    categoryEn: useRepoCategory ? repoRow.categoryEn : featuredItem.categoryEn,
    description: featuredItem.description !== '' ? featuredItem.description : repoRow.description,
    ...(packageName ? { packageName } : {}),
    ...(titleZh ? { titleZh } : {}),
    ...(titleEn ? { titleEn } : {}),
    ...(descriptionEn ? { descriptionEn } : {}),
    ...(installInfo !== undefined ? { installInfo } : {}),
    ...(installStatus !== undefined ? { installStatus } : {}),
    ...(mergedKeywords !== undefined ? { keywords: mergedKeywords } : {}),
    ...(archived ? { archived: true } : {}),
    ...(disabled ? { disabled: true } : {}),
    ...(npmWeeklyDownloads !== undefined ? { npmWeeklyDownloads } : {}),
    ...(npmWeeklyDownloadsMirror !== undefined ? { npmWeeklyDownloadsMirror } : {}),
  }
  if (npmWeeklyDownloads === undefined) delete (merged as { npmWeeklyDownloads?: number }).npmWeeklyDownloads
  if (npmWeeklyDownloadsMirror === undefined) delete (merged as { npmWeeklyDownloadsMirror?: number }).npmWeeklyDownloadsMirror
  return merged
}

function buildFeaturedPool(catalog: MarketCatalog): CandidateRow[] {
  if (catalog.featured === undefined) return []
  const repoByFullName = new Map<string, MarketPlugin>()
  for (const item of catalog.items) {
    const key = item.fullName.toLowerCase()
    if (key !== '' && !repoByFullName.has(key)) repoByFullName.set(key, item)
  }
  return catalog.featured.entries.map((entry) => {
    const repoKey = entry.item.fullName.toLowerCase()
    const repoRow = repoKey !== '' ? repoByFullName.get(repoKey) : undefined
    return {
      item: repoRow !== undefined ? mergeFeaturedWithRepoRow(entry.item, repoRow, false) : entry.item,
      featuredReason: entry.reason,
    }
  })
}

function buildAllCatalogPool(catalog: MarketCatalog): CandidateRow[] {
  const featuredEntries = catalog.featured?.entries ?? []
  const featuredByRepo = new Map<string, { item: MarketPlugin; reason: string }[]>()
  for (const entry of featuredEntries) {
    const repoKey = entry.item.fullName.toLowerCase()
    if (repoKey === '') continue
    const list = featuredByRepo.get(repoKey)
    if (list !== undefined) list.push(entry)
    else featuredByRepo.set(repoKey, [entry])
  }

  const pool: CandidateRow[] = []
  const seenKeys = new Set<string>()
  const consumed = new Set<{ item: MarketPlugin; reason: string }>()

  const pushUnique = (row: CandidateRow): void => {
    const key = candidateIdentity(row.item)
    if (key !== '' && seenKeys.has(key)) return
    if (key !== '') seenKeys.add(key)
    pool.push(row)
  }

  for (const repoRow of catalog.items) {
    const repoKey = repoRow.fullName.toLowerCase()
    const picks = repoKey !== '' ? featuredByRepo.get(repoKey) : undefined
    if (picks === undefined || picks.length === 0) {
      pushUnique({ item: repoRow })
      continue
    }
    for (const pick of picks) {
      consumed.add(pick)
      pushUnique({
        item: mergeFeaturedWithRepoRow(pick.item, repoRow, true),
        featuredReason: pick.reason,
      })
    }
    if (repoRow.packageName) {
      pushUnique({ item: repoRow })
    }
  }

  for (const entry of featuredEntries) {
    if (consumed.has(entry)) continue
    pushUnique({ item: entry.item, featuredReason: entry.reason })
  }

  return pool
}

interface PreparedQueryTerm {
  readonly term: string
  readonly bigrams: readonly string[]
}

function scoreCandidate(row: PreparedCandidateRow, terms: readonly PreparedQueryTerm[], fullQuery: string): { matchedCount: number; exactTerms: number; score: number } {
  const {
    item,
    featuredReason,
    fullNameLower: fullName,
    pkgLower: pkg,
    nameLower: name,
    titlesLower: titles,
    keywordsLower: keywords,
    targetsLower: targets,
    proseLower: prose,
    metaLower: meta,
    combinedLower: combinedText,
  } = row

  let matchedCount = 0
  let exactTerms = 0
  let score = 0

  if (fullQuery !== '' && (pkg === fullQuery || fullName === fullQuery || name === fullQuery)) {
    score += 140
  }

  for (const { term, bigrams: grams } of terms) {
    let best = 0
    if (pkg === term || fullName === term || name === term) best = 90
    else if (pkg.includes(term) || fullName.includes(term) || name.includes(term)) best = 50
    else if (titles.includes(term)) best = 45
    else if (keywords.includes(term) || targets.includes(term)) best = 30
    else if (prose.includes(term)) best = 16
    else if (meta.includes(term)) best = 10
    if (best > 0) {
      matchedCount += 1
      exactTerms += 1
      score += best
      continue
    }
    // CJK 2-gram fallback so natural Chinese phrases like "画架构图" match "Draw.io 流程图与架构图".
    if (grams.length > 0) {
      let gramHits = 0
      let titleHits = 0
      for (const gram of grams) {
        if (titles.includes(gram)) {
          gramHits += 1
          titleHits += 1
        } else if (combinedText.includes(gram)) {
          gramHits += 1
        }
      }
      if (gramHits > 0 && (gramHits >= 2 || gramHits / grams.length >= 0.34)) {
        matchedCount += 1
        score += Math.round((gramHits / grams.length) * (titleHits > 0 ? 24 : 14))
      }
    }
  }

  if (matchedCount > 0) {
    if (featuredReason !== undefined) score += 16
    if (installStatusOf(item) === 'command') score += 10
    const dlOpts = { hasRepository: item.fullName !== '' }
    const eff = effectiveWeeklyDownloads(item.npmWeeklyDownloads, item.npmWeeklyDownloadsMirror, item.stars, dlOpts)
    const anomalous = isAnomalousDownloads(item.npmWeeklyDownloads, item.npmWeeklyDownloadsMirror, item.stars, dlOpts)
    if (eff > 0) {
      score += anomalous
        ? Math.min(12, Math.round(Math.log10(1 + eff) * 3))
        : Math.min(24, Math.round(Math.log10(1 + eff) * 5))
    }
    if (item.archived || item.disabled) score -= 50
  }
  return { matchedCount, exactTerms, score }
}

function normalizePage(offset: number | undefined, limit: number | undefined): { offset: number; limit: number } {
  const resolvedOffset = offset ?? 0
  const resolvedLimit = limit ?? DEFAULT_AI_LIMIT
  if (!Number.isInteger(resolvedOffset) || resolvedOffset < 0) {
    throw new Error('offset must be a non-negative integer')
  }
  if (!Number.isInteger(resolvedLimit) || resolvedLimit < 1 || resolvedLimit > MAX_AI_LIMIT) {
    throw new Error(`limit must be an integer from 1 to ${MAX_AI_LIMIT}`)
  }
  return { offset: resolvedOffset, limit: resolvedLimit }
}

/** Build a compact index of catalog statistics, categories, and installed status. */
export function buildAiOverview(
  catalog: MarketCatalog,
  stale: boolean,
  installed: MarketInstalledResult,
  mcp: McpHostContext,
  profile: string,
  officialConnectors?: AiOfficialConnectorsReport,
): AiOverviewResult {
  let installableCount = 0
  for (const row of getPreparedCatalogPools(catalog).all) {
    if (installStatusOf(row.item) === 'command') installableCount += 1
  }
  const categories = catalog.categories
    .filter(entry => entry.key !== FEATURED_CATEGORY && entry.key !== SUBSCRIPTION_CATEGORY)
    .map(entry => ({ key: clip(entry.key, 60), zh: clip(entry.zh, 50), en: clip(entry.en, 50), count: entry.count }))
  const mcpToolCount = mcp.tools.reduce((sum, group) => sum + group.tools.length, 0)
  const serverNames = new Set([
    ...mcp.tools.map(group => group.server),
    ...(mcp.serverRows ?? []).map(row => row.name),
    ...mcp.unmanaged.map(server => server.serverName).filter(name => name !== ''),
  ])
  return {
    profile: clip(profile, 80),
    fetchedAt: clip(catalog.fetchedAt, 64),
    scanned: catalog.scanned,
    stale,
    totalRepositories: catalog.items.length,
    featuredCount: catalog.featured?.entries.length ?? 0,
    installableCount,
    categories,
    installedCount: installed.packages.length,
    installedPackages: installed.packages.slice(0, 50).map(pkg => ({
      packageName: clip(pkg.packageName, 120),
      version: clip(pkg.version, 60),
      enabled: pkg.enabled,
      ...(pkg.self ? { self: true as const } : {}),
    })),
    mcpServerCount: serverNames.size,
    mcpToolCount,
    ...(officialConnectors !== undefined
      ? {
          officialConnectors: {
            supported: officialConnectors.supported,
            total: officialConnectors.connectors.length,
            installedCount: officialConnectors.installedCount,
            connectedCount: officialConnectors.connectedCount,
            installed: officialConnectors.connectors
              .filter(item => item.installed)
              .map(item => ({
                id: item.id,
                packageName: item.packageName,
                enabled: item.enabled,
                ...(item.accountPhase !== undefined ? { accountPhase: item.accountPhase } : {}),
              })),
          },
        }
      : {}),
  }
}

interface SortKey {
  readonly inactive: number
  readonly heat: number
  readonly downloads: number
  readonly day: string
  readonly stars: number
  readonly tieKey: string
}

function sortKeyOf(item: MarketPlugin, sort: AiSearchSort, referenceMs: number): SortKey {
  const tieKey = item.packageName
    ? `${item.fullName}\0${item.packageName}`
    : (item.fullName || item.name)
  return {
    inactive: item.archived || item.disabled ? 1 : 0,
    heat: sort === 'active' ? heatScore(item, referenceMs) : 0,
    downloads: effectiveWeeklyDownloads(item.npmWeeklyDownloads, item.npmWeeklyDownloadsMirror, item.stars, { hasRepository: item.fullName !== '' }),
    day: pushedDayOf(item.pushedAt),
    stars: safeStars(item.stars),
    tieKey,
  }
}

function compareTieKey(left: string, right: string): number {
  return left === right ? 0 : left < right ? -1 : 1
}

function compareSortKeys(left: SortKey, right: SortKey, sort: AiSearchSort): number {
  const dayCmp = left.day === right.day ? 0 : right.day > left.day ? 1 : -1
  if (sort === 'downloads') {
    return right.downloads - left.downloads
      || right.stars - left.stars
      || dayCmp
      || compareTieKey(left.tieKey, right.tieKey)
  }
  if (sort === 'stars') {
    return right.stars - left.stars || dayCmp || compareTieKey(left.tieKey, right.tieKey)
  }
  if (sort === 'updated') {
    return dayCmp || right.stars - left.stars || compareTieKey(left.tieKey, right.tieKey)
  }
  return left.inactive - right.inactive
    || right.heat - left.heat
    || right.downloads - left.downloads
    || dayCmp
    || right.stars - left.stars
    || compareTieKey(left.tieKey, right.tieKey)
}

/** Search curated picks or the complete catalog with weighted relevance, CJK 2-gram fallback, and multi-query merging. */
export function searchAiCatalog(
  catalog: MarketCatalog,
  stale: boolean,
  installedPackages: readonly MarketInstalledPackage[],
  options: AiSearchOptions = {},
): AiSearchResult {
  const { offset, limit } = normalizePage(options.offset, options.limit)
  const scope: AiSearchScope = options.scope ?? 'all'
  const category = (options.category ?? '').trim().toLowerCase()
  const installableOnly = options.installableOnly === true
  const excludeInstalled = options.excludeInstalled === true
  const includeArchived = options.includeArchived === true
  const lang = options.lang
  const seenQueries = new Set<string>()
  const queryPlans: { readonly raw: string; readonly terms: readonly PreparedQueryTerm[] }[] = []
  for (const candidate of [
    ...(typeof options.query === 'string' ? [options.query] : []),
    ...(Array.isArray(options.queries) ? options.queries : []),
  ]) {
    const raw = candidate.trim().toLowerCase()
    if (raw === '' || seenQueries.has(raw)) continue
    const terms = tokenizeQuery(raw)
    if (terms.length === 0) continue
    seenQueries.add(raw)
    const preparedTerms = terms.map(term => ({ term, bigrams: cjkBigrams(term) }))
    queryPlans.push({ raw, terms: preparedTerms })
    if (queryPlans.length >= MAX_AI_QUERIES) break
  }
  const sort: AiSearchSort = options.sort ?? (queryPlans.length > 0 ? 'relevance' : 'active')
  const lookup = buildInstalledLookup(installedPackages)
  const ownerRepoByPackage = subscriptionOwnersOf(catalog)

  const pools = getPreparedCatalogPools(catalog)
  const pool = scope === 'featured' ? pools.featured : pools.all

  const filtered = pool.filter((row) => {
    const { item } = row
    if (!includeArchived && (item.archived || item.disabled)) return false
    if (installableOnly && installStatusOf(item) !== 'command') return false
    if (excludeInstalled && matchInstalled(lookup, item, ownerRepoByPackage) !== undefined) return false
    if (category !== '') {
      if (row.categoryLower !== category && row.categoryZhLower !== category && row.categoryEnLower !== category) return false
    }
    return true
  })

  const availableCategories = catalog.categories
    .filter(entry => entry.key !== FEATURED_CATEGORY && entry.key !== SUBSCRIPTION_CATEGORY)
    .map(entry => ({ key: clip(entry.key, 60), zh: clip(entry.zh, 50), en: clip(entry.en, 50) }))
  const categoryKnown = category === '' || availableCategories.some(entry =>
    entry.key.toLowerCase() === category
    || entry.zh.toLowerCase() === category
    || entry.en.toLowerCase() === category)

  const parsedRef = catalog.fetchedAt === '' ? Number.NaN : parseDayMs(catalog.fetchedAt)
  const referenceMs = Number.isFinite(parsedRef) ? parsedRef : Date.now()
  const tieSort: AiSearchSort = sort === 'relevance' ? 'active' : sort

  if (queryPlans.length === 0) {
    const ordered = scope === 'featured' && options.sort === undefined
      ? filtered
      : filtered
        .map(row => ({ row, key: sortKeyOf(row.item, tieSort, referenceMs) }))
        .sort((left, right) => compareSortKeys(left.key, right.key, tieSort))
        .map(entry => entry.row)
    const slice = ordered.slice(offset, offset + limit)
    const next = offset + slice.length
    return {
      total: ordered.length,
      offset,
      limit,
      nextOffset: next < ordered.length ? next : null,
      matchMode: 'all',
      stale,
      ...(filtered.length === 0 && !categoryKnown ? { invalidCategory: true as const, availableCategories } : {}),
      entries: slice.map(row => toSummary(row.item, lookup, row.featuredReason, 2, lang, false, options.dshVersion, ownerRepoByPackage)),
    }
  }

  const exactMatches: { row: CandidateRow; score: number; exactTerms: number; key: SortKey }[] = []
  const broadMatches: { row: CandidateRow; matchedCount: number; score: number; key: SortKey }[] = []
  for (const row of filtered) {
    let bestExactScore = Number.NEGATIVE_INFINITY
    let bestExactTerms = 0
    let bestBroadMatched = 0
    let bestBroadScore = Number.NEGATIVE_INFINITY
    for (const plan of queryPlans) {
      const { matchedCount, exactTerms, score } = scoreCandidate(row, plan.terms, plan.raw)
      if (matchedCount === plan.terms.length) {
        if (score > bestExactScore || (score === bestExactScore && exactTerms > bestExactTerms)) {
          bestExactScore = score
          bestExactTerms = exactTerms
        }
      } else if (matchedCount > 0 && plan.terms.length > 1) {
        if (matchedCount > bestBroadMatched || (matchedCount === bestBroadMatched && score > bestBroadScore)) {
          bestBroadMatched = matchedCount
          bestBroadScore = score
        }
      }
    }
    if (bestExactScore > Number.NEGATIVE_INFINITY) {
      exactMatches.push({ row, score: bestExactScore, exactTerms: bestExactTerms, key: sortKeyOf(row.item, tieSort, referenceMs) })
    } else if (bestBroadMatched > 0) {
      broadMatches.push({ row, matchedCount: bestBroadMatched, score: bestBroadScore, key: sortKeyOf(row.item, tieSort, referenceMs) })
    }
  }

  const useBroad = exactMatches.length === 0 && broadMatches.length > 0
  const ranked = useBroad
    ? broadMatches.sort((a, b) =>
      b.matchedCount - a.matchedCount
      || (sort === 'relevance' ? b.score - a.score : 0)
      || compareSortKeys(a.key, b.key, tieSort))
    : exactMatches.sort((a, b) =>
      (sort === 'relevance' ? (b.score - a.score || b.exactTerms - a.exactTerms) : 0)
      || compareSortKeys(a.key, b.key, tieSort))

  const slice = ranked.slice(offset, offset + limit)
  const next = offset + slice.length
  return {
    total: ranked.length,
    offset,
    limit,
    nextOffset: next < ranked.length ? next : null,
    matchMode: useBroad ? 'broad' : 'exact',
    stale,
    ...(filtered.length === 0 && !categoryKnown ? { invalidCategory: true as const, availableCategories } : {}),
    entries: slice.map(entry => toSummary(entry.row.item, lookup, entry.row.featuredReason, 2, lang, false, options.dshVersion, ownerRepoByPackage)),
  }
}

function matchesExactIdentity(item: MarketPlugin, key: string): boolean {
  return (item.fullName !== '' && item.fullName.toLowerCase() === key)
    || (item.packageName !== undefined && item.packageName.toLowerCase() === key)
}

function matchesInstallTarget(item: MarketPlugin, key: string): boolean {
  return item.installInfo?.targets.some((target) => {
    const spec = target.install.toLowerCase()
    const pkg = packageNameFromInstallSpec(spec)
    return spec === key || (pkg !== '' && pkg === key)
  }) ?? false
}

/** Look up one catalog entry by `owner/repo` or `packageName` with complete bounded metadata. */
export function lookupAiCatalogDetail(
  catalog: MarketCatalog,
  installedPackages: readonly MarketInstalledPackage[],
  target: string,
  lang?: AiLang,
  dshVersion?: string,
): AiCatalogEntryDetail | null {
  const key = target.trim().toLowerCase()
  if (key === '') return null
  const lookup = buildInstalledLookup(installedPackages)

  const ownerRepoByPackage = subscriptionOwnersOf(catalog)
  const keyPkg = packageNameFromInstallSpec(key) || key
  const ownerRepo = ownerRepoByPackage.get(keyPkg)
  const featuredEntries = catalog.featured?.entries ?? []
  const subscriptionEntries = catalog.subscription?.entries ?? []

  const findLinkedFeatured = (item: MarketPlugin) => {
    const direct = featuredEntries.find(entry => entry.item === item)
    if (direct !== undefined) return direct
    const pkgKey = item.packageName?.toLowerCase() ?? ''
    if (pkgKey !== '') {
      const byPkg = featuredEntries.find(entry => entry.item.packageName?.toLowerCase() === pkgKey)
      if (byPkg !== undefined) return byPkg
    }
    const repoKey = item.fullName.toLowerCase()
    if (repoKey !== '') {
      const sameRepo = featuredEntries.filter(entry => entry.item.fullName.toLowerCase() === repoKey)
      if (sameRepo.length === 1) return sameRepo[0]
    }
    return undefined
  }
  const findCatalogRow = (item: MarketPlugin): MarketPlugin | undefined => {
    const repoKey = item.fullName.toLowerCase()
    const pkgKey = item.packageName?.toLowerCase() ?? ''
    if (repoKey !== '') return catalog.items.find(row => row.fullName.toLowerCase() === repoKey)
    if (pkgKey !== '') return catalog.items.find(row => row.packageName?.toLowerCase() === pkgKey)
    return undefined
  }

  let matchedItem: MarketPlugin | undefined
  let featuredReason: string | undefined

  const exactFeatured = featuredEntries.find(entry => matchesExactIdentity(entry.item, key))
  if (exactFeatured !== undefined) {
    featuredReason = exactFeatured.reason
    const catalogRow = findCatalogRow(exactFeatured.item)
    matchedItem = catalogRow !== undefined
      ? mergeFeaturedWithRepoRow(exactFeatured.item, catalogRow, false)
      : exactFeatured.item
  } else {
    const exactSubscription = subscriptionEntries.find(entry => matchesExactIdentity(entry.item, key))
    if (exactSubscription !== undefined) {
      const linkedFeatured = findLinkedFeatured(exactSubscription.item)
      const catalogRow = findCatalogRow(exactSubscription.item)
      const baseItem = linkedFeatured !== undefined ? linkedFeatured.item : exactSubscription.item
      matchedItem = catalogRow !== undefined
        ? mergeFeaturedWithRepoRow(baseItem, catalogRow, false)
        : baseItem
      if (linkedFeatured !== undefined) featuredReason = linkedFeatured.reason
    } else {
      const exactCatalogRow = catalog.items.find(item => matchesExactIdentity(item, key))
      if (exactCatalogRow !== undefined) {
        const linkedFeatured = findLinkedFeatured(exactCatalogRow)
        if (linkedFeatured !== undefined) {
          matchedItem = mergeFeaturedWithRepoRow(linkedFeatured.item, exactCatalogRow, false)
          featuredReason = linkedFeatured.reason
        } else {
          matchedItem = exactCatalogRow
        }
      } else {
        const combinedPool: readonly MarketPlugin[] = [
          ...featuredEntries.map(entry => entry.item),
          ...subscriptionEntries.map(entry => entry.item),
          ...catalog.items,
        ]
        let bestTarget: MarketPlugin | undefined
        for (const item of combinedPool) {
          if (!matchesInstallTarget(item, key)) continue
          if (bestTarget === undefined || isBetterCatalogCandidate(item, bestTarget, { ownerRepo, preferCommand: true })) {
            bestTarget = item
          }
        }
        if (bestTarget !== undefined) {
          const linkedFeatured = findLinkedFeatured(bestTarget)
          const catalogRow = catalog.items.includes(bestTarget) ? bestTarget : findCatalogRow(bestTarget)
          if (linkedFeatured !== undefined) {
            matchedItem = catalogRow !== undefined
              ? mergeFeaturedWithRepoRow(linkedFeatured.item, catalogRow, false)
              : linkedFeatured.item
            featuredReason = linkedFeatured.reason
          } else if (catalogRow !== undefined && catalogRow !== bestTarget) {
            matchedItem = mergeFeaturedWithRepoRow(bestTarget, catalogRow, false)
          } else {
            matchedItem = bestTarget
          }
        }
      }
    }
  }

  if (matchedItem === undefined) return null

  const summary = toSummary(matchedItem, lookup, featuredReason, 10, lang, true, dshVersion, ownerRepoByPackage)
  const owned = matchInstalled(lookup, matchedItem, ownerRepoByPackage)
  const keywords = matchedItem.keywords?.map(word => clip(word, 50)).filter(word => word !== '').slice(0, 15)
  const tasks = matchedItem.installInfo?.tasks.map(task => clip(task, 120)).filter(task => task !== '').slice(0, 8)
  const requirements = matchedItem.installInfo?.requirements.map(req => clip(req, 120)).filter(req => req !== '').slice(0, 8)
  const note = clip(matchedItem.installInfo?.note, 220)
  const manual = clip(matchedItem.installInfo?.manual, 300)

  return {
    ...summary,
    url: matchedItem.url,
    defaultBranch: matchedItem.defaultBranch,
    ...(keywords !== undefined && keywords.length > 0 ? { keywords } : {}),
    ...(tasks !== undefined && tasks.length > 0 ? { tasks } : {}),
    ...(requirements !== undefined && requirements.length > 0 ? { requirements } : {}),
    ...(note !== '' ? { note } : {}),
    ...(manual !== '' ? { manual } : {}),
    ...(owned !== undefined ? { installedEnabled: owned.enabled } : {}),
  }
}

/** Batch detail lookup for up to MAX_AI_DETAIL_TARGETS items in one round-trip. */
export function lookupAiCatalogDetails(
  catalog: MarketCatalog,
  installedPackages: readonly MarketInstalledPackage[],
  targets: readonly string[],
  lang?: AiLang,
  dshVersion?: string,
): { readonly entries: readonly AiCatalogEntryDetail[]; readonly notFound: readonly string[] } {
  const entries: AiCatalogEntryDetail[] = []
  const notFound: string[] = []
  const seenInputs = new Set<string>()
  const seenIdentities = new Set<string>()
  let processed = 0
  for (const raw of targets) {
    const trimmed = raw.trim()
    if (trimmed === '') continue
    const dedup = trimmed.toLowerCase()
    if (seenInputs.has(dedup)) continue
    seenInputs.add(dedup)
    processed += 1
    if (processed > MAX_AI_DETAIL_TARGETS) break
    const found = lookupAiCatalogDetail(catalog, installedPackages, trimmed, lang, dshVersion)
    if (found !== null) {
      const identity = found.packageName
        ? `package:${found.packageName.toLowerCase()}`
        : found.fullName !== ''
          ? `repo:${found.fullName.toLowerCase()}`
          : ''
      if (identity === '' || !seenIdentities.has(identity)) {
        if (identity !== '') seenIdentities.add(identity)
        entries.push(found)
      }
    } else {
      notFound.push(clip(trimmed, 120))
    }
  }
  return { entries, notFound }
}
