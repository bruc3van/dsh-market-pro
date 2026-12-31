import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CN_MIRROR_CATALOG_BASE, DEFAULT_CATALOG_BASE } from '../src/catalog.ts'
import type { MarketCatalog } from '../src/contract.ts'
import {
  NPMMIRROR_REGISTRY,
  OFFICIAL_NPM_REGISTRY,
  canUsePublicNpmmirrorFastPath,
  createPreferredRegistryResolver,
  createVerifiedNpmFallbackResolver,
  resolvePublicAlternateRegistry,
  selectVerifiedNpmFallbackFromPackument,
} from '../src/installFallback.ts'
import { classifyInstallSourceKind, isSafeNpmPackageName } from '../src/installInfo.ts'

test('canUsePublicNpmmirrorFastPath respects explicit host registry, private .npmrc, and fallback plan', () => {
  assert.equal(canUsePublicNpmmirrorFastPath(null), 'none')
  assert.equal(canUsePublicNpmmirrorFastPath(undefined), 'none')
  assert.equal(
    canUsePublicNpmmirrorFastPath({
      registry: 'https://registry.npmjs.org/',
      fallbackRegistries: [NPMMIRROR_REGISTRY],
      resolved: 'https://registry.npmjs.org/',
    }),
    'none',
  )
  assert.equal(
    canUsePublicNpmmirrorFastPath({
      registry: null,
      fallbackRegistries: [NPMMIRROR_REGISTRY],
      resolved: 'https://npm.corp.internal/',
    }),
    'none',
  )
  assert.equal(
    canUsePublicNpmmirrorFastPath({
      registry: null,
      fallbackRegistries: [],
      resolved: OFFICIAL_NPM_REGISTRY,
    }),
    'none',
  )
  assert.equal(
    canUsePublicNpmmirrorFastPath({
      registry: null,
      fallbackRegistries: [NPMMIRROR_REGISTRY],
      resolved: NPMMIRROR_REGISTRY,
    }),
    'npmmirror',
  )
  assert.equal(
    canUsePublicNpmmirrorFastPath({
      registry: null,
      fallbackRegistries: [NPMMIRROR_REGISTRY],
      resolved: OFFICIAL_NPM_REGISTRY,
    }),
    'race',
  )
  assert.equal(
    canUsePublicNpmmirrorFastPath({
      registry: null,
      fallbackRegistries: [NPMMIRROR_REGISTRY],
      resolved: null,
    }),
    'none',
  )
  assert.equal(
    canUsePublicNpmmirrorFastPath({
      registry: null,
      fallbackRegistries: [NPMMIRROR_REGISTRY],
      resolved: 'https://user:secret@npm.corp.internal/',
    }),
    'none',
  )
})

test('createPreferredRegistryResolver uses catalog mirror fast-path, races ping endpoints, and caches outcomes', async () => {
  let activeBase = CN_MIRROR_CATALOG_BASE
  let fetchCalls = 0
  const hostRegistries = {
    registry: null,
    fallbackRegistries: [NPMMIRROR_REGISTRY],
    resolved: OFFICIAL_NPM_REGISTRY,
  }

  // 1. Fast-path when catalog already succeeded via npmmirror (0 ping requests).
  const fastResolver = createPreferredRegistryResolver({
    pluginManager: () => ({ registries: async () => hostRegistries }),
    catalogActiveBase: () => activeBase,
    fetcher: (async () => {
      fetchCalls += 1
      return new Response('{}', { status: 200 })
    }) as typeof fetch,
  })
  assert.equal(await fastResolver.resolve(), NPMMIRROR_REGISTRY)
  assert.equal(fetchCalls, 0)

  // 2. Races npmmirror vs npmjs ping when catalog used jsDelivr; caches winner.
  activeBase = DEFAULT_CATALOG_BASE
  let nowMs = 1_000
  const raceCalls: string[] = []
  const mirrorWins = createPreferredRegistryResolver({
    pluginManager: () => ({ registries: async () => hostRegistries }),
    catalogActiveBase: () => activeBase,
    now: () => nowMs,
    fetcher: (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      raceCalls.push(url)
      if (url.startsWith(NPMMIRROR_REGISTRY)) {
        return new Response('{"pong":true}', { status: 200 })
      }
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 200)
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(timer)
          reject(new DOMException('Aborted', 'AbortError'))
        }, { once: true })
      })
      return new Response('{}', { status: 200 })
    }) as typeof fetch,
  })
  const [first, second] = await Promise.all([mirrorWins.resolve(), mirrorWins.resolve()])
  assert.equal(first, NPMMIRROR_REGISTRY)
  assert.equal(second, NPMMIRROR_REGISTRY)
  assert.equal(raceCalls.length, 2, 'concurrent callers must coalesce into one ping race')
  assert.equal(await mirrorWins.resolve(), NPMMIRROR_REGISTRY)
  assert.equal(raceCalls.length, 2, 'cached winner must avoid re-probing within TTL')

  // 3. Returns null when npmjs wins the ping race.
  const officialWins = createPreferredRegistryResolver({
    pluginManager: () => ({ registries: async () => hostRegistries }),
    catalogActiveBase: () => DEFAULT_CATALOG_BASE,
    fetcher: (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      if (url.startsWith(OFFICIAL_NPM_REGISTRY)) {
        return new Response('{}', { status: 200 })
      }
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 200)
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(timer)
          reject(new DOMException('Aborted', 'AbortError'))
        }, { once: true })
      })
      return new Response('{"pong":true}', { status: 200 })
    }) as typeof fetch,
  })
  assert.equal(await officialWins.resolve(), null)

  // 4. Backs off when both registries fail or time out.
  let failedProbeCount = 0
  const failing = createPreferredRegistryResolver({
    pluginManager: () => ({ registries: async () => hostRegistries }),
    catalogActiveBase: () => DEFAULT_CATALOG_BASE,
    now: () => nowMs,
    failureBackoffMs: 60_000,
    fetcher: (async () => {
      failedProbeCount += 1
      return new Response('error', { status: 503 })
    }) as typeof fetch,
  })
  assert.equal(await failing.resolve(), null)
  assert.equal(failedProbeCount, 2)
  assert.equal(await failing.resolve(), null)
  assert.equal(failedProbeCount, 2, 'backoff suppresses repeat failed probes')
  nowMs += 61_000
  assert.equal(await failing.resolve(), null)
  assert.equal(failedProbeCount, 4)

  // 5. Never overrides corporate/private .npmrc registry.
  let corpFetches = 0
  const corporate = createPreferredRegistryResolver({
    pluginManager: () => ({
      registries: async () => ({
        registry: null,
        fallbackRegistries: [NPMMIRROR_REGISTRY],
        resolved: 'https://npm.corp.internal/',
      }),
    }),
    catalogActiveBase: () => CN_MIRROR_CATALOG_BASE,
    fetcher: (async () => {
      corpFetches += 1
      return new Response('{}', { status: 200 })
    }) as typeof fetch,
  })
  assert.equal(await corporate.resolve(), null)
  assert.equal(corpFetches, 0)
})

test('selectVerifiedNpmFallbackFromPackument enforces bundle, repository ownership, monorepo directory, and compatibility gates', () => {
  const validPackument = {
    'dist-tags': { latest: '0.1.2' },
    versions: {
      '0.1.2': {
        name: '@next-ai-drawio/dsh',
        version: '0.1.2',
        repository: 'git+https://github.com/DayuanJiang/next-ai-draw-io.git',
        dsh: { bundle: { patch: './cordis.patch.yml' } },
        engines: { dsh: '>=0.2.2-rc.1' },
      },
    },
  }
  const found = selectVerifiedNpmFallbackFromPackument(
    validPackument,
    { repository: 'DayuanJiang/next-ai-draw-io', directory: 'packages/dsh-plugin' },
    { packageName: '@next-ai-drawio/dsh', registry: 'https://registry.npmmirror.com', dshVersion: '0.3.0-rc.2', expectedVersion: '0.1.2' },
  )
  assert.deepEqual(found, {
    status: 'found',
    packageName: '@next-ai-drawio/dsh',
    version: '0.1.2',
    spec: '@next-ai-drawio/dsh@0.1.2',
    registry: 'https://registry.npmmirror.com/',
    expectedVersion: '0.1.2',
    versionDiffers: false,
  })

  // Blocks cross-repository name collision (fork hijack such as dsh-boot-animation).
  const forkCollision = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: '0.6.10' },
      versions: {
        '0.6.10': {
          name: 'dsh-boot-animation',
          version: '0.6.10',
          repository: { type: 'git', url: 'git+https://github.com/Alice-Marx/dsh-boot-animation.git' },
          dsh: { bundle: { patch: './cordis.patch.yml' } },
        },
      },
    },
    { repository: 'lxj5820/dsh-boot-animation', directory: '' },
    { packageName: 'dsh-boot-animation', registry: NPMMIRROR_REGISTRY },
  )
  assert.deepEqual(forkCollision, { status: 'none', reason: 'repository-mismatch' })

  // Blocks mismatched monorepo subdirectory when npm declares repository.directory.
  const wrongDir = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: '1.0.0' },
      versions: {
        '1.0.0': {
          name: 'mono-pkg',
          version: '1.0.0',
          repository: { type: 'git', url: 'https://github.com/org/mono.git', directory: 'packages/other' },
          dsh: { bundle: { patch: './cordis.patch.yml' } },
        },
      },
    },
    { repository: 'org/mono', directory: 'packages/dsh-plugin' },
    { packageName: 'mono-pkg', registry: NPMMIRROR_REGISTRY },
  )
  assert.deepEqual(wrongDir, { status: 'none', reason: 'repository-mismatch' })

  // Rejects package lacking dsh.bundle.
  const notBundle = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: '1.0.0' },
      versions: {
        '1.0.0': {
          name: 'plain-lib',
          version: '1.0.0',
          repository: 'https://github.com/org/plain-lib',
        },
      },
    },
    { repository: 'org/plain-lib', directory: '' },
    { packageName: 'plain-lib', registry: NPMMIRROR_REGISTRY },
  )
  assert.deepEqual(notBundle, { status: 'none', reason: 'not-bundle' })

  // Falls back from incompatible latest to newest explicit-compatible historical version and flags versionDiffers.
  const compatFallback = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: '2.0.0' },
      versions: {
        '2.0.0': {
          name: 'demo-plugin',
          version: '2.0.0',
          repository: 'https://github.com/org/demo-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
          engines: { dsh: '>=0.4.0' },
        },
        '1.5.0': {
          name: 'demo-plugin',
          version: '1.5.0',
          repository: 'https://github.com/org/demo-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
          // Omitted engines.dsh must never be guessed as compatible.
        },
        '1.4.0': {
          name: 'demo-plugin',
          version: '1.4.0',
          repository: 'https://github.com/org/demo-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
          engines: { dsh: '>=0.2.2-rc.1 <0.4.0' },
        },
      },
    },
    { repository: 'org/demo-plugin', directory: '' },
    { packageName: 'demo-plugin', registry: NPMMIRROR_REGISTRY, dshVersion: '0.3.0-rc.2', expectedVersion: '2.0.0' },
  )
  assert.deepEqual(compatFallback, {
    status: 'found',
    packageName: 'demo-plugin',
    version: '1.4.0',
    spec: 'demo-plugin@1.4.0',
    registry: NPMMIRROR_REGISTRY,
    expectedVersion: '2.0.0',
    versionDiffers: true,
  })
})

test('createVerifiedNpmFallbackResolver resolves from catalog without explicit packageName and handles 404/network/cache', async () => {
  const catalog: MarketCatalog = {
    items: [
      {
        fullName: 'DayuanJiang/next-ai-draw-io',
        packageName: '@next-ai-drawio/dsh',
        owner: 'DayuanJiang',
        name: 'next-ai-draw-io',
        url: 'https://github.com/DayuanJiang/next-ai-draw-io',
        description: 'Draw.io',
        stars: 37768,
        language: 'TypeScript',
        license: 'MIT',
        pushedAt: '2026-12-30',
        defaultBranch: 'main',
        category: 'utilities',
        categoryZh: '实用工具',
        categoryEn: 'Utilities',
        installInfo: {
          mode: 'command',
          targets: [{ install: 'https://github.com/DayuanJiang/next-ai-draw-io#path:/packages/dsh-plugin', profile: 'web', note: '' }],
          tasks: [],
          requirements: [],
          note: '',
          manual: '',
        },
      },
    ],
    categories: [],
    fetchedAt: '2026-12-30T00:00:00Z',
    refreshedAt: '2026-12-30T00:00:00Z',
    scanned: 1,
  }

  const fetchedUrls: string[] = []
  const resolver = createVerifiedNpmFallbackResolver({
    dshVersion: '0.3.0-rc.2',
    publicCatalog: () => catalog,
    pluginManager: () => ({
      registries: async () => ({
        registry: null,
        fallbackRegistries: [NPMMIRROR_REGISTRY],
        resolved: OFFICIAL_NPM_REGISTRY,
      }),
    }),
    preferredRegistry: async () => NPMMIRROR_REGISTRY,
    fetchPackument: async (url) => {
      fetchedUrls.push(url)
      if (url.includes('@next-ai-drawio%2Fdsh')) {
        return {
          ok: true,
          packument: {
            'dist-tags': { latest: '0.1.2' },
            versions: {
              '0.1.2': {
                name: '@next-ai-drawio/dsh',
                version: '0.1.2',
                repository: 'git+https://github.com/DayuanJiang/next-ai-draw-io.git',
                dsh: { bundle: { patch: './cordis.patch.yml' } },
              },
            },
          },
        }
      }
      return { ok: false, status: 404, reason: 'HTTP 404' }
    },
  })

  // Non-GitHub spec returns not-github without touching the network.
  assert.deepEqual(await resolver.resolve({ spec: 'some-npm-pkg@1.0.0' }), { status: 'none', reason: 'not-github' })
  // Unknown GitHub repo without packageName returns no-candidate-package.
  assert.deepEqual(await resolver.resolve({ spec: 'https://github.com/unknown/repo' }), { status: 'none', reason: 'no-candidate-package' })
  assert.equal(fetchedUrls.length, 0)

  // Resolves catalog candidate and orders npmmirror first; second call hits cache.
  const first = await resolver.resolve({ spec: 'https://github.com/DayuanJiang/next-ai-draw-io#path:/packages/dsh-plugin' })
  assert.equal(first.status, 'found')
  if (first.status === 'found') {
    assert.equal(first.spec, '@next-ai-drawio/dsh@0.1.2')
    assert.equal(first.registry, NPMMIRROR_REGISTRY)
  }
  assert.equal(fetchedUrls[0], 'https://registry.npmmirror.com/@next-ai-drawio%2Fdsh')
  const second = await resolver.resolve({ spec: 'https://github.com/DayuanJiang/next-ai-draw-io#path:/packages/dsh-plugin' })
  assert.deepEqual(second, first)
  assert.equal(fetchedUrls.length, 1)

  // Missing package across all registries yields not-found.
  const missing = await resolver.resolve({ spec: 'https://github.com/org/missing', packageName: 'missing-pkg' })
  assert.deepEqual(missing, { status: 'none', reason: 'not-found' })
})

test('resolvePublicAlternateRegistry isolates private/credentialed registries and deduplicates Host null entries', () => {
  // Corporate explicit registry never falls back to public registries.
  assert.equal(
    resolvePublicAlternateRegistry({
      hostRegistries: { registry: 'https://npm.corp.internal/', fallbackRegistries: [NPMMIRROR_REGISTRY], resolved: 'https://npm.corp.internal/' },
      hasHostRegistriesApi: true,
      usedRegistry: 'https://npm.corp.internal/',
    }),
    null,
  )
  // Corporate or credentialed .npmrc or unresolved null never falls back to public registries.
  for (const resolved of ['https://npm.corp.internal/', 'https://user:token@npm.corp.internal/', null]) {
    assert.equal(
      resolvePublicAlternateRegistry({
        hostRegistries: { registry: null, fallbackRegistries: [NPMMIRROR_REGISTRY], resolved },
        hasHostRegistriesApi: true,
        usedRegistry: null,
      }),
      null,
    )
  }
  // Empty fallbackRegistries disables public fallback.
  assert.equal(
    resolvePublicAlternateRegistry({
      hostRegistries: { registry: null, fallbackRegistries: [], resolved: OFFICIAL_NPM_REGISTRY },
      hasHostRegistriesApi: true,
      usedRegistry: OFFICIAL_NPM_REGISTRY,
    }),
    null,
  )
  // Default Host: npmjs failed alone -> npmmirror.
  assert.equal(
    resolvePublicAlternateRegistry({
      hostRegistries: { registry: null, fallbackRegistries: [NPMMIRROR_REGISTRY], resolved: OFFICIAL_NPM_REGISTRY },
      hasHostRegistriesApi: true,
      usedRegistry: null,
      triedRegistries: [null],
    }),
    NPMMIRROR_REGISTRY,
  )
  // Default Host: Host already tried [npmmirror, null] (where null = official npm) -> no duplicate retry.
  assert.equal(
    resolvePublicAlternateRegistry({
      hostRegistries: { registry: null, fallbackRegistries: [NPMMIRROR_REGISTRY], resolved: OFFICIAL_NPM_REGISTRY },
      hasHostRegistriesApi: true,
      usedRegistry: NPMMIRROR_REGISTRY,
      triedRegistries: [NPMMIRROR_REGISTRY, null],
    }),
    null,
  )
  // Default Host: Host already tried [null, npmmirror] -> no duplicate retry.
  assert.equal(
    resolvePublicAlternateRegistry({
      hostRegistries: { registry: null, fallbackRegistries: [NPMMIRROR_REGISTRY], resolved: OFFICIAL_NPM_REGISTRY },
      hasHostRegistriesApi: true,
      usedRegistry: null,
      triedRegistries: [null, NPMMIRROR_REGISTRY],
    }),
    null,
  )
  // Legacy Host without registries(): allows fallback only for known public registries.
  assert.equal(
    resolvePublicAlternateRegistry({
      hostRegistries: undefined,
      hasHostRegistriesApi: false,
      usedRegistry: undefined,
      triedRegistries: [OFFICIAL_NPM_REGISTRY],
    }),
    NPMMIRROR_REGISTRY,
  )
  assert.equal(
    resolvePublicAlternateRegistry({
      hostRegistries: undefined,
      hasHostRegistriesApi: false,
      usedRegistry: 'https://private.corp.example/npm/',
    }),
    null,
  )
})

test('selectVerifiedNpmFallbackFromPackument enforces plugin-too-old, wildcard engine, length, path-traversal, and directory invariants', () => {
  assert.equal(isSafeNpmPackageName('..'), false)
  assert.equal(isSafeNpmPackageName('.hidden'), false)
  assert.equal(isSafeNpmPackageName('-leading-dash'), false)
  assert.equal(isSafeNpmPackageName('@../escape'), false)
  assert.equal(isSafeNpmPackageName('a'.repeat(215)), false)
  assert.equal(isSafeNpmPackageName('@scope/valid-pkg'), true)
  assert.equal(classifyInstallSourceKind('https://example.com/pkg-1.0.0.tgz?token=abc#frag'), 'tarball')

  // Rejects path-traversal packageName and invalid options.registry.
  assert.deepEqual(
    selectVerifiedNpmFallbackFromPackument({ versions: {} }, { repository: 'org/repo', directory: '' }, { packageName: '..', registry: NPMMIRROR_REGISTRY }),
    { status: 'none', reason: 'no-candidate-package' },
  )
  assert.deepEqual(
    selectVerifiedNpmFallbackFromPackument({ versions: {} }, { repository: 'org/repo', directory: '' }, { packageName: 'valid-pkg', registry: 'https://user:pass@evil.test/' }),
    { status: 'none', reason: 'network' },
  )

  // plugin-too-old must NOT fall back to older releases.
  const pluginTooOld = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: '2.0.0' },
      versions: {
        '2.0.0': {
          name: 'old-plugin',
          version: '2.0.0',
          repository: 'https://github.com/org/old-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
          engines: { dsh: '>=0.2.0 <0.3.0' },
        },
        '1.0.0': {
          name: 'old-plugin',
          version: '1.0.0',
          repository: 'https://github.com/org/old-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
          engines: { dsh: '>=0.2.0' },
        },
      },
    },
    { repository: 'org/old-plugin', directory: '' },
    { packageName: 'old-plugin', registry: NPMMIRROR_REGISTRY, dshVersion: '0.4.0' },
  )
  assert.deepEqual(pluginTooOld, { status: 'none', reason: 'incompatible' })

  // Wildcard engines.dsh ("*" or ">=0.2.0 || *") must NOT qualify as explicit historical fallback.
  const wildcardHistorical = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: '2.0.0' },
      versions: {
        '2.0.0': {
          name: 'wild-plugin',
          version: '2.0.0',
          repository: 'https://github.com/org/wild-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
          engines: { dsh: '>=0.4.0' },
        },
        '1.1.0': {
          name: 'wild-plugin',
          version: '1.1.0',
          repository: 'https://github.com/org/wild-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
          engines: { dsh: '>=0.2.0 || *' },
        },
        '1.0.0': {
          name: 'wild-plugin',
          version: '1.0.0',
          repository: 'https://github.com/org/wild-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
          engines: { dsh: '*' },
        },
      },
    },
    { repository: 'org/wild-plugin', directory: '' },
    { packageName: 'wild-plugin', registry: NPMMIRROR_REGISTRY, dshVersion: '0.3.0' },
  )
  assert.deepEqual(wildcardHistorical, { status: 'none', reason: 'incompatible' })

  // Rejects invalid traversal repository.directory ("../escape"), root-vs-subdir mismatch, and overlong version > 80 chars.
  const invalidDir = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: '1.0.0' },
      versions: {
        '1.0.0': {
          name: 'dir-plugin',
          version: '1.0.0',
          repository: { url: 'https://github.com/org/dir-plugin', directory: '../escape' },
          dsh: { bundle: { patch: './cordis.patch.yml' } },
        },
      },
    },
    { repository: 'org/dir-plugin', directory: 'packages/sub' },
    { packageName: 'dir-plugin', registry: NPMMIRROR_REGISTRY },
  )
  assert.deepEqual(invalidDir, { status: 'none', reason: 'repository-mismatch' })

  const rootVsSubdir = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: '1.0.0' },
      versions: {
        '1.0.0': {
          name: 'sub-plugin',
          version: '1.0.0',
          repository: { url: 'https://github.com/org/mono', directory: 'packages/sub' },
          dsh: { bundle: { patch: './cordis.patch.yml' } },
        },
      },
    },
    { repository: 'org/mono', directory: '' },
    { packageName: 'sub-plugin', registry: NPMMIRROR_REGISTRY },
  )
  assert.deepEqual(rootVsSubdir, { status: 'none', reason: 'repository-mismatch' })

  const longVer = `1.0.0-${'a'.repeat(80)}`
  const overlong = selectVerifiedNpmFallbackFromPackument(
    {
      'dist-tags': { latest: longVer },
      versions: {
        [longVer]: {
          name: 'long-ver-plugin',
          version: longVer,
          repository: 'https://github.com/org/long-ver-plugin',
          dsh: { bundle: { patch: './cordis.patch.yml' } },
        },
      },
    },
    { repository: 'org/long-ver-plugin', directory: '' },
    { packageName: 'long-ver-plugin', registry: NPMMIRROR_REGISTRY },
  )
  assert.deepEqual(overlong, { status: 'none', reason: 'not-found' })
})

test('createVerifiedNpmFallbackResolver blocks monorepo sibling substitution, recovers from stale mirror, respects registry changes and private .npmrc', async () => {
  // 1. Monorepo sibling must NOT be substituted for a different subdirectory.
  const monoCatalog: MarketCatalog = {
    items: [
      {
        fullName: 'owner/mono-no-cross',
        owner: 'owner',
        name: 'mono-no-cross',
        url: 'https://github.com/owner/mono-no-cross',
        description: 'Monorepo',
        stars: 20,
        language: 'TypeScript',
        license: 'MIT',
        pushedAt: '2026-12-30',
        defaultBranch: 'main',
        category: 'utilities',
        categoryZh: '实用工具',
        categoryEn: 'Utilities',
        installInfo: {
          mode: 'command',
          targets: [
            { install: 'mono-alpha-pkg@1.0.0', profile: 'web', note: 'Alpha' },
            { install: `https://github.com/owner/mono-no-cross#${'c'.repeat(40)}&path:packages/other`, profile: 'web', note: 'Other' },
          ],
          tasks: [],
          requirements: [],
          note: '',
          manual: '',
        },
      },
    ],
    featured: {
      titleZh: '精选',
      titleEn: 'Featured',
      updatedAt: '2026-12-30',
      count: 1,
      entries: [{
        reason: '',
        item: {
          fullName: 'owner/mono-no-cross',
          packageName: 'mono-alpha-pkg',
          owner: 'owner',
          name: 'mono-alpha-pkg',
          url: 'https://github.com/owner/mono-no-cross',
          description: 'Alpha',
          stars: 20,
          language: 'TypeScript',
          license: 'MIT',
          pushedAt: '2026-12-30',
          defaultBranch: 'main',
          category: 'utilities',
          categoryZh: '实用工具',
          categoryEn: 'Utilities',
          installInfo: {
            mode: 'command',
            targets: [{ install: 'mono-alpha-pkg@1.0.0', profile: 'web', note: '' }],
            tasks: [],
            requirements: [],
            note: '',
            manual: '',
          },
        },
      }],
    },
    categories: [],
    fetchedAt: '2026-12-30T00:00:00Z',
    refreshedAt: '2026-12-30T00:00:00Z',
    scanned: 1,
  }
  let monoFetches = 0
  const monoResolver = createVerifiedNpmFallbackResolver({
    publicCatalog: () => monoCatalog,
    fetchPackument: async () => { monoFetches += 1; return { ok: false, status: 404, reason: 'HTTP 404' } },
  })
  assert.deepEqual(
    await monoResolver.resolve({ spec: `https://github.com/owner/mono-no-cross#${'c'.repeat(40)}&path:packages/other` }),
    { status: 'none', reason: 'no-candidate-package' },
  )
  assert.equal(monoFetches, 0)

  // 2. Stale npmmirror packument returning not-bundle continues to official npm and succeeds.
  const staleOrder: string[] = []
  let activeHostReg: { registry: string | null; fallbackRegistries: readonly string[]; resolved: string | null } = {
    registry: null,
    fallbackRegistries: [NPMMIRROR_REGISTRY],
    resolved: OFFICIAL_NPM_REGISTRY,
  }
  const staleResolver = createVerifiedNpmFallbackResolver({
    pluginManager: () => ({ registries: async () => activeHostReg }),
    preferredRegistry: async () => NPMMIRROR_REGISTRY,
    fetchPackument: async (url) => {
      staleOrder.push(url)
      if (url.startsWith(NPMMIRROR_REGISTRY)) {
        return {
          ok: true,
          packument: {
            'dist-tags': { latest: '0.1.0' },
            versions: { '0.1.0': { name: 'demo-pkg', version: '0.1.0', repository: 'https://github.com/org/demo-pkg' } },
          },
        }
      }
      return {
        ok: true,
        packument: {
          'dist-tags': { latest: '0.2.0' },
          versions: {
            '0.2.0': {
              name: 'demo-pkg',
              version: '0.2.0',
              repository: 'https://github.com/org/demo-pkg',
              dsh: { bundle: { patch: './cordis.patch.yml' } },
            },
          },
        },
      }
    },
  })
  const recovered = await staleResolver.resolve({ spec: 'https://github.com/org/demo-pkg', packageName: 'demo-pkg' })
  assert.equal(recovered.status, 'found')
  if (recovered.status === 'found') {
    assert.equal(recovered.version, '0.2.0')
    assert.equal(recovered.registry, OFFICIAL_NPM_REGISTRY)
  }
  assert.deepEqual(staleOrder, [
    'https://registry.npmmirror.com/demo-pkg',
    'https://registry.npmjs.org/demo-pkg',
  ])

  // 3. Explicit npmjs Host config preserves official-first order and invalidates previous cache key.
  staleOrder.length = 0
  activeHostReg = {
    registry: OFFICIAL_NPM_REGISTRY,
    fallbackRegistries: [NPMMIRROR_REGISTRY],
    resolved: OFFICIAL_NPM_REGISTRY,
  }
  const explicitOfficial = await staleResolver.resolve({ spec: 'https://github.com/org/demo-pkg', packageName: 'demo-pkg' })
  assert.equal(explicitOfficial.status, 'found')
  assert.deepEqual(staleOrder, ['https://registry.npmjs.org/demo-pkg'])

  // 4. Credentialed private .npmrc must NOT fall back to public registries.
  let privateFetches = 0
  const privateResolver = createVerifiedNpmFallbackResolver({
    pluginManager: () => ({
      registries: async () => ({
        registry: null,
        fallbackRegistries: [NPMMIRROR_REGISTRY],
        resolved: 'https://user:secret@npm.corp.internal/',
      }),
    }),
    fetchPackument: async () => { privateFetches += 1; return { ok: false, status: 404, reason: 'HTTP 404' } },
  })
  assert.deepEqual(
    await privateResolver.resolve({ spec: 'https://github.com/org/demo-pkg', packageName: 'demo-pkg' }),
    { status: 'none', reason: 'network' },
  )
  assert.equal(privateFetches, 0)
})
