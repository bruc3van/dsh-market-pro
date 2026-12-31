/**
 * Schema-4 category-table decoding and subscription-to-repository hydration,
 * isolating per-target DSH compatibility constraints inside Monorepos.
 */
import { extractDshEngineFromRequirements } from './compatibility.ts'
import type { MarketFeatured, MarketPlugin } from './contract.ts'
import {
  normalizeRepoDirectory,
  packageNameFromInstallSpec,
  parseGitHubInstallSpec,
  type InstallTargetInfo,
} from './installInfo.ts'
import { clipCatalogText, mergeUniqueKeywords, repositorySlug } from './selectionMeta.ts'
import { deriveSubscription } from './subscription.ts'

/** Decode compact schema-4 `category_table` tuples `[key, zh, en]`. */
export function readCategoryTable(rawTable: unknown): Array<[string, string, string]> {
  const table: Array<[string, string, string]> = []
  if (!Array.isArray(rawTable)) return table
  for (const tuple of rawTable) {
    if (Array.isArray(tuple) && typeof tuple[0] === 'string') {
      const key = clipCatalogText(tuple[0], 60)
      table.push([key, clipCatalogText(tuple[1], 60) || key, clipCatalogText(tuple[2], 60) || key])
    } else {
      table.push(['', '', ''])
    }
  }
  return table
}

function extractSubscriptionRepoDirectories(rawSubscription: unknown): Map<string, string> {
  const dirs = new Map<string, string>()
  const plugins = (rawSubscription as { plugins?: unknown } | undefined)?.plugins
  if (!Array.isArray(plugins)) return dirs
  for (const raw of plugins) {
    if (raw === null || typeof raw !== 'object') continue
    const plugin = raw as { name?: unknown; repository?: { path?: unknown } }
    if (typeof plugin.name !== 'string' || plugin.name.trim() === '') continue
    const rawPath = typeof plugin.repository?.path === 'string' ? plugin.repository.path : ''
    const dir = rawPath !== '' ? normalizeRepoDirectory(rawPath).toLowerCase() : ''
    if (dir !== '') dirs.set(plugin.name.trim().toLowerCase(), dir)
  }
  return dirs
}

/**
 * Copy deduplicated artwork, search terms, and DSH compatibility targets from derived
 * subscription packages onto the corresponding `items` repository cards.
 */
export function hydrateRepositoriesFromSubscription(
  items: MarketPlugin[],
  byName: Map<string, MarketPlugin>,
  subscription: MarketFeatured,
  subDirByPackage?: ReadonlyMap<string, string>,
): void {
  const subIconByRepo = new Map<string, string>()
  const subKeywordsByRepo = new Map<string, string[]>()
  const subDownloadsByRepo = new Map<string, number>()
  const subTargetByPackage = new Map<string, InstallTargetInfo>()
  const subOwnerByPackage = new Map<string, string>()
  const subTargetByGitLocator = new Map<string, InstallTargetInfo>()
  const subTargetByRepoDir = new Map<string, InstallTargetInfo | null>()
  const subRepoCount = new Map<string, number>()
  const subSingleTargetByRepo = new Map<string, { readonly target: InstallTargetInfo; readonly directory: string }>()

  for (const entry of subscription.entries) {
    const subTarget = entry.item.installInfo?.targets[0]
    let pkgName = ''
    let gitLoc: ReturnType<typeof parseGitHubInstallSpec> = null
    const key = entry.item.fullName.toLowerCase()
    if (subTarget !== undefined) {
      pkgName = entry.item.packageName?.toLowerCase() ?? packageNameFromInstallSpec(subTarget.install).toLowerCase()
      if (pkgName !== '' && !subTargetByPackage.has(pkgName)) {
        subTargetByPackage.set(pkgName, subTarget)
        if (key !== '') subOwnerByPackage.set(pkgName, key)
      }
      gitLoc = parseGitHubInstallSpec(subTarget.install)
      if (gitLoc !== null) {
        const gitKey = `${gitLoc.repository.toLowerCase()}::${gitLoc.directory.toLowerCase()}`
        if (!subTargetByGitLocator.has(gitKey)) subTargetByGitLocator.set(gitKey, subTarget)
      }
    }
    if (key === '') continue
    const entryDir = (gitLoc?.directory || (pkgName !== '' ? subDirByPackage?.get(pkgName) : '') || '').toLowerCase()
    if (subTarget !== undefined && entryDir !== '') {
      const repoDirKey = `${key}::${entryDir}`
      if (!subTargetByRepoDir.has(repoDirKey)) subTargetByRepoDir.set(repoDirKey, subTarget)
      else subTargetByRepoDir.set(repoDirKey, null)
    }
    const nextCount = (subRepoCount.get(key) ?? 0) + 1
    subRepoCount.set(key, nextCount)
    if (nextCount === 1 && subTarget !== undefined) {
      subSingleTargetByRepo.set(key, { target: subTarget, directory: entryDir })
    } else {
      subSingleTargetByRepo.delete(key)
    }
    if (entry.item.icon && !subIconByRepo.has(key)) subIconByRepo.set(key, entry.item.icon)
    if (entry.item.npmWeeklyDownloads !== undefined) {
      const previousDownloads = subDownloadsByRepo.get(key)
      if (previousDownloads === undefined || entry.item.npmWeeklyDownloads > previousDownloads) {
        subDownloadsByRepo.set(key, entry.item.npmWeeklyDownloads)
      }
    }
    const words = subKeywordsByRepo.get(key) ?? []
    for (const word of [entry.item.packageName, entry.item.titleZh, entry.item.titleEn, ...(entry.item.keywords ?? [])]) {
      if (typeof word === 'string' && word !== '') words.push(word)
    }
    if (words.length > 0) subKeywordsByRepo.set(key, words)
  }

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!
    const key = item.fullName.toLowerCase()
    const icon = item.icon ?? subIconByRepo.get(key)
    const extraKeywords = subKeywordsByRepo.get(key)
    let nextInstallInfo = item.installInfo
    if (item.installInfo?.mode === 'command' && item.installInfo.targets.length > 0) {
      let targetsChanged = false
      let anyCompatReplaced = false
      const originalNpmSpecs = new Set(
        item.installInfo.targets
          .filter(target => packageNameFromInstallSpec(target.install) !== '')
          .map(target => target.install),
      )
      const mappedTargets: InstallTargetInfo[] = []
      for (const target of item.installInfo.targets) {
        const pkgName = packageNameFromInstallSpec(target.install).toLowerCase()
        const gitLoc = parseGitHubInstallSpec(target.install)
        const sameRepo = gitLoc === null || gitLoc.repository.toLowerCase() === key
        const subOwner = pkgName !== '' ? subOwnerByPackage.get(pkgName) : undefined
        let matched = pkgName !== '' && (subOwner === undefined || subOwner === key)
          ? subTargetByPackage.get(pkgName)
          : undefined
        if (matched === undefined && gitLoc !== null) {
          matched = subTargetByGitLocator.get(`${gitLoc.repository.toLowerCase()}::${gitLoc.directory.toLowerCase()}`)
        }
        if (matched === undefined && gitLoc !== null && sameRepo && gitLoc.directory !== '') {
          matched = subTargetByRepoDir.get(`${key}::${gitLoc.directory.toLowerCase()}`) ?? undefined
        }
        if (matched === undefined && sameRepo && subRepoCount.get(key) === 1) {
          const single = subSingleTargetByRepo.get(key)
          if (single !== undefined) {
            const targetDir = gitLoc !== null ? gitLoc.directory.toLowerCase() : ''
            const singleTargetCard = item.installInfo!.targets.length === 1
            const redundantRootGit = gitLoc !== null && gitLoc.directory === '' && originalNpmSpecs.has(single.target.install)
            if (targetDir === single.directory && (singleTargetCard || redundantRootGit)) {
              matched = single.target
            }
          }
        }
        if (matched === undefined) {
          mappedTargets.push(target)
          continue
        }
        const upgradeGitToNpm = packageNameFromInstallSpec(target.install) === ''
          && packageNameFromInstallSpec(matched.install) !== ''
        if (upgradeGitToNpm && originalNpmSpecs.has(matched.install)) {
          targetsChanged = true
          continue
        }
        const useFallback = !target.compatFallback && matched.compatFallback !== undefined
        const useMatchedInstall = useFallback || upgradeGitToNpm
        const replaceEngine = useFallback || (upgradeGitToNpm && matched.dshEngine !== undefined)
        const install = useMatchedInstall ? matched.install : target.install
        const dshEngine = replaceEngine ? matched.dshEngine : (target.dshEngine ?? matched.dshEngine)
        const compatFallback = useMatchedInstall ? matched.compatFallback : target.compatFallback
        if (replaceEngine) anyCompatReplaced = true
        if (install === target.install && dshEngine === target.dshEngine && compatFallback === target.compatFallback) {
          mappedTargets.push(target)
          continue
        }
        targetsChanged = true
        const { dshEngine: _prevEngine, compatFallback: _prevFallback, ...baseTarget } = target
        mappedTargets.push({
          ...baseTarget,
          install,
          ...(dshEngine !== undefined ? { dshEngine } : {}),
          ...(compatFallback !== undefined ? { compatFallback } : {}),
        })
      }
      const nextTargets = mappedTargets.filter(
        (entry, index) => mappedTargets.findIndex(other => other.install === entry.install) === index,
      )
      if (nextTargets.length !== mappedTargets.length) targetsChanged = true
      if (targetsChanged) {
        // When falling back to a compatible older subscription release, drop stale
        // single-target `DSH ...` requirement lines from the incompatible latest version
        // and replace them with the selected compatible version's constraint.
        const baseRequirements = anyCompatReplaced && nextTargets.length === 1
          ? item.installInfo.requirements.filter(req => extractDshEngineFromRequirements([req]) === undefined)
          : item.installInfo.requirements
        const sharedEngine = nextTargets[0]?.dshEngine
        const allShareEngine = Boolean(sharedEngine) && nextTargets.every(t => t.dshEngine === sharedEngine)
        const shouldAttachShared = allShareEngine
          && sharedEngine !== undefined
          && (baseRequirements.length === 0 || (anyCompatReplaced && nextTargets.length === 1))
        const nextRequirements = shouldAttachShared
          ? [...baseRequirements, `DSH ${sharedEngine}`]
          : baseRequirements
        nextInstallInfo = {
          ...item.installInfo,
          targets: nextTargets,
          requirements: nextRequirements,
        }
      }
    }
    const mergedKeywords = extraKeywords === undefined ? item.keywords : mergeUniqueKeywords(item.keywords, extraKeywords)
    const npmWeeklyDownloads = item.npmWeeklyDownloads ?? subDownloadsByRepo.get(key)
    if (
      icon === item.icon
      && mergedKeywords === item.keywords
      && nextInstallInfo === item.installInfo
      && npmWeeklyDownloads === item.npmWeeklyDownloads
    ) continue
    const hydrated: MarketPlugin = {
      ...item,
      ...(icon === undefined ? {} : { icon }),
      ...(mergedKeywords === undefined ? {} : { keywords: mergedKeywords }),
      ...(nextInstallInfo === undefined ? {} : { installInfo: nextInstallInfo }),
      ...(npmWeeklyDownloads === undefined ? {} : { npmWeeklyDownloads }),
    }
    items[i] = hydrated
    byName.set(key, hydrated)
  }
}

/** Resolve subscription + editorial picks for complete (schema 3/4) catalogs. */
export function resolveCompleteCatalogLists(options: {
  readonly rawSubscription: unknown
  readonly rawEditorial: unknown
  readonly subscriptionUpdatedAt: string
  readonly items: MarketPlugin[]
  readonly byName: Map<string, MarketPlugin>
  readonly dshVersion: string | undefined
  readonly descriptionLimit: number
  readonly deriveFeatured: (
    value: unknown,
    declared: unknown,
    rows: ReadonlyMap<string, MarketPlugin>,
    copy?: Map<string, string>,
  ) => MarketFeatured | undefined
}): {
  readonly featured: MarketFeatured
  readonly subscription: undefined
  readonly packageOwners?: Readonly<Record<string, string>>
  readonly protectedRepos: ReadonlySet<string>
} {
  const { rawSubscription, rawEditorial, subscriptionUpdatedAt, items, byName, dshVersion, descriptionLimit, deriveFeatured } = options
  const subscription = deriveSubscription(rawSubscription, subscriptionUpdatedAt, byName, dshVersion)
  hydrateRepositoriesFromSubscription(items, byName, subscription, extractSubscriptionRepoDirectories(rawSubscription))
  const protectedRepos = new Set<string>()
  const subRepoCount = new Map<string, number>()
  const packageOwnersRecord: Record<string, string> = {}
  for (const entry of subscription.entries) {
    if (entry.item.packageName && entry.item.fullName !== '') {
      const pkgKey = entry.item.packageName.toLowerCase()
      if (!Object.hasOwn(packageOwnersRecord, pkgKey)) {
        packageOwnersRecord[pkgKey] = entry.item.fullName
      }
    }
    const key = entry.item.fullName.toLowerCase()
    if (key !== '') {
      subRepoCount.set(key, (subRepoCount.get(key) ?? 0) + 1)
      if (entry.item.description.trim() !== '') protectedRepos.add(key)
    }
  }
  const packageOwners = Object.keys(packageOwnersRecord).length > 0 ? packageOwnersRecord : undefined
  let subscriptionChanged = false
  const nextSubscriptionEntries = subscription.entries.map((entry) => {
    const key = entry.item.fullName.toLowerCase()
    if (key === '' || subRepoCount.get(key) !== 1) return entry
    const repoRow = byName.get(key)
    if (repoRow?.npmWeeklyDownloads === undefined || repoRow.npmWeeklyDownloadsMirror === undefined) return entry
    subscriptionChanged = true
    return {
      ...entry,
      item: {
        ...entry.item,
        npmWeeklyDownloads: repoRow.npmWeeklyDownloads,
        npmWeeklyDownloadsMirror: repoRow.npmWeeklyDownloadsMirror,
      },
    }
  })
  const hydratedSubscription: MarketFeatured = subscriptionChanged
    ? { ...subscription, entries: nextSubscriptionEntries }
    : subscription
  if (rawEditorial !== undefined && rawEditorial !== null) {
    const rowsForPicks = new Map(byName)
    const copy = new Map<string, string>()
    const rawEntries = (rawEditorial as { entries?: unknown }).entries
    for (const raw of Array.isArray(rawEntries) ? rawEntries : []) {
      if (raw === null || typeof raw !== 'object') continue
      const pick = raw as { full_name?: unknown; description?: unknown }
      const slug = repositorySlug(pick.full_name)
      if (slug === null) continue
      const description = clipCatalogText(pick.description, descriptionLimit)
      if (description !== '') {
        const lower = slug.toLowerCase()
        copy.set(lower, description)
        protectedRepos.add(lower)
      }
    }
    for (const entry of subscription.entries) {
      const key = entry.item.fullName.toLowerCase()
      if (key === '') continue
      const repoRow = byName.get(key)
      // Only attribute repository-wide npm download totals to a subscription
      // entry when it is the sole subscription package for that repository.
      const hydratedEntry = subRepoCount.get(key) === 1
        && repoRow?.npmWeeklyDownloads !== undefined
        && repoRow.npmWeeklyDownloadsMirror !== undefined
        ? {
          ...entry.item,
          npmWeeklyDownloads: repoRow.npmWeeklyDownloads,
          npmWeeklyDownloadsMirror: repoRow.npmWeeklyDownloadsMirror,
        }
        : entry.item
      rowsForPicks.set(key, hydratedEntry)
    }
    const picks = deriveFeatured(rawEditorial, undefined, rowsForPicks, copy)
    return {
      featured: picks ?? hydratedSubscription,
      subscription: undefined,
      ...(packageOwners !== undefined ? { packageOwners } : {}),
      protectedRepos,
    }
  }
  return {
    featured: hydratedSubscription,
    subscription: undefined,
    ...(packageOwners !== undefined ? { packageOwners } : {}),
    protectedRepos,
  }
}
