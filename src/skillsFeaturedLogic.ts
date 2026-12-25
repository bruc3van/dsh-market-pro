/**
 * Pure types and matching/formatting helpers for curated Agent Skills,
 * decoupled from the 500-item static dataset so the browser bundle stays lean.
 */

export type FeaturedSkillCategory =
  | 'agents-workflows'
  | 'developer-tools'
  | 'ui-experience'
  | 'web-browser'
  | 'knowledge-research'
  | 'integrations-sharing'
  | 'media-vision'

export const FEATURED_SKILL_CATEGORIES: readonly FeaturedSkillCategory[] = [
  'agents-workflows',
  'developer-tools',
  'ui-experience',
  'web-browser',
  'knowledge-research',
  'integrations-sharing',
  'media-vision',
]

const LEGACY_SKILL_CATEGORY_ALIASES: Readonly<Record<string, FeaturedSkillCategory>> = {
  workflow: 'agents-workflows',
  ai: 'agents-workflows',
  data: 'developer-tools',
  cloud: 'developer-tools',
  frontend: 'ui-experience',
  browser: 'web-browser',
  docs: 'knowledge-research',
  media: 'media-vision',
}

export function normalizeFeaturedSkillCategory(raw: string): FeaturedSkillCategory | undefined {
  const key = raw.trim().toLowerCase()
  if ((FEATURED_SKILL_CATEGORIES as readonly string[]).includes(key)) {
    return key as FeaturedSkillCategory
  }
  return LEGACY_SKILL_CATEGORY_ALIASES[key]
}

export interface FeaturedSkill {
  readonly id: string
  readonly skillId: string
  readonly name: string
  readonly source: string
  readonly commit: string
  readonly path: string
  readonly official: boolean
  readonly category: FeaturedSkillCategory
  readonly installs: number
  readonly descriptionZh: string
  readonly descriptionEn: string
  readonly keywords?: readonly string[]
}

export type FeaturedSkillOriginFilter = 'all' | 'official'

export function featuredSkillGithubUrl(item: Pick<FeaturedSkill, 'source' | 'path'>): string {
  if (item.path === '') return `https://github.com/${item.source}`
  const encodedPath = item.path.split('/').map(segment => encodeURIComponent(segment)).join('/')
  return `https://github.com/${item.source}/tree/HEAD/${encodedPath}`
}

export function featuredSkillIconUrlFromMap(
  item: Pick<FeaturedSkill, 'source'>,
  ownerAvatarIds: Readonly<Record<string, string>>,
): string | undefined {
  const owner = item.source.split('/')[0]?.toLowerCase() ?? ''
  const id = ownerAvatarIds[owner]
  return id !== undefined ? `https://avatars.githubusercontent.com/u/${id}?s=96&v=4` : undefined
}

export function featuredSkillSkillsShUrl(item: Pick<FeaturedSkill, 'source' | 'skillId'>): string {
  return `https://skills.sh/${item.source}/${encodeURIComponent(item.skillId)}`
}

export function featuredSkillInstallCommand(item: Pick<FeaturedSkill, 'source' | 'skillId'>): string {
  return `npx skills add ${item.source} --skill ${item.skillId}`
}

export function formatSkillInstalls(installs: number): string {
  if (!Number.isFinite(installs) || installs <= 0) return ''
  if (installs >= 1_000_000) return `${(installs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (installs >= 1_000) return `${installs >= 100_000 ? Math.round(installs / 1_000) : (installs / 1_000).toFixed(1).replace(/\.0$/, '')}K`
  return String(Math.floor(installs))
}

export function matchesFeaturedSkillOrigin(item: FeaturedSkill, filter: FeaturedSkillOriginFilter): boolean {
  return filter === 'all' || item.official
}

const featuredSkillSearchCache = new WeakMap<FeaturedSkill, string>()

function featuredSkillHaystack(item: FeaturedSkill): string {
  let cached = featuredSkillSearchCache.get(item)
  if (cached === undefined) {
    cached = [
      item.name,
      item.skillId,
      item.source,
      item.path,
      item.category,
      item.descriptionZh,
      item.descriptionEn,
      ...(item.keywords ?? []),
    ].join(' ').toLocaleLowerCase()
    featuredSkillSearchCache.set(item, cached)
  }
  return cached
}

export function matchesFeaturedSkill(
  item: FeaturedSkill,
  rawQuery: string,
  category: FeaturedSkillCategory | 'all',
  originFilter: FeaturedSkillOriginFilter = 'all',
): boolean {
  if (category !== 'all' && item.category !== category) return false
  if (!matchesFeaturedSkillOrigin(item, originFilter)) return false
  const query = rawQuery.trim().toLocaleLowerCase()
  if (query === '') return true
  const haystack = featuredSkillHaystack(item)
  const terms = query.split(/\s+/).filter(Boolean)
  return terms.every(term => haystack.includes(term))
}

export interface InstalledSkillLike {
  readonly name: string
  readonly source?: string
  readonly sourceDirectory?: string
  readonly provider?: string
  readonly featuredId?: string
}

export function findInstalledFeaturedSkill<T extends InstalledSkillLike>(
  item: Pick<FeaturedSkill, 'id'>,
  installed: readonly T[],
): T | null {
  const idNeedle = item.id.trim().toLowerCase()
  if (idNeedle === '') return null
  for (const skill of installed) {
    const current = skill.featuredId?.trim().toLowerCase() ?? ''
    if (current === idNeedle) return skill
  }
  return null
}

export function indexInstalledFeaturedSkills<T extends InstalledSkillLike>(
  installed: readonly T[],
): ReadonlyMap<string, T> {
  const byId = new Map<string, T>()
  for (const skill of installed) {
    const current = skill.featuredId?.trim().toLowerCase() ?? ''
    if (current !== '' && !byId.has(current)) byId.set(current, skill)
  }
  return byId
}

function normalizeExtraSkillRoot(root: string): string | null {
  const trimmed = root.trim()
  if (trimmed === '' || trimmed.length > 4096 || /[\u0000-\u001f]/.test(trimmed)) return null
  const normalized = trimmed.replace(/\\/g, '/').replace(/\/+$/, '')
  const isAbs = normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized)
  if (!isAbs) return null
  const segments = normalized.split('/').filter(Boolean)
  if (segments.length === 0 || segments.some(seg => seg === '.' || seg === '..')) return null
  const lower = segments.map(seg => seg.toLowerCase())
  if (lower.includes('node_modules') || lower.some(seg => seg.endsWith('.asar'))) return null
  return normalized
}

export function isDeletableSkillPath(
  sourcePath: string | undefined,
  extraSkillRoots?: readonly string[],
): boolean {
  if (typeof sourcePath !== 'string') return false
  const trimmed = sourcePath.trim()
  if (trimmed === '' || trimmed.length > 4096 || /[\u0000-\u001f]/.test(trimmed)) return false
  const normalized = trimmed.replace(/\\/g, '/').replace(/\/+$/, '')
  const isAbs = normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized)
  if (!isAbs) return false
  const segments = normalized.split('/').filter(Boolean)
  if (segments.length < 2) return false
  if (segments.some(seg => seg === '.' || seg === '..')) return false
  const lower = segments.map(seg => seg.toLowerCase())
  if (lower.includes('node_modules') || lower.some(seg => seg.endsWith('.asar'))) return false
  if (extraSkillRoots !== undefined) {
    for (const root of extraSkillRoots) {
      const normalizedRoot = normalizeExtraSkillRoot(root)
      if (normalizedRoot === null) continue
      const prefix = `${normalizedRoot}/`
      const matches = /^[A-Za-z]:\//.test(normalizedRoot)
        ? normalized.toLowerCase().startsWith(prefix.toLowerCase())
        : normalized.startsWith(prefix)
      if (matches && normalized.length > prefix.length) {
        return true
      }
    }
  }
  if (segments.length < 3) return false
  for (let i = 0; i < lower.length - 2; i += 1) {
    if ((lower[i] === '.dsh' || lower[i] === '.agents') && lower[i + 1] === 'skills') {
      return i + 2 < lower.length
    }
  }
  return false
}
