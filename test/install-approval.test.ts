import { test } from 'node:test'
import assert from 'node:assert/strict'
import { expectedNpmTarget } from '../src/installInfo.ts'
import { pendingUpdateBuilds } from '../src/pluginUpdateRecovery.ts'
import { createMarketAiToolDefinition } from '../src/aiTools.ts'
import { createPluginUpdater } from '../src/client/pluginUpdates.ts'

test('only exact npm install specs carry a package identity and version', () => {
  assert.deepEqual(expectedNpmTarget('@scope/pkg@1.0.0-rc.1'), { name: '@scope/pkg', version: '1.0.0-rc.1' })
  assert.deepEqual(expectedNpmTarget('test@1.2.3'), { name: 'test', version: '1.2.3' })
  for (const spec of ['test', 'pkg@latest', '@scope/pkg', 'test@^1.2.3', 'file:./thing', 'github:user/project']) {
    assert.equal(expectedNpmTarget(spec), undefined)
  }
})

test('only an unsuccessful target install with a recoverable selection offers script approval', () => {
  const failure = { step: 'install', result: { application: 'failed', pendingBuilds: ['one', '@two/build'] } }
  assert.deepEqual(pendingUpdateBuilds(failure, '0.2.2-rc.5'), [])
  assert.deepEqual(pendingUpdateBuilds(failure, '0.3.0-rc.1'), ['one', '@two/build'])
  assert.deepEqual(pendingUpdateBuilds({ ...failure, restore: { application: 'applied' } }), ['one', '@two/build'])
  assert.deepEqual(pendingUpdateBuilds({ ...failure, step: 'remove' }), [])
  assert.deepEqual(pendingUpdateBuilds({ ...failure, restore: { application: 'failed' } }), [])
  assert.deepEqual(pendingUpdateBuilds({ ...failure, restore: { application: 'restart-required', restartReason: 'package-moved' } }), [])
  assert.deepEqual(pendingUpdateBuilds({ ...failure, result: { ...failure.result, application: 'applied' } }), [])
})

test('update_plugins rejects unapproved or multi-target approvedBuilds before calling listVersions', async () => {
  let listVersionsCalled = false
  const tool = createMarketAiToolDefinition({
    profile: 'web',
    dshVersion: '0.3.0-rc.1',
    readSettings: () => ({ enabled: true, aiAssistantEnabled: true }),
    readCatalog: async () => ({ catalog: null, stale: false, error: '' }),
    listInstalled: async () => ({ packages: [], error: '' }),
    readMcp: () => ({ managerEntry: null, managerActive: false, unmanaged: [], tools: [], toolsError: '' }),
    pluginManager: () => ({
      listBundles: async () => [{ name: 'pkg-a', version: '1.0.0', installed: true, update: 'registry' }],
      listVersions: async () => {
        listVersionsCalled = true
        return { installed: '1.0.0', registry: 'https://registry.npmjs.org', omitted: 0, versions: [] }
      },
      updateBundle: async () => { throw new Error('unexpected update') },
    }),
    getApprover: () => ({ request: async () => 'allowed-once' }),
  }) as { execute: (args: unknown, exec?: { agent?: unknown }) => Promise<string> }

  await assert.rejects(() => tool.execute({
    action: 'update_plugins',
    updates: [{ packageName: 'pkg-a', version: '2.0.0' }],
    approvedBuilds: ['unreported-build'],
  }, { agent: { id: 'a1' } }), /Only approve pendingBuilds/)
  assert.equal(listVersionsCalled, false)
})

test('startBatch approval retry preserves original item ordering and updates in place', async () => {
  const ok = <T>(value: T) => ({ ok: true as const, value })
  const calls: { name: string; approvedBuilds?: string[] }[] = []
  const updater = createPluginUpdater(() => ({
    listBundles: async () => ok([
      { name: 'pkg-first', version: '1.0.0', installed: true, update: 'registry', enabled: true },
      { name: 'pkg-second', version: '1.0.0', installed: true, update: 'registry', enabled: true },
    ]),
    listVersions: async () => ok({ installed: '1.0.0', registry: 'https://registry.npmjs.org', omitted: 0, versions: [] }),
    updateBundle: async (name, next, options) => {
      calls.push({ name, approvedBuilds: options.approvedBuilds })
      if (name === 'pkg-first' && !options.approvedBuilds?.length) {
        return ok({
          from: '1.0.0',
          to: next,
          step: 'install',
          result: { changed: false, application: 'failed', pendingBuilds: ['native-dep'] },
          restore: { application: 'applied' },
        })
      }
      return ok({ from: '1.0.0', to: next, step: 'install', result: { changed: true, application: 'applied' } })
    },
  }), () => undefined, () => '0.3.0-rc.1')

  await updater.startBatch([
    { packageName: 'pkg-first', installed: '1.0.0', version: '2.0.0', kind: 'registry', source: { registry: 'https://registry.npmjs.org' } },
    { packageName: 'pkg-second', installed: '1.0.0', version: '2.0.0', kind: 'registry', source: { registry: 'https://registry.npmjs.org' } },
  ])

  const initialItems = updater.getSnapshot().batch.items
  assert.deepEqual(initialItems.map(item => [item.packageName, item.status]), [
    ['pkg-first', 'failed'],
    ['pkg-second', 'applied'],
  ])

  await updater.startBatch([], '', initialItems[0]!)
  const retriedItems = updater.getSnapshot().batch.items
  assert.deepEqual(retriedItems.map(item => [item.packageName, item.status]), [
    ['pkg-first', 'applied'],
    ['pkg-second', 'applied'],
  ])
  assert.deepEqual(calls.at(-1), { name: 'pkg-first', approvedBuilds: ['native-dep'] })
})
