import {
  MAX_FAVORITE_PLUGINS,
  type MarketCatalog,
  type MarketFavoritePlugin,
  type MarketFavoriteSnapshot,
  type MarketInstalledPackage,
  type MarketPlugin,
} from './contract.ts'
import {
  isInstallSpec,
  normalizeRepoDirectory,
  packageNameFromInstallSpec,
  parseGitHubInstallSpec,
} from './installInfo.ts'
import {
  allCatalogPlugins,
  isBetterCatalogCandidate,
  ownedBy,
  ownedByTarget,
  shortName,
  subscriptionOwnersOf,
  uniqueCommandTargets,
} from './ownedMatch.ts'
import { isMarketIcon, PACKAGE_NAME_PATTERN, REPOSITORY_SLUG_PATTERN } from './shapes.ts'

export interface OfficialFavoriteInput {
  readonly packageName: string
  readonly titleZh?: string
  readonly titleEn?: string
  readonly description?: string
  readonly descriptionEn?: string
  readonly icon?: string
  readonly version?: string
  readonly installSpec?: string
}

export interface FavoriteLookupIndex {
  readonly byId: ReadonlyMap<string, MarketFavoritePlugin>
  readonly byPackage: ReadonlyMap<string, MarketFavoritePlugin>
  readonly byRepoPath: ReadonlyMap<string, MarketFavoritePlugin>
  readonly byRepo: ReadonlyMap<string, MarketFavoritePlugin>
}

export type FavoriteFilter = 'all' | 'uninstalled' | 'compatible' | 'installed'
export type FavoriteSort = 'recent' | 'name'

function trimToMax(value: string | undefined, max: number): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  if (trimmed === '') return undefined
  return trimmed.length <= max ? trimmed : trimmed.slice(0, max)
}

function safeUrl(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  if (trimmed === '' || trimmed.length > 512 || /[\u0000-\u001f\u007f-\u009f\s]/u.test(trimmed)) return undefined
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' && parsed.hostname !== '' && !parsed.username && !parsed.password
      ? trimmed
      : undefined
  } catch {
    return undefined
  }
}

function safePackageName(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return PACKAGE_NAME_PATTERN.test(trimmed) ? trimmed : undefined
}

function safeRepository(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return REPOSITORY_SLUG_PATTERN.test(trimmed) ? trimmed : undefined
}

function safeDirectory(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const normalized = normalizeRepoDirectory(value)
  return normalized !== '' ? normalized : undefined
}

function safeInstallSpec(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed !== '' && trimmed.length <= 512 && isInstallSpec(trimmed) ? trimmed : undefined
}

function safeIcon(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return isMarketIcon(trimmed) ? trimmed : undefined
}

function encodeDirectoryForId(dir: string): string {
  return dir.split('/').map(segment => encodeURIComponent(segment)).join('/')
}

function installedSpecOf(
  item: Pick<MarketInstalledPackage, 'packageName' | 'repository' | 'repositoryDirectory' | 'installKind'>,
  fallbackRepository?: string,
): string | undefined {
  if (item.installKind === 'local') return undefined
  const repository = safeRepository(item.repository || fallbackRepository)
  const directory = safeDirectory(item.repositoryDirectory)
  if (item.installKind === 'git') {
    if (repository === undefined) return undefined
    return safeInstallSpec(
      directory !== undefined
        ? `https://github.com/${repository}#path:${encodeDirectoryForId(directory)}`
        : `https://github.com/${repository}`,
    )
  }
  return safeInstallSpec(item.packageName)
}

/**
 * Derive a stable canonical key across catalog, installed, and official views.
 * Single-package cards always collapse to `package:<lower>` so starring in the
 * market matches the installed package row after installation or uninstall.
 */
export function canonicalFavoriteId(identity: {
  readonly packageName?: string
  readonly repository?: string
  readonly repositoryDirectory?: string
}): string | null {
  const pkg = safePackageName(identity.packageName)
  if (pkg !== undefined) return `package:${pkg.toLowerCase()}`
  const repo = safeRepository(identity.repository)
  if (repo === undefined) return null
  const dir = safeDirectory(identity.repositoryDirectory)
  if (dir !== undefined) {
    const encoded = encodeDirectoryForId(dir).toLowerCase()
    const id = `repoPath:${repo.toLowerCase()}#${encoded}`
    return id.length <= 1409 ? id : null
  }
  return `repo:${repo.toLowerCase()}`
}

export function buildFavoriteFromCatalog(
  item: MarketPlugin,
  options: {
    readonly owned?: MarketInstalledPackage
    readonly ownerRepoByPackage?: ReadonlyMap<string, string>
    readonly starredAt: string
  },
): MarketFavoritePlugin | null {
  const targets = uniqueCommandTargets(item)
  const isMultiTargetSuite = !item.packageName && targets.length > 1
  const singleTarget = targets.length === 1 ? targets[0]! : undefined
  const singleNpm = singleTarget !== undefined ? packageNameFromInstallSpec(singleTarget.install) : ''
  const singleGh = singleTarget !== undefined ? parseGitHubInstallSpec(singleTarget.install) : null
  const itemRepo = item.fullName.toLowerCase()
  const singleNpmOwner = singleNpm !== '' ? options.ownerRepoByPackage?.get(singleNpm.toLowerCase()) : undefined
  const singleNpmOwnedByOtherRepo = itemRepo !== '' && singleNpmOwner !== undefined && singleNpmOwner !== '' && singleNpmOwner !== itemRepo
  const ownedOwner = options.owned !== undefined ? options.ownerRepoByPackage?.get(options.owned.packageName.toLowerCase()) : undefined
  const ownedRepoMismatch = itemRepo !== '' && options.owned !== undefined && (
    (options.owned.repository !== '' && options.owned.repository.toLowerCase() !== itemRepo)
    || (options.owned.repository === '' && ownedOwner !== undefined && ownedOwner !== '' && ownedOwner !== itemRepo)
  )
  const ownedForIdentity = isMultiTargetSuite || ownedRepoMismatch || singleNpmOwnedByOtherRepo ? undefined : options.owned

  const packageName = safePackageName(
    item.packageName
    || (singleNpm !== '' && !singleNpmOwnedByOtherRepo ? singleNpm : undefined)
    || ownedForIdentity?.packageName,
  )
  const repository = safeRepository(item.fullName || singleGh?.repository || ownedForIdentity?.repository)
  const repositoryDirectory = safeDirectory(singleGh?.directory || ownedForIdentity?.repositoryDirectory)
  const id = canonicalFavoriteId({ packageName, repository, repositoryDirectory })
  if (id === null) return null

  const installSpec = safeInstallSpec(item.packageName || singleTarget?.install)
    ?? (ownedForIdentity !== undefined ? installedSpecOf(ownedForIdentity, repository) : undefined)
  const name = trimToMax(item.name || item.titleEn || item.titleZh || packageName || repository || id, 200)
  if (name === undefined) return null

  const snapshot: MarketFavoriteSnapshot = {
    name,
    ...(trimToMax(item.titleZh, 200) ? { titleZh: trimToMax(item.titleZh, 200) } : {}),
    ...(trimToMax(item.titleEn, 200) ? { titleEn: trimToMax(item.titleEn, 200) } : {}),
    ...(trimToMax(item.description, 1000) ? { description: trimToMax(item.description, 1000) } : {}),
    ...(trimToMax(item.descriptionEn, 1000) ? { descriptionEn: trimToMax(item.descriptionEn, 1000) } : {}),
    ...(safeIcon(item.icon ?? ownedForIdentity?.icon) ? { icon: safeIcon(item.icon ?? ownedForIdentity?.icon) } : {}),
    ...(safeUrl(item.url) ? { url: safeUrl(item.url) } : {}),
    ...(trimToMax(item.categoryZh, 120) ? { categoryZh: trimToMax(item.categoryZh, 120) } : {}),
    ...(trimToMax(item.categoryEn, 120) ? { categoryEn: trimToMax(item.categoryEn, 120) } : {}),
    ...(installSpec !== undefined ? { installSpec } : {}),
    ...(trimToMax(ownedForIdentity?.version, 128) ? { lastVersion: trimToMax(ownedForIdentity?.version, 128) } : {}),
  }

  return {
    id,
    ...(packageName !== undefined ? { packageName } : {}),
    ...(repository !== undefined ? { repository } : {}),
    ...(repositoryDirectory !== undefined ? { repositoryDirectory } : {}),
    source: 'catalog',
    starredAt: options.starredAt,
    snapshot,
  }
}

export function buildFavoriteFromInstalled(
  item: MarketInstalledPackage,
  options: {
    readonly matched?: MarketPlugin
    readonly starredAt: string
  },
): MarketFavoritePlugin | null {
  const packageName = safePackageName(item.packageName)
  if (packageName === undefined) return null
  const matched = options.matched
  const repository = safeRepository(item.repository || matched?.fullName)
  const repositoryDirectory = safeDirectory(item.repositoryDirectory)
  const id = `package:${packageName.toLowerCase()}`

  const installSpec = installedSpecOf(item, repository)
  const fallbackUrl = repository !== undefined ? `https://github.com/${repository}` : undefined
  const name = trimToMax(shortName(packageName) || matched?.name || packageName, 200)
  if (name === undefined) return null

  const titleZh = trimToMax(item.titleZh || matched?.titleZh, 200)
  const titleEn = trimToMax(item.titleEn || matched?.titleEn, 200)
  const description = trimToMax(item.descriptionZh || matched?.description || item.description, 1000)
  const descriptionEn = trimToMax(item.descriptionEn || matched?.descriptionEn || item.description, 1000)
  const icon = safeIcon(item.icon ?? matched?.icon)
  const url = safeUrl(matched?.url ?? fallbackUrl)
  const categoryZh = trimToMax(matched?.categoryZh, 120)
  const categoryEn = trimToMax(matched?.categoryEn, 120)
  const lastVersion = trimToMax(item.version, 128)

  const snapshot: MarketFavoriteSnapshot = {
    name,
    ...(titleZh !== undefined ? { titleZh } : {}),
    ...(titleEn !== undefined ? { titleEn } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(descriptionEn !== undefined ? { descriptionEn } : {}),
    ...(icon !== undefined ? { icon } : {}),
    ...(url !== undefined ? { url } : {}),
    ...(categoryZh !== undefined ? { categoryZh } : {}),
    ...(categoryEn !== undefined ? { categoryEn } : {}),
    ...(installSpec !== undefined ? { installSpec } : {}),
    ...(lastVersion !== undefined ? { lastVersion } : {}),
  }

  return {
    id,
    packageName,
    ...(repository !== undefined ? { repository } : {}),
    ...(repositoryDirectory !== undefined ? { repositoryDirectory } : {}),
    source: 'installed',
    starredAt: options.starredAt,
    snapshot,
  }
}

export function buildFavoriteFromOfficial(
  input: OfficialFavoriteInput,
  options: { readonly starredAt: string },
): MarketFavoritePlugin | null {
  const packageName = safePackageName(input.packageName)
  if (packageName === undefined) return null
  const name = trimToMax(shortName(packageName) || packageName, 200)
  if (name === undefined) return null

  const titleZh = trimToMax(input.titleZh, 200)
  const titleEn = trimToMax(input.titleEn, 200)
  const description = trimToMax(input.description, 1000)
  const descriptionEn = trimToMax(input.descriptionEn, 1000)
  const icon = safeIcon(input.icon)
  const installSpec = safeInstallSpec(input.installSpec)
  const lastVersion = trimToMax(input.version, 128)

  return {
    id: `package:${packageName.toLowerCase()}`,
    packageName,
    source: 'official',
    starredAt: options.starredAt,
    snapshot: {
      name,
      ...(titleZh !== undefined ? { titleZh } : {}),
      ...(titleEn !== undefined ? { titleEn } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(descriptionEn !== undefined ? { descriptionEn } : {}),
      ...(icon !== undefined ? { icon } : {}),
      ...(installSpec !== undefined ? { installSpec } : {}),
      ...(lastVersion !== undefined ? { lastVersion } : {}),
    },
  }
}

export function indexFavorites(favorites: readonly MarketFavoritePlugin[]): FavoriteLookupIndex {
  const byId = new Map<string, MarketFavoritePlugin>()
  const byPackage = new Map<string, MarketFavoritePlugin>()
  const byRepoPath = new Map<string, MarketFavoritePlugin>()
  const byRepo = new Map<string, MarketFavoritePlugin>()
  for (const entry of favorites) {
    const lowerId = entry.id.toLowerCase()
    if (!byId.has(lowerId)) byId.set(lowerId, entry)
    if (entry.packageName) {
      const pkgKey = entry.packageName.toLowerCase()
      if (!byPackage.has(pkgKey)) byPackage.set(pkgKey, entry)
    }
    if (entry.repository) {
      const repoKey = entry.repository.toLowerCase()
      if (entry.repositoryDirectory) {
        const pathKey = `${repoKey}#${entry.repositoryDirectory.toLowerCase()}`
        if (!byRepoPath.has(pathKey)) byRepoPath.set(pathKey, entry)
      } else if (!byRepo.has(repoKey)) {
        byRepo.set(repoKey, entry)
      }
    }
  }
  return { byId, byPackage, byRepoPath, byRepo }
}

export function findFavoriteForPackageName(
  index: FavoriteLookupIndex,
  packageName: string,
): MarketFavoritePlugin | undefined {
  const lower = packageName.trim().toLowerCase()
  if (lower === '') return undefined
  return index.byPackage.get(lower) ?? index.byId.get(`package:${lower}`)
}

export function findFavoriteForInstalled(
  index: FavoriteLookupIndex,
  item: Pick<MarketInstalledPackage, 'packageName' | 'repository' | 'repositoryDirectory'>,
): MarketFavoritePlugin | undefined {
  const byPkg = findFavoriteForPackageName(index, item.packageName)
  if (byPkg !== undefined) {
    const itemRepo = item.repository.toLowerCase()
    const favRepo = byPkg.repository?.toLowerCase() ?? ''
    if (itemRepo === '' || favRepo === '' || itemRepo === favRepo) return byPkg
  }
  if (item.repository === '') return undefined
  const repoKey = item.repository.toLowerCase()
  const dir = item.repositoryDirectory ? normalizeRepoDirectory(item.repositoryDirectory).toLowerCase() : ''
  if (dir !== '') {
    const byPath = index.byRepoPath.get(`${repoKey}#${dir}`)
    if (byPath !== undefined) return byPath
    // Do not match a root-repo favorite with an unrelated packageName to a monorepo sub-package.
    const byRoot = index.byRepo.get(repoKey)
    if (byRoot !== undefined && byRoot.packageName === undefined) return byRoot
    return undefined
  }
  const byRepo = index.byRepo.get(repoKey)
  if (byRepo !== undefined && (byRepo.packageName === undefined || byRepo.packageName.toLowerCase() === item.packageName.toLowerCase())) {
    return byRepo
  }
  return undefined
}

export function findFavoriteForCatalog(
  index: FavoriteLookupIndex,
  item: MarketPlugin,
  options: { readonly ownerRepoByPackage?: ReadonlyMap<string, string> } = {},
): MarketFavoritePlugin | undefined {
  if (item.packageName) {
    const byPkg = findFavoriteForPackageName(index, item.packageName)
    if (byPkg !== undefined) return byPkg
    if (item.fullName !== '') {
      const byRepo = index.byRepo.get(item.fullName.toLowerCase())
      if (byRepo !== undefined && byRepo.packageName === undefined) return byRepo
    }
    return undefined
  }

  const targets = uniqueCommandTargets(item)
  if (targets.length === 1) {
    const spec = targets[0]!.install
    const npmPkg = packageNameFromInstallSpec(spec)
    if (npmPkg !== '') {
      const byPkg = findFavoriteForPackageName(index, npmPkg)
      if (byPkg !== undefined) {
        const itemRepo = item.fullName.toLowerCase()
        const favRepo = byPkg.repository?.toLowerCase() ?? ''
        const ownerRepo = options.ownerRepoByPackage?.get(npmPkg.toLowerCase()) ?? ''
        const repoMismatch = itemRepo !== '' && favRepo !== '' && favRepo !== itemRepo
        const ownerMismatch = itemRepo !== '' && favRepo === '' && ownerRepo !== '' && ownerRepo !== itemRepo
        if (!repoMismatch && !ownerMismatch) return byPkg
      }
    }
    const gh = parseGitHubInstallSpec(spec)
    if (gh !== null) {
      const repoKey = gh.repository.toLowerCase()
      if (gh.directory !== '') {
        const byPath = index.byRepoPath.get(`${repoKey}#${gh.directory.toLowerCase()}`)
        if (byPath !== undefined) return byPath
        const byRoot = index.byRepo.get(repoKey)
        if (byRoot !== undefined && byRoot.packageName === undefined) return byRoot
        return undefined
      }
      const byRepo = index.byRepo.get(repoKey)
      if (byRepo !== undefined && (npmPkg === '' || byRepo.packageName === undefined || byRepo.packageName.toLowerCase() === npmPkg.toLowerCase())) {
        return byRepo
      }
    }
  }

  const hasPathTarget = targets.some(target => (parseGitHubInstallSpec(target.install)?.directory ?? '') !== '')
  const allNpmTargets = targets.length > 0 && targets.every(target => packageNameFromInstallSpec(target.install) !== '')
  if (targets.length > 1 && item.fullName !== '') {
    const repoKey = item.fullName.toLowerCase()
    const directRepo = index.byId.get(`repo:${repoKey}`)
    if (directRepo !== undefined) return directRepo
    for (const target of targets) {
      const npmPkg = packageNameFromInstallSpec(target.install)
      if (npmPkg !== '') {
        const matched = findFavoriteForPackageName(index, npmPkg)
        if (matched !== undefined) {
          const favRepo = matched.repository?.toLowerCase() ?? ''
          const ownerRepo = options.ownerRepoByPackage?.get(npmPkg.toLowerCase()) ?? ''
          const ownerMismatch = favRepo === '' && ownerRepo !== '' && ownerRepo !== repoKey
          if ((favRepo === '' || favRepo === repoKey) && !ownerMismatch) return matched
        }
      }
      const gh = parseGitHubInstallSpec(target.install)
      if (gh !== null && gh.repository.toLowerCase() === repoKey && gh.directory !== '') {
        const matched = index.byRepoPath.get(`${repoKey}#${gh.directory.toLowerCase()}`)
        if (matched !== undefined) return matched
      }
    }
  }

  if (hasPathTarget || allNpmTargets) {
    if (item.fullName !== '') {
      const byRootId = index.byId.get(`repo:${item.fullName.toLowerCase()}`)
      if (byRootId !== undefined) return byRootId
    }
    return undefined
  }

  if (item.fullName !== '') {
    const repoKey = item.fullName.toLowerCase()
    return index.byId.get(`repo:${repoKey}`) ?? index.byRepo.get(repoKey)
  }
  return undefined
}

function sameIdentityTarget(a: MarketFavoritePlugin, b: MarketFavoritePlugin): boolean {
  if (a.id.toLowerCase() === b.id.toLowerCase()) return true
  if (a.packageName && b.packageName && a.packageName.toLowerCase() === b.packageName.toLowerCase()) return true
  // Upgrade a repository-only record to a package-level record when they describe the same single-package repo.
  if (a.repository && b.repository && a.repository.toLowerCase() === b.repository.toLowerCase()) {
    const dirA = a.repositoryDirectory?.toLowerCase() ?? ''
    const dirB = b.repositoryDirectory?.toLowerCase() ?? ''
    if (dirA === dirB && (!a.packageName || !b.packageName)) return true
  }
  return false
}

function mergeSnapshot(older: MarketFavoriteSnapshot, newer: MarketFavoriteSnapshot): MarketFavoriteSnapshot {
  return {
    name: newer.name || older.name,
    ...((newer.titleZh ?? older.titleZh) !== undefined ? { titleZh: newer.titleZh ?? older.titleZh } : {}),
    ...((newer.titleEn ?? older.titleEn) !== undefined ? { titleEn: newer.titleEn ?? older.titleEn } : {}),
    ...((newer.description ?? older.description) !== undefined ? { description: newer.description ?? older.description } : {}),
    ...((newer.descriptionEn ?? older.descriptionEn) !== undefined ? { descriptionEn: newer.descriptionEn ?? older.descriptionEn } : {}),
    ...((newer.icon ?? older.icon) !== undefined ? { icon: newer.icon ?? older.icon } : {}),
    ...((newer.url ?? older.url) !== undefined ? { url: newer.url ?? older.url } : {}),
    ...((newer.categoryZh ?? older.categoryZh) !== undefined ? { categoryZh: newer.categoryZh ?? older.categoryZh } : {}),
    ...((newer.categoryEn ?? older.categoryEn) !== undefined ? { categoryEn: newer.categoryEn ?? older.categoryEn } : {}),
    ...((newer.installSpec ?? older.installSpec) !== undefined ? { installSpec: newer.installSpec ?? older.installSpec } : {}),
    ...((newer.lastVersion ?? older.lastVersion) !== undefined ? { lastVersion: newer.lastVersion ?? older.lastVersion } : {}),
  }
}

function combineFavoriteRecords(base: MarketFavoritePlugin, incoming: MarketFavoritePlugin): MarketFavoritePlugin {
  const packageName = incoming.packageName ?? base.packageName
  const repository = incoming.repository ?? base.repository
  const repositoryDirectory = incoming.repositoryDirectory ?? base.repositoryDirectory
  const id = canonicalFavoriteId({ packageName, repository, repositoryDirectory }) ?? incoming.id
  const starredAt = incoming.starredAt >= base.starredAt ? incoming.starredAt : base.starredAt
  return {
    id,
    ...(packageName !== undefined ? { packageName } : {}),
    ...(repository !== undefined ? { repository } : {}),
    ...(repositoryDirectory !== undefined ? { repositoryDirectory } : {}),
    source: incoming.source,
    starredAt,
    snapshot: mergeSnapshot(base.snapshot, incoming.snapshot),
  }
}

function compareStarredDesc(a: MarketFavoritePlugin, b: MarketFavoritePlugin): number {
  if (a.starredAt !== b.starredAt) return b.starredAt > a.starredAt ? 1 : -1
  return a.id.localeCompare(b.id)
}

export function mergeFavorites(
  existing: readonly MarketFavoritePlugin[],
  incoming: readonly MarketFavoritePlugin[],
  limit = MAX_FAVORITE_PLUGINS,
): readonly MarketFavoritePlugin[] {
  const out: MarketFavoritePlugin[] = [...existing]
  for (const item of incoming) {
    const matchedIndices: number[] = []
    for (let i = 0; i < out.length; i += 1) {
      if (sameIdentityTarget(out[i]!, item)) matchedIndices.push(i)
    }
    if (matchedIndices.length === 0) {
      const normalizedId = canonicalFavoriteId({
        packageName: item.packageName,
        repository: item.repository,
        repositoryDirectory: item.repositoryDirectory,
      }) ?? item.id
      out.push(normalizedId === item.id ? item : { ...item, id: normalizedId })
      continue
    }
    let combined = out[matchedIndices[0]!]!
    for (let i = 1; i < matchedIndices.length; i += 1) {
      combined = combineFavoriteRecords(combined, out[matchedIndices[i]!]!)
    }
    combined = combineFavoriteRecords(combined, item)
    out[matchedIndices[0]!] = combined
    for (let i = matchedIndices.length - 1; i >= 1; i -= 1) {
      out.splice(matchedIndices[i]!, 1)
    }
  }
  out.sort(compareStarredDesc)
  return out.length > limit ? out.slice(0, limit) : out
}

export function removeFavoriteById(
  existing: readonly MarketFavoritePlugin[],
  id: string,
): readonly MarketFavoritePlugin[] {
  const needle = id.trim().toLowerCase()
  if (needle === '') return existing
  const next = existing.filter(entry => entry.id.toLowerCase() !== needle)
  return next.length === existing.length ? existing : next
}

export interface CatalogLookupIndex {
  readonly byPackage: ReadonlyMap<string, MarketPlugin>
  readonly byRepoPath: ReadonlyMap<string, MarketPlugin>
  readonly byRepo: ReadonlyMap<string, MarketPlugin>
}

const EMPTY_CATALOG_LOOKUP: CatalogLookupIndex = {
  byPackage: new Map(),
  byRepoPath: new Map(),
  byRepo: new Map(),
}
const catalogLookupCache = new WeakMap<MarketCatalog, CatalogLookupIndex>()

export function buildCatalogLookupForFavorites(catalog: MarketCatalog | null): CatalogLookupIndex {
  if (catalog === null) return EMPTY_CATALOG_LOOKUP
  const cached = catalogLookupCache.get(catalog)
  if (cached !== undefined) return cached
  const byPackage = new Map<string, MarketPlugin>()
  const byRepoPath = new Map<string, MarketPlugin>()
  const byRepo = new Map<string, MarketPlugin>()
  const ownerRepoByPackage = subscriptionOwnersOf(catalog)
  const put = (
    map: Map<string, MarketPlugin>,
    key: string,
    item: MarketPlugin,
    ctx: { readonly preferredRepo?: string; readonly ownerRepo?: string },
  ): void => {
    const prev = map.get(key)
    if (prev === undefined || isBetterCatalogCandidate(item, prev, { ...ctx, preferCommand: true })) {
      map.set(key, item)
    }
  }
  for (const item of allCatalogPlugins(catalog)) {
    if (item.packageName) {
      const pkgKey = item.packageName.toLowerCase()
      put(byPackage, pkgKey, item, { ownerRepo: ownerRepoByPackage.get(pkgKey) })
    }
    const targets = uniqueCommandTargets(item)
    let isSubdirectoryCard = false
    if (targets.length === 1) {
      const spec = targets[0]!.install
      const pkg = packageNameFromInstallSpec(spec)
      if (pkg !== '') {
        const pkgKey = pkg.toLowerCase()
        put(byPackage, pkgKey, item, { ownerRepo: ownerRepoByPackage.get(pkgKey) })
      }
      const gh = parseGitHubInstallSpec(spec)
      if (gh !== null && gh.directory !== '') {
        isSubdirectoryCard = true
        put(byRepoPath, `${gh.repository.toLowerCase()}#${gh.directory.toLowerCase()}`, item, { preferredRepo: gh.repository })
      }
    }
    if (item.fullName !== '' && !isSubdirectoryCard) {
      const repoKey = item.fullName.toLowerCase()
      const pkgOwner = item.packageName ? ownerRepoByPackage.get(item.packageName.toLowerCase()) : undefined
      put(byRepo, repoKey, item, { preferredRepo: repoKey, ownerRepo: pkgOwner })
    }
  }
  const built: CatalogLookupIndex = { byPackage, byRepoPath, byRepo }
  catalogLookupCache.set(catalog, built)
  return built
}

export function findCatalogItemForFavorite(
  lookup: CatalogLookupIndex,
  favorite: MarketFavoritePlugin,
): MarketPlugin | undefined {
  const pkgKey = favorite.packageName?.toLowerCase() ?? ''
  const repoKey = favorite.repository?.toLowerCase() ?? ''
  const dirKey = favorite.repositoryDirectory?.toLowerCase() ?? ''
  if (repoKey !== '' && dirKey !== '') {
    const byPath = lookup.byRepoPath.get(`${repoKey}#${dirKey}`)
    if (byPath !== undefined) return byPath
    if (pkgKey !== '') {
      const byPkg = lookup.byPackage.get(pkgKey)
      if (byPkg !== undefined && byPkg.fullName.toLowerCase() === repoKey) return byPkg
    }
    return undefined
  }
  if (pkgKey !== '') {
    const byPkg = lookup.byPackage.get(pkgKey)
    if (byPkg !== undefined && (repoKey === '' || byPkg.fullName === '' || byPkg.fullName.toLowerCase() === repoKey)) {
      return byPkg
    }
    if (repoKey !== '') {
      const byRepo = lookup.byRepo.get(repoKey)
      if (byRepo !== undefined && (!byRepo.packageName || byRepo.packageName.toLowerCase() === pkgKey)) {
        return byRepo
      }
    }
    return undefined
  }
  if (repoKey !== '') {
    return lookup.byRepo.get(repoKey)
  }
  return undefined
}

export function findInstalledForFavorite(
  ownedIndex: ReadonlyMap<string, MarketInstalledPackage>,
  favorite: MarketFavoritePlugin,
  catalogItem: MarketPlugin | undefined,
  options: { readonly ownerRepoByPackage?: ReadonlyMap<string, string> } = {},
): MarketInstalledPackage | undefined {
  const favRepo = favorite.repository?.toLowerCase() ?? ''
  const matchesFavRepo = (pkg: MarketInstalledPackage): boolean => {
    if (favRepo === '') return true
    if (pkg.repository !== '') return pkg.repository.toLowerCase() === favRepo
    const ownerRepo = options.ownerRepoByPackage?.get(pkg.packageName.toLowerCase()) ?? ''
    return ownerRepo === '' || ownerRepo === favRepo
  }
  if (favorite.packageName) {
    const byPkg = ownedIndex.get(`package:${favorite.packageName.toLowerCase()}`)
    if (byPkg !== undefined && matchesFavRepo(byPkg)) return byPkg
  }
  if (favorite.snapshot.installSpec) {
    const bySpec = ownedByTarget(ownedIndex, favorite.snapshot.installSpec)
    if (bySpec !== undefined && matchesFavRepo(bySpec)) return bySpec
  }
  if (catalogItem !== undefined) {
    const byCatalog = ownedBy(ownedIndex, catalogItem, {
      allowNameFallback: false,
      ownerRepoByPackage: options.ownerRepoByPackage,
    })
    if (byCatalog !== undefined && matchesFavRepo(byCatalog)) return byCatalog
  }
  if (favorite.repository) {
    const repoKey = favorite.repository.toLowerCase()
    if (favorite.repositoryDirectory) {
      return ownedIndex.get(`repoPath:${repoKey}#${favorite.repositoryDirectory.toLowerCase()}`)
    }
    if (!favorite.packageName) {
      return ownedIndex.get(`repo:${repoKey}`)
    }
  }
  return undefined
}

export function matchesFavoriteQuery(
  favorite: MarketFavoritePlugin,
  catalogItem: MarketPlugin | undefined,
  installed: MarketInstalledPackage | undefined,
  query: string,
): boolean {
  const needle = query.trim().toLocaleLowerCase()
  if (needle === '') return true
  const haystack = [
    favorite.id,
    favorite.packageName ?? '',
    favorite.repository ?? '',
    favorite.snapshot.name,
    favorite.snapshot.titleZh ?? '',
    favorite.snapshot.titleEn ?? '',
    favorite.snapshot.description ?? '',
    favorite.snapshot.descriptionEn ?? '',
    favorite.snapshot.categoryZh ?? '',
    favorite.snapshot.categoryEn ?? '',
    catalogItem?.fullName ?? '',
    catalogItem?.packageName ?? '',
    catalogItem?.titleZh ?? '',
    catalogItem?.titleEn ?? '',
    catalogItem?.description ?? '',
    catalogItem?.descriptionEn ?? '',
    catalogItem?.categoryZh ?? '',
    catalogItem?.categoryEn ?? '',
    installed?.packageName ?? '',
    installed?.titleZh ?? '',
    installed?.titleEn ?? '',
    installed?.description ?? '',
  ].join(' ').toLocaleLowerCase()
  return needle.split(/\s+/).every(word => haystack.includes(word))
}
