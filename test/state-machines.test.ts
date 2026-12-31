import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { Context } from '@deepseek-ai/cordis'
import type { ChangeResult, PluginUpdateResult, PluginVersion, PluginVersionList } from '@deepseek-ai/dsh-api-remotes/client'
import { createClientCatalogCache } from '../src/client/catalogCache.ts'
import { createDirectInstaller, type InstallHost } from '../src/client/directInstall.ts'
import { createPluginUpdater, type UpdateHost } from '../src/client/pluginUpdates.ts'
import { getPluginManager, invalidatePluginManagerCache, reflectRemote } from '../src/client/pluginManager.ts'
import { createHostFolderOpener } from '../src/client/folderOpener.ts'
import { createPluginDowngrader } from '../src/client/pluginDowngrade.ts'
import { INITIAL_SEARCH_DOCK_STATE, NARROW_SCROLL_MAX_WIDTH, resolveNarrowScrollState, stepSearchDock } from '../src/client/useSearchDock.ts'
import { previousCalendarMonth } from '../src/client/rows.ts'
import { classifyPendingSweep } from '../src/installed.ts'
import { createMarketAiToolDefinition, type HostPluginManagerUpdateFace } from '../src/aiTools.ts'
import { createMarketAiMcpToolDefinition, type MarketAiMcpToolDeps } from '../src/aiMcpTools.ts'
import { buildMarketSkillContent } from '../src/aiSkill.ts'
import type { MarketCatalog, RecentNpmVersionsResult } from '../src/contract.ts'
import type { ManagedMcpInspection } from '../src/mcp.ts'
import { en, type SafeMarketLocaleKey } from '../src/client/locales.ts'
import { createTestRenderer, findAll, loadClientBundle, textOf } from './support/react-test-harness.ts'

const ok = <T>(value: T) => ({ ok: true as const, value })

function makeCatalog(refreshedAt: string): MarketCatalog {
  return {
    items: [{
      fullName: 'owner/demo',
      owner: 'owner',
      name: 'demo',
      packageName: 'dsh-demo',
      url: 'https://github.com/owner/demo',
      description: 'Demo plugin',
      stars: 42,
      language: 'TypeScript',
      license: 'MIT',
      pushedAt: '2026-11-01T00:00:00.000Z',
      defaultBranch: 'main',
      category: 'tools',
      categoryZh: '工具',
      categoryEn: 'Tools',
      installStatus: 'command',
    }],
    categories: [{ key: 'tools', zh: '工具', en: 'Tools', count: 1 }],
    fetchedAt: refreshedAt,
    refreshedAt,
    scanned: 1,
  }
}

test('DirectInstaller exposes recovering state, avoids dirty frames on start, and does not strand queue when cancel is refused', async () => {
  // 1. Recovering flag is observable while waitForInstall is in flight.
  let resolveWait!: (value: { ok: true; value: { application: 'applied' } }) => void
  const recoveringInstaller = createDirectInstaller(() => ({
    inspect: async () => ok({ status: 'accepted', registry: null }),
    installBundle: async () => { throw new Error('Network dropped') },
    cancelInstall: async () => ok({ status: 'cancelled' }),
    waitForInstall: () => new Promise(resolve => { resolveWait = resolve }),
  }) as InstallHost)

  await recoveringInstaller.start('demo@1.0.0')
  assert.equal(recoveringInstaller.getSnapshot().phase, 'unknown')
  assert.equal(recoveringInstaller.getSnapshot().recovering, false)

  const recovery = recoveringInstaller.recover()
  assert.equal(recoveringInstaller.getSnapshot().recovering, true)
  resolveWait(ok({ application: 'applied' }))
  await recovery
  assert.equal(recoveringInstaller.getSnapshot().phase, 'done')
  assert.equal(recoveringInstaller.getSnapshot().recovering, false)

  // 2. Starting a new run after done emits no intermediate frame with stale phase + empty spec.
  const frames: Array<{ phase: string; spec: string }> = []
  recoveringInstaller.subscribe(() => {
    const snap = recoveringInstaller.getSnapshot()
    frames.push({ phase: snap.phase, spec: snap.spec })
  })
  const simpleInstaller = createDirectInstaller(() => ({
    inspect: async () => ok({ status: 'accepted', registry: null }),
    installBundle: async () => ok({ application: 'applied' }),
    cancelInstall: async () => ok({ status: 'cancelled' }),
    waitForInstall: async () => ok(null),
  }) as InstallHost)
  await simpleInstaller.start('first@1.0.0')
  const observed: Array<{ phase: string; spec: string }> = []
  simpleInstaller.subscribe(() => {
    const snap = simpleInstaller.getSnapshot()
    observed.push({ phase: snap.phase, spec: snap.spec })
  })
  await simpleInstaller.start(['second@1.0.0', 'third@1.0.0'])
  assert.equal(observed[0]?.phase, 'checking')
  assert.equal(observed[0]?.spec, 'second@1.0.0')

  // 3. When cancelInstall is refused by the host, stopped resets so subsequent queue items still install.
  let finishFirst!: (value: { ok: true; value: { application: 'applied' } }) => void
  const calls: string[] = []
  const cancelRefusedInstaller = createDirectInstaller(() => ({
    inspect: async () => ok({ status: 'accepted', registry: null }),
    installBundle: (spec: string) => {
      calls.push(spec)
      if (spec === 'one@1.0.0') return new Promise(resolve => { finishFirst = resolve })
      return Promise.resolve(ok({ application: 'applied' as const }))
    },
    cancelInstall: async () => ({ ok: false as const, error: { message: 'too-late' } }),
    waitForInstall: async () => ok(null),
  }) as InstallHost)

  const pending = cancelRefusedInstaller.start(['one@1.0.0', 'two@1.0.0'])
  await new Promise(resolve => setImmediate(resolve))
  await cancelRefusedInstaller.cancel()
  assert.equal(cancelRefusedInstaller.getSnapshot().phase, 'installing')
  finishFirst(ok({ application: 'applied' }))
  await pending
  assert.deepEqual(calls, ['one@1.0.0', 'two@1.0.0'])
  assert.equal(cancelRefusedInstaller.getSnapshot().phase, 'done')

  // 4. Calling start() while cancelling is ignored by busy() and does not clear stopped.
  let finishCancelled!: (value: { ok: true; value: { application: 'applied' } }) => void
  const cancelCalls: string[] = []
  const cancelGuardInstaller = createDirectInstaller(() => ({
    inspect: async () => ok({ status: 'accepted', registry: null }),
    installBundle: (spec: string) => {
      cancelCalls.push(spec)
      if (spec === 'first@1.0.0') return new Promise(resolve => { finishCancelled = resolve })
      return Promise.resolve(ok({ application: 'applied' as const }))
    },
    cancelInstall: async () => ok({ status: 'cancelled' }),
    waitForInstall: async () => ok(null),
  }) as InstallHost)

  const cancellingRun = cancelGuardInstaller.start(['first@1.0.0', 'second@1.0.0'])
  await new Promise(resolve => setImmediate(resolve))
  await cancelGuardInstaller.cancel()
  assert.equal(cancelGuardInstaller.getSnapshot().phase, 'cancelling')
  await cancelGuardInstaller.start(['other@1.0.0'])
  finishCancelled(ok({ application: 'applied' }))
  await cancellingRun
  assert.deepEqual(cancelCalls, ['first@1.0.0'])
})

test('PluginUpdater close and startBatch clear stale single-update fields completely', async () => {
  const outcome: PluginUpdateResult = {
    from: '1.0.0',
    to: '2.0.0',
    step: 'install',
    result: { changed: true, application: 'applied', stage: 'install', target: 'demo@2.0.0' },
  }
  const version = (number: string): PluginVersion => ({ version: number, tags: [], prerelease: false, bundle: true })
  const listed = (versions: PluginVersion[]): PluginVersionList => ({
    status: 'listed',
    installed: '1.0.0',
    registry: 'https://registry.npmjs.org/',
    attempts: [],
    versions,
    omitted: 0,
  })
  const updater = createPluginUpdater(() => ({
    listBundles: async () => ok([{ name: 'demo', version: '1.0.0', installed: true, update: 'registry' }]),
    listVersions: async () => ok(listed([version('2.0.0')])),
    updateBundle: async () => ok(outcome),
  }) as UpdateHost, () => undefined)

  await updater.check('demo')
  assert.equal(updater.getSnapshot().phase, 'ready')
  assert.equal(updater.getSnapshot().packageName, 'demo')
  assert.equal(updater.getSnapshot().choices.length, 1)

  updater.close()
  const afterClose = updater.getSnapshot()
  assert.equal(afterClose.phase, 'idle')
  assert.equal(afterClose.packageName, '')
  assert.equal(afterClose.installed, '')
  assert.equal(afterClose.choices.length, 0)
  assert.equal(afterClose.selected, '')
  assert.equal(afterClose.result, undefined)
  assert.equal(afterClose.step, undefined)
})

test('ClientCatalogCache explicit state transitions handle fresh reuse, invalidation, and stale error fallback', async () => {
  let clock = Date.parse('2026-11-22T00:00:00.000Z')
  let calls = 0
  let shouldFail = false
  let hostHasCatalog = true
  const cache = createClientCatalogCache(async () => {
    calls += 1
    if (shouldFail) throw new Error('offline')
    if (!hostHasCatalog) return { catalog: null, stale: false, error: 'mirror unreachable' }
    return { catalog: makeCatalog(new Date(clock).toISOString()), stale: false, error: '' }
  }, () => clock)

  assert.equal(cache.peek(), null)
  const first = await cache.load(false)
  assert.equal(first.stale, false)
  assert.equal(calls, 1)

  // Fresh cache hit does not re-fetch.
  clock += 1_000
  const second = await cache.load(false)
  assert.equal(second, first)
  assert.equal(calls, 1)

  // Invalidated cache preserves peeked snapshot and degrades to stale on network error.
  cache.invalidate()
  assert.equal(cache.peek(), first)
  shouldFail = true
  const degraded = await cache.load(false)
  assert.equal(calls, 2)
  assert.equal(degraded.stale, true)
  assert.equal(degraded.catalog, first.catalog)
  assert.equal(degraded.error, 'offline')

  // A restarted Host may reply successfully at the RPC level with no catalog of its own.
  shouldFail = false
  hostHasCatalog = false
  assert.deepEqual(await cache.load(true), { catalog: first.catalog, stale: true, error: 'mirror unreachable' })
  assert.equal(cache.peek()?.stale, true)
  hostHasCatalog = true
  assert.equal((await cache.load(false)).stale, false)
  assert.equal(calls, 4)
})

test('Market retries an initial settings failure before loading the online catalog', async (t) => {
  const { apply, MarketSection } = await loadClientBundle(`
    export { apply } from './src/client/index.ts'
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const ctx = new Context()
  const translate = (key: SafeMarketLocaleKey, params?: { reason?: string }) => en[key].replace('{reason}', params?.reason ?? '')
  const settings = { enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: true, includePrereleaseUpdates: false }
  let settingsReads = 0
  let catalogReads = 0
  let resolveRetry!: (result: { ok: true; value: typeof settings }) => void
  let injectMain!: () => Record<string, unknown>
  t.mock.method(console, 'error', () => {})
  ctx.provide('locale', { bind: () => translate, register: () => () => {} })
  ctx.provide('slots', {
    inject: (_name: string, register: () => () => void) => register(),
    register: (slot: { name: string; inject: () => Record<string, unknown> }) => {
      if (slot.name === 'main') injectMain = slot.inject
      return () => {}
    },
  })
  ctx.provide('layout', { selectPanel: () => {} })
  ctx.provide('remote', { $mount: async () => () => {}, $on: () => () => {} })
  ctx.provide('remote.dshMarketPro', {
    getSettings: () => ++settingsReads === 1
      ? Promise.resolve({ ok: false, error: { code: 'unavailable', message: 'settings offline' } })
      : new Promise(resolve => { resolveRetry = resolve }),
    describe: async () => ok({ profile: 'web', version: '1.21.7' }),
    getCatalog: async () => {
      catalogReads += 1
      return ok({ catalog: makeCatalog('2026-11-22T00:00:00.000Z'), stale: false, error: '' })
    },
    listInstalled: async () => ok({ packages: [], profile: 'web', error: '' }),
  })
  const ready = { phase: 'ready', byId: {}, items: [] }
  const list = { getSnapshot: () => ready, subscribe: () => () => {} }
  ctx.provide('workspaces', { list })
  ctx.provide('sessions', { list })
  ctx.provide('uiWorkspace', {})

  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const testWindow = Object.assign(new EventTarget(), { setInterval: () => 0, clearInterval: () => {} })
  Object.defineProperty(globalThis, 'window', { configurable: true, value: testWindow })
  const plugin = ctx.plugin((scope: Context) => apply(scope))
  try {
    await plugin.await()
    const main = injectMain()
    const element = createElement(MarketSection, {
      ...main,
      useScope: (select: (snapshot: unknown) => unknown) => select((main.hooks as { scope: { getSnapshot: () => unknown } }).scope.getSnapshot()),
      t: translate,
    })
    const renderer = createTestRenderer()
    const failed = renderer.render(element)
    renderer.flushEffects()
    assert.match(textOf(findAll(failed, node => node.props.role === 'alert')[0]!), /settings offline/)
    assert.equal(catalogReads, 0)

    findAll(failed, node => node.type === 'button' && textOf(node) === en.retry)[0]!.props.onClick()
    assert.equal(settingsReads, 2)
    assert.equal(findAll(renderer.render(element), node => node.props.role === 'alert').length, 0)
    assert.equal(catalogReads, 0)

    const finishOlderRead = resolveRetry
    ctx.emit('connection/reset')
    assert.equal(settingsReads, 3)
    resolveRetry(ok(settings))
    finishOlderRead(ok({ ...settings, enabled: false }))
    await new Promise(resolve => setImmediate(resolve))
    renderer.render(element)
    renderer.flushEffects()
    assert.equal(catalogReads, 1)
  } finally {
    await plugin.dispose()
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})

test('Skills picker keeps the install target exclusive and reports directory selection errors', async () => {
  const { SkillsView, seedFeaturedSkills, FEATURED_SKILLS } = await loadClientBundle(`
    export { SkillsView } from './src/client/SkillsView.tsx'
    export { seedFeaturedSkills } from './src/client/featuredCatalog.ts'
    export { FEATURED_SKILLS } from './src/skillsFeatured.ts'
  `)
  seedFeaturedSkills(FEATURED_SKILLS)
  let failPick!: (error: Error) => void
  let installCalls = 0
  let agentCalls = 0
  const renderer = createTestRenderer()
  const element = createElement(SkillsView, {
    t: (key: SafeMarketLocaleKey, params?: { reason?: string }) => en[key].replace('{reason}', params?.reason ?? ''),
    skillsSession: { getSnapshot: () => 'ready', subscribe: () => () => {} },
    listSkills: async () => ({ skills: [], cwd: '/workspace/old', complete: true, error: '' }),
    canOpenFolder: async () => false,
    openFolder: async () => {},
    pickProjectDir: () => new Promise((_, reject) => { failPick = reject }),
    installFeaturedSkill: async () => { installCalls += 1 },
    onAskAiInstall: async () => { agentCalls += 1; return false },
  })
  const button = (key: SafeMarketLocaleKey) => findAll(renderer.render(element), node =>
    node.type === 'button' && textOf(node) === en[key]).at(-1)!

  renderer.render(element)
  renderer.flushEffects()
  await new Promise(resolve => setImmediate(resolve))
  button('direct.install').props.onClick()
  const projectRadio = findAll(renderer.render(element), node => node.type === 'input' && node.props.value === 'project-dsh')[0]!
  projectRadio.props.onChange()
  button('skills.featured.chooseProjectDir').props.onClick()

  const install = button('skills.featured.installNow')
  const ask = button('skills.featured.askAi')
  assert.equal(install.props.disabled, true)
  assert.equal(ask.props.disabled, true)
  install.props.onClick()
  ask.props.onClick()
  assert.equal(installCalls, 0)
  assert.equal(agentCalls, 0)

  failPick(new Error('permission denied'))
  await new Promise(resolve => setImmediate(resolve))
  const errors = findAll(renderer.render(element), node => node.props['data-error'] === 'true').map(textOf)
  assert.ok(errors.includes('Could not choose a project directory: permission denied'))
  assert.equal(button('skills.featured.chooseProjectDir').props.disabled, false)
})

test('dsh_market_pro emits explicit machine-readable status, outcome, and nextStep for Agent workflows', async () => {
  const catalog = makeCatalog('2026-11-22T00:00:00.000Z')
  let updateApp: 'applied' | 'restart-required' | 'failed' = 'failed'
  let versions: PluginVersion[] = [{ version: '2.0.0', prerelease: false, bundle: true }]
  const manager: HostPluginManagerUpdateFace = {
    listBundles: async () => [
      { name: 'alpha', version: '1.0.0', installed: true, update: 'registry' },
    ],
    listVersions: async () => ({
      status: 'listed',
      installed: '1.0.0',
      registry: 'https://registry.npmjs.org/',
      versions,
    }),
    updateBundle: async (name, to) => ({
      from: '1.0.0',
      to,
      step: 'install',
      result: { changed: updateApp !== 'failed', application: updateApp, ...(updateApp === 'failed' ? { error: { code: 'boom' } } : {}) },
    }),
  }

  const tool = createMarketAiToolDefinition({
    profile: 'web',
    readSettings: () => ({ enabled: true, aiAssistantEnabled: true }),
    readCatalog: async () => ({ catalog, stale: false, error: '' }),
    listInstalled: async () => ({ packages: [], profile: 'web', error: '' }),
    readMcp: () => ({ managerEntry: null, managerActive: false, unmanaged: [], tools: [], toolsError: '' }),
    pluginManager: () => manager,
    getApprover: () => ({ request: async () => 'allowed-once' }),
  })
  const exec = (args: unknown) => (tool.execute as (a: unknown, e?: unknown) => Promise<string>)(args, { agent: {} })

  const checked = JSON.parse(await exec({ action: 'check_updates' }))
  assert.equal(checked.status, 'updates-available')
  assert.match(checked.nextStep, /update_plugins/)

  const missing = JSON.parse(await exec({ action: 'check_updates', target: 'missing' }))
  assert.equal(missing.status, 'nothing-to-check')
  assert.deepEqual(missing.notFound, ['missing'])

  const mixedCheck = JSON.parse(await exec({ action: 'check_updates', targets: ['alpha', 'missing'] }))
  assert.equal(mixedCheck.status, 'updates-available')
  assert.deepEqual(mixedCheck.notFound, ['missing'])
  assert.match(mixedCheck.nextStep, /notFound/)

  // All failed must explicitly report outcome: 'failed' (never mislead the agent via updated: true alone).
  const allFailed = JSON.parse(await exec({ action: 'update_plugins', updates: [
    { packageName: 'alpha', version: '2.0.0' },
    { packageName: 'missing', version: '2.0.0' },
  ] }))
  assert.equal(allFailed.outcome, 'failed')
  assert.equal(allFailed.updated, true)
  assert.match(allFailed.nextStep, /no plugins were updated/i)
  assert.equal(allFailed.unavailable[0].packageName, 'missing')
  assert.match(allFailed.nextStep, /unavailable confirmed versions/)

  updateApp = 'restart-required'
  const needsRestart = JSON.parse(await exec({ action: 'update_plugins', updates: [{ packageName: 'alpha', version: '2.0.0' }] }))
  assert.equal(needsRestart.outcome, 'restart-required')
  assert.equal(needsRestart.restartRequired, true)
  assert.match(needsRestart.nextStep, /restart/i)

  updateApp = 'applied'
  const applied = JSON.parse(await exec({ action: 'update_plugins', updates: [{ packageName: 'alpha', version: '2.0.0' }] }))
  assert.equal(applied.outcome, 'applied')
  assert.equal(applied.restartRequired, false)

  const partiallyUnavailable = JSON.parse(await exec({ action: 'update_plugins', updates: [
    { packageName: 'alpha', version: '2.0.0' },
    { packageName: 'missing', version: '2.0.0' },
  ] }))
  assert.equal(partiallyUnavailable.outcome, 'partial-failure')
  assert.equal(partiallyUnavailable.summary.applied, 1)
  assert.equal(partiallyUnavailable.unavailable[0].packageName, 'missing')
  assert.match(partiallyUnavailable.nextStep, /unavailable confirmed versions/)

  versions = []
  const current = JSON.parse(await exec({ action: 'check_updates', target: 'alpha' }))
  assert.equal(current.status, 'up-to-date')
  assert.equal(current.upToDateCount, 1)

  // Partial check failure alongside available updates mentions errors in nextStep.
  const partialManager: HostPluginManagerUpdateFace = {
    listBundles: async () => [
      { name: 'alpha', version: '1.0.0', installed: true, update: 'registry' },
      { name: 'broken', version: '1.0.0', installed: true, update: 'registry' },
    ],
    listVersions: async (name) => name === 'alpha'
      ? {
          status: 'listed',
          installed: '1.0.0',
          registry: 'https://registry.npmjs.org/',
          versions: [{ version: '2.0.0', prerelease: false, bundle: true }],
        }
      : { status: 'refused', reason: 'registry timeout' },
    updateBundle: manager.updateBundle,
  }
  const partialTool = createMarketAiToolDefinition({
    profile: 'web',
    readSettings: () => ({ enabled: true, aiAssistantEnabled: true }),
    readCatalog: async () => ({ catalog, stale: false, error: '' }),
    listInstalled: async () => ({ packages: [], profile: 'web', error: '' }),
    readMcp: () => ({ managerEntry: null, managerActive: false, unmanaged: [], tools: [], toolsError: '' }),
    pluginManager: () => partialManager,
    getApprover: () => ({ request: async () => 'allowed-once' }),
  })
  const partialChecked = JSON.parse(await (partialTool.execute as (a: unknown) => Promise<string>)({ action: 'check_updates' }))
  assert.equal(partialChecked.status, 'updates-available')
  assert.equal(partialChecked.errors.length, 1)
  assert.match(partialChecked.nextStep, /errors/)

  // Detail single and batch return explicit status.
  const detailFound = JSON.parse(await exec({ action: 'detail', target: 'dsh-demo' }))
  assert.equal(detailFound.status, 'found')
  const detailMissing = JSON.parse(await exec({ action: 'detail', target: 'nonexistent-pkg' }))
  assert.equal(detailMissing.status, 'not-found')
  const detailPartial = JSON.parse(await exec({ action: 'detail', targets: ['dsh-demo', 'nonexistent-pkg'] }))
  assert.equal(detailPartial.status, 'partial')
})

test('dsh_mcp_pro emits explicit outcome and nextStep across install and toggle actions', async () => {
  const inspection: ManagedMcpInspection = {
    managerEntry: 'mcp-manager',
    managerActive: true,
    settingsWritable: true,
    settingsRevision: 1,
    managed: [{
      name: 'context7',
      transport: 'streamable-http',
      target: 'https://mcp.context7.com/mcp',
      enabled: false,
      state: 'disabled',
      toolCount: 0,
      credentialRefs: [],
      identityKey: 'http:https://mcp.context7.com/mcp',
    }],
    unmanaged: [],
    tools: [],
    takenNames: ['context7'],
  }
  const deps: MarketAiMcpToolDeps = {
    profile: 'web',
    readSettings: () => ({ enabled: true, aiAssistantEnabled: true }),
    inspectMcp: () => inspection,
    findExistingFeaturedMcp: (_input, current) => current.managed[0],
    installMcp: async (plan) => ({
      name: plan.name,
      source: plan.source,
      transport: plan.transport,
      preview: plan.preview,
      enabled: plan.enabled,
      connection: { state: 'connected', toolCount: 3 },
      credentialRefs: [],
      configuredCredentials: [],
      missingCredentials: [],
    }),
    setMcpEnabled: async (name, enabled) => ({ name, enabled }),
    getApprover: () => ({ request: async () => 'allowed-once' }),
  }
  const tool = createMarketAiMcpToolDefinition(deps)
  const exec = (args: unknown) => (tool.execute as (a: unknown, e?: unknown) => Promise<string>)(args, { agent: {} })

  const toggleNeeded = JSON.parse(await exec({ action: 'install_featured', featuredId: 'context7', enabled: true }))
  assert.equal(toggleNeeded.outcome, 'already-configured-toggle-needed')

  const installedCustom = JSON.parse(await exec({
    action: 'install_custom',
    name: 'my-http',
    transport: 'streamable-http',
    url: 'https://example.com/mcp',
  }))
  assert.equal(installedCustom.outcome, 'installed-connected')

  const enabled = JSON.parse(await exec({ action: 'set_enabled', name: 'context7', enabled: true }))
  assert.equal(enabled.outcome, 'enabled')
  assert.equal(enabled.updated, true)
  assert.match(enabled.nextStep, /list_configured/)
})

test('built-in unified market-pro skill contains no stray blank-line runs and defers state branching to tool guidance', () => {
  const marketSkill = buildMarketSkillContent('web')
  assert.equal(marketSkill.includes('\n\n\n'), false)
  // Per-outcome handling lives in each tool's own `<tool_guidance>`, so the skill
  // only tells the Agent to branch on it instead of repeating every state.
  assert.match(marketSkill, /`outcome` \/ `status`/)
  assert.match(marketSkill, /<tool_guidance>/)
  assert.doesNotMatch(marketSkill, /updates-available|already-configured-toggle-needed/)
  assert.match(marketSkill, /set_enabled/)
  assert.match(marketSkill, /dsh_skills_pro/)
})

test('classifyPendingSweep explicitly distinguishes completed, legacy, held, and orphaned uninstall records', () => {
  const manifestWithDep = { dependencies: { demo: '^1.0.0' }, dsh: { profile: { bundles: [] } } }
  const manifestWithBundle = { dependencies: {}, dsh: { profile: { bundles: ['demo'] } } }
  const cleanManifest = { dependencies: {}, dsh: { profile: { bundles: [] } } }

  assert.equal(classifyPendingSweep({ packageName: 'demo', completed: true }, manifestWithDep), 'release')
  assert.equal(classifyPendingSweep({ packageName: 'demo', completed: undefined }, manifestWithDep), 'release')
  assert.equal(classifyPendingSweep({ packageName: 'demo', completed: false }, manifestWithDep), 'hold')
  assert.equal(classifyPendingSweep({ packageName: 'demo', completed: false }, manifestWithBundle), 'hold')
  assert.equal(classifyPendingSweep({ packageName: 'demo', completed: false }, cleanManifest), 'release')
})

test('stepSearchDock enforces hysteresis, focus lock, viewport-height stability, and narrow-width undocking', () => {
  let state = INITIAL_SEARCH_DOCK_STATE

  // Small scroll (< 40px) keeps bar expanded.
  state = stepSearchDock(state, { type: 'scroll', scrollTop: 30, clientHeight: 600, rootWidth: 800, focusInside: false })
  assert.equal(state.mode, 'expanded')

  // Crossing +40px threshold compacts the bar.
  state = stepSearchDock(state, { type: 'scroll', scrollTop: 60, clientHeight: 600, rootWidth: 800, focusInside: false })
  assert.equal(state.mode, 'compact')

  // Viewport height shift alone does not flip state.
  state = stepSearchDock(state, { type: 'scroll', scrollTop: 10, clientHeight: 500, rootWidth: 800, focusInside: false })
  assert.equal(state.mode, 'compact')

  // Focus inside search box prevents undocking on narrow resize or scroll-up.
  state = stepSearchDock(state, { type: 'resize', rootWidth: 360, focusInside: true })
  assert.equal(state.mode, 'compact')
  state = stepSearchDock(state, { type: 'scroll', scrollTop: 0, clientHeight: 500, rootWidth: 800, focusInside: true })
  assert.equal(state.mode, 'compact')

  // Narrow resize without focus expands immediately.
  state = stepSearchDock(state, { type: 'resize', rootWidth: 360, focusInside: false })
  assert.equal(state.mode, 'expanded')

  // Scroll down past threshold then scroll up > 16px expands smoothly.
  state = stepSearchDock(state, { type: 'scroll', scrollTop: 80, clientHeight: 500, rootWidth: 800, focusInside: false })
  assert.equal(state.mode, 'compact')
  state = stepSearchDock(state, { type: 'scroll', scrollTop: 70, clientHeight: 500, rootWidth: 800, focusInside: false })
  assert.equal(state.mode, 'compact')
  state = stepSearchDock(state, { type: 'scroll', scrollTop: 50, clientHeight: 500, rootWidth: 800, focusInside: false })
  assert.equal(state.mode, 'expanded')
})

test('resolveNarrowScrollState enables unified scroll on narrow standalone surfaces and tracks sticky tab/controls collapse', () => {
  // Desktop width (> 560px) disables unified scroll.
  assert.deepEqual(resolveNarrowScrollState({
    rootWidth: NARROW_SCROLL_MAX_WIDTH + 1,
    inPluginTab: false,
    scrollTop: 120,
    rootTop: 0,
    tabStripTop: 0,
    tabStripBottom: 38,
    controlsBottom: -40,
  }), { unifiedScroll: false, tabsStuck: false, controlsHidden: false })

  // Embedded pluginTab delegates scrolling to host [data-plugin-body].
  assert.deepEqual(resolveNarrowScrollState({
    rootWidth: 390,
    inPluginTab: true,
    scrollTop: 120,
    rootTop: 0,
    tabStripTop: 0,
    tabStripBottom: 38,
    controlsBottom: -40,
  }), { unifiedScroll: false, tabsStuck: false, controlsHidden: false })

  // Narrow viewport at rest: unified scroll on, tabs not stuck, controls visible.
  assert.deepEqual(resolveNarrowScrollState({
    rootWidth: 390,
    inPluginTab: false,
    scrollTop: 0,
    rootTop: 56,
    tabStripTop: 160,
    tabStripBottom: 198,
    controlsBottom: 320,
  }), { unifiedScroll: true, tabsStuck: false, controlsHidden: false })

  // Scrolled enough to stick tab strip while controls remain visible below it.
  assert.deepEqual(resolveNarrowScrollState({
    rootWidth: 390,
    inPluginTab: false,
    scrollTop: 110,
    rootTop: 56,
    tabStripTop: 56,
    tabStripBottom: 94,
    controlsBottom: 210,
  }), { unifiedScroll: true, tabsStuck: true, controlsHidden: false })

  // Scrolled further so controls slide under the sticky tab strip.
  assert.deepEqual(resolveNarrowScrollState({
    rootWidth: 390,
    inPluginTab: false,
    scrollTop: 260,
    rootTop: 56,
    tabStripTop: 56,
    tabStripBottom: 94,
    controlsBottom: 92,
  }), { unifiedScroll: true, tabsStuck: true, controlsHidden: true })
})

test('MarketSection randomizes the featured 300-plugin home page per open when enabled and restores default order when turned off in Settings', async () => {
  const { MarketSection } = await loadClientBundle(`
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const featuredEntries = Array.from({ length: 300 }, (_, index) => {
    const id = String(index).padStart(3, '0')
    const fullName = `owner/featured-${id}`
    return {
      item: {
        fullName,
        owner: 'owner',
        name: `featured-${id}`,
        url: `https://github.com/${fullName}`,
        description: `Featured plugin ${id}`,
        stars: 300 - index,
        language: 'TypeScript',
        license: 'MIT',
        pushedAt: '2026-11-01T00:00:00.000Z',
        defaultBranch: 'main',
        category: 'tools',
        categoryZh: '工具',
        categoryEn: 'Tools',
        installStatus: 'command' as const,
      },
      reason: `Pick ${id}`,
    }
  })
  const catalog: MarketCatalog = {
    items: featuredEntries.map(entry => entry.item),
    categories: [
      { key: 'dsh:featured', zh: '编辑精选', en: "Editor's Picks", count: 300 },
      { key: 'tools', zh: '工具', en: 'Tools', count: 300 },
    ],
    featured: {
      categories: [{ key: 'tools', zh: '工具', en: 'Tools', count: 300 }],
      titleZh: '编辑精选',
      titleEn: "Editor's Picks",
      updatedAt: '2026-11-22',
      count: 300,
      entries: featuredEntries,
    },
    fetchedAt: '2026-11-22T00:00:00.000Z',
    refreshedAt: '2026-11-22T00:00:00.000Z',
    scanned: 300,
  }
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }
  const makeProps = (initialSettings: { enabled: boolean; aiAssistantEnabled: boolean; telemetryEnabled: boolean; featuredRandomEnabled: boolean; includePrereleaseUpdates: boolean }) => {
    let currentSettings = { ...initialSettings }
    const updates: Array<{ field: string; value: boolean }> = []
    const catalogResult = { catalog, stale: false, error: '' }
    const directSnapshot = { phase: 'idle', spec: '', message: '', queue: [], pendingBuilds: [], recovering: false }
    return {
      updates,
      props: {
        useScope: (select: (snap: unknown) => unknown) => select({
          value: currentSettings,
          settingsReady: true,
          profile: 'web',
          version: '1.21.7',
        }),
        updateSettings: async (update: { field: keyof typeof currentSettings; value: boolean }) => {
          updates.push(update)
          currentSettings = { ...currentSettings, [update.field]: update.value }
          return currentSettings
        },
        loadCatalog: async () => catalogResult,
        peekCatalog: () => catalogResult,
        listSkills: async () => ({ skills: [], complete: true, error: '' }),
        skillsSession: { getSnapshot: () => 'ready', subscribe: () => () => {} },
        canOpenFolder: async () => false,
        openFolder: async () => {},
        install: async () => ({ ok: true as const }),
        installIntoNewWorkspace: async () => ({ ok: true as const }),
        chooseWorkspace: async () => ({ ok: false as const, reason: 'cancelled' as const }),
        workspaceReadiness: { getSnapshot: () => 'present' as const, subscribe: () => () => {} },
        listInstalled: async () => ({ packages: [], profile: 'web', error: '' }),
        setInstalledEnabled: async () => ({ packages: [], profile: 'web', error: '' }),
        uninstallInstalled: async () => ({ packages: [], profile: 'web', error: '' }),
        directInstaller: {
          getSnapshot: () => directSnapshot,
          subscribe: () => () => {},
          start: async () => {},
          approve: async () => {},
          cancel: async () => {},
          retry: async () => {},
          recover: async () => {},
          reset: () => {},
        },
        close: () => {},
        t: translate,
      },
    }
  }
  const visibleSlugs = (tree: ReturnType<ReturnType<typeof createTestRenderer>['render']>) =>
    findAll(tree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_catalogCard'))
      .map(card => findAll([card], node => node.props.className === 'dsh_market_packageName')[0]!.props.title as string)

  // 1. Default featuredRandomEnabled: true displays 50 items per page out of 300,
  //    stays stable across pagination within one open, and differs on a fresh mount.
  const firstOpen = makeProps({ enabled: true, aiAssistantEnabled: false, telemetryEnabled: true, featuredRandomEnabled: true, includePrereleaseUpdates: false })
  const renderer1 = createTestRenderer()
  const tree1 = renderer1.render(createElement(MarketSection, firstOpen.props))
  const firstPage1 = visibleSlugs(tree1)
  assert.equal(firstPage1.length, 50)
  const pageNumberNode = findAll(tree1, node => node.props.className === 'dsh_market_pageNumber')[0]!
  assert.equal(textOf(pageNumberNode), '1 / 6')

  // Navigate to page 2 then back to page 1 within the same mount — order remains identical.
  findAll(tree1, node => node.type === 'button' && node.props['aria-label'] === en['pagination.next'])[0]!.props.onClick()
  const tree1Page2 = renderer1.render(createElement(MarketSection, firstOpen.props))
  const secondPage = visibleSlugs(tree1Page2)
  assert.equal(secondPage.length, 50)
  assert.equal(new Set([...firstPage1, ...secondPage]).size, 100)

  findAll(tree1Page2, node => node.type === 'button' && node.props['aria-label'] === en['pagination.previous'])[0]!.props.onClick()
  const tree1BackToPage1 = renderer1.render(createElement(MarketSection, firstOpen.props))
  assert.deepEqual(visibleSlugs(tree1BackToPage1), firstPage1)

  // Fresh open (remounting MarketSection) yields a different random first page of 50.
  const secondOpen = makeProps({ enabled: true, aiAssistantEnabled: false, telemetryEnabled: true, featuredRandomEnabled: true, includePrereleaseUpdates: false })
  const renderer2 = createTestRenderer()
  const firstPage2 = visibleSlugs(renderer2.render(createElement(MarketSection, secondOpen.props)))
  assert.equal(firstPage2.length, 50)
  assert.notDeepEqual(firstPage2, firstPage1)

  // 2. Switching to Settings tab and toggling the switch triggers updateSettings({ field: 'featuredRandomEnabled', value: false }).
  findAll(tree1BackToPage1, node => node.type === 'button' && textOf(node) === en['tab.settings'])[0]!.props.onClick()
  const settingsTree = renderer1.render(createElement(MarketSection, firstOpen.props))
  renderer1.flushEffects()
  const randomSwitch = findAll(
    settingsTree,
    node => node.type === 'input' && node.props.role === 'switch' && node.props['aria-label'] === en['settings.featuredRandom.title'],
  )[0]!
  assert.equal(randomSwitch.props.checked, true)
  randomSwitch.props.onChange()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(firstOpen.updates, [{ field: 'featuredRandomEnabled', value: false }])

  // 3. When featuredRandomEnabled is false, the first page matches the original first 50 curated entries.
  findAll(renderer1.render(createElement(MarketSection, firstOpen.props)), node => node.type === 'button' && textOf(node) === en['tab.plugins'])[0]!.props.onClick()
  const disabledRandomTree = renderer1.render(createElement(MarketSection, firstOpen.props))
  assert.deepEqual(
    visibleSlugs(disabledRandomTree),
    featuredEntries.slice(0, 50).map(entry => entry.item.fullName),
  )
})

test('MarketSection shows Last month tab for catalogs with addedAt, sorts by active/stars, and hides when addedAt is absent', async () => {
  const { MarketSection } = await loadClientBundle(`
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const prevMonth = previousCalendarMonth(new Date())
  const fallbackMonth = previousCalendarMonth(`${prevMonth}-01`)
  const nowIso = new Date().toISOString()
  const novHot = {
    fullName: 'owner/nov-hot',
    owner: 'owner',
    name: 'nov-hot',
    url: 'https://github.com/owner/nov-hot',
    description: 'Hot new plugin',
    stars: 200,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: nowIso.slice(0, 10),
    addedAt: `${prevMonth}-18`,
    defaultBranch: 'main',
    category: 'tools',
    categoryZh: '工具',
    categoryEn: 'Tools',
    installStatus: 'command' as const,
  }
  const novStars = {
    fullName: 'owner/nov-stars',
    owner: 'owner',
    name: 'nov-stars',
    url: 'https://github.com/owner/nov-stars',
    description: 'Older push but high stars',
    stars: 900,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: '2024-01-01',
    addedAt: `${prevMonth}-05`,
    defaultBranch: 'main',
    category: 'agents',
    categoryZh: '代理',
    categoryEn: 'Agents',
    installStatus: 'none' as const,
  }
  const olderRepo = {
    fullName: 'owner/older-repo',
    owner: 'owner',
    name: 'older-repo',
    url: 'https://github.com/owner/older-repo',
    description: 'Approved earlier',
    stars: 5000,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: nowIso.slice(0, 10),
    addedAt: `${fallbackMonth}-10`,
    defaultBranch: 'main',
    category: 'tools',
    categoryZh: '工具',
    categoryEn: 'Tools',
    installStatus: 'command' as const,
  }
  const buildCatalog = (withAddedAt: boolean): MarketCatalog => {
    const strip = <T extends { addedAt?: string }>(item: T) => {
      if (withAddedAt) return item
      const { addedAt: _unused, ...rest } = item
      return rest
    }
    const items = [novHot, novStars, olderRepo].map(strip)
    return {
      items,
      categories: [
        { key: 'dsh:featured', zh: '编辑精选', en: "Editor's Picks", count: 1 },
        { key: 'tools', zh: '工具', en: 'Tools', count: 2 },
        { key: 'agents', zh: '代理', en: 'Agents', count: 1 },
      ],
      featured: {
        categories: [{ key: 'tools', zh: '工具', en: 'Tools', count: 1 }],
        titleZh: '编辑精选',
        titleEn: "Editor's Picks",
        updatedAt: '2026-12-01',
        count: 1,
        entries: [{ item: strip(olderRepo), reason: 'Featured pick' }],
      },
      fetchedAt: nowIso,
      refreshedAt: nowIso,
      scanned: 3,
    }
  }
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }
  const renderWithCatalog = (cat: MarketCatalog) => {
    const catalogResult = { catalog: cat, stale: false, error: '' }
    const directSnapshot = { phase: 'idle', spec: '', message: '', queue: [], pendingBuilds: [], recovering: false }
    const props = {
      useScope: (select: (snap: unknown) => unknown) => select({
        value: { enabled: true, aiAssistantEnabled: false, telemetryEnabled: true, featuredRandomEnabled: false, includePrereleaseUpdates: false },
        settingsReady: true,
        profile: 'web',
        version: '1.21.7',
      }),
      updateSettings: async () => ({ enabled: true, aiAssistantEnabled: false, telemetryEnabled: true, featuredRandomEnabled: false, includePrereleaseUpdates: false }),
      loadCatalog: async () => catalogResult,
      peekCatalog: () => catalogResult,
      listSkills: async () => ({ skills: [], complete: true, error: '' }),
      skillsSession: { getSnapshot: () => 'ready', subscribe: () => () => {} },
      canOpenFolder: async () => false,
      openFolder: async () => {},
      install: async () => ({ ok: true as const }),
      installIntoNewWorkspace: async () => ({ ok: true as const }),
      chooseWorkspace: async () => ({ ok: false as const, reason: 'cancelled' as const }),
      workspaceReadiness: { getSnapshot: () => 'present' as const, subscribe: () => () => {} },
      listInstalled: async () => ({ packages: [], profile: 'web', error: '' }),
      setInstalledEnabled: async () => ({ packages: [], profile: 'web', error: '' }),
      uninstallInstalled: async () => ({ packages: [], profile: 'web', error: '' }),
      directInstaller: {
        getSnapshot: () => directSnapshot,
        subscribe: () => () => {},
        start: async () => {},
        approve: async () => {},
        cancel: async () => {},
        retry: async () => {},
        recover: async () => {},
        reset: () => {},
      },
      close: () => {},
      t: translate,
    }
    const renderer = createTestRenderer()
    return { renderer, element: createElement(MarketSection, props) }
  }

  // 1. Legacy catalog without addedAt hides the Last month switch in Filter popover.
  const legacy = renderWithCatalog(buildCatalog(false))
  const legacyTree = legacy.renderer.render(legacy.element)
  const legacyFilterBtn = findAll(legacyTree, node => node.type === 'button' && node.props['aria-haspopup'] === 'dialog')[0]
  if (legacyFilterBtn) {
    legacyFilterBtn.props.onClick()
    const legacyFilterTree = legacy.renderer.render(legacy.element)
    assert.equal(
      findAll(legacyFilterTree, node => node.type === 'input' && node.props.role === 'switch' && String(node.props['aria-label'] ?? '').includes(en['lastMonth.chip'])).length,
      0,
    )
  }

  // 2. Catalog with addedAt hides Last month switch on Featured, shows it inside Filter popover on All, and renders Added date on cards.
  const modern = renderWithCatalog(buildCatalog(true))
  const initialTree = modern.renderer.render(modern.element)
  assert.equal(
    findAll(initialTree, node => node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_scopeButton') && textOf(node).includes(en['lastMonth.chip'])).length,
    0,
  )
  // On Featured view, Filter popover does NOT show the Last month switch.
  const featuredFilterBtn = findAll(initialTree, node => node.type === 'button' && node.props['aria-haspopup'] === 'dialog')[0]
  if (featuredFilterBtn) {
    featuredFilterBtn.props.onClick()
    const featuredFilterTree = modern.renderer.render(modern.element)
    assert.equal(
      findAll(featuredFilterTree, node => node.type === 'input' && node.props.role === 'switch' && node.props['aria-label'] === en['lastMonth.chip']).length,
      0,
    )
    featuredFilterBtn.props.onClick()
  }
  const allScopeBtn = findAll(initialTree, node => node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_scopeButton') && textOf(node).startsWith(en.all))[0]!
  allScopeBtn.props.onClick()
  const allTree = modern.renderer.render(modern.element)
  findAll(allTree, node => node.type === 'button' && node.props['aria-haspopup'] === 'dialog')[0]!.props.onClick()
  const modernFilterTree = modern.renderer.render(modern.element)
  const lastMonthSwitch = findAll(
    modernFilterTree,
    node => node.type === 'input' && node.props.role === 'switch' && node.props['aria-label'] === en['lastMonth.chip'],
  )[0]!
  lastMonthSwitch.props.onChange(true)

  const lastMonthTree = modern.renderer.render(modern.element)
  const cards = findAll(lastMonthTree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_catalogCard'))
  assert.deepEqual(
    cards.map(card => findAll([card], node => node.props.className === 'dsh_market_packageName')[0]!.props.title),
    ['owner/nov-hot', 'owner/nov-stars'],
  )
  assert.match(textOf(cards[0]!), new RegExp(`Added ${prevMonth}-18`))

  // Sort selector is available with Last month filter active and switching to stars re-orders cards.
  const sortTriggers = findAll(lastMonthTree, node => node.type === 'button' && String(node.props['aria-label'] ?? '').startsWith(en['filter.sort']))
  assert.equal(sortTriggers.length, 1)
  sortTriggers[0]!.props.onClick()
  const openedSortTree = modern.renderer.render(modern.element)
  const starsOption = findAll(openedSortTree, node => node.type === 'button' && node.props.role === 'menuitem' && textOf(node) === en['filter.sort.stars'])[0]!
  starsOption.props.onClick()
  const sortedTree = modern.renderer.render(modern.element)
  const sortedCards = findAll(sortedTree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_catalogCard'))
  assert.deepEqual(
    sortedCards.map(card => findAll([card], node => node.props.className === 'dsh_market_packageName')[0]!.props.title),
    ['owner/nov-stars', 'owner/nov-hot'],
  )

  const fallback = renderWithCatalog({
    ...buildCatalog(true),
    items: [olderRepo],
    fetchedAt: `${prevMonth}-15T00:00:00Z`,
  })
  const fallbackLabel = translate('lastMonth.fallbackChip', { month: fallbackMonth })
  const fallbackInit = fallback.renderer.render(fallback.element)
  findAll(fallbackInit, node => node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_scopeButton') && textOf(node).startsWith(en.all))[0]!.props.onClick()
  const fallbackAll = fallback.renderer.render(fallback.element)
  findAll(fallbackAll, node => node.type === 'button' && node.props['aria-haspopup'] === 'dialog')[0]!.props.onClick()
  const fallbackFilterOpen = fallback.renderer.render(fallback.element)
  const fallbackSwitch = findAll(fallbackFilterOpen, node => node.type === 'input' && node.props.role === 'switch' && node.props['aria-label'] === fallbackLabel)[0]!
  fallbackSwitch.props.onChange(true)
  const fallbackTree = fallback.renderer.render(fallback.element)
  assert.ok(fallbackTree.map(textOf).join('').includes(`Added ${fallbackMonth}-10`))
  const search = findAll(fallbackTree, node => node.type === 'input' && node.props.type === 'search')[0]!
  search.props.onChange({ target: { value: 'no-match' } })
  assert.ok(fallback.renderer.render(fallback.element).map(textOf).join('').includes(
    translate('empty.lastMonthTitle', { scope: fallbackLabel }),
  ))
})

test('SettingsView, PluginUpdatePanel, and BatchUpdatePanel handle includePrereleaseUpdates UI and warnings', async () => {
  const { SettingsView, PluginUpdatePanel, BatchUpdatePanel } = await loadClientBundle(`
    export { SettingsView } from './src/client/SettingsView.tsx'
    export { PluginUpdatePanel } from './src/client/PluginUpdatePanel.tsx'
    export { BatchUpdatePanel } from './src/client/BatchUpdatePanel.tsx'
  `)
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }

  // 1. SettingsView renders includePrereleaseUpdates switch (default off) and toggling sends updateSettings.
  const settingUpdates: unknown[] = []
  const settingsRenderer = createTestRenderer()
  const settingsTree = settingsRenderer.render(createElement(SettingsView, {
    t: translate,
    settings: {
      enabled: true,
      aiAssistantEnabled: true,
      telemetryEnabled: true,
      featuredRandomEnabled: true,
      includePrereleaseUpdates: false,
    },
    settingsReady: true,
    updateSettings: async (u: unknown) => {
      settingUpdates.push(u)
      return {
        enabled: true,
        aiAssistantEnabled: true,
        telemetryEnabled: true,
        featuredRandomEnabled: true,
        includePrereleaseUpdates: true,
      }
    },
  }))
  settingsRenderer.flushEffects()
  const preSwitch = findAll(
    settingsTree,
    node => node.type === 'input' && node.props.role === 'switch' && node.props['aria-label'] === en['settings.prereleaseUpdates.title'],
  )[0]!
  assert.equal(preSwitch.props.checked, false)
  preSwitch.props.onChange()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(settingUpdates, [{ field: 'includePrereleaseUpdates', value: true }])

  // 2. PluginUpdatePanel moves the Latest badge to a compatible prerelease only when includePrerelease=true.
  const updater = createPluginUpdater(
    () => ({
      listBundles: async () => ok([{ name: 'demo', version: '1.0.0', installed: true, update: 'registry' }]),
      listVersions: async () => ok({
        status: 'listed',
        installed: '1.0.0',
        registry: 'https://registry.npmjs.org/',
        attempts: [],
        versions: [
          { version: '2.1.0-rc.1', tags: [], prerelease: true, bundle: true },
          { version: '2.0.0', tags: ['latest'], prerelease: false, bundle: true },
        ],
        omitted: 0,
      } as PluginVersionList),
      updateBundle: async () => ok({ from: '1.0.0', to: '2.0.0', step: 'install', result: { changed: true, application: 'applied', stage: 'install', target: 'demo@2.0.0' } }),
    }),
    () => undefined,
  )
  await updater.check('demo')
  const singleOffTree = createTestRenderer().render(createElement(PluginUpdatePanel, {
    open: true,
    state: updater.getSnapshot(),
    updater,
    includePrerelease: false,
    t: translate,
    onClose: () => {},
  }))
  const choicesOff = findAll(singleOffTree, node => node.type === 'label' && String(node.props.className ?? '').includes('dsh_market_installChoice'))
  assert.equal(textOf(choicesOff[0]!).includes(en['update.recommended']), false)
  assert.equal(textOf(choicesOff[0]!).includes(en['update.prerelease']), true)
  assert.equal(textOf(choicesOff[1]!).includes(en['update.recommended']), true)
  assert.equal(textOf({ type: 'root', props: {}, children: singleOffTree }).includes(en['update.prereleaseNotice']), false)

  updater.select('2.1.0-rc.1')
  const singleOnTree = createTestRenderer().render(createElement(PluginUpdatePanel, {
    open: true,
    state: updater.getSnapshot(),
    updater,
    includePrerelease: true,
    t: translate,
    onClose: () => {},
  }))
  const choicesOn = findAll(singleOnTree, node => node.type === 'label' && String(node.props.className ?? '').includes('dsh_market_installChoice'))
  assert.equal(textOf(choicesOn[0]!).includes(en['update.recommended']), true)
  assert.equal(textOf(choicesOn[0]!).includes(en['update.prerelease']), true)
  assert.equal(textOf(choicesOn[1]!).includes(en['update.recommended']), false)
  assert.equal(textOf({ type: 'root', props: {}, children: singleOnTree }).includes(en['update.prereleaseNotice']), true)

  // 3. BatchUpdatePanel displays prerelease badges & notice when prerelease items are checked, hides notice when unchecked,
  // and converges selection when candidates change while open.
  let round = 1
  const batchUpdater = createPluginUpdater(
    () => ({
      listBundles: async () => ok(
        round === 1
          ? [
            { name: 'pre-pkg', version: '1.0.0', installed: true, update: 'registry' },
            { name: 'stable-pkg', version: '1.0.0', installed: true, update: 'registry' },
          ]
          : [
            { name: 'pre-pkg', version: '1.0.0', installed: true, update: 'registry' },
            { name: 'extra-pkg', version: '1.0.0', installed: true, update: 'registry' },
          ],
      ),
      listVersions: async (name) => ok({
        status: 'listed',
        installed: '1.0.0',
        registry: 'https://registry.npmjs.org/',
        attempts: [],
        versions: name === 'pre-pkg'
          ? [{ version: '1.2.0-rc.1', tags: [], prerelease: true, bundle: true }]
          : [{ version: '2.0.0', tags: ['latest'], prerelease: false, bundle: true }],
        omitted: 0,
      } as PluginVersionList),
      updateBundle: async () => ok({ from: '1.0.0', to: '2.0.0', step: 'install', result: { changed: true, application: 'applied', stage: 'install', target: 'x' } }),
    }),
    () => undefined,
    undefined,
    null,
    () => true,
  )
  await batchUpdater.probe()
  const batchRenderer = createTestRenderer()
  const renderBatch = () => batchRenderer.render(createElement(BatchUpdatePanel, {
    packages: [],
    open: true,
    state: batchUpdater.getSnapshot(),
    updater: batchUpdater,
    includePrerelease: true,
    t: translate,
    onClose: () => {},
  }))
  const initialBatchTree = renderBatch()
  batchRenderer.flushEffects()
  const activeBatchTree = renderBatch()
  const batchText = textOf({ type: 'root', props: {}, children: activeBatchTree })
  assert.equal(batchText.includes(en['batchUpdate.subtitlePrerelease']), true)
  assert.equal(batchText.includes(translate('batchUpdate.prereleaseNotice', { count: '1' })), true)
  const checkboxes = findAll(activeBatchTree, node => node.type === 'input' && node.props.type === 'checkbox')
  assert.equal(checkboxes.length, 2)
  // Uncheck the prerelease item -> prerelease notice disappears.
  checkboxes[0]!.props.onChange()
  const afterUncheckText = textOf({ type: 'root', props: {}, children: renderBatch() })
  assert.equal(afterUncheckText.includes(translate('batchUpdate.prereleaseNotice', { count: '1' })), false)

  // While open, candidates change (stable-pkg removed, extra-pkg added): pre-pkg stays unchecked and extra-pkg is auto-checked.
  round = 2
  await batchUpdater.probe()
  renderBatch()
  batchRenderer.flushEffects()
  const convergedTree = renderBatch()
  const convergedCheckboxes = findAll(convergedTree, node => node.type === 'input' && node.props.type === 'checkbox')
  assert.equal(convergedCheckboxes.length, 2)
  assert.equal(convergedCheckboxes[0]!.props.checked, false)
  assert.equal(convergedCheckboxes[1]!.props.checked, true)
  assert.equal(
    textOf({ type: 'root', props: {}, children: convergedTree }).includes(translate('batchUpdate.start', { count: '1' })),
    true,
  )
  void initialBatchTree
})

test('cold-start apply with persisted includePrereleaseUpdates=true does not probe before market is opened', async (t) => {
  const { apply } = await loadClientBundle(`export { apply } from './src/client/index.ts'`)
  const ctx = new Context()
  const translate = (key: SafeMarketLocaleKey) => en[key]
  let listBundlesCalls = 0
  let listVersionsCalls = 0
  t.mock.method(console, 'error', () => {})
  ctx.provide('locale', { bind: () => translate, register: () => () => {} })
  ctx.provide('slots', { inject: () => () => {}, register: () => () => {} })
  ctx.provide('layout', { selectPanel: () => {} })
  ctx.provide('remote', { $mount: async () => () => {}, $on: () => () => {} })
  ctx.provide('remote.dshMarketPro', {
    getSettings: async () => ok({
      enabled: true,
      aiAssistantEnabled: false,
      telemetryEnabled: false,
      featuredRandomEnabled: true,
      includePrereleaseUpdates: true,
    }),
    describe: async () => ok({ profile: 'desktop', version: '1.22.5' }),
    getCatalog: async () => ok({ catalog: makeCatalog('2026-11-22T00:00:00.000Z'), stale: false, error: '' }),
    listInstalled: async () => ok({ packages: [], profile: 'desktop', error: '' }),
  })
  ctx.provide('remote.pluginManager', {
    listBundles: async () => { listBundlesCalls += 1; return ok([]) },
    listVersions: async () => { listVersionsCalls += 1; return ok({ status: 'listed', installed: '1.0.0', registry: null, attempts: [], versions: [], omitted: 0 }) },
    updateBundle: async () => ok({ from: '1.0.0', to: '1.0.1', step: 'install', result: { changed: true, application: 'applied', stage: 'install', target: 'x' } }),
  })
  const ready = { phase: 'ready', byId: {}, items: [] }
  const list = { getSnapshot: () => ready, subscribe: () => () => {} }
  ctx.provide('workspaces', { list })
  ctx.provide('sessions', { list })
  ctx.provide('uiWorkspace', {})

  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const testWindow = Object.assign(new EventTarget(), { setInterval: () => 0, clearInterval: () => {} })
  Object.defineProperty(globalThis, 'window', { configurable: true, value: testWindow })
  const plugin = ctx.plugin((scope: Context) => apply(scope))
  try {
    await plugin.await()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(listBundlesCalls, 0)
    assert.equal(listVersionsCalls, 0)
  } finally {
    await plugin.dispose()
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})

test('MarketSection renders weekly download badges, tooltips, and downloads sorting', async () => {
  const { MarketSection } = await loadClientBundle(`
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }
  const catalog: MarketCatalog = {
    items: [
      {
        fullName: 'owner/dual',
        owner: 'owner',
        name: 'dual',
        url: 'https://github.com/owner/dual',
        description: 'Has V4 dual downloads',
        stars: 20,
        npmWeeklyDownloads: 5800,
        npmWeeklyDownloadsMirror: 1266,
        language: 'TypeScript',
        license: 'MIT',
        pushedAt: '2026-12-01',
        defaultBranch: 'main',
        category: 'tools',
        categoryZh: '工具',
        categoryEn: 'Tools',
        installStatus: 'command',
      },
      {
        fullName: 'owner/npm-only',
        owner: 'owner',
        name: 'npm-only',
        url: 'https://github.com/owner/npm-only',
        description: 'Has npm-only downloads',
        stars: 500,
        npmWeeklyDownloads: 320,
        language: 'TypeScript',
        license: 'MIT',
        pushedAt: '2026-12-01',
        defaultBranch: 'main',
        category: 'tools',
        categoryZh: '工具',
        categoryEn: 'Tools',
        installStatus: 'command',
      },
      {
        fullName: 'owner/no-dl',
        owner: 'owner',
        name: 'no-dl',
        url: 'https://github.com/owner/no-dl',
        description: 'No npm downloads',
        stars: 900,
        language: 'TypeScript',
        license: 'MIT',
        pushedAt: '2026-12-01',
        defaultBranch: 'main',
        category: 'tools',
        categoryZh: '工具',
        categoryEn: 'Tools',
        installStatus: 'command',
      },
    ],
    categories: [{ key: 'tools', zh: '工具', en: 'Tools', count: 3 }],
    fetchedAt: '2026-12-08T00:00:00.000Z',
    refreshedAt: '2026-12-08T00:00:00.000Z',
    scanned: 3,
  }
  const catalogResult = { catalog, stale: false, error: '' }
  const directSnapshot = { phase: 'idle', spec: '', message: '', queue: [], pendingBuilds: [], recovering: false }
  const renderer = createTestRenderer()
  const element = createElement(MarketSection, {
    useScope: (select: (snap: unknown) => unknown) => select({
      value: { enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false },
      settingsReady: true,
      profile: 'web',
      version: '1.22.5',
    }),
    updateSettings: async () => ({ enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false }),
    loadCatalog: async () => catalogResult,
    peekCatalog: () => catalogResult,
    listSkills: async () => ({ skills: [], complete: true, error: '' }),
    skillsSession: { getSnapshot: () => 'ready', subscribe: () => () => {} },
    canOpenFolder: async () => false,
    openFolder: async () => {},
    install: async () => ({ ok: true as const }),
    installIntoNewWorkspace: async () => ({ ok: true as const }),
    chooseWorkspace: async () => ({ ok: false as const, reason: 'cancelled' as const }),
    workspaceReadiness: { getSnapshot: () => 'present' as const, subscribe: () => () => {} },
    listInstalled: async () => ({ packages: [], profile: 'web', error: '' }),
    setInstalledEnabled: async () => ({ packages: [], profile: 'web', error: '' }),
    uninstallInstalled: async () => ({ packages: [], profile: 'web', error: '' }),
    directInstaller: {
      getSnapshot: () => directSnapshot,
      subscribe: () => () => {},
      start: async () => {},
      approve: async () => {},
      cancel: async () => {},
      retry: async () => {},
      recover: async () => {},
      reset: () => {},
    },
    close: () => {},
    t: translate,
  })

  const initialTree = renderer.render(element)
  const cardBySlug = (tree: ReturnType<typeof renderer.render>) => {
    const cards = findAll(tree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_catalogCard'))
    return new Map(cards.map(card => [
      findAll([card], node => node.props.className === 'dsh_market_packageName')[0]!.props.title as string,
      card,
    ]))
  }

  const initialCards = cardBySlug(initialTree)
  const dualBadge = findAll([initialCards.get('owner/dual')!], node => String(node.props.className ?? '').includes('dsh_market_downloads'))[0]!
  assert.ok(String(dualBadge.props.className).includes('dsh_market_downloadsHot'))
  assert.equal(textOf(dualBadge), translate('downloads.weeklyCompact', { count: '5.8k' }))
  assert.equal(
    dualBadge.props['data-tooltip'],
    translate('downloads.weeklyTooltipBreakdown', {
      total: (5800).toLocaleString(),
      npm: (4534).toLocaleString(),
      mirror: (1266).toLocaleString(),
    }),
  )

  const npmOnlyBadge = findAll([initialCards.get('owner/npm-only')!], node => String(node.props.className ?? '').includes('dsh_market_downloads'))[0]!
  assert.ok(!String(npmOnlyBadge.props.className).includes('dsh_market_downloadsHot'))
  assert.equal(textOf(npmOnlyBadge), translate('downloads.weeklyCompact', { count: '320' }))
  assert.equal(
    npmOnlyBadge.props['data-tooltip'],
    translate('downloads.weeklyTooltipNpmOnly', { total: (320).toLocaleString() }),
  )

  assert.equal(findAll([initialCards.get('owner/no-dl')!], node => String(node.props.className ?? '').includes('dsh_market_downloads')).length, 0)

  // Switch sort to Weekly downloads.
  const sortTrigger = findAll(initialTree, node => node.type === 'button' && String(node.props['aria-label'] ?? '').startsWith(en['filter.sort']))[0]!
  sortTrigger.props.onClick()
  const openedSortTree = renderer.render(element)
  const downloadsOption = findAll(openedSortTree, node => node.type === 'button' && node.props.role === 'menuitem' && textOf(node) === en['filter.sort.downloads'])[0]!
  downloadsOption.props.onClick()
  const sortedTree = renderer.render(element)
  const sortedSlugs = findAll(sortedTree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_catalogCard'))
    .map(card => findAll([card], node => node.props.className === 'dsh_market_packageName')[0]!.props.title)
  assert.deepEqual(sortedSlugs, ['owner/dual', 'owner/npm-only', 'owner/no-dl'])
})

test('BatchUpdatePanel retry button uses current availableDetails rather than stale failed prerelease target', async () => {
  const { BatchUpdatePanel } = await loadClientBundle(`
    export { BatchUpdatePanel } from './src/client/BatchUpdatePanel.tsx'
  `)
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }
  const retriedCalls: unknown[] = []
  const currentStable = {
    packageName: 'mixed',
    installed: '1.0.0',
    version: '2.0.0',
    prerelease: false,
    kind: 'registry' as const,
    source: { registry: 'https://registry.npmjs.org/' },
  }
  const state = {
    phase: 'idle' as const,
    packageName: '',
    installed: '',
    choices: [],
    selected: '',
    warnings: [],
    omitted: 0,
    message: '',
    revision: 1,
    available: { mixed: '2.0.0' },
    availableDetails: { mixed: currentStable },
    ignored: {},
    batch: {
      phase: 'done' as const,
      currentIndex: -1,
      stopRequested: false,
      items: [{
        packageName: 'mixed',
        from: '1.0.0',
        to: '2.1.0-beta.1',
        kind: 'registry' as const,
        source: { registry: 'https://registry.npmjs.org/' },
        prerelease: true,
        self: false,
        status: 'failed' as const,
        message: 'network error',
      }],
    },
  }
  const spyUpdater = {
    startBatch: async (targets: unknown, selfName: string) => {
      retriedCalls.push({ targets, selfName })
    },
    resetBatch: () => {},
  }
  const tree = createTestRenderer().render(createElement(BatchUpdatePanel, {
    packages: [],
    open: true,
    state,
    updater: spyUpdater,
    includePrerelease: false,
    t: translate,
    onClose: () => {},
  }))
  const retryBtn = findAll(tree, node => node.type === 'button' && textOf(node) === translate('batchUpdate.retryFailed', { count: '1' }))[0]!
  retryBtn.props.onClick()
  assert.equal(retriedCalls.length, 1)
  assert.deepEqual(retriedCalls[0], {
    targets: [currentStable],
    selfName: 'dsh-market-pro',
  })
})

test('MarketSection supports CatalogFilterPopover, Featured download sort, and InstalledCard WeeklyDownloadsBadge', async () => {
  const { MarketSection } = await loadClientBundle(`
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }
  const compatPick = {
    fullName: 'owner/compat-pick',
    owner: 'owner',
    name: 'compat-pick',
    packageName: 'dsh-compat-pick',
    url: 'https://github.com/owner/compat-pick',
    description: 'Compatible pick with modest downloads',
    stars: 80,
    npmWeeklyDownloads: 420,
    npmWeeklyDownloadsMirror: 120,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: '2026-12-01',
    defaultBranch: 'main',
    category: 'tools',
    categoryZh: '工具',
    categoryEn: 'Tools',
    installStatus: 'command' as const,
  }
  const hotPick = {
    fullName: 'owner/hot-pick',
    owner: 'owner',
    name: 'hot-pick',
    packageName: 'dsh-hot-pick',
    url: 'https://github.com/owner/hot-pick',
    description: 'Hot pick requiring newer DSH',
    stars: 40,
    npmWeeklyDownloads: 6400,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: '2026-12-02',
    defaultBranch: 'main',
    category: 'agents',
    categoryZh: '代理',
    categoryEn: 'Agents',
    installStatus: 'command' as const,
    installInfo: {
      mode: 'command' as const,
      targets: [{ install: 'dsh-hot-pick@2.0.0', profile: 'web', note: '', dshEngine: '^2.0.0' }],
      tasks: [],
      requirements: [],
      note: '',
      manual: '',
    },
  }
  const catalog: MarketCatalog = {
    items: [compatPick, hotPick],
    categories: [
      { key: 'tools', zh: '工具', en: 'Tools', count: 1 },
      { key: 'agents', zh: '代理', en: 'Agents', count: 1 },
    ],
    featured: {
      titleZh: '精选',
      titleEn: 'Featured',
      updatedAt: '2026-12-08',
      count: 2,
      categories: [
        { key: 'tools', zh: '工具', en: 'Tools', count: 1 },
        { key: 'agents', zh: '代理', en: 'Agents', count: 1 },
      ],
      entries: [
        { item: compatPick, reason: 'First in curated order' },
        { item: hotPick, reason: 'Second in curated order, higher downloads' },
      ],
    },
    fetchedAt: '2026-12-08T00:00:00.000Z',
    refreshedAt: '2026-12-08T00:00:00.000Z',
    scanned: 2,
  }
  const installedPackages = [{
    packageName: 'dsh-compat-pick',
    version: '1.0.0',
    description: 'Installed compat pick',
    repository: 'owner/compat-pick',
    self: false,
    inBox: false,
    unregistered: false,
    enabled: true,
    entries: [],
    error: '',
    heldDown: false,
  }]
  const catalogResult = { catalog, stale: false, error: '' }
  const directSnapshot = { phase: 'idle', spec: '', message: '', queue: [], pendingBuilds: [], recovering: false }
  const renderer = createTestRenderer()
  const element = createElement(MarketSection, {
    useScope: (select: (snap: unknown) => unknown) => select({
      value: { enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false },
      settingsReady: true,
      profile: 'web',
      version: '1.22.5',
      dshVersion: '1.0.0',
    }),
    updateSettings: async () => ({ enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false }),
    loadCatalog: async () => catalogResult,
    peekCatalog: () => catalogResult,
    listSkills: async () => ({ skills: [], complete: true, error: '' }),
    skillsSession: { getSnapshot: () => 'ready', subscribe: () => () => {} },
    canOpenFolder: async () => false,
    openFolder: async () => {},
    install: async () => ({ ok: true as const }),
    installIntoNewWorkspace: async () => ({ ok: true as const }),
    chooseWorkspace: async () => ({ ok: false as const, reason: 'cancelled' as const }),
    workspaceReadiness: { getSnapshot: () => 'present' as const, subscribe: () => () => {} },
    listInstalled: async () => ({ packages: installedPackages, profile: 'web', error: '' }),
    setInstalledEnabled: async () => ({ packages: installedPackages, profile: 'web', error: '' }),
    uninstallInstalled: async () => ({ packages: installedPackages, profile: 'web', error: '' }),
    directInstaller: {
      getSnapshot: () => directSnapshot,
      subscribe: () => () => {},
      start: async () => {},
      approve: async () => {},
      cancel: async () => {},
      retry: async () => {},
      recover: async () => {},
      reset: () => {},
    },
    close: () => {},
    t: translate,
    english: true,
  })

  const slugsOf = (tree: ReturnType<typeof renderer.render>) =>
    findAll(tree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_catalogCard'))
      .map(card => findAll([card], node => node.props.className === 'dsh_market_packageName')[0]!.props.title)

  const initialTree = renderer.render(element)
  renderer.flushEffects()
  await new Promise(resolve => setImmediate(resolve))
  // Featured tab starts in Curated (editorial) order.
  assert.deepEqual(slugsOf(initialTree), ['dsh-compat-pick', 'dsh-hot-pick'])

  // Switch Featured sort to Weekly downloads.
  const sortTrigger = findAll(initialTree, node => node.type === 'button' && String(node.props['aria-label'] ?? '').startsWith(en['filter.sort']))[0]!
  sortTrigger.props.onClick()
  const openedSortTree = renderer.render(element)
  const dlOption = findAll(openedSortTree, node => node.type === 'button' && node.props.role === 'menuitem' && textOf(node) === en['filter.sort.downloads'])[0]!
  dlOption.props.onClick()
  const sortedTree = renderer.render(element)
  assert.deepEqual(slugsOf(sortedTree), ['dsh-hot-pick', 'dsh-compat-pick'])

  // Open CatalogFilterPopover, verify compatibility tooltip, toggle compatibleOnly, and select a category.
  const filterTrigger = findAll(sortedTree, node => node.type === 'button' && node.props['aria-haspopup'] === 'dialog')[0]!
  filterTrigger.props.onClick()
  const openFilterTree = renderer.render(element)
  const compatRow = findAll(openFilterTree, node => String(node.props.className ?? '').includes('dsh_market_filterCompatRow'))[0]!
  assert.equal(compatRow.props['data-tooltip'], translate('filter.compatibleOnlyHint', { version: '1.0.0' }))
  const compatSwitch = findAll([compatRow], node => node.type === 'input' && node.props.role === 'switch')[0]!
  compatSwitch.props.onChange(true)
  const compatTree = renderer.render(element)
  assert.deepEqual(slugsOf(compatTree), ['dsh-compat-pick'])
  const badgeAfterCompat = findAll(compatTree, node => node.props.className === 'dsh_market_filterBadge')[0]!
  assert.equal(textOf(badgeAfterCompat), '1')

  // Toggle category 'tools' -> updates badge count to 2 and keeps popover open for multi-select.
  const toolsOption = findAll(compatTree, node => node.type === 'button' && node.props.role === 'checkbox' && textOf(node).startsWith('Tools'))[0]!
  toolsOption.props.onClick()
  const catSelectedTree = renderer.render(element)
  assert.equal(findAll(catSelectedTree, node => node.props.role === 'dialog').length, 1)
  const badgeAfterCat = findAll(catSelectedTree, node => node.props.className === 'dsh_market_filterBadge')[0]!
  assert.equal(textOf(badgeAfterCat), '2')

  // Multi-select: toggling a second category ('agents') keeps both checked (badge count 3), toggling it off drops back to 2, and All categories clears categories.
  const agentsOption = findAll(catSelectedTree, node => node.type === 'button' && node.props.role === 'checkbox' && textOf(node).startsWith('Agents'))[0]!
  agentsOption.props.onClick()
  const twoCatTree = renderer.render(element)
  assert.equal(textOf(findAll(twoCatTree, node => node.props.className === 'dsh_market_filterBadge')[0]!), '3')
  findAll(twoCatTree, node => node.type === 'button' && node.props.role === 'checkbox' && textOf(node).startsWith('Agents'))[0]!.props.onClick()
  const oneCatTree = renderer.render(element)
  assert.equal(textOf(findAll(oneCatTree, node => node.props.className === 'dsh_market_filterBadge')[0]!), '2')
  findAll(oneCatTree, node => node.type === 'button' && node.props.role === 'checkbox' && textOf(node) === en['filter.allCategories'])[0]!.props.onClick()
  const allCatTree = renderer.render(element)
  assert.equal(textOf(findAll(allCatTree, node => node.props.className === 'dsh_market_filterBadge')[0]!), '1')

  // Click Reset -> restores both featured items and removes active badge.
  const resetBtn = findAll(allCatTree, node => node.type === 'button' && node.props.className === 'dsh_market_filterResetBtn')[0]!
  resetBtn.props.onClick()
  const resetTree = renderer.render(element)
  assert.deepEqual(slugsOf(resetTree), ['dsh-hot-pick', 'dsh-compat-pick'])
  assert.equal(findAll(resetTree, node => node.props.className === 'dsh_market_filterBadge').length, 0)

  // Switch to Installed tab and verify WeeklyDownloadsBadge renders on InstalledCard.
  const installedChip = findAll(resetTree, node => node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_scopeButton') && textOf(node).startsWith(en['installed.chip']))[0]!
  installedChip.props.onClick()
  renderer.render(element)
  renderer.flushEffects()
  await new Promise(resolve => setImmediate(resolve))
  const installedTree = renderer.render(element)
  const installedBadge = findAll(installedTree, node => String(node.props.className ?? '').includes('dsh_market_downloads'))[0]!
  assert.equal(textOf(installedBadge), translate('downloads.weeklyCompact', { count: '420' }))
  assert.equal(
    installedBadge.props['data-tooltip'],
    translate('downloads.weeklyTooltipBreakdown', {
      total: (420).toLocaleString(),
      npm: (300).toLocaleString(),
      mirror: (120).toLocaleString(),
    }),
  )
})

test('MarketSection All filter popover shows npm packages only below compatible only with count and supports InstalledCard downgrade flow', async () => {
  const { MarketSection } = await loadClientBundle(`
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }
  const npmItem = {
    fullName: 'owner/npm-plugin',
    owner: 'owner',
    name: 'npm-plugin',
    packageName: 'dsh-npm-plugin',
    url: 'https://github.com/owner/npm-plugin',
    description: 'Direct npm plugin',
    stars: 50,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: '2026-12-01',
    defaultBranch: 'main',
    category: 'tools',
    categoryZh: '工具',
    categoryEn: 'Tools',
    installStatus: 'command' as const,
    installInfo: {
      mode: 'command' as const,
      targets: [{ install: 'dsh-npm-plugin@1.4.0', profile: 'web', note: '' }],
      tasks: [],
      requirements: [],
      note: '',
      manual: '',
    },
  }
  const gitItem = {
    fullName: 'owner/git-plugin',
    owner: 'owner',
    name: 'git-plugin',
    url: 'https://github.com/owner/git-plugin',
    description: 'Git-only plugin',
    stars: 30,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: '2026-12-02',
    defaultBranch: 'main',
    category: 'agents',
    categoryZh: '代理',
    categoryEn: 'Agents',
    installStatus: 'command' as const,
    installInfo: {
      mode: 'command' as const,
      targets: [{ install: 'https://github.com/owner/git-plugin.git', profile: 'web', note: '' }],
      tasks: [],
      requirements: [],
      note: '',
      manual: '',
    },
  }
  const catalog: MarketCatalog = {
    items: [npmItem, gitItem],
    categories: [
      { key: 'tools', zh: '工具', en: 'Tools', count: 1 },
      { key: 'agents', zh: '代理', en: 'Agents', count: 1 },
    ],
    featured: {
      titleZh: '精选',
      titleEn: 'Featured',
      updatedAt: '2026-12-08',
      count: 1,
      entries: [{ item: npmItem, reason: 'Featured npm pick' }],
    },
    fetchedAt: '2026-12-08T00:00:00.000Z',
    refreshedAt: '2026-12-08T00:00:00.000Z',
    scanned: 2,
  }
  let installedReads = 0
  let installedVersion = '1.4.0'
  const installedPackages = () => [{
    packageName: 'dsh-npm-plugin',
    version: installedVersion,
    description: 'Installed npm plugin',
    repository: 'owner/npm-plugin',
    self: false,
    inBox: false,
    unregistered: false,
    installKind: 'registry' as const,
    enabled: true,
    entries: [],
    error: '',
    heldDown: false,
  }]
  const updater = createPluginUpdater(
    () => ({
      listBundles: async () => ok([{ name: 'dsh-npm-plugin', version: installedVersion, installed: true, update: 'registry' as const }]),
      listVersions: async () => ok({ status: 'listed' as const, installed: installedVersion, registry: 'https://registry.npmjs.org', attempts: [], versions: [], omitted: 0 }),
      updateBundle: async () => ok({ from: installedVersion, to: '1.5.0', step: 'install' as const, result: { changed: true, application: 'applied' as const, stage: 'install' as const, target: 'dsh-npm-plugin@1.5.0' } }),
    }),
    () => undefined,
  )
  const downgradeCalls: string[] = []
  const downgrader = createPluginDowngrader(
    () => ({
      listBundles: async () => ok([{
        name: 'dsh-npm-plugin',
        version: installedVersion,
        installed: true,
        official: false,
        availability: 'profile' as const,
        source: installedVersion,
        update: 'registry' as const,
        removable: true,
        enabled: true,
      }]),
      removeBundle: async (name) => {
        downgradeCalls.push(`remove:${name}`)
        return ok({ changed: true, application: 'applied' as const, stage: 'remove' as const, target: name })
      },
      installBundle: async (spec) => {
        downgradeCalls.push(`install:${spec}`)
        installedVersion = '1.3.0'
        return ok({ changed: true, application: 'applied' as const, stage: 'install' as const, target: spec, version: '1.3.0' })
      },
    }),
    async () => ok<RecentNpmVersionsResult>({
      status: 'listed',
      packageName: 'dsh-npm-plugin',
      installed: installedVersion,
      registry: 'https://registry.npmjs.org',
      totalVersions: 5,
      versions: [
        { version: '1.5.0', publishedAt: '2026-12-08T00:00:00.000Z', tags: ['latest'], prerelease: false, bundle: true, relation: 'newer' },
        { version: '1.4.0', publishedAt: '2026-12-05T00:00:00.000Z', tags: [], prerelease: false, bundle: true, relation: 'current' },
        { version: '1.3.0', publishedAt: '2026-12-01T00:00:00.000Z', tags: [], prerelease: false, bundle: true, relation: 'older' },
        { version: '1.2.0', publishedAt: '2026-11-25T00:00:00.000Z', tags: [], prerelease: false, bundle: true, relation: 'older' },
        { version: '1.1.0', publishedAt: '2026-11-20T00:00:00.000Z', tags: [], prerelease: false, bundle: true, relation: 'older' },
      ],
    }),
  )

  const catalogResult = { catalog, stale: false, error: '' }
  const directSnapshot = { phase: 'idle', spec: '', message: '', queue: [], pendingBuilds: [], recovering: false }
  const renderer = createTestRenderer()
  const element = createElement(MarketSection, {
    useScope: (select: (snap: unknown) => unknown) => select({
      value: { enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false },
      settingsReady: true,
      profile: 'web',
      version: '1.25.0',
      dshVersion: '0.2.2-rc.5',
    }),
    updateSettings: async () => ({ enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false }),
    loadCatalog: async () => catalogResult,
    peekCatalog: () => catalogResult,
    listSkills: async () => ({ skills: [], complete: true, error: '' }),
    skillsSession: { getSnapshot: () => 'ready', subscribe: () => () => {} },
    canOpenFolder: async () => false,
    openFolder: async () => {},
    install: async () => ({ ok: true as const }),
    installIntoNewWorkspace: async () => ({ ok: true as const }),
    chooseWorkspace: async () => ({ ok: false as const, reason: 'cancelled' as const }),
    workspaceReadiness: { getSnapshot: () => 'present' as const, subscribe: () => () => {} },
    listInstalled: async () => {
      installedReads += 1
      return { packages: installedPackages(), profile: 'web', error: '' }
    },
    setInstalledEnabled: async () => ({ packages: installedPackages(), profile: 'web', error: '' }),
    uninstallInstalled: async () => ({ packages: installedPackages(), profile: 'web', error: '' }),
    pluginUpdater: updater,
    pluginDowngrader: downgrader,
    directInstaller: {
      getSnapshot: () => directSnapshot,
      subscribe: () => () => {},
      start: async () => {},
      approve: async () => {},
      cancel: async () => {},
      retry: async () => {},
      recover: async () => {},
      reset: () => {},
    },
    close: () => {},
    t: translate,
    english: true,
  })

  const slugsOf = (tree: ReturnType<typeof renderer.render>) =>
    findAll(tree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_catalogCard'))
      .map(card => findAll([card], node => node.props.className === 'dsh_market_packageName')[0]!.props.title)

  const featuredTree = renderer.render(element)
  renderer.flushEffects()
  await new Promise(resolve => setImmediate(resolve))

  // Featured scope does not show the All-only npm filter row.
  findAll(featuredTree, node => node.type === 'button' && node.props['aria-haspopup'] === 'dialog')[0]!.props.onClick()
  const featuredFilterTree = renderer.render(element)
  const featuredRows = findAll(featuredFilterTree, node => String(node.props.className ?? '').includes('dsh_market_filterCompatRow'))
  assert.equal(featuredRows.length, 1)

  // Switch to All scope: filter popover shows Compatible only first, npm packages only (1) directly below it.
  const allChip = findAll(featuredFilterTree, node => node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_scopeButton') && textOf(node).startsWith(en['all']))[0]!
  allChip.props.onClick()
  const allTree = renderer.render(element)
  assert.deepEqual(slugsOf(allTree), ['dsh-npm-plugin', 'owner/git-plugin'])
  const allRows = findAll(allTree, node => String(node.props.className ?? '').includes('dsh_market_filterCompatRow'))
  assert.equal(allRows.length, 2)
  assert.equal(allRows[0]!.props['data-tooltip'], translate('filter.compatibleOnlyHint', { version: '0.2.2-rc.5' }))
  assert.equal(allRows[1]!.props['data-tooltip'], en['filter.npmOnlyHint'])
  assert.equal(textOf(findAll([allRows[1]!], node => node.props.className === 'dsh_market_filterSwitchCount')[0]!), '1')

  // Toggle npm packages only -> keeps only npmItem and updates dynamic category counts.
  const npmSwitch = findAll([allRows[1]!], node => node.type === 'input' && node.props.role === 'switch')[0]!
  npmSwitch.props.onChange(true)
  const npmFilteredTree = renderer.render(element)
  assert.deepEqual(slugsOf(npmFilteredTree), ['dsh-npm-plugin'])
  const agentsCategoryBtn = findAll(npmFilteredTree, node => node.type === 'button' && node.props.role === 'checkbox' && textOf(node).startsWith('Agents'))[0]!
  assert.equal(textOf(findAll([agentsCategoryBtn], node => node.props.className === 'dsh_market_filterCatItemCount')[0]!), '0')

  // Reset restores both items.
  findAll(npmFilteredTree, node => node.type === 'button' && node.props.className === 'dsh_market_filterResetBtn')[0]!.props.onClick()
  const afterResetTree = renderer.render(element)
  assert.deepEqual(slugsOf(afterResetTree), ['dsh-npm-plugin', 'owner/git-plugin'])

  // Switch to Installed tab, open more update menu, choose Downgrade, pick 1.3.0, and confirm.
  const installedChip = findAll(afterResetTree, node => node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_scopeButton') && textOf(node).startsWith(en['installed.chip']))[0]!
  installedChip.props.onClick()
  renderer.render(element)
  renderer.flushEffects()
  await new Promise(resolve => setImmediate(resolve))
  const installedTree = renderer.render(element)
  const readsBeforeDowngrade = installedReads

  const moreMenuBtn = findAll(installedTree, node => node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_updateMoreTrigger'))[0]!
  moreMenuBtn.props.onClick()
  const menuOpenTree = renderer.render(element)
  const downgradeMenuItem = findAll(menuOpenTree, node => node.type === 'button' && node.props.role === 'menuitem' && textOf(node) === en['downgrade.menuItem'])[0]!
  downgradeMenuItem.props.onClick()
  await new Promise(resolve => setImmediate(resolve))
  const downgradeReadyTree = renderer.render(element)

  const radios = findAll(downgradeReadyTree, node => node.type === 'input' && node.props.type === 'radio')
  assert.equal(radios.length, 5)
  assert.equal(radios[0]!.props.disabled, true) // 1.5.0 newer
  assert.equal(radios[1]!.props.disabled, true) // 1.4.0 current
  assert.equal(radios[2]!.props.checked, true) // 1.3.0 default older

  const confirmBtn = findAll(downgradeReadyTree, node => node.type === 'button' && textOf(node) === en['downgrade.action'])[0]!
  confirmBtn.props.onClick()
  await new Promise(resolve => setImmediate(resolve))
  renderer.render(element)
  renderer.flushEffects()
  renderer.render(element)
  renderer.flushEffects()
  await new Promise(resolve => setImmediate(resolve))
  const doneTree = renderer.render(element)
  assert.deepEqual(downgradeCalls, ['remove:dsh-npm-plugin', 'install:dsh-npm-plugin@1.3.0'])
  assert.ok(doneTree.map(textOf).join('').includes(en['downgrade.applied']))
  assert.ok(installedReads > readsBeforeDowngrade)
})

test('reflectRemote and getPluginManager resolve Cordis 4.3 colon keys and pre-0.4 dot keys with cache invalidation', async () => {
  for (const key of ['remote:pluginManager', 'remote.pluginManager'] as const) {
    const ctx = new Context()
    let calls = 0
    ctx.provide('typert' as never, { remotes: new Map() })
    ctx.provide(key as never, {
      listBundles: async () => {
        calls += 1
        return ok([{ name: key }])
      },
    })
    assert.ok(reflectRemote(ctx, 'pluginManager'))
    const pm = getPluginManager(ctx)
    assert.ok(pm)
    assert.deepEqual(await pm.listBundles(), ok([{ name: key }]))
    assert.deepEqual(await pm.listBundles(), ok([{ name: key }]))
    assert.equal(calls, 1)
    invalidatePluginManagerCache(ctx)
    assert.deepEqual(await pm.listBundles(), ok([{ name: key }]))
    assert.equal(calls, 2)
    await ctx.fiber.dispose()
  }

  // Without `.` -> `:` normalization, `reflectRemote` must read `remote:<ns>` first.
  const lookups: string[] = []
  const colonOnlyService = { marker: 'colon-only' }
  const strictCtx = {
    reflect: {
      get(name: string) {
        lookups.push(name)
        return name === 'remote:dshMarketPro' ? colonOnlyService : undefined
      },
    },
  } as unknown as Context
  assert.equal(reflectRemote(strictCtx, 'dshMarketPro'), colonOnlyService)
  assert.deepEqual(lookups, ['remote:dshMarketPro'])
})

test('createHostFolderOpener prefers DSH 0.4 desktopFiles and falls back to pre-0.4 session', async () => {
  // 1. DSH 0.4 shape: remote:desktopFiles present alongside remote:session without workspace-path methods.
  {
    const ctx = new Context()
    const openedRequests: Array<Record<string, unknown>> = []
    let failNext = false
    ctx.provide('remote:session' as never, { events: () => {} })
    ctx.provide('remote:desktopFiles' as never, {
      canOpen: async () => ok(true),
      open: async (request: Record<string, unknown>) => {
        openedRequests.push(request)
        if (failNext) return { ok: false, error: { code: 'gateway/internal', message: 'boom' } }
        return ok({ opened: true })
      },
    })
    const { canOpenFolder, openFolder } = createHostFolderOpener(ctx)
    assert.equal(await canOpenFolder(), true)
    await openFolder('/skills/demo')
    assert.deepEqual(openedRequests, [{ path: '/skills/demo' }])
    assert.equal('action' in openedRequests[0]!, false)
    failNext = true
    await assert.rejects(() => openFolder('/skills/fail'), /boom/)
    await ctx.fiber.dispose()
  }

  // 2. Precedence: desktopFiles takes priority over session when both exist.
  {
    const ctx = new Context()
    let sessionCalls = 0
    ctx.provide('remote:desktopFiles' as never, {
      canOpen: async () => ok(false),
      open: async () => ok({ opened: true }),
    })
    ctx.provide('remote:session' as never, {
      canOpenWorkspacePath: async () => { sessionCalls += 1; return ok(true) },
      openWorkspacePath: async () => { sessionCalls += 1; return ok({ opened: true }) },
    })
    const { canOpenFolder } = createHostFolderOpener(ctx)
    assert.equal(await canOpenFolder(), false)
    assert.equal(sessionCalls, 0)
    await ctx.fiber.dispose()
  }

  // 3. Pre-0.4 fallback: session over both `remote:session` and `remote.session`.
  for (const key of ['remote:session', 'remote.session'] as const) {
    const ctx = new Context()
    const opened: string[] = []
    ctx.provide(key as never, {
      canOpenWorkspacePath: async () => ok(true),
      openWorkspacePath: async (request: { path: string }) => {
        opened.push(request.path)
        return ok({ opened: true })
      },
    })
    const { canOpenFolder, openFolder } = createHostFolderOpener(ctx)
    assert.equal(await canOpenFolder(), true)
    await openFolder('/skills/legacy')
    assert.deepEqual(opened, ['/skills/legacy'])
    await ctx.fiber.dispose()
  }

  // 4. Unavailable: 0.4-like session without desktopFiles neither throws on probe nor succeeds on open.
  {
    const ctx = new Context()
    ctx.provide('remote:session' as never, { events: () => {} })
    const { canOpenFolder, openFolder } = createHostFolderOpener(ctx)
    assert.equal(await canOpenFolder(), false)
    await assert.rejects(() => openFolder('/x'), /desktopFiles or session/)
    await ctx.fiber.dispose()
  }
})

test('MarketSection InstalledCards renders distinct projection banners and disables read-only fallback and uninstallUnavailable controls', async () => {
  const { MarketSection } = await loadClientBundle(`
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const { createBatchUninstaller } = await import('../src/client/batchUninstall.ts')
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let text = en[key]
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, v)
    return text
  }
  const renderInstalled = async (installedResult: {
    readonly packages: readonly Record<string, unknown>[]
    readonly profile: string
    readonly error: string
    readonly projectionSuspended?: boolean
  }) => {
    const updater = createPluginUpdater(
      () => ({
        listBundles: async () => ok([]),
        listVersions: async () => ok({ status: 'listed' as const, installed: '1.0.0', registry: 'https://registry.npmjs.org', attempts: [], versions: [], omitted: 0 }),
        updateBundle: async () => ok({ from: '1.0.0', to: '1.1.0', step: 'install' as const, result: { changed: true, application: 'applied' as const, stage: 'install' as const, target: 'demo@1.1.0' } }),
      }),
      () => undefined,
    )
    const downgrader = createPluginDowngrader(
      () => ({ listBundles: async () => ok([]), removeBundle: async () => ok({ changed: true, application: 'applied' as const, stage: 'remove' as const, target: 'demo' }), installBundle: async () => ok({ changed: true, application: 'applied' as const, stage: 'install' as const, target: 'demo@1.0.0' }) }),
      async () => ok<RecentNpmVersionsResult>({ status: 'refused', packageName: 'demo', problem: 'not-downgradable', reason: 'unused' }),
    )
    const batchUninstaller = createBatchUninstaller(async () => ({ packages: [], profile: 'desktop', error: '' }))
    const catalogResult = { catalog: makeCatalog('2026-12-31T00:00:00.000Z'), stale: false, error: '' }
    const renderer = createTestRenderer()
    const element = createElement(MarketSection, {
      useScope: (select: (snap: unknown) => unknown) => select({
        value: { enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false },
        settingsReady: true,
        profile: 'desktop',
        version: '1.34.0',
        dshVersion: '0.3.0-rc.4',
      }),
      updateSettings: async () => ({ enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false }),
      loadCatalog: async () => catalogResult,
      peekCatalog: () => catalogResult,
      listSkills: async () => ({ skills: [], complete: true, error: '' }),
      skillsSession: { getSnapshot: () => 'ready', subscribe: () => () => {} },
      canOpenFolder: async () => false,
      openFolder: async () => {},
      install: async () => ({ ok: true as const }),
      installIntoNewWorkspace: async () => ({ ok: true as const }),
      chooseWorkspace: async () => ({ ok: false as const, reason: 'cancelled' as const }),
      workspaceReadiness: { getSnapshot: () => 'present' as const, subscribe: () => () => {} },
      listInstalled: async () => installedResult,
      setInstalledEnabled: async () => installedResult,
      uninstallInstalled: async () => installedResult,
      pluginUpdater: updater,
      pluginDowngrader: downgrader,
      batchUninstaller,
      close: () => {},
      t: translate,
      english: true,
    })
    const initialTree = renderer.render(element)
    renderer.flushEffects()
    await new Promise(resolve => setImmediate(resolve))
    const installedChip = findAll(initialTree, node => node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_scopeButton') && textOf(node).startsWith(en['installed.chip']))[0]!
    installedChip.props.onClick()
    renderer.render(element)
    renderer.flushEffects()
    await new Promise(resolve => setImmediate(resolve))
    return renderer.render(element)
  }

  // 1. Unpatched projection fallback: read-only banner + badge + all mutating actions disabled + no Batch Uninstall button.
  const fallbackTree = await renderInstalled({
    profile: 'desktop',
    error: '',
    projectionSuspended: true,
    packages: [{
      packageName: 'projected-plugin',
      version: '1.2.3',
      description: 'Projected plugin',
      repository: '',
      self: false,
      inBox: false,
      unregistered: false,
      bundleEnabled: true,
      enabled: true,
      entries: [{ id: 'projected', name: 'projected-plugin', present: true, enabled: true, phase: 'active' }],
      error: '',
      installKind: 'registry',
      heldDown: false,
      projectionFallback: true,
    }],
  })
  const fallbackText = fallbackTree.map(textOf).join('')
  assert.ok(fallbackText.includes(en['installed.projectionBanner']))
  assert.equal(fallbackText.includes(en['installed.projectionSuspendedBanner']), false)
  assert.ok(fallbackText.includes(en['installed.projectionFallback']))
  assert.equal(findAll(fallbackTree, node => String(node.props.className ?? '').includes('dsh_market_batchUninstallButton')).length, 0)
  assert.equal(findAll(fallbackTree, node => String(node.props.className ?? '').includes('dsh_market_updateMoreTrigger')).length, 0)
  const fallbackCard = findAll(fallbackTree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_installedCard'))[0]!
  for (const label of [en['update.check'], en['installed.disable'], en['installed.uninstall']]) {
    const btn = findAll([fallbackCard], node => node.type === 'button' && textOf(node) === label)[0]!
    assert.equal(btn.props.disabled, true, `expected ${label} to be disabled on projectionFallback card`)
  }

  // 2. Patched host: suspended banner (not read-only banner), normal row actionable, uninstallUnavailable self row disables Uninstall only.
  const patchedTree = await renderInstalled({
    profile: 'desktop',
    error: '',
    projectionSuspended: true,
    packages: [
      {
        packageName: 'normal-gen',
        version: '1.0.0',
        description: 'Normal plugin',
        repository: '',
        self: false,
        inBox: false,
        unregistered: false,
        bundleEnabled: true,
        enabled: true,
        entries: [{ id: 'normal', name: 'normal-gen', present: true, enabled: true, phase: 'active' }],
        error: '',
        installKind: 'registry',
        heldDown: false,
      },
      {
        packageName: 'dsh-market-pro',
        version: '1.34.0',
        description: 'Market',
        repository: '',
        self: true,
        inBox: false,
        unregistered: false,
        bundleEnabled: true,
        enabled: true,
        entries: [{ id: 'safe-market', name: 'dsh-market-pro', present: true, enabled: true, phase: 'active' }],
        error: '',
        installKind: 'registry',
        heldDown: false,
        uninstallUnavailable: true,
      },
    ],
  })
  const patchedText = patchedTree.map(textOf).join('')
  assert.ok(patchedText.includes(en['installed.projectionSuspendedBanner']))
  assert.equal(patchedText.includes(en['installed.projectionBanner']), false)
  assert.equal(findAll(patchedTree, node => String(node.props.className ?? '').includes('dsh_market_batchUninstallButton')).length, 1)
  const cards = findAll(patchedTree, node => node.type === 'li' && String(node.props.className ?? '').includes('dsh_market_installedCard'))
  assert.equal(cards.length, 2)
  const normalUninstall = findAll([cards[0]!], node => node.type === 'button' && textOf(node) === en['installed.uninstall'])[0]!
  const normalDisable = findAll([cards[0]!], node => node.type === 'button' && textOf(node) === en['installed.disable'])[0]!
  assert.equal(Boolean(normalUninstall.props.disabled), false)
  assert.equal(Boolean(normalDisable.props.disabled), false)
  const selfUninstall = findAll([cards[1]!], node => node.type === 'button' && textOf(node) === en['installed.uninstall'])[0]!
  assert.equal(selfUninstall.props.disabled, true)
})
