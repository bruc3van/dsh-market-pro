/**
 * Shared pure matching between catalog rows/targets and installed profile
 * packages. Used identically by the browser UI (`client/owned.ts`) and the
 * Host AI discovery tool (`aiSearch.ts`) so both surfaces agree on installed
 * state with zero drift.
 */
import type { MarketCatalog, MarketInstalledPackage, MarketPlugin } from './contract.ts'
import {
  normalizeRepoDirectory,
  packageNameFromInstallSpec,
  parseGitHubInstallSpec,
  parseGitHubRepoSlug,
  type InstallInfo,
} from './installInfo.ts'

export function allCatalogPlugins(catalog: MarketCatalog | null): readonly MarketPlugin[] {
  if (catalog === null) return []
  return [
    ...catalog.items,
    ...(catalog.featured?.entries.map(entry => entry.item) ?? []),
    ...(catalog.subscription?.entries.map(entry => entry.item) ?? []),
  ]
}

export interface CatalogCandidateContext {
  readonly preferredRepo?: string
  readonly ownerRepo?: string
  readonly preferCommand?: boolean
}

const subscriptionOwnersCache = new WeakMap<MarketCatalog, ReadonlyMap<string, string>>()

function recordSubscriptionOwners(
  target: Map<string, string>,
  items: readonly MarketPlugin[],
): void {
  for (const item of items) {
    if (!item.packageName || item.fullName === '') continue
    const pkgKey = item.packageName.toLowerCase()
    if (!target.has(pkgKey)) target.set(pkgKey, item.fullName.toLowerCase())
  }
}

/**
 * Canonical `packageName -> fullName` ownership map (lowercased) derived from
 * `catalog.packageOwners` (full subscription ownership), falling back to
 * `subscription`, `featured`, and `items`.
 */
export function subscriptionOwnersOf(catalog: MarketCatalog | null): ReadonlyMap<string, string> {
  if (catalog === null) return new Map()
  const cached = subscriptionOwnersCache.get(catalog)
  if (cached !== undefined) return cached
  const owners = new Map<string, string>()
  if (catalog.packageOwners !== undefined) {
    for (const [pkg, repo] of Object.entries(catalog.packageOwners)) {
      const pkgKey = pkg.trim().toLowerCase()
      const repoKey = repo.trim().toLowerCase()
      if (pkgKey !== '' && repoKey !== '' && !owners.has(pkgKey)) owners.set(pkgKey, repoKey)
    }
  }
  recordSubscriptionOwners(owners, catalog.subscription?.entries.map(entry => entry.item) ?? [])
  recordSubscriptionOwners(owners, catalog.featured?.entries.map(entry => entry.item) ?? [])
  recordSubscriptionOwners(owners, catalog.items)
  subscriptionOwnersCache.set(catalog, owners)
  return owners
}

function subscriptionOwnersFromPlugins(items: readonly MarketPlugin[]): ReadonlyMap<string, string> {
  const owners = new Map<string, string>()
  recordSubscriptionOwners(owners, items)
  return owners
}

function catalogCandidateRank(
  item: MarketPlugin,
  ctx: CatalogCandidateContext,
): readonly [number, number, number, number] {
  const itemRepo = item.fullName.toLowerCase()
  const preferredRepo = ctx.preferredRepo?.toLowerCase() ?? ''
  const ownerRepo = ctx.ownerRepo?.toLowerCase() ?? ''
  const repoMatchRank = preferredRepo !== ''
    ? (itemRepo === preferredRepo ? 2 : itemRepo === '' ? 1 : 0)
    : 1
  const ownerMatchRank = ownerRepo !== ''
    ? (itemRepo === ownerRepo ? 2 : itemRepo === '' ? 1 : 0)
    : 1
  const packageIdentityRank = item.packageName ? 1 : 0
  const stars = Number.isFinite(item.stars) && item.stars > 0 ? Math.floor(item.stars) : 0
  return [repoMatchRank, ownerMatchRank, packageIdentityRank, stars]
}

function catalogRichnessScore(item: MarketPlugin, preferCommand: boolean): number {
  return (item.icon ? 2 : 0)
    + (preferCommand ? (item.installInfo?.mode === 'command' ? 1 : 0) : (item.categoryZh || item.categoryEn ? 1 : 0))
}

/**
 * Return true only when `candidate` strictly outranks `existing`.
 * Ownership (`preferredRepo` then `ownerRepo`), explicit `packageName`, and
 * stars dominate; metadata richness only breaks ties within the same repo so
 * a later competing repository can never overwrite an earlier hit.
 */
export function isBetterCatalogCandidate(
  candidate: MarketPlugin,
  existing: MarketPlugin,
  ctx: CatalogCandidateContext = {},
): boolean {
  const next = catalogCandidateRank(candidate, ctx)
  const prev = catalogCandidateRank(existing, ctx)
  for (let i = 0; i < next.length; i += 1) {
    if (next[i]! !== prev[i]!) return next[i]! > prev[i]!
  }
  if (candidate.fullName.toLowerCase() !== existing.fullName.toLowerCase()) return false
  const preferCommand = ctx.preferCommand === true
  return catalogRichnessScore(candidate, preferCommand) > catalogRichnessScore(existing, preferCommand)
}

/** `@scope/name` → `name`; a bare name stays itself. */
export function shortName(packageName: string): string {
  return packageName.startsWith('@') ? packageName.slice(packageName.indexOf('/') + 1) : packageName
}

export function uniqueCommandTargets(item: MarketPlugin): InstallInfo['targets'] {
  if (item.installInfo?.mode !== 'command') return []
  const seen = new Set<string>()
  const out: InstallInfo['targets'][number][] = []
  for (const entry of item.installInfo.targets) {
    if (seen.has(entry.install)) continue
    seen.add(entry.install)
    out.push(entry)
  }
  return out
}

/**
 * Index the installed set by every key a catalog row may find it under.
 *
 * 1. Exact package identity (`package:<name>`) — authoritative for subscription
 *    cards and npm install targets.
 * 2. Repository + subdirectory (`repoPath:<owner/name>#<dir>`) — authoritative
 *    for subdirectory / monorepo git targets (`#path:...`).
 * 3. Whole repository (`repo:<owner/name>`) — authoritative for root-repo
 *    packages, plus `subRepo:<owner/name>` as a fallback for catalog-only
 *    repository cards whose installed plugin lives in a subfolder.
 * 4. Short package name (`name:<short>`) — fallback ONLY for packages that
 *    declared no repository at all, and dropped when two installs collide.
 *
 * Uses ASCII `.toLowerCase()` throughout so locale-specific case folding
 * (e.g. `tr-TR` dotless `ı`) cannot break repository/package keys.
 */
export function ownedIndexOf(packages: readonly MarketInstalledPackage[]): ReadonlyMap<string, MarketInstalledPackage> {
  const index = new Map<string, MarketInstalledPackage>()
  const ambiguous = new Set<string>()
  for (const item of packages) {
    // An unreadable package has no version and no slug to match on, and its
    // row already says so in the installed set.
    if (item.error !== '') continue
    const pkgKey = `package:${item.packageName.toLowerCase()}`
    if (!index.has(pkgKey)) index.set(pkgKey, item)
    if (item.repository !== '') {
      const repoKey = item.repository.toLowerCase()
      const dir = item.repositoryDirectory ? normalizeRepoDirectory(item.repositoryDirectory).toLowerCase() : ''
      if (dir !== '') {
        const pathKey = `repoPath:${repoKey}#${dir}`
        if (!index.has(pathKey)) index.set(pathKey, item)
        const subKey = `subRepo:${repoKey}`
        if (!index.has(subKey)) index.set(subKey, item)
      } else {
        const key = `repo:${repoKey}`
        if (!index.has(key)) index.set(key, item)
      }
      continue
    }
    const key = `name:${shortName(item.packageName).toLowerCase()}`
    if (index.has(key)) ambiguous.add(key)
    else index.set(key, item)
  }
  for (const key of ambiguous) index.delete(key)
  return index
}

/** The installed package matching one catalog install target spec, if any. */
export function ownedByTarget(
  index: ReadonlyMap<string, MarketInstalledPackage>,
  spec: string,
): MarketInstalledPackage | undefined {
  const packageName = packageNameFromInstallSpec(spec)
  if (packageName !== '') {
    return index.get(`package:${packageName.toLowerCase()}`)
  }
  const gh = parseGitHubInstallSpec(spec)
  if (gh !== null) {
    const repoKey = gh.repository.toLowerCase()
    if (gh.directory !== '') {
      return index.get(`repoPath:${repoKey}#${gh.directory.toLowerCase()}`)
    }
    return index.get(`repo:${repoKey}`)
  }
  return undefined
}

/** The installed package a catalog row stands for, when there is one. */
export function ownedBy(
  index: ReadonlyMap<string, MarketInstalledPackage>,
  item: MarketPlugin,
  options: {
    allowNameFallback?: boolean
    ownerRepoByPackage?: ReadonlyMap<string, string>
  } = {},
): MarketInstalledPackage | undefined {
  if (item.packageName) return index.get(`package:${item.packageName.toLowerCase()}`)
  const targets = uniqueCommandTargets(item)
  const itemRepo = item.fullName.toLowerCase()
  const isOwnerMismatch = (spec: string, matched: MarketInstalledPackage): boolean => {
    if (itemRepo === '') return false
    if (matched.repository !== '' && matched.repository.toLowerCase() === itemRepo) return false
    const npmPkg = packageNameFromInstallSpec(spec).toLowerCase()
    const ownerRepo = npmPkg !== '' ? options.ownerRepoByPackage?.get(npmPkg) : undefined
    return ownerRepo !== undefined && ownerRepo !== '' && ownerRepo !== itemRepo
  }
  if (targets.length === 1) {
    const spec = targets[0]!.install
    const matched = ownedByTarget(index, spec)
    if (matched !== undefined) {
      const repoMismatch = itemRepo !== '' && matched.repository !== '' && matched.repository.toLowerCase() !== itemRepo
      if (!repoMismatch && !isOwnerMismatch(spec, matched)) return matched
    }
  } else if (targets.length > 1) {
    let repoless: MarketInstalledPackage | undefined
    for (const target of targets) {
      const matched = ownedByTarget(index, target.install)
      if (matched === undefined) continue
      // A multi-target card may list an external companion plugin (whose
      // manifest points to another repository); do not let that mark this
      // repository card as installed.
      if (itemRepo !== '' && matched.repository !== '' && matched.repository.toLowerCase() !== itemRepo) continue
      if (isOwnerMismatch(target.install, matched)) continue
      // A package that declares no repository cannot be told apart from a
      // companion, so it only stands in when none of the card's own packages
      // is installed — otherwise target order would decide which version the
      // card (and its update check) reports.
      if (itemRepo !== '' && matched.repository === '') {
        repoless ??= matched
        continue
      }
      return matched
    }
    if (repoless !== undefined) return repoless
  }
  // When a card names explicit `#path:` or npm package targets and none of them
  // are installed, never fall back to repo/subRepo/short-name matching — that
  // would falsely claim the card from a sibling package in the same monorepo.
  const hasPathTarget = targets.some(target => (parseGitHubInstallSpec(target.install)?.directory ?? '') !== '')
  const allNpmTargets = targets.length > 0 && targets.every(target => packageNameFromInstallSpec(target.install) !== '')
  if (hasPathTarget || allNpmTargets) return undefined

  if (itemRepo !== '') {
    const byRepo = index.get(`repo:${itemRepo}`)
    if (byRepo !== undefined) return byRepo
    if (targets.length === 0) {
      const bySubRepo = index.get(`subRepo:${itemRepo}`)
      if (bySubRepo !== undefined) return bySubRepo
    }
  }
  if (options.allowNameFallback === false) return undefined
  return index.get(`name:${item.name.toLowerCase()}`)
}

/**
 * Whether a multi-target repository card still has targets not yet installed.
 * Single-target cards never offer re-install once owned.
 */
export function hasRemainingTargets(
  index: ReadonlyMap<string, MarketInstalledPackage>,
  item: MarketPlugin,
): boolean {
  if (item.packageName) return false
  const targets = uniqueCommandTargets(item)
  if (targets.length <= 1) return false
  return targets.some(target => ownedByTarget(index, target.install) === undefined)
}

/**
 * Reverse lookup: for each installed package, the catalog card that best
 * describes it (icon, localized title/category/description), using the same
 * {@link ownedBy} rule as the catalog grid. Disambiguates shared targets by
 * exact `pkg.repository`, then subscription ownership, then explicit
 * `packageName`, stars, and first appearance (never last-write-wins).
 */
export function catalogIndexForInstalled(
  packages: readonly MarketInstalledPackage[],
  catalogItems: readonly MarketPlugin[],
  options: { readonly ownerRepoByPackage?: ReadonlyMap<string, string> } = {},
): ReadonlyMap<string, MarketPlugin> {
  const out = new Map<string, MarketPlugin>()
  if (packages.length === 0 || catalogItems.length === 0) return out
  const index = ownedIndexOf(packages)
  const ownerRepoByPackage = options.ownerRepoByPackage ?? subscriptionOwnersFromPlugins(catalogItems)
  const record = (pkg: MarketInstalledPackage, item: MarketPlugin): void => {
    const existing = out.get(pkg.packageName)
    const ctx: CatalogCandidateContext = {
      preferredRepo: pkg.repository,
      ownerRepo: ownerRepoByPackage.get(pkg.packageName.toLowerCase()),
      preferCommand: false,
    }
    if (existing === undefined || isBetterCatalogCandidate(item, existing, ctx)) {
      out.set(pkg.packageName, item)
    }
  }
  for (const item of catalogItems) {
    const targets = item.packageName ? [] : uniqueCommandTargets(item)
    if (targets.length > 1) {
      const itemRepo = item.fullName.toLowerCase()
      let anyMatched = false
      for (const target of targets) {
        const matched = ownedByTarget(index, target.install)
        if (matched === undefined) continue
        if (itemRepo !== '' && matched.repository !== '' && matched.repository.toLowerCase() !== itemRepo) continue
        const npmPkg = packageNameFromInstallSpec(target.install).toLowerCase()
        const ownerRepo = npmPkg !== '' ? ownerRepoByPackage.get(npmPkg) : undefined
        if (itemRepo !== '' && matched.repository === '' && ownerRepo !== undefined && ownerRepo !== '' && ownerRepo !== itemRepo) continue
        record(matched, item)
        anyMatched = true
      }
      if (anyMatched) continue
    }
    const matched = ownedBy(index, item, { ownerRepoByPackage })
    if (matched !== undefined) record(matched, item)
  }
  return out
}

/**
 * Resolve a telemetry candidate (`owner/repo` or package name) to a public
 * catalog target without letting a curated companion target short-circuit an
 * exact match or higher-ranked canonical owner in `catalog.items`.
 */
export function resolvePublicPluginTargetFromCatalog(
  catalog: MarketCatalog | null,
  candidate: string,
): string | null {
  if (catalog === null) return null
  const needle = candidate.trim().toLowerCase()
  if (needle === '') return null
  const curatedItems = [
    ...(catalog.subscription?.entries ?? []).map(entry => entry.item),
    ...(catalog.featured?.entries ?? []).map(entry => entry.item),
  ]
  const matchExact = (item: MarketPlugin): string | null => {
    if (item.fullName.toLowerCase() === needle) return item.fullName
    if (item.packageName?.toLowerCase() === needle) return item.fullName || item.packageName
    return null
  }
  for (const item of curatedItems) {
    const matched = matchExact(item)
    if (matched !== null) return matched
  }
  for (const item of catalog.items) {
    const matched = matchExact(item)
    if (matched !== null) return matched
  }
  const ownerRepoByPackage = subscriptionOwnersOf(catalog)
  const needlePkg = packageNameFromInstallSpec(needle) || needle
  const ownerRepo = ownerRepoByPackage.get(needlePkg)
  let best: MarketPlugin | undefined
  for (const item of [...curatedItems, ...catalog.items]) {
    const hit = (item.installInfo?.targets ?? []).some((target) => {
      const pkg = packageNameFromInstallSpec(target.install).toLowerCase()
      const repo = parseGitHubRepoSlug(target.install, { allowCodeload: true }).toLowerCase()
      return (pkg !== '' && pkg === needle) || (repo !== '' && repo === needle)
    })
    if (!hit) continue
    if (best === undefined || isBetterCatalogCandidate(item, best, { ownerRepo, preferCommand: true })) {
      best = item
    }
  }
  return best === undefined ? null : (best.fullName || candidate.trim())
}
