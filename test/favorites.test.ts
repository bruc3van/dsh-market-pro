import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, realpath, writeFile, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { boot, initProfile, readProfilePatches } from '@deepseek-ai/dsh-app-boot'
import ConfigEditor from '@deepseek-ai/dsh-config-editor'
import Settings from '@deepseek-ai/dsh-settings'
import SkillRegistry from '@deepseek-ai/dsh-skill'
import TypertRegistry from '@deepseek-ai/dsh-typert-registry'
import * as Market from '../lib/index.js'
import {
  marketFavoritePluginSchema,
  type MarketCatalog,
  type MarketFavoritePlugin,
  type MarketInstalledPackage,
  type MarketPlugin,
} from '../src/contract.ts'
import {
  buildCatalogLookupForFavorites,
  buildFavoriteFromCatalog,
  buildFavoriteFromInstalled,
  buildFavoriteFromOfficial,
  findCatalogItemForFavorite,
  findFavoriteForCatalog,
  findFavoriteForInstalled,
  findFavoriteForPackageName,
  findInstalledForFavorite,
  indexFavorites,
  matchesFavoriteQuery,
  mergeFavorites,
  removeFavoriteById,
} from '../src/favorites.ts'
import { catalogIndexForInstalled, ownedIndexOf, subscriptionOwnersOf } from '../src/ownedMatch.ts'
import {
  adoptFavoritesDomainState,
  initialDomainState,
  initialFavoritesDomainState,
  safeMarketFavoritesDomainSpec,
  safeMarketFavoritesState,
  type SafeMarketDomainState,
  type SafeMarketFavoritesState,
} from '../src/store.ts'
import { createFavoritesController } from '../src/client/favoritesController.ts'

function sampleCatalogPlugin(overrides: Partial<MarketPlugin> = {}): MarketPlugin {
  return {
    fullName: 'alice/dsh-plugin-demo',
    owner: 'alice',
    name: 'dsh-plugin-demo',
    url: 'https://github.com/alice/dsh-plugin-demo',
    description: '示例插件描述',
    descriptionEn: 'Demo plugin description',
    stars: 128,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: '2026-12-01T00:00:00Z',
    defaultBranch: 'main',
    category: 'dev',
    categoryZh: '开发效率',
    categoryEn: 'Development',
    installStatus: 'command',
    installInfo: {
      mode: 'command',
      targets: [{ install: 'dsh-plugin-demo', dshEngine: '>=0.3.0' }],
      tasks: [],
      requirements: [],
    },
    ...overrides,
  }
}

function sampleInstalledPackage(overrides: Partial<MarketInstalledPackage> = {}): MarketInstalledPackage {
  return {
    packageName: 'dsh-plugin-demo',
    version: '1.2.3',
    description: 'Installed demo plugin',
    repository: 'alice/dsh-plugin-demo',
    self: false,
    inBox: false,
    unregistered: false,
    enabled: true,
    entries: [],
    error: '',
    installKind: 'registry',
    heldDown: false,
    ...overrides,
  }
}

test('favorites normalize canonical keys and match bidirectionally between catalog and installed views', () => {
  const catalogItem = sampleCatalogPlugin()
  const installedPkg = sampleInstalledPackage()

  const fromCatalog = buildFavoriteFromCatalog(catalogItem, { starredAt: '2026-12-20T10:00:00Z' })
  assert.ok(fromCatalog)
  assert.equal(fromCatalog.id, 'package:dsh-plugin-demo')
  assert.equal(fromCatalog.packageName, 'dsh-plugin-demo')
  assert.equal(fromCatalog.repository, 'alice/dsh-plugin-demo')
  assert.equal(fromCatalog.snapshot.installSpec, 'dsh-plugin-demo')

  const indexFromCatalog = indexFavorites([fromCatalog])
  assert.equal(findFavoriteForInstalled(indexFromCatalog, installedPkg)?.id, 'package:dsh-plugin-demo')
  assert.equal(findFavoriteForPackageName(indexFromCatalog, 'DSH-PLUGIN-DEMO')?.id, 'package:dsh-plugin-demo')

  const fromInstalled = buildFavoriteFromInstalled(installedPkg, {
    matched: catalogItem,
    starredAt: '2026-12-21T10:00:00Z',
  })
  assert.ok(fromInstalled)
  assert.equal(fromInstalled.id, 'package:dsh-plugin-demo')
  assert.equal(fromInstalled.snapshot.lastVersion, '1.2.3')

  const indexFromInstalled = indexFavorites([fromInstalled])
  assert.equal(findFavoriteForCatalog(indexFromInstalled, catalogItem)?.id, 'package:dsh-plugin-demo')
})

test('favorites merge upgrades repo-level entry to package-level without duplicates and enforces limit', () => {
  const repoOnlyCatalog = sampleCatalogPlugin({
    installStatus: 'none',
    installInfo: undefined,
  })
  const repoFav = buildFavoriteFromCatalog(repoOnlyCatalog, { starredAt: '2026-12-10T00:00:00Z' })
  assert.ok(repoFav)
  assert.equal(repoFav.id, 'repo:alice/dsh-plugin-demo')

  const installedFav = buildFavoriteFromInstalled(sampleInstalledPackage(), {
    starredAt: '2026-12-22T00:00:00Z',
  })
  assert.ok(installedFav)

  const merged = mergeFavorites([repoFav], [installedFav])
  assert.equal(merged.length, 1)
  assert.equal(merged[0]!.id, 'package:dsh-plugin-demo')
  assert.equal(merged[0]!.repository, 'alice/dsh-plugin-demo')
  assert.equal(merged[0]!.snapshot.categoryZh, '开发效率')
  assert.equal(merged[0]!.snapshot.lastVersion, '1.2.3')

  const older = buildFavoriteFromOfficial({ packageName: '@dsh/a', titleEn: 'A' }, { starredAt: '2026-12-01T00:00:00Z' })!
  const middle = buildFavoriteFromOfficial({ packageName: '@dsh/b', titleEn: 'B' }, { starredAt: '2026-12-02T00:00:00Z' })!
  const newest = buildFavoriteFromOfficial({ packageName: '@dsh/c', titleEn: 'C' }, { starredAt: '2026-12-03T00:00:00Z' })!
  const bounded = mergeFavorites([older], [middle, newest], 2)
  assert.deepEqual(bounded.map(item => item.id), ['package:@dsh/c', 'package:@dsh/b'])
})

test('monorepo sibling packages do not falsely match each other in favorites lookup', () => {
  const pkgA = sampleInstalledPackage({
    packageName: '@acme/dsh-alpha',
    repository: 'acme/dsh-monorepo',
    repositoryDirectory: 'packages/alpha',
    installKind: 'git',
  })
  const pkgB = sampleInstalledPackage({
    packageName: '@acme/dsh-beta',
    repository: 'acme/dsh-monorepo',
    repositoryDirectory: 'packages/beta',
    installKind: 'git',
  })
  const catalogB = sampleCatalogPlugin({
    fullName: 'acme/dsh-monorepo',
    owner: 'acme',
    name: 'dsh-beta',
    packageName: '@acme/dsh-beta',
    url: 'https://github.com/acme/dsh-monorepo',
    installInfo: {
      mode: 'command',
      targets: [{ install: 'https://github.com/acme/dsh-monorepo#path:packages/beta' }],
      tasks: [],
      requirements: [],
    },
  })

  const favA = buildFavoriteFromInstalled(pkgA, { starredAt: '2026-12-20T00:00:00Z' })!
  assert.equal(favA.snapshot.installSpec, 'https://github.com/acme/dsh-monorepo#path:packages/alpha')
  const favIndex = indexFavorites([favA])

  assert.equal(findFavoriteForInstalled(favIndex, pkgA)?.id, 'package:@acme/dsh-alpha')
  assert.equal(findFavoriteForInstalled(favIndex, pkgB), undefined)
  assert.equal(findFavoriteForCatalog(favIndex, catalogB), undefined)

  const localPkg = sampleInstalledPackage({
    packageName: 'dsh-local-only',
    repository: '',
    installKind: 'local',
  })
  const localFav = buildFavoriteFromInstalled(localPkg, { starredAt: '2026-12-20T00:00:00Z' })!
  assert.equal(localFav.snapshot.installSpec, undefined)

  // Root-repo named package favorite must not falsely match a #path: sub-package card in the same monorepo.
  const rootPkg = sampleInstalledPackage({
    packageName: '@acme/dsh-root',
    repository: 'acme/dsh-monorepo',
    installKind: 'registry',
  })
  const rootFav = buildFavoriteFromInstalled(rootPkg, { starredAt: '2026-12-20T00:00:00Z' })!
  const rootOnlyIndex = indexFavorites([rootFav])
  const subPathCard = sampleCatalogPlugin({
    fullName: 'acme/dsh-monorepo',
    owner: 'acme',
    name: 'dsh-beta-sub',
    url: 'https://github.com/acme/dsh-monorepo',
    installInfo: {
      mode: 'command',
      targets: [{ install: 'https://github.com/acme/dsh-monorepo#path:packages/beta' }],
      tasks: [],
      requirements: [],
    },
  })
  assert.equal(findFavoriteForCatalog(rootOnlyIndex, subPathCard), undefined)

  // Subdirectory catalog card must not pollute repo-level lookup for an unlisted sibling sub-package.
  const subOnlyCatalog: MarketCatalog = {
    items: [subPathCard],
    categories: [],
    fetchedAt: '2026-12-24T00:00:00Z',
    refreshedAt: '2026-12-24T00:00:00Z',
    scanned: 1,
  }
  const lookup = buildCatalogLookupForFavorites(subOnlyCatalog)
  assert.equal(findCatalogItemForFavorite(lookup, favA), undefined)

  // Multi-target catalog suite must keep repo identity instead of collapsing onto one owned sub-package.
  const multiTargetSuite = sampleCatalogPlugin({
    fullName: 'acme/dsh-suite',
    owner: 'acme',
    name: 'dsh-suite',
    url: 'https://github.com/acme/dsh-suite',
    installInfo: {
      mode: 'command',
      targets: [
        { install: '@acme/suite-a' },
        { install: '@acme/suite-b' },
      ],
      tasks: [],
      requirements: [],
    },
  })
  const suiteFav = buildFavoriteFromCatalog(multiTargetSuite, {
    owned: sampleInstalledPackage({ packageName: '@acme/suite-a', repository: 'acme/dsh-suite', installKind: 'local' }),
    starredAt: '2026-12-24T00:00:00Z',
  })!
  assert.equal(suiteFav.id, 'repo:acme/dsh-suite')
  assert.equal(suiteFav.packageName, undefined)
  assert.equal(suiteFav.snapshot.installSpec, undefined)

  // Merging when existing already contains both repo-level and package-level entries collapses all matches without duplicate ids.
  const repoOnly = buildFavoriteFromCatalog(
    sampleCatalogPlugin({ installStatus: 'none', installInfo: undefined }),
    { starredAt: '2026-12-10T00:00:00Z' },
  )!
  const pkgOnly = buildFavoriteFromInstalled(
    sampleInstalledPackage({ repository: '' }),
    { starredAt: '2026-12-11T00:00:00Z' },
  )!
  const bothFields = buildFavoriteFromInstalled(
    sampleInstalledPackage(),
    { starredAt: '2026-12-12T00:00:00Z' },
  )!
  const deduped = mergeFavorites([repoOnly, pkgOnly], [bothFields])
  assert.equal(deduped.length, 1)
  assert.equal(deduped[0]!.id, 'package:dsh-plugin-demo')

  // Long subdirectory paths containing spaces encode cleanly and pass wire schema validation.
  const longDir = `${'nested dir/'.repeat(28)}leaf`
  const longDirFav = buildFavoriteFromCatalog(sampleCatalogPlugin({
    fullName: 'acme/long-mono',
    owner: 'acme',
    name: 'long-leaf',
    url: 'https://github.com/acme/long-mono',
    installStatus: 'none',
    installInfo: undefined,
  }), {
    owned: sampleInstalledPackage({
      packageName: 'invalid pkg',
      repository: 'acme/long-mono',
      repositoryDirectory: longDir,
      installKind: 'local',
    }),
    starredAt: '2026-12-24T00:00:00Z',
  })
  assert.ok(longDirFav)
  assert.equal(marketFavoritePluginSchema.safeParse(longDirFav).success, true)
})

test('live hydration resolves catalog items, installed state, and query filtering', () => {
  const catalogItem = sampleCatalogPlugin()
  const catalog: MarketCatalog = {
    items: [catalogItem],
    categories: [{ key: 'dev', zh: '开发效率', en: 'Development', count: 1 }],
    fetchedAt: '2026-12-24T00:00:00Z',
    refreshedAt: '2026-12-24T00:00:00Z',
    scanned: 1,
  }
  const installedPkg = sampleInstalledPackage()
  const fav = buildFavoriteFromInstalled(installedPkg, { matched: catalogItem, starredAt: '2026-12-24T01:00:00Z' })!

  const lookup = buildCatalogLookupForFavorites(catalog)
  const resolvedCatalog = findCatalogItemForFavorite(lookup, fav)
  assert.equal(resolvedCatalog?.fullName, 'alice/dsh-plugin-demo')

  const ownedIndex = ownedIndexOf([installedPkg])
  assert.equal(findInstalledForFavorite(ownedIndex, fav, resolvedCatalog)?.packageName, 'dsh-plugin-demo')
  assert.equal(findInstalledForFavorite(new Map(), fav, resolvedCatalog), undefined)

  assert.equal(matchesFavoriteQuery(fav, resolvedCatalog, undefined, '开发效率 demo'), true)
  assert.equal(matchesFavoriteQuery(fav, resolvedCatalog, undefined, 'nonexistent'), false)
  assert.deepEqual(removeFavoriteById([fav], fav.id), [])
})

test('shared install target collisions keep favorites, lastVersion, and catalog lookup on the canonical repository', async () => {
  const ownerRepo = sampleCatalogPlugin({
    fullName: 'ranxianglei/billion-context',
    owner: 'ranxianglei',
    name: 'billion-context',
    url: 'https://github.com/ranxianglei/billion-context',
    stars: 9900,
    icon: undefined,
    installInfo: {
      mode: 'command',
      targets: [{ install: 'billion-context', profile: 'web', note: '' }],
      tasks: [],
      requirements: [],
    },
  })
  const squatterRepo = sampleCatalogPlugin({
    fullName: 'C163q/dsh-bili-upstream-proxy-patch',
    owner: 'C163q',
    name: 'dsh-bili-upstream-proxy-patch',
    url: 'https://github.com/C163q/dsh-bili-upstream-proxy-patch',
    stars: 0,
    icon: 'https://cdn.example.com/squatter.svg',
    installInfo: {
      mode: 'command',
      targets: [{ install: 'billion-context', profile: 'web', note: '' }],
      tasks: [],
      requirements: [],
    },
  })
  const subOwner: MarketPlugin = {
    ...ownerRepo,
    packageName: 'billion-context',
    titleZh: 'Billion Context',
  }
  const catalogWithSub: MarketCatalog = {
    items: [squatterRepo, ownerRepo],
    categories: [],
    featured: { titleZh: '精选', titleEn: 'Featured', updatedAt: '', count: 1, entries: [{ item: subOwner, reason: '' }] },
    fetchedAt: '2026-12-30T00:00:00Z',
    refreshedAt: '2026-12-30T00:00:00Z',
    scanned: 2,
  }
  const ownerRepoByPackage = subscriptionOwnersOf(catalogWithSub)

  // Star-on-uninstall flow: favorite and "lastVersion" land on ranxianglei/billion-context, not C163q.
  const installedOwner = sampleInstalledPackage({
    packageName: 'billion-context',
    version: '0.1.219',
    repository: 'ranxianglei/billion-context',
  })
  const matchedWithRepo = catalogIndexForInstalled(
    [installedOwner],
    [squatterRepo, ownerRepo, subOwner],
    { ownerRepoByPackage },
  ).get('billion-context')
  const favFromUninstall = buildFavoriteFromInstalled(installedOwner, {
    matched: matchedWithRepo,
    starredAt: '2026-12-31T00:00:00Z',
  })!
  assert.equal(favFromUninstall.repository, 'ranxianglei/billion-context')
  assert.equal(favFromUninstall.snapshot.url, 'https://github.com/ranxianglei/billion-context')
  assert.equal(favFromUninstall.snapshot.lastVersion, '0.1.219')

  // Same when installed package omits repository metadata.
  const installedRepoless = sampleInstalledPackage({
    packageName: 'billion-context',
    version: '0.1.219',
    repository: '',
  })
  const matchedRepoless = catalogIndexForInstalled(
    [installedRepoless],
    [squatterRepo, ownerRepo, subOwner],
    { ownerRepoByPackage },
  ).get('billion-context')
  const favRepoless = buildFavoriteFromInstalled(installedRepoless, {
    matched: matchedRepoless,
    starredAt: '2026-12-31T00:00:00Z',
  })!
  assert.equal(favRepoless.repository, 'ranxianglei/billion-context')
  assert.equal(favRepoless.snapshot.lastVersion, '0.1.219')

  // buildCatalogLookupForFavorites favors subscription owner over a competing repo with an icon.
  const lookupWithSub = buildCatalogLookupForFavorites(catalogWithSub)
  assert.equal(
    findCatalogItemForFavorite(lookupWithSub, { ...favFromUninstall, repository: undefined })?.fullName,
    'ranxianglei/billion-context',
  )
  // Explicit favorite.repository wins even when byPackage holds a different repo.
  const syntheticLookup = {
    byPackage: new Map([['billion-context', squatterRepo]]),
    byRepoPath: new Map<string, MarketPlugin>(),
    byRepo: new Map([
      ['ranxianglei/billion-context', ownerRepo],
      ['c163q/dsh-bili-upstream-proxy-patch', squatterRepo],
    ]),
  }
  assert.equal(findCatalogItemForFavorite(syntheticLookup, favFromUninstall)?.fullName, 'ranxianglei/billion-context')
  // A favorite pinned to an absent repo does not degrade onto an unrelated repo card.
  assert.equal(
    findCatalogItemForFavorite(lookupWithSub, { ...favFromUninstall, repository: 'gone/other-repo' }),
    undefined,
  )

  // Without subscription metadata, stars and first appearance prevent last-write-wins overwrite.
  const catalogNoSub: MarketCatalog = {
    items: [ownerRepo, squatterRepo],
    categories: [],
    fetchedAt: '2026-12-30T00:00:00Z',
    refreshedAt: '2026-12-30T00:00:00Z',
    scanned: 2,
  }
  assert.equal(
    findCatalogItemForFavorite(buildCatalogLookupForFavorites(catalogNoSub), { ...favFromUninstall, repository: undefined })?.fullName,
    'ranxianglei/billion-context',
  )
  const catalogTieNoSub: MarketCatalog = {
    items: [{ ...ownerRepo, stars: 0 }, { ...squatterRepo, stars: 0 }],
    categories: [],
    fetchedAt: '2026-12-30T00:00:00Z',
    refreshedAt: '2026-12-30T00:00:00Z',
    scanned: 2,
  }
  assert.equal(
    findCatalogItemForFavorite(buildCatalogLookupForFavorites(catalogTieNoSub), { ...favFromUninstall, repository: undefined })?.fullName,
    'ranxianglei/billion-context',
  )

  // Starring the owner repo must not light up the competing repo card in catalog lookup.
  const favIndex = indexFavorites([favFromUninstall])
  assert.equal(findFavoriteForCatalog(favIndex, ownerRepo, { ownerRepoByPackage })?.id, 'package:billion-context')
  assert.equal(findFavoriteForCatalog(favIndex, squatterRepo, { ownerRepoByPackage }), undefined)
  const repolessFavIndex = indexFavorites([{ ...favFromUninstall, repository: undefined }])
  assert.equal(findFavoriteForCatalog(repolessFavIndex, ownerRepo, { ownerRepoByPackage })?.id, 'package:billion-context')
  assert.equal(findFavoriteForCatalog(repolessFavIndex, squatterRepo, { ownerRepoByPackage }), undefined)

  // Installed package from owner repo must not attach to a favorite pinned to the competing repo.
  const squatterFav = buildFavoriteFromCatalog(squatterRepo, {
    owned: installedOwner,
    ownerRepoByPackage,
    starredAt: '2026-12-31T00:00:00Z',
  })!
  assert.equal(squatterFav.id, 'repo:c163q/dsh-bili-upstream-proxy-patch')
  assert.equal(squatterFav.packageName, undefined)
  assert.equal(squatterFav.snapshot.lastVersion, undefined)
  assert.equal(squatterFav.repository, 'C163q/dsh-bili-upstream-proxy-patch')
  assert.equal(findInstalledForFavorite(ownedIndexOf([installedOwner]), squatterFav, squatterRepo, { ownerRepoByPackage }), undefined)
  assert.equal(findInstalledForFavorite(ownedIndexOf([installedRepoless]), squatterFav, squatterRepo, { ownerRepoByPackage }), undefined)

  // Legacy competing favorite carrying colliding packageName must not falsely star the canonical installed package.
  const legacyCollidingFav: MarketFavoritePlugin = {
    id: 'package:billion-context',
    packageName: 'billion-context',
    repository: 'C163q/dsh-bili-upstream-proxy-patch',
    source: 'catalog',
    starredAt: '2026-12-30T00:00:00Z',
    snapshot: { name: 'dsh-bili-upstream-proxy-patch', installSpec: 'billion-context' },
  }
  assert.equal(findFavoriteForInstalled(indexFavorites([legacyCollidingFav]), installedOwner), undefined)

  // Starring the competing repo card when canonical owner is already starred keeps both entries isolated.
  let backing: readonly MarketFavoritePlugin[] = [favFromUninstall]
  const controller = createFavoritesController({
    list: async () => ({ favorites: backing, durable: true }),
    upsert: async ({ items }) => {
      backing = mergeFavorites(backing, items)
      return { favorites: backing, durable: true }
    },
    remove: async ({ id }) => {
      backing = removeFavoriteById(backing, id)
      return { favorites: backing, durable: true }
    },
  })
  await controller.load()
  const starSquatter = await controller.toggle(
    squatterFav,
    index => findFavoriteForCatalog(index, squatterRepo, { ownerRepoByPackage }),
  )
  assert.equal(starSquatter.ok, true)
  assert.equal(starSquatter.starred, true)
  assert.equal(controller.getSnapshot().favorites.length, 2)
  assert.equal(
    findFavoriteForCatalog(controller.getSnapshot().index, ownerRepo, { ownerRepoByPackage })?.id,
    'package:billion-context',
  )
  assert.equal(
    findFavoriteForCatalog(controller.getSnapshot().index, squatterRepo, { ownerRepoByPackage })?.id,
    'repo:c163q/dsh-bili-upstream-proxy-patch',
  )
  assert.equal(
    controller.getSnapshot().favorites.find(entry => entry.id === 'package:billion-context')?.snapshot.lastVersion,
    '0.1.219',
  )
})

test('favorites domain schema validates wire bounds, defaults empty, and adopts stored records safely', () => {
  assert.equal(safeMarketFavoritesDomainSpec.name, 'safe_market_favorites')
  const emptyParsed = safeMarketFavoritesState.parse({})
  assert.deepEqual(emptyParsed.favorites, [])

  const diskFav = buildFavoriteFromOfficial({ packageName: '@dsh/from-disk' }, { starredAt: '2026-12-20T00:00:00Z' })!
  const memFav = buildFavoriteFromOfficial({ packageName: '@dsh/from-mem' }, { starredAt: '2026-12-21T00:00:00Z' })!

  const adopted = adoptFavoritesDomainState(
    { favorites: [memFav] },
    { favorites: [diskFav] },
  )
  assert.deepEqual(adopted.favorites.map(entry => entry.id), ['package:@dsh/from-mem', 'package:@dsh/from-disk'])

  const adoptedFromEmpty = adoptFavoritesDomainState(
    {} as SafeMarketFavoritesState,
    { favorites: [diskFav] },
  )
  assert.deepEqual(adoptedFromEmpty.favorites.map(entry => entry.id), ['package:@dsh/from-disk'])

  assert.equal(
    marketFavoritePluginSchema.safeParse({
      id: 'package:dsh-bad-url',
      packageName: 'dsh-bad-url',
      source: 'catalog',
      starredAt: '2026-12-24T00:00:00Z',
      snapshot: { name: 'bad', url: 'javascript:alert(1)' },
    }).success,
    false,
  )
})

test('favoritesController serializes mutations, supports undo, and rolls back failed writes', async () => {
  let backing: readonly MarketFavoritePlugin[] = []
  let failNextWrite = false
  const controller = createFavoritesController({
    list: async () => ({ favorites: backing, durable: true }),
    upsert: async ({ items }) => {
      if (failNextWrite) {
        failNextWrite = false
        throw new Error('storage full')
      }
      backing = mergeFavorites(backing, items)
      return { favorites: backing, durable: true }
    },
    remove: async ({ id }) => {
      if (failNextWrite) {
        failNextWrite = false
        throw new Error('remove rejected')
      }
      backing = removeFavoriteById(backing, id)
      return { favorites: backing, durable: true }
    },
  })

  await controller.load()
  assert.equal(controller.getSnapshot().status, 'ready')
  assert.equal(controller.getSnapshot().favorites.length, 0)

  const favA = buildFavoriteFromCatalog(sampleCatalogPlugin(), { starredAt: '2026-12-24T01:00:00Z' })!
  const addOutcome = await controller.toggle(favA)
  assert.equal(addOutcome.ok, true)
  assert.equal(addOutcome.starred, true)
  assert.equal(controller.getSnapshot().favorites.length, 1)

  const removeOutcome = await controller.toggle(favA)
  assert.equal(removeOutcome.ok, true)
  assert.equal(removeOutcome.starred, false)
  assert.equal(removeOutcome.removed?.id, favA.id)
  assert.equal(controller.getSnapshot().favorites.length, 0)

  // Undo restores the removed entry.
  const undoOutcome = await controller.add([removeOutcome.removed!])
  assert.equal(undoOutcome.ok, true)
  assert.equal(controller.getSnapshot().favorites.length, 1)

  // Failure rolls back optimistic state cleanly while keeping ready list non-blank.
  failNextWrite = true
  const failedRemove = await controller.remove(favA.id)
  assert.equal(failedRemove.ok, false)
  assert.match(failedRemove.error ?? '', /remove rejected/)
  assert.equal(controller.getSnapshot().status, 'ready')
  assert.equal(controller.getSnapshot().error, '')
  assert.equal(controller.getSnapshot().favorites.length, 1)

  // Concurrent double-toggle evaluates latest state inside the serialized mutation queue.
  await controller.remove(favA.id)
  assert.equal(controller.getSnapshot().favorites.length, 0)
  const [firstToggle, secondToggle] = await Promise.all([
    controller.toggle(favA),
    controller.toggle(favA),
  ])
  assert.equal(firstToggle.ok, true)
  assert.equal(firstToggle.starred, true)
  assert.equal(secondToggle.ok, true)
  assert.equal(secondToggle.starred, false)
  assert.equal(controller.getSnapshot().favorites.length, 0)

  // Failed write on an empty ready list stays 'ready' with empty error so empty state still renders.
  failNextWrite = true
  const failedEmptyAdd = await controller.add([favA])
  assert.equal(failedEmptyAdd.ok, false)
  assert.equal(controller.getSnapshot().status, 'ready')
  assert.equal(controller.getSnapshot().error, '')
  assert.equal(controller.getSnapshot().favorites.length, 0)
})

test('favoritesController guards overlapping force loads and never stalls in loading after a write error', async () => {
  let resolveFirstList!: (value: { favorites: readonly MarketFavoritePlugin[]; durable: boolean }) => void
  let resolveSecondList!: (value: { favorites: readonly MarketFavoritePlugin[]; durable: boolean }) => void
  let listCalls = 0
  const favNew = buildFavoriteFromOfficial({ packageName: '@dsh/newest' }, { starredAt: '2026-12-24T05:00:00Z' })!
  const favOld = buildFavoriteFromOfficial({ packageName: '@dsh/stale' }, { starredAt: '2026-12-20T05:00:00Z' })!

  const controller = createFavoritesController({
    list: () => {
      listCalls += 1
      if (listCalls === 1) return new Promise(resolve => { resolveFirstList = resolve })
      return new Promise(resolve => { resolveSecondList = resolve })
    },
    upsert: async () => { throw new Error('disk offline') },
    remove: async () => ({ favorites: [], durable: true }),
  })

  const load1 = controller.load(true)
  assert.equal(controller.getSnapshot().status, 'loading')
  const load2 = controller.load(true)
  resolveSecondList({ favorites: [favNew], durable: true })
  await load2
  assert.deepEqual(controller.getSnapshot().favorites.map(entry => entry.id), ['package:@dsh/newest'])

  // Stale first load resolves afterwards and must not overwrite the newer snapshot.
  resolveFirstList({ favorites: [favOld], durable: true })
  await load1
  assert.deepEqual(controller.getSnapshot().favorites.map(entry => entry.id), ['package:@dsh/newest'])

  // Write failure during an initial loading state must transition to 'error', never back to 'loading'.
  let releaseLoading!: (value: { favorites: readonly MarketFavoritePlugin[]; durable: boolean }) => void
  const loadingController = createFavoritesController({
    list: () => new Promise(resolve => { releaseLoading = resolve }),
    upsert: async () => { throw new Error('write refused') },
    remove: async () => ({ favorites: [], durable: true }),
  })
  const pendingLoad = loadingController.load()
  assert.equal(loadingController.getSnapshot().status, 'loading')
  const failedAdd = await loadingController.add([favNew])
  assert.equal(failedAdd.ok, false)
  assert.equal(loadingController.getSnapshot().status, 'error')
  assert.match(loadingController.getSnapshot().error, /write refused/)
  releaseLoading({ favorites: [], durable: true })
  await pendingLoad
})

test('built market persists starred plugins in dedicated safe_market_favorites domain without touching safe_market catalog cache', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'safe-market-favorites-')))
  const previousHome = process.env.DSH_HOME
  const previousTelemetry = process.env.DSH_MARKET_TELEMETRY
  const contexts: Array<{ fiber: { dispose(): Promise<void> } }> = []
  let catalogDiskState: SafeMarketDomainState = { ...initialDomainState }
  let favoritesDiskState: SafeMarketFavoritesState = { ...initialFavoritesDomainState }
  let catalogWrites = 0
  let favoritesWrites = 0
  const openDomains = new Set<string>()
  let favoritesCloseCalls = 0

  process.env.DSH_HOME = home
  process.env.DSH_MARKET_TELEMETRY = '0'
  try {
    const dir = join(home, 'application-profile', 'fav-test')
    initProfile(dir, ['test-market-bundle'])
    const bundle = join(dir, 'node_modules', 'test-market-bundle')
    await mkdir(bundle, { recursive: true })
    await writeFile(join(home, 'package.json'), '{"name":"market-fav-test"}\n')
    await writeFile(join(bundle, 'package.json'), JSON.stringify({
      name: 'test-market-bundle', version: '1.0.0', dsh: { bundle: { patch: 'cordis.patch.yml' } },
    }))
    await writeFile(join(bundle, 'cordis.patch.yml'), JSON.stringify([{ insert: [
      { id: 'config-editor', name: 'cordis:editor' },
      { id: 'settings', name: 'cordis:settings' },
      { id: 'skills', name: 'cordis:skills' },
      { id: 'typert', name: 'cordis:typert' },
      { id: 'market', name: 'cordis:market', config: { profile: 'fav-test', enabled: false } },
    ] }]))
    await writeFile(join(dir, 'cordis.yml'), '[]\n')

    const profile = {
      name: 'fav-test',
      startedBundles: ['test-market-bundle'],
      dir,
      patchPath: join(dir, 'cordis.patch.yml'),
      installAnchor: join(home, 'package.json'),
      cwd: home,
      home,
      overlays: [],
      overlayPaths: [],
      telemetryDisabledEnv: undefined,
    }

    const startHost = async () => {
      const ctx = await boot('fav-test', join(dir, 'cordis.yml'), readProfilePatches('fav-test', profile), ctx => {
        ctx.provide('profileContext', profile)
        ctx.provide('appReady', { onReady: listener => { listener(); return () => {} } })
        ctx.provide('storageDomain', {
          open: async (spec: { name: string }) => {
            if (openDomains.has(spec.name)) throw new Error(`already-open: ${spec.name}`)
            openDomains.add(spec.name)
            if (spec.name === 'safe_market_favorites') {
              return {
                name: spec.name,
                global: {
                  get: () => favoritesDiskState,
                  set: async (next: SafeMarketFavoritesState) => {
                    favoritesWrites += 1
                    favoritesDiskState = next
                  },
                },
                close: async () => {
                  favoritesCloseCalls += 1
                  openDomains.delete(spec.name)
                },
              }
            }
            return {
              name: spec.name,
              global: {
                get: () => catalogDiskState,
                set: async (next: SafeMarketDomainState) => {
                  catalogWrites += 1
                  catalogDiskState = next
                },
              },
              close: async () => {
                openDomains.delete(spec.name)
              },
            }
          },
        })
        Object.assign(ctx.loader.builtins, {
          editor: ConfigEditor,
          settings: Settings,
          skills: SkillRegistry,
          typert: TypertRegistry,
          market: Market,
        })
      })
      contexts.push(ctx)
      await ctx.loader.await()
      return ctx.get('dshMarketPro') as {
        listFavorites(): Promise<{ favorites: readonly MarketFavoritePlugin[]; durable: boolean }>
        upsertFavorites(request: { items: readonly MarketFavoritePlugin[] }): Promise<{ favorites: readonly MarketFavoritePlugin[]; durable: boolean }>
        removeFavorite(request: { id: string }): Promise<{ favorites: readonly MarketFavoritePlugin[]; durable: boolean }>
      }
    }

    const first = await startHost()
    // Dedicated favorites domain opens lazily; boot alone does not touch it.
    assert.equal(openDomains.has('safe_market_favorites'), false)

    const initial = await first.listFavorites()
    assert.equal(initial.durable, true)
    assert.deepEqual(initial.favorites, [])
    assert.equal(openDomains.has('safe_market_favorites'), true)

    const fav = buildFavoriteFromInstalled(sampleInstalledPackage(), {
      matched: sampleCatalogPlugin(),
      starredAt: '2026-12-24T12:00:00Z',
    })!
    const afterAdd = await first.upsertFavorites({ items: [fav] })
    assert.equal(afterAdd.durable, true)
    assert.equal(afterAdd.favorites.length, 1)
    assert.equal(afterAdd.favorites[0]!.id, 'package:dsh-plugin-demo')
    assert.equal(favoritesWrites, 1)
    assert.equal(catalogWrites, 0, 'favorite mutations must never rewrite safe_market.json catalog cache')

    await contexts.pop()!.fiber.dispose()
    assert.equal(openDomains.has('safe_market_favorites'), false)
    assert.equal(favoritesCloseCalls, 1)

    // Clearing safe_market catalog cache must not affect safe_market_favorites.
    catalogDiskState = { ...initialDomainState }

    const second = await startHost()
    const reloaded = await second.listFavorites()
    assert.equal(reloaded.durable, true)
    assert.equal(reloaded.favorites.length, 1)
    assert.equal(reloaded.favorites[0]!.snapshot.lastVersion, '1.2.3')

    const afterRemove = await second.removeFavorite({ id: fav.id })
    assert.equal(afterRemove.favorites.length, 0)
    assert.equal(favoritesWrites, 2)
    assert.equal(catalogWrites, 0)
    await contexts.pop()!.fiber.dispose()
    assert.equal(favoritesCloseCalls, 2)

    const third = await startHost()
    const afterThirdBoot = await third.listFavorites()
    assert.deepEqual(afterThirdBoot.favorites, [])
    // Removing a non-existent id must be a no-op with zero extra disk writes.
    const writesBeforeNoop = favoritesWrites
    await third.removeFavorite({ id: 'package:does-not-exist' })
    assert.equal(favoritesWrites, writesBeforeNoop)
    assert.ok((await readFile(join(home, 'package.json'), 'utf8')).includes('market-fav-test'))
  } finally {
    for (const ctx of contexts.reverse()) await ctx.fiber.dispose()
    if (previousHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previousHome
    if (previousTelemetry === undefined) delete process.env.DSH_MARKET_TELEMETRY
    else process.env.DSH_MARKET_TELEMETRY = previousTelemetry
    await rm(home, { recursive: true, force: true })
  }
})

test('favorites domain disposal never deadlocks while open is pending, rejects post-dispose writes, and keeps memory clean on persist error', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'safe-market-fav-lifecycle-')))
  const previousHome = process.env.DSH_HOME
  const previousTelemetry = process.env.DSH_MARKET_TELEMETRY
  const contexts: Array<{ fiber: { dispose(): Promise<void> } }> = []
  let favoritesDiskState: SafeMarketFavoritesState = { ...initialFavoritesDomainState }
  let failNextSet = false
  let pendingFavoritesOpen = false
  let resolvePendingOpen!: () => void
  let favoritesClosed = 0

  process.env.DSH_HOME = home
  process.env.DSH_MARKET_TELEMETRY = '0'
  try {
    const dir = join(home, 'application-profile', 'fav-life')
    initProfile(dir, ['test-market-bundle'])
    const bundle = join(dir, 'node_modules', 'test-market-bundle')
    await mkdir(bundle, { recursive: true })
    await writeFile(join(home, 'package.json'), '{"name":"market-fav-life"}\n')
    await writeFile(join(bundle, 'package.json'), JSON.stringify({
      name: 'test-market-bundle', version: '1.0.0', dsh: { bundle: { patch: 'cordis.patch.yml' } },
    }))
    await writeFile(join(bundle, 'cordis.patch.yml'), JSON.stringify([{ insert: [
      { id: 'config-editor', name: 'cordis:editor' },
      { id: 'settings', name: 'cordis:settings' },
      { id: 'skills', name: 'cordis:skills' },
      { id: 'typert', name: 'cordis:typert' },
      { id: 'market', name: 'cordis:market', config: { profile: 'fav-life', enabled: false } },
    ] }]))
    await writeFile(join(dir, 'cordis.yml'), '[]\n')
    const profile = {
      name: 'fav-life',
      startedBundles: ['test-market-bundle'],
      dir,
      patchPath: join(dir, 'cordis.patch.yml'),
      installAnchor: join(home, 'package.json'),
      cwd: home,
      home,
      overlays: [],
      overlayPaths: [],
      telemetryDisabledEnv: undefined,
    }

    const startHost = async () => {
      const ctx = await boot('fav-life', join(dir, 'cordis.yml'), readProfilePatches('fav-life', profile), ctx => {
        ctx.provide('profileContext', profile)
        ctx.provide('appReady', { onReady: listener => { listener(); return () => {} } })
        ctx.provide('storageDomain', {
          open: async (spec: { name: string }) => {
            if (spec.name === 'safe_market_favorites') {
              if (pendingFavoritesOpen) {
                await new Promise<void>(resolve => { resolvePendingOpen = resolve })
              }
              return {
                name: spec.name,
                global: {
                  get: () => favoritesDiskState,
                  set: async (next: SafeMarketFavoritesState) => {
                    if (failNextSet) {
                      failNextSet = false
                      throw new Error('ENOSPC')
                    }
                    favoritesDiskState = next
                  },
                },
                close: async () => { favoritesClosed += 1 },
              }
            }
            return {
              name: spec.name,
              global: { get: () => initialDomainState, set: async () => {} },
              close: async () => {},
            }
          },
        })
        Object.assign(ctx.loader.builtins, {
          editor: ConfigEditor,
          settings: Settings,
          skills: SkillRegistry,
          typert: TypertRegistry,
          market: Market,
        })
      })
      contexts.push(ctx)
      await ctx.loader.await()
      return ctx
    }

    // 1. Disposing while storageDomain.open(safe_market_favorites) is pending must not deadlock and must close the late handle.
    pendingFavoritesOpen = true
    const ctx1 = await startHost()
    const market1 = ctx1.get('dshMarketPro') as {
      listFavorites(): Promise<{ favorites: readonly MarketFavoritePlugin[]; durable: boolean }>
      upsertFavorites(request: { items: readonly MarketFavoritePlugin[] }): Promise<{ favorites: readonly MarketFavoritePlugin[]; durable: boolean }>
    }
    const pendingList = market1.listFavorites()
    await new Promise(resolve => setTimeout(resolve, 10))
    const disposing = ctx1.fiber.dispose()
    await new Promise(resolve => setTimeout(resolve, 10))
    resolvePendingOpen()
    await Promise.all([pendingList, disposing])
    contexts.pop()
    assert.equal(favoritesClosed, 1)

    // 2. Post-dispose writes reject instead of mutating memory.
    const fav = buildFavoriteFromOfficial({ packageName: '@dsh/life-test' }, { starredAt: '2026-12-24T00:00:00Z' })!
    await assert.rejects(market1.upsertFavorites({ items: [fav] }), /disposed/)

    // 3. Failed disk write leaves host memory clean (no dirty cached entry).
    pendingFavoritesOpen = false
    const ctx2 = await startHost()
    const market2 = ctx2.get('dshMarketPro') as {
      listFavorites(): Promise<{ favorites: readonly MarketFavoritePlugin[]; durable: boolean }>
      upsertFavorites(request: { items: readonly MarketFavoritePlugin[] }): Promise<{ favorites: readonly MarketFavoritePlugin[]; durable: boolean }>
    }
    await market2.listFavorites()
    failNextSet = true
    await assert.rejects(market2.upsertFavorites({ items: [fav] }), /ENOSPC/)
    const afterFailedWrite = await market2.listFavorites()
    assert.deepEqual(afterFailedWrite.favorites, [])
  } finally {
    for (const ctx of contexts.reverse()) await ctx.fiber.dispose()
    if (previousHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previousHome
    if (previousTelemetry === undefined) delete process.env.DSH_MARKET_TELEMETRY
    else process.env.DSH_MARKET_TELEMETRY = previousTelemetry
    await rm(home, { recursive: true, force: true })
  }
})
