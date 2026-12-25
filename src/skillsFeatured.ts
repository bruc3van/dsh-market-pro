/**
 * Shared built-in curated Agent Skills catalog (500 verified All Time picks
 * from skills.sh) and pure matching/formatting helpers.
 *
 * Dependency-free on purpose so both the Host (`dsh_skills_pro` Agent tool)
 * and the browser (`SkillsView` Featured sub-tab) read the exact same verified
 * catalog and matching logic without runtime scraping.
 * @module dsh-market-pro/skillsFeatured
 */

import { FEATURED_SKILL_OWNER_AVATAR_IDS, FEATURED_SKILLS_DATA } from './skillsFeaturedData.ts'
import {
  featuredSkillIconUrlFromMap,
  type FeaturedSkill,
  type InstalledSkillLike,
} from './skillsFeaturedLogic.ts'

export {
  FEATURED_SKILL_CATEGORIES,
  featuredSkillGithubUrl,
  featuredSkillIconUrlFromMap,
  featuredSkillInstallCommand,
  featuredSkillSkillsShUrl,
  findInstalledFeaturedSkill,
  formatSkillInstalls,
  indexInstalledFeaturedSkills,
  isDeletableSkillPath,
  matchesFeaturedSkill,
  matchesFeaturedSkillOrigin,
  normalizeFeaturedSkillCategory,
  type FeaturedSkill,
  type FeaturedSkillCategory,
  type FeaturedSkillOriginFilter,
  type InstalledSkillLike,
} from './skillsFeaturedLogic.ts'

export { FEATURED_SKILL_OWNER_AVATAR_IDS }

/** Curated 500 high-quality Agent Skills from skills.sh All Time (cleaned of spam clones). */
export const FEATURED_SKILLS: readonly FeaturedSkill[] = FEATURED_SKILLS_DATA

/** Return the direct numeric GitHub avatar URL for a curated skill's publisher, if known. */
export function featuredSkillIconUrl(item: Pick<FeaturedSkill, 'source'>): string | undefined {
  return featuredSkillIconUrlFromMap(item, FEATURED_SKILL_OWNER_AVATAR_IDS)
}

/** Look up a curated skill by exact `id` (`owner/repo/skillId`) or case-insensitive `skillId`/`name`. */
export function findFeaturedSkillById(target: string): FeaturedSkill | undefined {
  const needle = target.trim().toLowerCase()
  if (needle === '') return undefined
  const exact = FEATURED_SKILLS.find(item => item.id.toLowerCase() === needle)
  if (exact !== undefined) return exact
  return FEATURED_SKILLS.find(item => item.skillId.toLowerCase() === needle || item.name.toLowerCase() === needle)
}

/** Exact lookup by canonical curated id (`owner/repo/skillId`), never falling back to bare names. */
export function findFeaturedSkillByExactId(id: string): FeaturedSkill | undefined {
  const needle = id.trim().toLowerCase()
  if (needle === '') return undefined
  return FEATURED_SKILLS.find(item => item.id.toLowerCase() === needle)
}

/**
 * Resolve a curated skill from verified GitHub provenance (`owner/repo` plus
 * skill name and optional `SKILL.md` subpath from `.skill-lock.json`).
 */
export function findFeaturedSkillBySource(
  source: string,
  skillName: string,
  skillPath?: string,
): FeaturedSkill | undefined {
  const repoNeedle = source.trim().toLowerCase()
  const nameNeedle = skillName.trim().toLowerCase()
  if (repoNeedle === '' || nameNeedle === '') return undefined
  const normalizedPath = skillPath === undefined
    ? undefined
    : skillPath
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '')
      .replace(/(?:^|\/)skill\.md$/i, '')
      .replace(/\/+$/, '')
      .toLowerCase()
  return FEATURED_SKILLS.find((item) => {
    if (item.source.toLowerCase() !== repoNeedle) return false
    if (item.name.toLowerCase() !== nameNeedle && item.skillId.toLowerCase() !== nameNeedle) return false
    if (normalizedPath !== undefined && normalizedPath !== item.path.replace(/^\/+|\/+$/g, '').toLowerCase()) {
      return false
    }
    return true
  })
}

let featuredSkillById: Map<string, FeaturedSkill> | undefined

/**
 * The curated catalog item an installed skill matches, if any: resolved
 * strictly from verified provenance (`featuredId`), never by bare skill name.
 */
export function featuredForSkill(
  skill: Pick<InstalledSkillLike, 'featuredId'>,
): FeaturedSkill | undefined {
  if (featuredSkillById === undefined) {
    featuredSkillById = new Map(FEATURED_SKILLS.map(item => [item.id.toLowerCase(), item] as const))
  }
  const key = skill.featuredId?.trim().toLowerCase() ?? ''
  return key === '' ? undefined : featuredSkillById.get(key)
}
