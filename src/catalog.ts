/**
 * Read the full catalog and published subscription (or a legacy v2 feed).
 * Remote metadata is validated before entering the client wire contract.
 */
import { createHash } from 'node:crypto'
import { readCategoryTable, resolveCompleteCatalogLists } from './catalogHydration.ts'
import {
  errorText,
  fetchFollowing,
  isAllowedTarballUrl,
  isStaleMirrorSnapshot,
  MAX_CATALOG_BYTES,
  MAX_TARBALL_SCAN_BYTES,
  readJson,
  runMirrorRace,
} from './catalogTransport.ts'
import {
  assembleV5AsV4Envelope,
  fetchV5Bundle,
  isV5Manifest,
  isValidFeedVersion,
  v4FallbackUrlOf,
  validateV5ChunkDescriptors,
  verifyV5BytesSha256,
} from './catalogV5.ts'
import { parseInstallInfo } from './installInfo.ts'
import type {
  MarketCatalog,
  MarketCategory,
  MarketEcosystem,
  MarketEcosystemCategory,
  MarketEcosystemEntry,
  MarketEcosystemNotice,
  MarketFeatured,
  MarketFeaturedEntry,
  MarketPlugin,
} from './contract.ts'
import {
  clipCatalogText,
  hydrateCatalogWithSelectionMeta,
  isSidecarVersionSkewed,
  parseSelectionMeta,
  repositorySlug,
  selectionMetaUrlOf,
  sidecarFreshnessStampOf,
  type ParsedSelectionMeta,
} from './selectionMeta.ts'
import { FEATURED_CATEGORY, SUBSCRIPTION_CATEGORY, isMarketIcon, isSafeBranchName } from './shapes.ts'
import { categoriesOf } from './subscription.ts'
import { extractFilesFromTgzResponse } from './tarball.ts'

/** Default feed and mirrors (including China-reachable npmmirror tarball) serve the same npm package dataset. */
export const DEFAULT_CATALOG_BASE = 'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@latest/data/catalog-v5/manifest.json'
export const CN_MIRROR_CATALOG_BASE = 'https://registry.npmmirror.com/awesome-dsh-plugin-feed/latest'
export const MIRROR_CATALOG_BASE = 'https://unpkg.com/awesome-dsh-plugin-feed@latest/data/catalog-v5/manifest.json'

const LEGACY_DEFAULT_CATALOG_V4_BASE = 'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json'
const LEGACY_MIRROR_CATALOG_V4_BASE = 'https://unpkg.com/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json'

const OFFICIAL_CATALOG_BASES = new Set([
  DEFAULT_CATALOG_BASE,
  CN_MIRROR_CATALOG_BASE,
  MIRROR_CATALOG_BASE,
  LEGACY_DEFAULT_CATALOG_V4_BASE,
  LEGACY_MIRROR_CATALOG_V4_BASE,
])

/** Whether `base` points to an official public catalog source (never a custom/private feed). */
export function isOfficialCatalogBase(base: string): boolean {
  return OFFICIAL_CATALOG_BASES.has(base.trim())
}

const LEGACY_CN_MIRROR_FILES_PREFIX = 'https://registry.npmmirror.com/awesome-dsh-plugin-feed/latest/files/data/'

/** Normalize persisted built-in catalog URLs (v2/v3/v4/legacy npmmirror files) to current defaults. */
export function normalizeBuiltInCatalogBase(base: string): string {
  const trimmed = base.trim()
  for (const current of [DEFAULT_CATALOG_BASE, MIRROR_CATALOG_BASE]) {
    if (
      trimmed === current.replace('catalog-v5/manifest.json', 'market-v2.json') ||
      trimmed === current.replace('catalog-v5/manifest.json', 'market-catalog.json') ||
      trimmed === current.replace('catalog-v5/manifest.json', 'market-catalog-v4.json')
    ) return current
  }
  if (
    trimmed === `${LEGACY_CN_MIRROR_FILES_PREFIX}market-v2.json` ||
    trimmed === `${LEGACY_CN_MIRROR_FILES_PREFIX}market-catalog.json` ||
    trimmed === `${LEGACY_CN_MIRROR_FILES_PREFIX}market-catalog-v4.json`
  ) return CN_MIRROR_CATALOG_BASE
  return trimmed
}
export const TARBALL_SELECTION_META_PATH = 'package/data/plugin-selection-meta.json'
const TARBALL_V5_SUBSCRIPTION_PATH = 'package/data/dsh-market-index.json'
const TARBALL_V5_CHUNKS_PREFIX = 'package/data/catalog-v5/chunks/'
const TARBALL_PRIMARY_CATALOG_PATHS = [
  'package/data/catalog-v5/manifest.json',
  'package/data/market-catalog-v4.json',
  'package/data/market-catalog.json',
] as const
const NPMMIRROR_ETAG_PREFIX = 'npmmirror:'

/** Start the next mirror concurrently if the leading source has not returned headers within this window. */
const DEFAULT_HEDGE_DELAY_MS = 1_500

/** Once valid response headers arrive, wait this long before hedging a stalled body download. */
const DEFAULT_BODY_HEDGE_DELAY_MS = 8_000

/** The market is refreshed daily upstream; asking more often than this is noise. */
const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1_000

/** Back off automatic background revalidation briefly after a failure so offline reads stay quiet. */
const BACKGROUND_RETRY_MS = 60 * 1_000

/** A description longer than this is a README pasted into the field, not a summary. */
const DESCRIPTION_LIMIT = 300

/** A card title is a name, not a sentence — the publisher caps it at 60. */
const TITLE_LIMIT = 60

const SCHEMA_VERSION = 2

/**
 * The shape {@link deriveMarket} produces. Only a catalog reduced under the
 * current format can be revalidated with a 304. A compatible older reduction
 * can serve as a fallback while the current build fetches and parses the feed.
 * Bump this whenever the derived catalog gains or changes a field.
 * 1 — before the editorial picks; 2 — `featured`; 3 — inline pick descriptions;
 * 4 — v2-only feeds; 5 — complete catalogs and package-identified subscriptions;
 * 6 — up to 100 editorial picks with their own category totals;
 * 7 — schema-4 compact feed support, subscription icon/keyword hydration, and npmmirror failover.
 * 8 — the editorial pick cap grows from 100 to 1000.
 * 9 — `publishedAt`, the feed's own publish stamp used for cross-mirror freshness comparison.
 * 10 — DSH runtime compatibility target selection (`dshEngine`, `compatFallback`) hydrated across subscription and repository cards.
 * 11 — `plugin-selection-meta.json` sidecar keywords and weak-description Chinese summary hydration.
 * 12 — `feedVersion`, the feed package version carried in the catalog envelope.
 * 13 — `addedAt` (catalog approval date from `a`/`added_at`) and zero-byte `npmWeeklyDownloads` hydration from subscription.
 * 14 — V4 weekly download totals (`dw`) and npmmirror breakdown (`dm`) across all catalog npm packages.
 * 15 — Curated non-plugin DSH ecosystem showcase (`ecosystem`) carried in the catalog envelope.
 * 16 — Preserve long multi-branch `engines.dsh` ranges (`MAX_DSH_ENGINE_LENGTH = 2000`, `||`-boundary bounded).
 * 17 — Preserve custom icons for ecosystem entries.
 * 18 — Never fall back on `plugin-too-old` or to historical subscription versions without an explicit `engines.dsh` constraint.
 * 19 — Promote verified subscription npm targets over repository GitHub targets during hydration.
 * 20 — Preserve canonical subscription package-to-repository ownership map (`packageOwners`) across editorial-only featured lists.
 */
export const CATALOG_FORMAT = 20

/** Earliest cached format still safe as cold-start fallback; raise to CATALOG_FORMAT on breaking row changes. */
export const MIN_COMPATIBLE_CATALOG_FORMAT = 12

/** The editorial list is capped. Published subscription packages are not. */
const FEATURED_LIMIT = 1000

/** A pick's reason is one sentence, not a second description. */
const REASON_LIMIT = 200

/** One published entry (schema 2/3 full keys or schema 4 compact keys), before the wire pass. */
interface RawEntry {
  icon?: unknown
  keywords?: unknown
  archived?: unknown
  disabled?: unknown
  packages?: unknown
  install_status?: unknown
  title_zh?: unknown
  title_en?: unknown
  description_en?: unknown
  full_name?: unknown
  description?: unknown
  stargazers_count?: unknown
  language?: unknown
  license?: unknown
  pushed_at?: unknown
  added_at?: unknown
  npm_weekly_downloads?: unknown
  npm_weekly_downloads_mirror?: unknown
  default_branch?: unknown
  category?: unknown
  category_zh?: unknown
  category_en?: unknown
  // Schema 4 compact keys
  n?: unknown
  d?: unknown
  s?: unknown
  c?: unknown
  p?: unknown
  a?: unknown
  l?: unknown
  lic?: unknown
  b?: unknown
  is?: unknown
  pkg?: unknown
  tz?: unknown
  te?: unknown
  de?: unknown
  ar?: unknown
  di?: unknown
  dw?: unknown
  dm?: unknown
}

/** The envelope's editorial section, before the wire pass. */
interface RawFeatured {
  title_zh?: unknown
  title_en?: unknown
  updated_at?: unknown
  entries?: unknown
}

/** One editorial pick. `packages` is present only for a pick the shortlist lacks. */
interface RawFeaturedEntry {
  full_name?: unknown
  description?: unknown
  reason?: unknown
  packages?: unknown
}

/** Where a parsed catalog survives a restart. */
export interface CatalogCache {
  read: () => { catalog: MarketCatalog | null; marketEtag: string; activeBase: string; requiresRebuild?: boolean }
  write: (next: { catalog: MarketCatalog; marketEtag: string; activeBase: string }) => void
  ready?: Promise<void>
}

/** Deployment-varying knobs the plugin config owns. */
export interface CatalogOptions {
  readonly base: string
  readonly marketSize: number
  readonly cache?: CatalogCache
  readonly disposeSignal?: AbortSignal
  readonly hedgeDelayMs?: number
  readonly bodyHedgeDelayMs?: number
  readonly dshVersion?: string
}

/**
 * Drop the redundant `subscription` payload when an editorial `featured` list
 * is already present.
 */
export function stripUnusedSubscription(catalog: MarketCatalog): MarketCatalog {
  if (catalog.featured === undefined || catalog.subscription === undefined) return catalog
  const { subscription: _unused, ...rest } = catalog
  return {
    ...rest,
    categories: catalog.categories.filter(entry => entry.key !== SUBSCRIPTION_CATEGORY),
  }
}

const ADDED_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/

function isValidCalendarDay(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1) return false
  const maxDay = month === 2
    ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28)
    : (month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31)
  return day <= maxDay
}

function addedDay(value: unknown): string {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  const match = ADDED_DAY_PATTERN.exec(trimmed)
  if (match === null) return ''
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return isValidCalendarDay(year, month, day) ? trimmed.slice(0, 10) : ''
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

function branchName(value: unknown): string {
  if (typeof value !== 'string') return 'main'
  const trimmed = clipCatalogText(value, 100)
  return trimmed !== '' && isSafeBranchName(trimmed) ? trimmed : 'main'
}

function deriveFeatured(value: unknown, declared: unknown, rows: ReadonlyMap<string, MarketPlugin>, copy = new Map<string, string>()): MarketFeatured | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined
  const raw = value as RawFeatured
  if (!Array.isArray(raw.entries)) return undefined
  const titleZh = clipCatalogText(raw.title_zh, 60) || '编辑精选'
  const titleEn = clipCatalogText(raw.title_en, 60) || "Editor's Picks"
  const entries: MarketFeaturedEntry[] = []
  const seen = new Set<string>()
  for (const candidate of raw.entries.slice(0, FEATURED_LIMIT) as unknown[]) {
    if (candidate === null || typeof candidate !== 'object') continue
    const pick = candidate as RawFeaturedEntry
    const fullName = repositorySlug(pick.full_name)
    if (fullName === null) continue
    const key = fullName.toLowerCase()
    if (seen.has(key)) continue
    const reason = clipCatalogText(pick.reason, REASON_LIMIT)
    const known = rows.get(key)
    if (known !== undefined) {
      seen.add(key)
      const description = copy.get(key) ?? ''
      entries.push({ item: description === '' ? known : { ...known, description }, reason })
      continue
    }
    const installInfo = pick.packages === undefined ? undefined : parseInstallInfo(pick.packages)
    if (installInfo === undefined) continue
    seen.add(key)
    const slash = fullName.indexOf('/')
    entries.push({
      item: {
        installInfo,
        fullName,
        owner: fullName.slice(0, slash),
        name: fullName.slice(slash + 1),
        url: `https://github.com/${fullName}`,
        description: clipCatalogText(pick.description, DESCRIPTION_LIMIT) || reason,
        stars: 0,
        language: '',
        license: '',
        pushedAt: '',
        defaultBranch: 'main',
        category: FEATURED_CATEGORY,
        categoryZh: titleZh,
        categoryEn: titleEn,
      },
      reason,
    })
  }
  if (entries.length === 0) return undefined
  return {
    titleZh, titleEn, updatedAt: clipCatalogText(raw.updated_at, 30), count: count(declared) || entries.length, entries,
    categories: categoriesOf(entries.map(entry => entry.item)),
  }
}

function readFeedEnvelopeMeta(body: unknown): { readonly feedVersion: string; readonly publishedAt: string } {
  const envelope = body !== null && typeof body === 'object'
    ? body as { feed_version?: unknown; published_at?: unknown }
    : {}
  return {
    feedVersion: clipCatalogText(envelope.feed_version, 40),
    publishedAt: clipCatalogText(envelope.published_at, 40),
  }
}

interface DerivedMarketResult {
  readonly catalog: MarketCatalog
  readonly protectedRepos: ReadonlySet<string>
  readonly schemaVersion: number
  readonly feedVersion: string
  readonly publishedAt: string
}

const ECOSYSTEM_CATEGORY_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/
const ECOSYSTEM_LIMIT = 200

function safeEcosystemHttpsUrl(value: unknown): string {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' && parsed.hostname !== '' && !parsed.username && !parsed.password
      ? parsed.toString()
      : ''
  } catch {
    return ''
  }
}

function deriveEcosystem(raw: unknown): MarketEcosystem | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const block = raw as {
    title_zh?: unknown
    title_en?: unknown
    updated_at?: unknown
    categories?: unknown
    entries?: unknown
  }
  if (!Array.isArray(block.categories) || !Array.isArray(block.entries)) return undefined
  const categoryIds = new Set<string>()
  const categories: MarketEcosystemCategory[] = []
  for (const rawCategory of block.categories) {
    if (rawCategory === null || typeof rawCategory !== 'object' || Array.isArray(rawCategory)) continue
    const cat = rawCategory as { id?: unknown; zh?: unknown; en?: unknown }
    const id = typeof cat.id === 'string' ? cat.id.trim() : ''
    const zh = clipCatalogText(cat.zh, TITLE_LIMIT)
    const en = clipCatalogText(cat.en, TITLE_LIMIT)
    if (!ECOSYSTEM_CATEGORY_ID_PATTERN.test(id) || categoryIds.has(id) || !zh || !en) continue
    categoryIds.add(id)
    categories.push({ id, zh, en })
  }
  if (categories.length === 0) return undefined
  const seen = new Set<string>()
  const entries: MarketEcosystemEntry[] = []
  for (const rawEntry of block.entries) {
    if (entries.length >= ECOSYSTEM_LIMIT) break
    if (rawEntry === null || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) continue
    const item = rawEntry as {
      full_name?: unknown
      name?: unknown
      category?: unknown
      role_zh?: unknown
      role_en?: unknown
      summary_zh?: unknown
      summary_en?: unknown
      stars?: unknown
      license?: unknown
      language?: unknown
      pushed_at?: unknown
      homepage?: unknown
      icon?: unknown
      platforms?: unknown
      archived?: unknown
      notice?: unknown
    }
    const slug = repositorySlug(item.full_name)
    if (slug === null) continue
    const key = slug.toLowerCase()
    if (seen.has(key)) continue
    const category = typeof item.category === 'string' ? item.category.trim() : ''
    if (!categoryIds.has(category)) continue
    const roleZh = clipCatalogText(item.role_zh, TITLE_LIMIT)
    const roleEn = clipCatalogText(item.role_en, TITLE_LIMIT)
    const summaryZh = clipCatalogText(item.summary_zh, DESCRIPTION_LIMIT)
    const summaryEn = clipCatalogText(item.summary_en, DESCRIPTION_LIMIT)
    if (!roleZh || !roleEn || !summaryZh || !summaryEn) continue
    seen.add(key)
    const [owner, repoName] = slug.split('/') as [string, string]
    const name = clipCatalogText(item.name, TITLE_LIMIT) || repoName
    const stars = count(item.stars)
    const license = clipCatalogText(item.license, 40)
    const language = clipCatalogText(item.language, 40)
    const pushedAt = addedDay(item.pushed_at)
    const homepage = safeEcosystemHttpsUrl(item.homepage)
    const icon = safeEcosystemHttpsUrl(item.icon)
    const platforms = Array.isArray(item.platforms)
      ? [...new Set(item.platforms.map(value => clipCatalogText(value, 24)).filter(Boolean))].slice(0, 8)
      : []
    let notice: MarketEcosystemNotice | undefined
    if (item.notice !== null && typeof item.notice === 'object' && !Array.isArray(item.notice)) {
      const rawNotice = item.notice as { level?: unknown; zh?: unknown; en?: unknown }
      const level = rawNotice.level === 'warning' || rawNotice.level === 'info' ? rawNotice.level : null
      const zh = clipCatalogText(rawNotice.zh, DESCRIPTION_LIMIT)
      const en = clipCatalogText(rawNotice.en, DESCRIPTION_LIMIT)
      if (level !== null && zh && en) notice = { level, zh, en }
    }
    entries.push({
      fullName: slug,
      owner,
      name,
      url: `https://github.com/${slug}`,
      category,
      roleZh,
      roleEn,
      summaryZh,
      summaryEn,
      stars,
      ...(license ? { license } : {}),
      ...(language ? { language } : {}),
      ...(pushedAt ? { pushedAt } : {}),
      ...(homepage ? { homepage } : {}),
      ...(icon ? { icon } : {}),
      ...(platforms.length > 0 ? { platforms } : {}),
      ...(item.archived === true ? { archived: true } : {}),
      ...(notice !== undefined ? { notice } : {}),
    })
  }
  if (entries.length === 0) return undefined
  return {
    titleZh: clipCatalogText(block.title_zh, TITLE_LIMIT) || 'DSH 生态项目',
    titleEn: clipCatalogText(block.title_en, TITLE_LIMIT) || 'DSH Ecosystem',
    updatedAt: clipCatalogText(block.updated_at, 40),
    categories,
    entries,
  }
}

function deriveMarketInternal(
  body: unknown,
  marketSize: number,
  dshVersion?: string,
  selectionMeta?: ParsedSelectionMeta,
): DerivedMarketResult {
  const envelope = body as {
    schema_version?: unknown; entries?: unknown; category_table?: unknown; source_fetched_at?: unknown; source_repo_count?: unknown; featured?: unknown; featured_count?: unknown
    subscription?: unknown; subscription_updated_at?: unknown; published_at?: unknown; feed_version?: unknown; ecosystem?: unknown
  }
  const schema = envelope.schema_version
  if (schema !== SCHEMA_VERSION && schema !== 3 && schema !== 4) {
    const version = schema === undefined ? 'absent' : String(schema)
    throw new Error(`unsupported market schema version ${version}; expected 2, 3, or 4`)
  }
  const isCompact = schema === 4
  const isCompleteCatalog = schema === 3 || schema === 4
  const categoryTable = isCompact ? readCategoryTable(envelope.category_table) : []
  const rows = Array.isArray(envelope.entries) ? envelope.entries as RawEntry[] : []
  if (rows.length === 0) throw new Error('the published market carried no entries')

  const items: MarketPlugin[] = []
  const knownNames = new Set<string>()
  for (const row of rows) {
    const rawFullName = isCompact ? (row.n ?? row.full_name) : row.full_name
    const fullName = repositorySlug(rawFullName)
    const fullNameKey = fullName?.toLowerCase()
    if (fullName === null || fullNameKey === undefined || knownNames.has(fullNameKey)) continue
    knownNames.add(fullNameKey)
    const catTuple = isCompact && typeof row.c === 'number' && Number.isInteger(row.c)
      ? categoryTable[row.c]
      : undefined
    const category = catTuple ? catTuple[0] : clipCatalogText(row.category, 60)
    if (category === '') continue
    const categoryZh = catTuple ? catTuple[1] : (clipCatalogText(row.category_zh, 60) || category)
    const categoryEn = catTuple ? catTuple[2] : (clipCatalogText(row.category_en, 60) || category)
    const slash = fullName.indexOf('/')
    const titleZh = clipCatalogText(isCompact ? (row.tz ?? row.title_zh) : row.title_zh, TITLE_LIMIT)
    const titleEn = clipCatalogText(isCompact ? (row.te ?? row.title_en) : row.title_en, TITLE_LIMIT)
    const descriptionEn = clipCatalogText(isCompact ? (row.de ?? row.description_en) : row.description_en, DESCRIPTION_LIMIT)
    const rawPackages = isCompact ? (row.pkg ?? row.packages) : row.packages
    const rawStatus = isCompact ? (row.is ?? row.install_status ?? 'none') : row.install_status
    const archived = isCompact ? (row.ar === 1 || row.ar === true || row.archived === true) : row.archived === true
    const disabled = isCompact ? (row.di === 1 || row.di === true || row.disabled === true) : row.disabled === true
    const addedAt = addedDay(isCompact ? (row.a ?? row.added_at) : row.added_at)
    const rawWeeklyDownloads = isCompact ? (row.dw ?? row.npm_weekly_downloads) : row.npm_weekly_downloads
    const weeklyDownloads = count(rawWeeklyDownloads)
    const rawMirrorDownloads = isCompact ? (row.dm ?? row.npm_weekly_downloads_mirror) : row.npm_weekly_downloads_mirror
    const hasV4Downloads = weeklyDownloads > 0
    const mirrorDownloads = hasV4Downloads ? Math.min(weeklyDownloads, count(rawMirrorDownloads)) : undefined
    items.push({
      ...(typeof row.icon === 'string' && isMarketIcon(row.icon) ? { icon: row.icon } : {}),
      ...(Array.isArray(row.keywords) ? { keywords: row.keywords.filter((word): word is string => typeof word === 'string').slice(0, 200).map(word => clipCatalogText(word, 100)) } : {}),
      ...(archived ? { archived: true } : {}),
      ...(disabled ? { disabled: true } : {}),
      ...(rawPackages === undefined ? {} : { installInfo: parseInstallInfo(rawPackages) }),
      ...(rawStatus === 'command' || rawStatus === 'manual' || rawStatus === 'none' ? { installStatus: rawStatus } : {}),
      ...(titleZh === '' ? {} : { titleZh }),
      ...(titleEn === '' ? {} : { titleEn }),
      ...(descriptionEn === '' ? {} : { descriptionEn }),
      ...(addedAt === '' ? {} : { addedAt }),
      ...(hasV4Downloads ? { npmWeeklyDownloads: weeklyDownloads, npmWeeklyDownloadsMirror: mirrorDownloads } : {}),
      fullName,
      owner: fullName.slice(0, slash),
      name: fullName.slice(slash + 1),
      url: `https://github.com/${fullName}`,
      description: clipCatalogText(isCompact ? (row.d ?? row.description) : row.description, DESCRIPTION_LIMIT),
      stars: count(isCompact ? (row.s ?? row.stargazers_count) : row.stargazers_count),
      language: clipCatalogText(isCompact ? (row.l ?? row.language) : row.language, 40),
      license: clipCatalogText(isCompact ? (row.lic ?? row.license) : row.license, 40),
      pushedAt: clipCatalogText(isCompact ? (row.p ?? row.pushed_at) : row.pushed_at, 30),
      defaultBranch: branchName(isCompact ? (row.b ?? row.default_branch) : row.default_branch),
      category,
      categoryZh,
      categoryEn,
    })
  }

  if (items.length === 0) throw new Error('the published market carried no valid entries')

  const cut = isCompleteCatalog ? items : items.slice(0, marketSize)
  const categories: MarketCategory[] = categoriesOf(cut)

  const byName = new Map<string, MarketPlugin>()
  for (const item of items) if (!byName.has(item.fullName.toLowerCase())) byName.set(item.fullName.toLowerCase(), item)
  let featured: MarketFeatured | undefined
  let subscription: MarketFeatured | undefined
  let packageOwners: Readonly<Record<string, string>> | undefined
  let protectedRepos: ReadonlySet<string> = new Set()
  if (isCompleteCatalog) {
    ;({ featured, subscription, packageOwners, protectedRepos } = resolveCompleteCatalogLists({
      rawSubscription: envelope.subscription,
      rawEditorial: envelope.featured,
      subscriptionUpdatedAt: clipCatalogText(envelope.subscription_updated_at, 40),
      items,
      byName,
      dshVersion,
      descriptionLimit: DESCRIPTION_LIMIT,
      deriveFeatured,
    }))
  } else {
    featured = deriveFeatured(envelope.featured, envelope.featured_count, byName)
  }
  if (featured !== undefined) {
    categories.unshift({ key: FEATURED_CATEGORY, zh: featured.titleZh, en: featured.titleEn, count: featured.count })
  }
  if (subscription !== undefined) {
    categories.unshift({ key: SUBSCRIPTION_CATEGORY, zh: subscription.titleZh, en: subscription.titleEn, count: subscription.count })
  }

  const ecosystem = deriveEcosystem(envelope.ecosystem)
  const { feedVersion, publishedAt } = readFeedEnvelopeMeta(body)
  let catalog: MarketCatalog = {
    items: cut,
    categories,
    ...(featured === undefined ? {} : { featured }),
    ...(subscription === undefined ? {} : { subscription }),
    ...(packageOwners === undefined ? {} : { packageOwners }),
    ...(ecosystem === undefined ? {} : { ecosystem }),
    fetchedAt: clipCatalogText(envelope.source_fetched_at, 40),
    ...(publishedAt === '' ? {} : { publishedAt }),
    ...(feedVersion === '' ? {} : { feedVersion }),
    refreshedAt: new Date().toISOString(),
    scanned: count(envelope.source_repo_count) || rows.length,
  }
  if (selectionMeta !== undefined) {
    catalog = hydrateCatalogWithSelectionMeta(catalog, selectionMeta, protectedRepos)
  }
  return {
    catalog,
    protectedRepos,
    schemaVersion: schema,
    feedVersion,
    publishedAt,
  }
}

/**
 * Parse the published market into the catalog the browser renders. The
 * publisher's file order is preserved. Only legacy schema-2 feeds are
 * truncated to marketSize; schema 3/4 carry the complete reviewed catalog.
 */
export function deriveMarket(
  body: unknown,
  marketSize: number,
  dshVersion?: string,
  selectionMeta?: ParsedSelectionMeta,
): MarketCatalog {
  return deriveMarketInternal(body, marketSize, dshVersion, selectionMeta).catalog
}

/** The catalog reader: memory first, then the network. */
export interface CatalogSource {
  read: (force: boolean, signal?: AbortSignal) => Promise<{ catalog: MarketCatalog | null; stale: boolean; error: string }>
  sync?: (
    request: { readonly force: boolean; readonly knownSnapshotId?: string },
    signal?: AbortSignal,
  ) => Promise<{ catalog: MarketCatalog | null; stale: boolean; error: string; notModified?: boolean; refreshedAt?: string }>
  warmup: () => void
}

interface SnapshotFingerprintContext {
  readonly dshVersion?: string
  readonly sidecarEtag?: string
  readonly sidecarHydrated?: boolean
  readonly requiresRebuild?: boolean
}

function computeCatalogSnapshotId(catalog: MarketCatalog, ctx: SnapshotFingerprintContext = {}): string {
  const first = catalog.items[0]?.fullName ?? ''
  const last = catalog.items[catalog.items.length - 1]?.fullName ?? ''
  const stamp = catalog.publishedAt || catalog.fetchedAt
  let keywordCount = 0
  for (const item of catalog.items) keywordCount += item.keywords?.length ?? 0
  const hash = createHash('sha256')
  hash.update([
    catalog.feedVersion ?? '',
    stamp,
    String(catalog.scanned),
    String(catalog.items.length),
    String(catalog.featured?.count ?? 0),
    String(Object.keys(catalog.packageOwners ?? {}).length),
    first,
    last,
    catalog.ecosystem?.updatedAt ?? '',
    String(keywordCount),
    ctx.dshVersion ?? '',
    ctx.sidecarHydrated ? '1' : '0',
    ctx.requiresRebuild ? '1' : '0',
    ctx.sidecarEtag ?? '',
  ].join('\0'))
  return hash.digest('hex').slice(0, 32)
}

function withSnapshotId(catalog: MarketCatalog, ctx: SnapshotFingerprintContext = {}, forceRecompute = false): MarketCatalog {
  if (!forceRecompute && catalog.snapshotId) return catalog
  return { ...catalog, snapshotId: computeCatalogSnapshotId(catalog, ctx) }
}

function freshnessStampOf(catalog: MarketCatalog): string {
  return catalog.publishedAt || catalog.fetchedAt
}

interface PackageManifest {
  readonly schema_version?: unknown
  readonly version?: unknown
  readonly dist?: { readonly tarball?: unknown; readonly integrity?: unknown }
}

function npmmirrorVersionTag(manifest: PackageManifest): string {
  const version = typeof manifest.version === 'string' ? manifest.version : ''
  const integrity = typeof manifest.dist?.integrity === 'string' ? manifest.dist.integrity : ''
  if (integrity !== '') return `${NPMMIRROR_ETAG_PREFIX}${version}:${integrity}`
  return version !== '' ? `${NPMMIRROR_ETAG_PREFIX}${version}` : ''
}

interface SidecarPayload {
  readonly meta: ParsedSelectionMeta
  readonly etag: string
  readonly activeBase: string
}

type AttemptOutcome =
  | { readonly kind: 'not-modified'; readonly activeBase: string }
  | {
    readonly kind: 'fresh'
    readonly catalog: MarketCatalog
    readonly marketEtag: string
    readonly activeBase: string
    readonly needsSidecar: boolean
    readonly pinSidecarVersion?: boolean
    readonly feedVersion: string
    readonly publishedAt: string
    readonly protectedRepos: ReadonlySet<string>
    readonly sidecar?: SidecarPayload
  }

type SidecarFetchResult =
  | { readonly kind: 'loaded'; readonly payload: SidecarPayload }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'unavailable' }

class SidecarHttpError extends Error {
  readonly status: number
  constructor(status: number) {
    super(`sidecar HTTP ${String(status)}`)
    this.status = status
  }
}

/**
 * Build the catalog reader.
 * @param options - the base URL, the market size, and the durable seat.
 * @returns the reader.
 */
export function createCatalogSource(options: CatalogOptions): CatalogSource {
  const primary = normalizeBuiltInCatalogBase(options.base)
  const migratedPrimary = primary !== options.base.trim()
  const chain = primary === DEFAULT_CATALOG_BASE
    ? [primary, CN_MIRROR_CATALOG_BASE, MIRROR_CATALOG_BASE]
    : [primary]
  const hedgeDelayMs = options.hedgeDelayMs !== undefined && Number.isFinite(options.hedgeDelayMs) && options.hedgeDelayMs >= 0
    ? options.hedgeDelayMs
    : DEFAULT_HEDGE_DELAY_MS
  const bodyHedgeDelayMs = options.bodyHedgeDelayMs !== undefined && Number.isFinite(options.bodyHedgeDelayMs) && options.bodyHedgeDelayMs >= 0
    ? options.bodyHedgeDelayMs
    : Math.max(hedgeDelayMs * 4, DEFAULT_BODY_HEDGE_DELAY_MS)

  type CatalogSnapshotSlot =
    | { readonly status: 'empty' }
    | { readonly status: 'loaded'; readonly catalog: MarketCatalog; readonly marketEtag: string; readonly activeBase: string; readonly requiresRebuild?: boolean }

  type SidecarSnapshotSlot =
    | { readonly status: 'empty' }
    | { readonly status: 'loaded'; readonly meta: ParsedSelectionMeta; readonly etag: string; readonly activeBase: string }

  type RefreshFlightState =
    | { readonly status: 'idle'; readonly lastFailureAt: number }
    | { readonly status: 'refreshing'; readonly promise: Promise<{ catalog: MarketCatalog | null; stale: boolean; error: string }> }

  // The durable seat is NOT seeded at construction time. The plugin body
  // hands the source a cache port whose backing domain opens asynchronously
  // after this constructor returns, so reading it here would always see the
  // initial (empty) state and a restart would pay a full download instead of
  // a 304. The seed is instead pulled lazily, on the first read — by then
  // the domain is open, and the port answers from the state the effect
  // adopted. Reading it again whenever the closure is still empty also
  // covers a read that raced the domain open.
  let snapshot: CatalogSnapshotSlot = { status: 'empty' }
  let sidecarSnapshot: SidecarSnapshotSlot = { status: 'empty' }
  const seedFromCache = (): void => {
    if (snapshot.status === 'loaded') return
    const cached = options.cache?.read()
    if (cached === undefined || cached.catalog === null || cached.catalog.items.length === 0) return
    const migratedBase = cached.activeBase ? normalizeBuiltInCatalogBase(cached.activeBase) : ''
    if (migratedBase && !chain.includes(migratedBase)) return
    const keepEtag = !cached.requiresRebuild
      && migratedBase === cached.activeBase
      && !(migratedPrimary && cached.activeBase === '')
    snapshot = {
      status: 'loaded',
      catalog: stripUnusedSubscription(cached.catalog),
      marketEtag: keepEtag ? cached.marketEtag : '',
      activeBase: migratedBase,
      requiresRebuild: cached.requiresRebuild,
    }
  }
  let flight: RefreshFlightState = { status: 'idle', lastFailureAt: 0 }

  const raceWithSignal = async <T>(pending: Promise<T>, signal?: AbortSignal): Promise<T> => {
    if (signal === undefined) return await pending
    if (signal.aborted) throw signal.reason ?? new Error('This operation was aborted')
    let abort: (() => void) | undefined
    const aborted = new Promise<never>((_, reject) => {
      abort = (): void => { reject(signal.reason ?? new Error('This operation was aborted')) }
      signal.addEventListener('abort', abort, { once: true })
    })
    try {
      return await Promise.race([pending, aborted])
    } finally {
      if (abort !== undefined) signal.removeEventListener('abort', abort)
    }
  }

  const waitForCache = async (signal?: AbortSignal): Promise<void> => {
    if (snapshot.status === 'loaded' || options.cache?.ready === undefined) return
    await raceWithSignal(options.cache.ready.catch(() => undefined), signal)
  }

  const fresh = (): boolean => {
    if (snapshot.status !== 'loaded' || snapshot.requiresRebuild) return false
    const at = Date.parse(snapshot.catalog.refreshedAt)
    return Number.isFinite(at) && Date.now() - at < REFRESH_INTERVAL_MS
  }

  const attempt = async (
    base: string,
    abortSignal?: AbortSignal,
    onHeaders?: () => void,
  ): Promise<AttemptOutcome> => {
    // The stored ETag certifies one server's content; a conditional request
    // only goes to the base that issued it. An unknown serving base (legacy
    // record) can only have been the primary.
    const current = snapshot.status === 'loaded' ? snapshot : null
    const conditional = current !== null && current.marketEtag !== ''
      && (current.activeBase === '' ? base === primary : current.activeBase === base)
    const wireEtag = conditional && !current.marketEtag.startsWith(NPMMIRROR_ETAG_PREFIX) ? current.marketEtag : ''
    // npmmirror's /latest answer sits behind a CDN edge cache that keeps
    // serving the previous version for one TTL after the origin syncs —
    // observed still stale 5 minutes after the sync task completed on
    // 2026-11-25. The manifest is a few kilobytes (the heavy tarball rides an
    // immutable per-version URL and is unaffected), so bypass the edge with
    // cnpmcore's own cache-bypass directive, the same one its sync worker uses.
    const probeUrl = base === CN_MIRROR_CATALOG_BASE ? `${base}?cache=0` : base
    let response = await fetchFollowing(probeUrl, wireEtag, abortSignal)
    if (response.status === 304) {
      if (current === null || current.requiresRebuild) throw new Error('catalog HTTP 304')
      onHeaders?.()
      return { kind: 'not-modified', activeBase: current.activeBase }
    }
    let effectiveUrl = base
    let fellBackToV4 = false
    if (response.status === 404) {
      const v4Fallback = v4FallbackUrlOf(base)
      if (v4Fallback !== null) {
        void response.body?.cancel().catch(() => undefined)
        response = await fetchFollowing(v4Fallback, '', abortSignal)
        effectiveUrl = v4Fallback
        fellBackToV4 = true
      }
    }
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined)
      throw new Error(`catalog HTTP ${String(response.status)}`)
    }
    if (
      !fellBackToV4
      && typeof response.url === 'string'
      && response.url !== ''
      && response.url.includes('/data/catalog-v5/manifest.json')
    ) {
      effectiveUrl = response.url
    }
    if (base !== CN_MIRROR_CATALOG_BASE) onHeaders?.()
    const body = await readJson(response, MAX_CATALOG_BYTES, abortSignal)
    const manifest = body !== null && typeof body === 'object' ? body as PackageManifest : null
    if (manifest !== null && manifest.schema_version === undefined && typeof manifest.dist?.tarball === 'string') {
      const versionTag = npmmirrorVersionTag(manifest)
      if (conditional && versionTag !== '' && current.marketEtag === versionTag) {
        onHeaders?.()
        return { kind: 'not-modified', activeBase: base }
      }
      const tarballUrl = manifest.dist.tarball
      if (!isAllowedTarballUrl(base, tarballUrl)) {
        throw new Error('catalog tarball URL is not on an allowed registry host')
      }
      const tarResponse = await fetchFollowing(tarballUrl, '', abortSignal, 'identity', {
        validateUrl: next => isAllowedTarballUrl(base, next.href),
      })
      if (!tarResponse.ok) {
        void tarResponse.body?.cancel().catch(() => undefined)
        throw new Error(`catalog tarball HTTP ${String(tarResponse.status)}`)
      }
      onHeaders?.()
      // Tri-state cache: undefined = unparsed, false = malformed manifest, string[] = required v5 paths.
      let cachedV5Paths: readonly string[] | false | undefined
      const parseTarV5Paths = (primaryBytes: Buffer): readonly string[] | false => {
        if (cachedV5Paths !== undefined) return cachedV5Paths
        try {
          const parsedManifest = JSON.parse(primaryBytes.toString('utf8')) as unknown
          if (!isV5Manifest(parsedManifest)) {
            cachedV5Paths = false
            return false
          }
          const descriptors = validateV5ChunkDescriptors(parsedManifest)
          cachedV5Paths = [
            `package/${parsedManifest.subscription_path}`,
            ...descriptors.map(meta => `package/${meta.path}`),
          ]
          return cachedV5Paths
        } catch {
          cachedV5Paths = false
          return false
        }
      }
      const hasAllV5Dependencies = (primaryBytes: Buffer, optional: ReadonlyMap<string, Buffer>): boolean => {
        const required = parseTarV5Paths(primaryBytes)
        return required !== false && required.every(path => optional.has(path))
      }
      const sawAnyV5Chunk = (optional: ReadonlyMap<string, Buffer>): boolean => {
        for (const path of optional.keys()) {
          if (path.startsWith(TARBALL_V5_CHUNKS_PREFIX)) return true
        }
        return false
      }
      const extracted = await extractFilesFromTgzResponse(
        tarResponse,
        TARBALL_PRIMARY_CATALOG_PATHS,
        [TARBALL_V5_SUBSCRIPTION_PATH, TARBALL_SELECTION_META_PATH],
        MAX_TARBALL_SCAN_BYTES,
        abortSignal,
        {
          optionalPrefixes: [TARBALL_V5_CHUNKS_PREFIX],
          maxOptionalFiles: 256,
          maxOptionalBytes: MAX_CATALOG_BYTES,
          onPrimaryCaptured: (primaryPath, primaryBytes, addOptionalPath) => {
            if (primaryPath !== 'package/data/catalog-v5/manifest.json') return
            const required = parseTarV5Paths(primaryBytes)
            if (required !== false) {
              for (const reqPath of required) addOptionalPath(reqPath)
            }
          },
          isPrimaryReady: (primaryPath, primaryBytes, optional) => {
            if (primaryPath === 'package/data/catalog-v5/manifest.json') {
              return hasAllV5Dependencies(primaryBytes, optional)
            }
            return primaryPath === 'package/data/market-catalog-v4.json'
          },
          isComplete: (primaryPath, primaryBytes, optional) => {
            if (!optional.has(TARBALL_SELECTION_META_PATH)) return false
            if (primaryPath === 'package/data/catalog-v5/manifest.json') {
              return hasAllV5Dependencies(primaryBytes, optional)
            }
            // Only early-stop on v4 when this tarball contains no v5 chunks.
            return primaryPath === 'package/data/market-catalog-v4.json' && !sawAnyV5Chunk(optional)
          },
        },
      )
      const assembleTarPrimary = (bytes: Buffer): unknown => {
        const rawPrimary = JSON.parse(bytes.toString('utf8')) as unknown
        if (!isV5Manifest(rawPrimary)) return rawPrimary
        const descriptors = validateV5ChunkDescriptors(rawPrimary)
        const subBytes = extracted.optional.get(`package/${rawPrimary.subscription_path}`)
        if (subBytes === undefined) {
          throw new Error(`catalog tarball missing ${rawPrimary.subscription_path}`)
        }
        verifyV5BytesSha256(subBytes, rawPrimary.subscription_sha256, rawPrimary.subscription_path)
        const subscription = JSON.parse(subBytes.toString('utf8')) as unknown
        const chunksByPath = new Map<string, unknown>()
        for (const meta of descriptors) {
          const chunkBytes = extracted.optional.get(`package/${meta.path}`)
          if (chunkBytes === undefined) {
            throw new Error(`catalog tarball missing ${meta.path}`)
          }
          verifyV5BytesSha256(chunkBytes, meta.sha256, meta.path)
          chunksByPath.set(meta.path, JSON.parse(chunkBytes.toString('utf8')) as unknown)
        }
        return assembleV5AsV4Envelope(rawPrimary, chunksByPath, subscription)
      }
      let parsed: unknown
      try {
        parsed = assembleTarPrimary(extracted.primary)
      } catch (primaryError) {
        if (extracted.fallback !== undefined && extracted.fallback.path === 'package/data/market-catalog-v4.json') {
          parsed = JSON.parse(extracted.fallback.bytes.toString('utf8')) as unknown
        } else {
          throw primaryError
        }
      }
      const envelopeMeta = readFeedEnvelopeMeta(parsed)
      let parsedSidecar: ParsedSelectionMeta | undefined
      const sidecarBytes = extracted.optional.get(TARBALL_SELECTION_META_PATH)
      if (sidecarBytes !== undefined) {
        try {
          const candidate = parseSelectionMeta(JSON.parse(sidecarBytes.toString('utf8')) as unknown)
          if (candidate !== undefined && !isSidecarVersionSkewed(envelopeMeta, candidate)) {
            parsedSidecar = candidate
          }
        } catch {
          // Malformed or incompatible sidecar inside a tarball must never fail catalog loading.
        }
      }
      const derived = deriveMarketInternal(parsed, options.marketSize, options.dshVersion, parsedSidecar)
      // If optional sidecar scanning was interrupted mid-tarball (e.g. stream blip or
      // byte limit), omit marketEtag so subsequent /latest checks can self-heal.
      const effectiveTag = extracted.optionalInterrupted && parsedSidecar === undefined ? '' : versionTag
      return {
        kind: 'fresh',
        catalog: derived.catalog,
        marketEtag: effectiveTag,
        activeBase: base,
        needsSidecar: false,
        feedVersion: derived.feedVersion,
        publishedAt: derived.publishedAt,
        protectedRepos: derived.protectedRepos,
        ...(parsedSidecar !== undefined ? { sidecar: { meta: parsedSidecar, etag: versionTag, activeBase: base } } : {}),
      }
    }
    let resolvedBody: unknown = body
    let isShardedV5 = false
    if (isV5Manifest(body)) {
      resolvedBody = await fetchV5Bundle(effectiveUrl, body, abortSignal)
      isShardedV5 = true
    }
    const derived = deriveMarketInternal(resolvedBody, options.marketSize, options.dshVersion)
    return {
      kind: 'fresh',
      catalog: derived.catalog,
      // Do not store a v4 fallback ETag under the v5 base URL so the next refresh upgrades cleanly.
      marketEtag: fellBackToV4 ? '' : (response.headers.get('etag') ?? ''),
      activeBase: base,
      needsSidecar: derived.schemaVersion === 4 && selectionMetaUrlOf(effectiveUrl) !== null,
      pinSidecarVersion: isShardedV5,
      feedVersion: derived.feedVersion,
      publishedAt: derived.publishedAt,
      protectedRepos: derived.protectedRepos,
    }
  }

  const currentFingerprintContext = (): SnapshotFingerprintContext => ({
    dshVersion: options.dshVersion,
    sidecarEtag: sidecarSnapshot.status === 'loaded' ? sidecarSnapshot.etag : '',
    sidecarHydrated: sidecarSnapshot.status === 'loaded',
    requiresRebuild: snapshot.status === 'loaded' && snapshot.requiresRebuild === true,
  })

  const commitOutcome = (outcome: AttemptOutcome): MarketCatalog => {
    if (outcome.kind === 'not-modified') {
      if (snapshot.status !== 'loaded') throw new Error('catalog HTTP 304')
      const nextCatalog = withSnapshotId(
        { ...snapshot.catalog, refreshedAt: new Date().toISOString() },
        currentFingerprintContext(),
      )
      snapshot = {
        status: 'loaded',
        catalog: nextCatalog,
        marketEtag: snapshot.marketEtag,
        activeBase: outcome.activeBase,
      }
      options.cache?.write({ catalog: snapshot.catalog, marketEtag: snapshot.marketEtag, activeBase: snapshot.activeBase })
      return snapshot.catalog
    }
    if (outcome.sidecar !== undefined) {
      sidecarSnapshot = {
        status: 'loaded',
        meta: outcome.sidecar.meta,
        etag: outcome.sidecar.etag,
        activeBase: outcome.sidecar.activeBase,
      }
    }
    const stampedCatalog = withSnapshotId(outcome.catalog, {
      dshVersion: options.dshVersion,
      sidecarEtag: outcome.sidecar?.etag ?? '',
      sidecarHydrated: outcome.sidecar !== undefined,
      requiresRebuild: false,
    }, true)
    snapshot = {
      status: 'loaded',
      catalog: stampedCatalog,
      marketEtag: outcome.marketEtag,
      activeBase: outcome.activeBase,
    }
    options.cache?.write({ catalog: snapshot.catalog, marketEtag: snapshot.marketEtag, activeBase: snapshot.activeBase })
    return snapshot.catalog
  }

  const orderedBases = (): string[] => {
    const base = snapshot.status === 'loaded' ? snapshot.activeBase : ''
    return base === '' || !chain.includes(base)
      ? chain
      : [base, ...chain.filter(candidate => candidate !== base)]
  }

  const attemptSidecar = async (
    sidecarUrl: string,
    catalogEnvelope: { readonly feedVersion: string; readonly publishedAt: string },
    abortSignal?: AbortSignal,
    onHeaders?: () => void,
  ): Promise<SidecarPayload> => {
    const current = sidecarSnapshot.status === 'loaded' ? sidecarSnapshot : null
    const wireEtag = current !== null && current.etag !== '' && current.activeBase === sidecarUrl
      ? current.etag
      : ''
    const response = await fetchFollowing(sidecarUrl, wireEtag, abortSignal)
    if (response.status === 304) {
      if (current === null) throw new Error('sidecar HTTP 304')
      if (isSidecarVersionSkewed(catalogEnvelope, current.meta)) throw new Error('sidecar version skewed')
      onHeaders?.()
      return { meta: current.meta, etag: current.etag, activeBase: current.activeBase }
    }
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined)
      throw new SidecarHttpError(response.status)
    }
    onHeaders?.()
    const body = await readJson(response, MAX_CATALOG_BYTES, abortSignal)
    const meta = parseSelectionMeta(body)
    if (meta === undefined) throw new Error('sidecar payload is empty or invalid')
    if (isSidecarVersionSkewed(catalogEnvelope, meta)) throw new Error('sidecar version skewed')
    return { meta, etag: response.headers.get('etag') ?? '', activeBase: sidecarUrl }
  }

  const fetchSelectionMeta = async (
    preferredCatalogBase: string,
    catalogEnvelope: { readonly feedVersion: string; readonly publishedAt: string },
    pinVersion = false,
  ): Promise<SidecarFetchResult> => {
    // Direct JSON sidecar race only targets lightweight JSON mirrors (never
    // falling back to downloading a 30+ MiB npmmirror tarball just for optional metadata).
    const sidecarTargets: string[] = []
    const versionPin = pinVersion ? catalogEnvelope.feedVersion : undefined
    const pushTarget = (url: string | null): void => {
      if (url !== null && !sidecarTargets.includes(url)) sidecarTargets.push(url)
    }
    pushTarget(selectionMetaUrlOf(preferredCatalogBase, versionPin))
    for (const candidate of chain) {
      pushTarget(selectionMetaUrlOf(candidate, versionPin))
    }
    if (sidecarTargets.length === 0) return { kind: 'not-found' }

    const isPinnedFetch = pinVersion && isValidFeedVersion(catalogEnvelope.feedVersion)
    const baselineStamp = sidecarSnapshot.status === 'loaded' ? sidecarFreshnessStampOf(sidecarSnapshot.meta) : ''
    const baselineActiveBase = sidecarSnapshot.status === 'loaded' ? sidecarSnapshot.activeBase : ''
    const failureKinds = new Map<string, '404' | 'other'>()

    try {
      const payload = await runMirrorRace<SidecarPayload>({
        targets: sidecarTargets,
        hedgeDelayMs,
        bodyHedgeDelayMs,
        disposeSignal: options.disposeSignal,
        attempt: async (target, abortSignal, onHeaders) => {
          try {
            return await attemptSidecar(target, catalogEnvelope, abortSignal, onHeaders)
          } catch (error) {
            failureKinds.set(target, error instanceof SidecarHttpError && error.status === 404 ? '404' : 'other')
            throw error
          }
        },
        evaluate: (candidate) => {
          if (isPinnedFetch) {
            if (
              candidate.meta.feedVersion !== ''
              && candidate.meta.feedVersion !== catalogEnvelope.feedVersion
            ) {
              failureKinds.set(candidate.activeBase, 'other')
              return { accept: false }
            }
            return { accept: true, value: candidate }
          }
          if (
            baselineStamp !== ''
            && baselineActiveBase !== ''
            && candidate.activeBase !== baselineActiveBase
            && isStaleMirrorSnapshot(sidecarFreshnessStampOf(candidate.meta), baselineStamp)
          ) {
            failureKinds.set(candidate.activeBase, 'other')
            return { accept: false }
          }
          return { accept: true, value: candidate }
        },
        onExhausted: (sawOlderSnapshot) => {
          if (
            sawOlderSnapshot
            && sidecarSnapshot.status === 'loaded'
            && !isSidecarVersionSkewed(catalogEnvelope, sidecarSnapshot.meta)
          ) {
            return {
              meta: sidecarSnapshot.meta,
              etag: sidecarSnapshot.etag,
              activeBase: sidecarSnapshot.activeBase,
            }
          }
          throw new Error('sidecar unavailable')
        },
      })
      return { kind: 'loaded', payload }
    } catch {
      const all404 = sidecarTargets.every(target => failureKinds.get(target) === '404')
      return all404 ? { kind: 'not-found' } : { kind: 'unavailable' }
    }
  }

  const refresh = async (): Promise<MarketCatalog> => {
    const bases = orderedBases()
    const baselineStamp = snapshot.status === 'loaded' ? freshnessStampOf(snapshot.catalog) : ''
    const baselineActiveBase = snapshot.status === 'loaded' ? snapshot.activeBase : ''
    const baselineEffectiveBase = baselineActiveBase === '' ? primary : baselineActiveBase
    const outcome = await runMirrorRace<AttemptOutcome>({
      targets: bases,
      hedgeDelayMs,
      bodyHedgeDelayMs,
      disposeSignal: options.disposeSignal,
      attempt,
      evaluate: (candidate) => {
        // Only guard against lagging `@latest` caches when switching across
        // different mirrors within the drift window. Same-source responses
        // (or jumps beyond the window) are always accepted so upstream
        // rollbacks or prior future timestamps can never lock the cache.
        if (
          candidate.kind === 'fresh'
          && baselineStamp !== ''
          && candidate.activeBase !== baselineEffectiveBase
          && isStaleMirrorSnapshot(freshnessStampOf(candidate.catalog), baselineStamp)
        ) {
          return { accept: false }
        }
        return { accept: true, value: candidate }
      },
      onExhausted: (sawOlderSnapshot, failures) => {
        if (sawOlderSnapshot && snapshot.status === 'loaded' && !snapshot.requiresRebuild) {
          // Every reachable mirror served an older `@latest` snapshot than our
          // current cache; preserve the newer local catalog and refresh its timestamp.
          return { kind: 'not-modified', activeBase: baselineActiveBase }
        }
        const summary = failures.filter((entry): entry is string => entry !== undefined).join('; ')
        if (summary === '' && sawOlderSnapshot) {
          throw new Error('reachable catalog mirrors only served older snapshots while local cache rebuild is required')
        }
        throw new Error(summary || 'all catalog mirrors failed')
      },
    })
    if (options.disposeSignal?.aborted) {
      throw options.disposeSignal.reason ?? new Error('This operation was aborted')
    }
    if (outcome.kind === 'fresh' && outcome.needsSidecar) {
      const sidecarResult = await fetchSelectionMeta(
        outcome.activeBase,
        {
          feedVersion: outcome.feedVersion,
          publishedAt: outcome.publishedAt,
        },
        outcome.pinSidecarVersion === true,
      )
      if (options.disposeSignal?.aborted) {
        throw options.disposeSignal.reason ?? new Error('This operation was aborted')
      }
      if (sidecarResult.kind === 'loaded') {
        return commitOutcome({
          ...outcome,
          catalog: hydrateCatalogWithSelectionMeta(outcome.catalog, sidecarResult.payload.meta, outcome.protectedRepos),
          sidecar: sidecarResult.payload,
        })
      }
      if (sidecarResult.kind === 'unavailable') {
        // Transient sidecar failure/skew: reuse compatible in-memory sidecar if
        // available so keywords aren't wiped out, while omitting marketEtag so
        // future refreshes can self-heal instead of sticking on 304.
        const fallbackMeta = sidecarSnapshot.status === 'loaded'
          && !isSidecarVersionSkewed({ feedVersion: outcome.feedVersion, publishedAt: outcome.publishedAt }, sidecarSnapshot.meta)
          ? sidecarSnapshot.meta
          : undefined
        return commitOutcome({
          ...outcome,
          ...(fallbackMeta === undefined
            ? {}
            : { catalog: hydrateCatalogWithSelectionMeta(outcome.catalog, fallbackMeta, outcome.protectedRepos) }),
          marketEtag: '',
        })
      }
    }
    return commitOutcome(outcome)
  }

  const startRefresh = (): Promise<{ catalog: MarketCatalog | null; stale: boolean; error: string }> => {
    if (flight.status === 'refreshing') return flight.promise
    const promise = (async () => {
      try {
        const next = await refresh()
        flight = { status: 'idle', lastFailureAt: 0 }
        return { catalog: next, stale: false, error: '' }
      } catch (error) {
        flight = { status: 'idle', lastFailureAt: Date.now() }
        // A catalog already in memory still answers the question; the
        // browser is told the answer is old rather than shown a blank tab.
        const message = errorText(error)
        if (snapshot.status === 'loaded') return { catalog: snapshot.catalog, stale: true, error: message }
        return { catalog: null, stale: false, error: message }
      }
    })()
    flight = { status: 'refreshing', promise }
    return promise
  }

  const maybeRevalidateInBackground = (): void => {
    if (flight.status !== 'idle' || options.disposeSignal?.aborted) return
    if (Date.now() - flight.lastFailureAt < BACKGROUND_RETRY_MS) return
    void startRefresh()
  }

  const readCatalog = async (force: boolean, signal?: AbortSignal) => {
    // A caller that arrives already aborted must not start the network
    // read its answer would have needed.
    if (signal?.aborted) throw signal.reason ?? new Error('This operation was aborted')
    if (snapshot.status === 'empty' && options.cache?.ready !== undefined) await waitForCache(signal)
    seedFromCache()
    if (signal?.aborted) throw signal.reason ?? new Error('This operation was aborted')
    if (!force && snapshot.status === 'loaded') {
      if (!fresh()) maybeRevalidateInBackground()
      return { catalog: snapshot.catalog, stale: snapshot.requiresRebuild === true, error: '' }
    }
    return await raceWithSignal(startRefresh(), signal)
  }

  return {
    read: readCatalog,
    sync: async (request, signal) => {
      const result = await readCatalog(request.force, signal)
      if (result.catalog === null) return result
      const ctx = currentFingerprintContext()
      const stamped = withSnapshotId(result.catalog, ctx, ctx.requiresRebuild === true)
      if (request.knownSnapshotId && stamped.snapshotId === request.knownSnapshotId) {
        return {
          catalog: null,
          notModified: true,
          refreshedAt: stamped.refreshedAt,
          stale: result.stale,
          error: result.error,
        }
      }
      return stamped === result.catalog ? result : { ...result, catalog: stamped }
    },
    warmup: () => {
      if (options.disposeSignal?.aborted) return
      const run = (): void => {
        if (options.disposeSignal?.aborted) return
        seedFromCache()
        if (!fresh()) maybeRevalidateInBackground()
      }
      if (snapshot.status === 'empty' && options.cache?.ready !== undefined) {
        void options.cache.ready.then(run, run)
        return
      }
      run()
    },
  }
}
