import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { ChangeResult } from '@deepseek-ai/dsh-api-remotes/client'
import { recentNpmVersionsResultSchema, type RecentNpmVersionsResult } from '../src/contract.ts'
import { createPluginDowngrader, type DowngradeHost } from '../src/client/pluginDowngrade.ts'
import {
  encodeNpmPackagePath,
  listRecentNpmVersionsOnHost,
  resolveRegistryCandidates,
  selectRecentNpmVersions,
  type ListRecentNpmVersionsOptions,
  type PackumentFetchOutcome,
} from '../src/npmVersions.ts'

const ok = <T>(value: T) => ({ ok: true as const, value })
const failed = (message: string) => ({ ok: false as const, error: { message } })

function changeResult(overrides: Partial<ChangeResult> = {}): ChangeResult {
  return {
    changed: true,
    application: 'applied',
    stage: 'install',
    target: 'demo@1.2.0',
    ...overrides,
  }
}

test('selectRecentNpmVersions orders by publish time descending, caps to 5, and classifies relation/compat', () => {
  const packument = {
    'dist-tags': {
      latest: '1.5.0',
      next: '1.6.0-rc.1',
    },
    time: {
      '0.9.0': '2026-01-01T00:00:00.000Z',
      '1.0.0': '2026-02-01T00:00:00.000Z',
      '1.1.0': '2026-03-01T00:00:00.000Z',
      '1.2.0': '2026-04-01T00:00:00.000Z',
      '1.3.0': '2026-05-01T00:00:00.000Z',
      '1.4.0': '2026-06-01T00:00:00.000Z',
      '1.5.0': '2026-07-01T00:00:00.000Z',
      '1.6.0-rc.1': '2026-07-01T00:00:00.000Z', // Same timestamp -> semver tie-breaker puts 1.6.0-rc.1 before 1.5.0
    },
    versions: {
      '0.9.0': { dsh: { bundle: {} } },
      '1.0.0': { dsh: { bundle: {} } },
      '1.1.0': { dsh: { bundle: {} }, engines: { dsh: '>=0.3.0' } },
      '1.2.0': { deprecated: 'Critical bug' }, // no dsh.bundle
      '1.3.0': { dsh: { bundle: {} }, peerDependencies: { '@deepseek-ai/dsh-api-remotes': '<0.2.0' } },
      '1.4.0': { dsh: { bundle: {} } },
      '1.5.0': { dsh: { bundle: {} } },
      '1.6.0-rc.1': { dsh: { bundle: {} } },
      'invalid-ver': { dsh: { bundle: {} } },
    },
  }

  const { versions, totalVersions } = selectRecentNpmVersions(packument, {
    installed: '1.4.0',
    dshVersion: '0.2.2-rc.5',
    limit: 5,
  })

  assert.equal(totalVersions, 8)
  assert.deepEqual(
    versions.map(v => v.version),
    ['1.6.0-rc.1', '1.5.0', '1.4.0', '1.3.0', '1.2.0'],
  )
  assert.equal(versions[0]!.relation, 'newer')
  assert.equal(versions[0]!.prerelease, true)
  assert.deepEqual(versions[0]!.tags, ['next'])
  assert.equal(versions[1]!.relation, 'newer')
  assert.deepEqual(versions[1]!.tags, ['latest'])
  assert.equal(versions[2]!.relation, 'current')
  assert.equal(versions[3]!.relation, 'older')
  assert.deepEqual(versions[3]!.incompatible, {
    direction: 'plugin-too-old',
    requirements: { '@deepseek-ai/dsh-api-remotes': '<0.2.0' },
  })
  assert.equal(versions[4]!.relation, 'older')
  assert.equal(versions[4]!.bundle, false)
  assert.equal(versions[4]!.deprecated, 'Critical bug')
})

test('encodeNpmPackagePath and resolveRegistryCandidates normalize scoped names and deduplicate registries', () => {
  assert.equal(encodeNpmPackagePath('@scope/demo-plugin'), '@scope%2Fdemo-plugin')
  assert.equal(encodeNpmPackagePath('demo-plugin'), 'demo-plugin')

  assert.deepEqual(
    resolveRegistryCandidates({
      registry: 'https://custom.registry.example/npm/',
      fallbackRegistries: ['https://registry.npmmirror.com/', 'https://user:pass@bad.example/'],
      resolved: 'https://custom.registry.example/npm',
    }),
    ['https://custom.registry.example/npm'],
  )
  const config = { registry: null, fallbackRegistries: ['https://registry.npmmirror.com/'] }
  assert.deepEqual(resolveRegistryCandidates({ ...config, resolved: 'https://private.example/npm/' }), ['https://private.example/npm'])
  assert.deepEqual(resolveRegistryCandidates({ ...config, resolved: null }), [])
  assert.deepEqual(resolveRegistryCandidates({ ...config, resolved: 'https://registry.npmjs.org/' }),
    ['https://registry.npmjs.org', 'https://registry.npmmirror.com'])
})

test('listRecentNpmVersionsOnHost handles registry fallback, refusals, and missing host support', async () => {
  const requestedUrls: string[] = []
  const lookup = {
    packageName: '@scope/demo',
    dshVersion: '0.2.2-rc.5',
    pluginManager: () => ({
      listBundles: async () => [
        {
          name: '@scope/demo',
          official: false,
          availability: 'profile',
          version: '1.2.0',
          installed: true,
          source: '1.2.0',
          update: 'registry',
        },
        {
          name: 'git-demo',
          official: false,
          availability: 'profile',
          version: '1.0.0',
          installed: true,
          source: 'git+https://github.com/owner/repo.git#abc',
          update: 'git',
        },
        {
          name: 'official-demo',
          official: true,
          availability: 'installation',
          version: '0.2.2-rc.5',
          installed: true,
        },
      ],
      registries: async () => ({
        registry: 'https://primary.example/',
        fallbackRegistries: ['https://registry.npmjs.org/'],
        resolved: null,
      }),
    }),
    fetchPackument: async (url): Promise<PackumentFetchOutcome> => {
      requestedUrls.push(url)
      if (url.startsWith('https://primary.example/')) {
        return { ok: false, status: 503, reason: 'HTTP 503' }
      }
      return {
        ok: true,
        packument: {
          time: { '1.2.0': '2026-06-01T00:00:00Z', '1.1.0': '2026-05-01T00:00:00Z' },
          versions: {
            '1.2.0': { dsh: { bundle: {} } },
            '1.1.0': { dsh: { bundle: {} } },
          },
        },
      }
    },
  } satisfies ListRecentNpmVersionsOptions
  const listed = await listRecentNpmVersionsOnHost(lookup)
  assert.equal(listed.status, 'listed')
  if (listed.status === 'listed') {
    assert.equal(listed.registry, 'https://registry.npmjs.org')
    assert.deepEqual(listed.versions.map(v => v.version), ['1.2.0', '1.1.0'])
  }
  assert.deepEqual(requestedUrls, [
    'https://primary.example/@scope%2Fdemo',
    'https://registry.npmjs.org/@scope%2Fdemo',
  ])

  const gitRefused = await listRecentNpmVersionsOnHost({
    packageName: 'git-demo',
    pluginManager: () => ({
      listBundles: async () => [{
        name: 'git-demo',
        official: false,
        availability: 'profile',
        version: '1.0.0',
        installed: true,
        source: 'git+https://github.com/owner/repo.git#abc',
        update: 'git',
      }],
    }),
  })
  assert.equal(gitRefused.status, 'refused')
  if (gitRefused.status === 'refused') assert.equal(gitRefused.problem, 'not-npm')

  const officialRefused = await listRecentNpmVersionsOnHost({
    packageName: 'official-demo',
    pluginManager: () => ({
      listBundles: async () => [{
        name: 'official-demo',
        official: true,
        availability: 'installation',
        version: '0.2.2-rc.5',
        installed: true,
      }],
    }),
  })
  assert.equal(officialRefused.status, 'refused')
  if (officialRefused.status === 'refused') assert.equal(officialRefused.problem, 'not-downgradable')

  const all404 = await listRecentNpmVersionsOnHost({
    ...lookup,
    fetchPackument: async () => ({ ok: false, status: 404, reason: 'HTTP 404' }),
  })
  assert.equal(all404.status, 'refused')
  if (all404.status === 'refused') assert.equal(all404.problem, 'not-found')

  const offline = await listRecentNpmVersionsOnHost({ packageName: '@scope/demo' })
  assert.equal(offline.status, 'refused')
  if (offline.status === 'refused') assert.equal(offline.problem, 'unknown')
  const legacy = await listRecentNpmVersionsOnHost({
    ...lookup,
    pluginManager: () => ({ listBundles: lookup.pluginManager().listBundles }),
  })
  assert.equal(legacy.status, 'refused')
  if (legacy.status === 'refused') assert.match(legacy.reason, /pluginManager.registries/)
  assert.equal(requestedUrls.length, 2)
})

test('createPluginDowngrader executes HMR remove+install with saveExact and preserves enabled state', async () => {
  const calls: unknown[][] = []
  const host: DowngradeHost = {
    listBundles: async () => ok([{
      name: 'demo',
      version: '1.3.0',
      installed: true,
      official: false,
      availability: 'profile',
      source: '1.3.0',
      update: 'registry',
      removable: true,
      enabled: true,
    }]),
    removeBundle: async (name) => {
      calls.push(['remove', name])
      return ok(changeResult({ stage: 'remove', target: name }))
    },
    installBundle: async (spec, options) => {
      calls.push(['install', spec, options])
      return ok(changeResult({ stage: 'install', target: spec, version: '1.2.0' }))
    },
  }
  const downgrader = createPluginDowngrader(
    () => host,
    async () => ok<RecentNpmVersionsResult>({
      status: 'listed',
      packageName: 'demo',
      installed: '1.3.0',
      registry: 'https://registry.npmjs.org',
      totalVersions: 3,
      versions: [
        { version: '1.3.0', tags: ['latest'], prerelease: false, bundle: true, relation: 'current' },
        { version: '1.2.1-rc.1', tags: [], prerelease: true, bundle: true, relation: 'older' },
        { version: '1.2.0', tags: [], prerelease: false, bundle: true, relation: 'older' },
        { version: '1.1.0', tags: [], prerelease: false, bundle: true, relation: 'older' },
      ],
    }),
  )

  await downgrader.open('demo')
  assert.equal(downgrader.getSnapshot().phase, 'ready')
  // Prefers non-prerelease older version by default
  assert.equal(downgrader.getSnapshot().selected, '1.2.0')
  // Cannot select current or blocked versions
  downgrader.select('1.3.0')
  assert.equal(downgrader.getSnapshot().selected, '1.2.0')
  downgrader.select('1.1.0')
  assert.equal(downgrader.getSnapshot().selected, '1.1.0')

  await downgrader.confirm()
  assert.equal(downgrader.getSnapshot().phase, 'done')
  assert.equal(downgrader.getSnapshot().revision, 1)
  assert.deepEqual(calls[0], ['remove', 'demo'])
  assert.equal(calls[1]?.[0], 'install')
  assert.equal(calls[1]?.[1], 'demo@1.1.0')
  const installOpts = calls[1]?.[2] as Record<string, unknown>
  assert.equal(installOpts.saveExact, true)
  assert.equal(installOpts.enabled, true)
  assert.equal(installOpts.registry, 'https://registry.npmjs.org')
  assert.deepEqual(installOpts.expected, { name: 'demo', version: '1.1.0' })
  assert.equal(typeof installOpts.requestId, 'string')
})

test('createPluginDowngrader handles no-HMR stop-profile, install rollback, bundle-in-use recovery, and self read-only', async () => {
  // 1. no-HMR stop-profile falls back to direct installBundle without removing first
  const noHmrCalls: string[] = []
  const noHmr = createPluginDowngrader(
    () => ({
      listBundles: async () => ok([{
        name: 'demo', version: '2.0.0', installed: true, official: false, availability: 'profile',
        source: '2.0.0', update: 'registry', removable: true, enabled: false,
      }]),
      removeBundle: async () => {
        noHmrCalls.push('remove')
        return ok(changeResult({ changed: false, application: 'failed', stage: 'remove', error: { code: 'stop-profile' } }))
      },
      installBundle: async (spec) => {
        noHmrCalls.push(`install:${spec}`)
        return ok(changeResult({ application: 'restart-required', stage: 'install', target: spec, restartReason: 'no-hmr' }))
      },
    }),
    async () => ok<RecentNpmVersionsResult>({
      status: 'listed',
      packageName: 'demo',
      installed: '2.0.0',
      registry: 'https://registry.npmmirror.com',
      totalVersions: 2,
      versions: [
        { version: '2.0.0', tags: ['latest'], prerelease: false, bundle: true, relation: 'current' },
        { version: '1.9.0', tags: [], prerelease: false, bundle: true, relation: 'older' },
      ],
    }),
  )
  await noHmr.open('demo')
  await noHmr.confirm()
  assert.deepEqual(noHmrCalls, ['remove', 'install:demo@1.9.0'])
  assert.equal(noHmr.getSnapshot().result?.result.application, 'restart-required')

  // 2. HMR install failure at enable stage removes partial package and restores previous version
  const rollbackCalls: string[] = []
  const rollback = createPluginDowngrader(
    () => ({
      listBundles: async () => ok([{
        name: 'demo', version: '2.0.0', installed: true, official: false, availability: 'profile',
        source: '2.0.0', update: 'registry', removable: true, enabled: true,
      }]),
      removeBundle: async () => {
        rollbackCalls.push('remove')
        return ok(changeResult({ stage: 'remove', target: 'demo' }))
      },
      installBundle: async (spec, options) => {
        assert.equal(options?.registry, spec === 'demo@1.9.0' ? 'https://registry.npmjs.org' : undefined)
        rollbackCalls.push(`install:${spec}`)
        if (spec === 'demo@1.9.0') {
          return ok(changeResult({ changed: true, application: 'failed', stage: 'enable', target: spec, error: { code: 'operation-error', diagnostic: 'load failed' } }))
        }
        return ok(changeResult({ stage: 'install', target: spec }))
      },
    }),
    async () => ok<RecentNpmVersionsResult>({
      status: 'listed',
      packageName: 'demo',
      installed: '2.0.0',
      registry: 'https://registry.npmjs.org',
      totalVersions: 2,
      versions: [
        { version: '2.0.0', tags: ['latest'], prerelease: false, bundle: true, relation: 'current' },
        { version: '1.9.0', tags: [], prerelease: false, bundle: true, relation: 'older' },
      ],
    }),
  )
  await rollback.open('demo')
  await rollback.confirm()
  assert.deepEqual(rollbackCalls, ['remove', 'install:demo@1.9.0', 'remove', 'install:demo@2.0.0'])
  assert.equal(rollback.getSnapshot().result?.restore?.application, 'applied')

  // 3. bundle-in-use restores dropped selection
  let enabledState = true
  const inUse = createPluginDowngrader(
    () => ({
      listBundles: async () => ok([{
        name: 'demo', version: '2.0.0', installed: true, official: false, availability: 'profile',
        source: '2.0.0', update: 'registry', removable: true, enabled: enabledState,
      }]),
      removeBundle: async () => {
        enabledState = false
        return ok(changeResult({ changed: false, application: 'failed', stage: 'remove', error: { code: 'bundle-in-use' } }))
      },
      installBundle: async () => {
        throw new Error('should not install when remove fails with bundle-in-use')
      },
      setBundleEnabled: async (_name, enabled) => {
        enabledState = enabled
        return ok({ application: 'applied' })
      },
    }),
    async () => ok<RecentNpmVersionsResult>({
      status: 'listed',
      packageName: 'demo',
      installed: '2.0.0',
      registry: 'https://registry.npmjs.org',
      totalVersions: 2,
      versions: [
        { version: '2.0.0', tags: ['latest'], prerelease: false, bundle: true, relation: 'current' },
        { version: '1.9.0', tags: [], prerelease: false, bundle: true, relation: 'older' },
      ],
    }),
  )
  await inUse.open('demo')
  await inUse.confirm()
  assert.equal(inUse.getSnapshot().selectionRestore, 'restored')
  assert.equal(enabledState, true)

  // 4. self package stays read-only and never invokes confirm
  let confirmRan = false
  const selfDowngrader = createPluginDowngrader(
    () => ({
      listBundles: async () => { confirmRan = true; return ok([]) },
      removeBundle: async () => { confirmRan = true; return ok(changeResult()) },
      installBundle: async () => { confirmRan = true; return ok(changeResult()) },
    }),
    async () => ok<RecentNpmVersionsResult>({
      status: 'listed',
      packageName: 'dsh-market-pro',
      installed: '1.25.0',
      registry: 'https://registry.npmjs.org',
      totalVersions: 2,
      versions: [
        { version: '1.25.0', tags: ['latest'], prerelease: false, bundle: true, relation: 'current' },
        { version: '1.24.0', tags: [], prerelease: false, bundle: true, relation: 'older' },
      ],
    }),
  )
  await selfDowngrader.open('dsh-market-pro', { self: true })
  assert.equal(selfDowngrader.getSnapshot().isSelf, true)
  assert.equal(selfDowngrader.getSnapshot().selected, '')
  assert.equal(selfDowngrader.getSnapshot().choices.every(choice => !choice.selectable), true)
  await selfDowngrader.confirm()
  assert.equal(confirmRan, false)
})

test('createPluginDowngrader drops stale lookup responses when closed or superseded', async () => {
  let resolveFirst!: (value: { ok: true; value: RecentNpmVersionsResult }) => void
  let callCount = 0
  const downgrader = createPluginDowngrader(
    () => undefined,
    () => {
      callCount += 1
      if (callCount === 1) {
        return new Promise((resolve) => { resolveFirst = resolve })
      }
      return Promise.resolve(ok<RecentNpmVersionsResult>({
        status: 'listed',
        packageName: 'second',
        installed: '2.0.0',
        registry: 'https://registry.npmjs.org',
        totalVersions: 1,
        versions: [{ version: '2.0.0', tags: ['latest'], prerelease: false, bundle: true, relation: 'current' }],
      }))
    },
  )

  const firstPromise = downgrader.open('first')
  await downgrader.open('second')
  resolveFirst(ok({
    status: 'listed',
    packageName: 'first',
    installed: '1.0.0',
    registry: 'https://registry.npmjs.org',
    totalVersions: 1,
    versions: [{ version: '1.0.0', tags: ['latest'], prerelease: false, bundle: true, relation: 'current' }],
  }))
  await firstPromise
  assert.equal(downgrader.getSnapshot().packageName, 'second')
  assert.equal(downgrader.getSnapshot().phase, 'ready')

  downgrader.close()
  assert.equal(downgrader.getSnapshot().phase, 'idle')
})

test('listRecentNpmVersionsOnHost and selectRecentNpmVersions satisfy strict wire schema limits', async () => {
  const manyTags: Record<string, string> = {}
  for (let i = 0; i < 40; i += 1) manyTags[`tag-${String(i)}`] = '1.0.0'
  const overlongVersion = `1.0.0-${'a'.repeat(90)}`
  const { versions } = selectRecentNpmVersions({
    'dist-tags': manyTags,
    time: { '1.0.0': '2026-06-01T00:00:00.000Z', [overlongVersion]: '2026-07-01T00:00:00.000Z' },
    versions: {
      '1.0.0': { dsh: { bundle: {} } },
      [overlongVersion]: { dsh: { bundle: {} } },
    },
  }, { installed: '1.0.0' })
  assert.deepEqual(versions.map(v => v.version), ['1.0.0'])
  assert.equal(versions[0]!.tags.length, 32)

  const longRegistry = `https://registry.example/${'x'.repeat(600)}`
  assert.equal(resolveRegistryCandidates({ registry: longRegistry, fallbackRegistries: [], resolved: null }).includes(longRegistry), false)

  const refused = await listRecentNpmVersionsOnHost({
    packageName: 'demo-plugin',
    pluginManager: () => ({
      listBundles: async () => [{
        name: 'demo-plugin',
        official: false,
        availability: 'profile',
        version: '1.0.0',
        installed: true,
        source: '1.0.0',
        update: 'registry',
      }],
      registries: async () => ({
        registry: 'https://registry.npmjs.org/', fallbackRegistries: ['https://registry.npmmirror.com/'], resolved: null,
      }),
    }),
    fetchPackument: async () => ({ ok: false, reason: 'E'.repeat(1500) }),
  })
  assert.equal(refused.status, 'refused')
  assert.ok(refused.status === 'refused' && refused.reason.length === 2000)
  assert.doesNotThrow(() => recentNpmVersionsResultSchema.parse(refused))
})
