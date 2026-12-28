import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { Context } from '@deepseek-ai/cordis'
import { en, zh } from '../src/client/locales.ts'
import { cssText } from '../src/client/styles.ts'

// The host supplies the shared UI primitives at runtime; these bundles only need JSX transformed.
const primitivesStub = { '@deepseek-ai/dsh-client-ui-primitives': fileURLToPath(new URL('./support/primitives-stub.tsx', import.meta.url)) }

// Transform JSX for Node's test runner; production keeps React external.
const result = await build({
  entryPoints: [fileURLToPath(new URL('../src/client/sidebar.tsx', import.meta.url))],
  bundle: true, write: false, platform: 'node', format: 'esm', alias: primitivesStub,
  loader: { '.webp': 'dataurl' },
})
const { registerMarketNavigation, MarketMain, MarketNavUpdateBadge, registerMarketSidebar, MarketSidebar, registerMarketPluginTab, MarketPluginTab, MarketDetailActions, MARKET_TAB_ID } = await import(
  `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`
)
const backToTopBundle = await build({
  entryPoints: [fileURLToPath(new URL('../src/client/BackToTop.tsx', import.meta.url))],
  bundle: true, write: false, platform: 'node', format: 'esm', alias: primitivesStub,
})
const { resolveBackToTopScroller, scrollResultsContainerToTop } = await import(
  `data:text/javascript;base64,${Buffer.from(backToTopBundle.outputFiles[0].text).toString('base64')}`
)

test('official Plugins tab waits for declaration and keeps review separate from owner installation', async () => {
  const ctx = new Context()
  const slots = new Map<string, { register: () => () => void; entry?: { options: any; component: unknown } }>()
  let selected: string | null = 'plugins'
  const review = async () => ({ ok: true })
  const face = { install: review, directInstaller: { shared: true } }
  ctx.provide('locale', { bind: () => (key: keyof typeof zh) => zh[key] })
  ctx.provide('layout', { selectPanel: (id: string | null) => { selected = id } })
  ctx.provide('slots', {
    inject: (name: string, callback: () => () => void) => {
      assert.ok(name === 'plugins.tab' || name === 'plugins.detail.actions')
      let dispose: (() => void) | undefined
      const slot = {
        register: () => { dispose = callback(); return dispose },
      }
      slots.set(name, slot)
      return () => { dispose?.(); slots.delete(name) }
    },
    register: (options: any, component: unknown) => {
      const slot = slots.get(options.name)
      assert.ok(slot)
      slot.entry = { options, component }
      return () => { if (slot) slot.entry = undefined }
    },
  })
  const feature = ctx.plugin((scope: Context) => registerMarketPluginTab(scope, () => face))
  await feature.await()
  await setImmediate()
  const tabSlot = slots.get('plugins.tab')!
  const detailSlot = slots.get('plugins.detail.actions')!
  assert.equal(tabSlot.entry, undefined, 'old hosts without plugins.tab keep running')
  assert.equal(detailSlot.entry, undefined)
  detailSlot.register()
  assert.equal(detailSlot.entry?.options.id, MARKET_TAB_ID)
  assert.equal(detailSlot.entry?.component, MarketDetailActions)
  tabSlot.register()
  assert.equal(tabSlot.entry?.options.id, MARKET_TAB_ID)
  assert.equal(tabSlot.entry?.options.label(), '插件市场Pro')
  assert.equal(tabSlot.entry?.component, MarketPluginTab)
  const injected = tabSlot.entry.options.inject()
  assert.equal(injected.install, undefined, 'do not collide with the owner install prop')
  const page = MarketPluginTab({ ...injected,
    install: () => { throw new Error('not a review') },
    update: () => { throw new Error('not a market action') },
    openPackage: () => {},
    page: 'sub-page',
    openPage: () => { throw new Error('not a market action') },
    closePage: () => { throw new Error('not a market action') },
  })
  assert.equal(page.props.className, 'dsh_market_pluginTab')
  const tabMarket = page.props.children.props.children
  assert.equal(tabMarket.props.install, review)
  assert.equal(tabMarket.props.update, undefined)
  assert.equal(tabMarket.props.page, undefined)
  assert.equal(tabMarket.props.openPage, undefined)
  assert.equal(tabMarket.props.closePage, undefined)
  assert.equal(tabMarket.props.directInstaller, face.directInstaller)
  tabMarket.props.close()
  assert.equal(selected, null)
  await feature.dispose()
  assert.equal(slots.size, 0)
})

test('left navigation pairs its destination, returns to conversation, and cleans up on service loss', async () => {
  const ctx = new Context()
  const entries = new Map()
  const face = { loadCatalog: () => undefined }
  let selected = MARKET_TAB_ID
  let dictionary = zh
  ctx.provide('locale', { bind: () => (key: keyof typeof zh) => dictionary[key] })
  ctx.provide('slots', {
    inject: (_name: string, register: () => () => void) => register(),
    register: (entry: { name: string; id?: string; key?: string }, component: unknown) => {
      if (entry.name === 'sidebar.panellist') assert.ok(entries.has('main'))
      entries.set(entry.name, { entry, component })
      return () => entries.delete(entry.name)
    },
  })
  const feature = ctx.plugin((scope: Context) => registerMarketNavigation(scope, () => face))
  await feature.await()
  assert.equal(entries.size, 0)
  const provider = ctx.plugin((scope: Context) => scope.provide('layout', {
    selectPanel: (id: string | null) => { selected = id },
  }))
  await provider.await()
  await setImmediate()
  const row = entries.get('sidebar.panellist').entry
  const trailing = entries.get('sidebar.panellist.trailing')
  const main = entries.get('main')
  assert.equal(row.id, MARKET_TAB_ID)
  assert.equal(trailing?.entry.id, MARKET_TAB_ID)
  assert.equal(trailing?.component, MarketNavUpdateBadge)
  assert.equal(main.entry.key, row.id)
  assert.equal(row.label(), '插件市场Pro')
  dictionary = en
  assert.equal(row.label(), 'DSH Market Pro')
  assert.equal(main.component, MarketMain)
  const page = MarketMain(main.entry.inject())
  assert.equal(page.props.className, 'dsh_market_main')
  const mainMarket = page.props.children.props.children
  assert.equal(mainMarket.props.loadCatalog, face.loadCatalog)
  mainMarket.props.close()
  assert.equal(selected, null)
  await provider.dispose()
  await setImmediate()
  assert.equal(entries.size, 0)
  await feature.dispose()
})

test('sidebar registration waits for its service, shares the face, and follows plugin lifetime', async () => {
  const ctx = new Context()
  let dictionary = zh
  const types = new Map()
  const bodies = new Map()
  const face = { hooks: { scope: {} } }
  ctx.provide('locale', { bind: () => (key: keyof typeof zh) => dictionary[key] })
  ctx.provide('slots', {
    inject: (_name: string, register: () => () => void) => register(),
    register: (entry: { key: string; inject: () => unknown }, component: unknown) => {
      bodies.set(entry.key, { entry, component })
      return () => bodies.delete(entry.key)
    },
  })
  const feature = ctx.plugin((scope: Context) => registerMarketSidebar(scope, () => face))
  await feature.await()
  assert.equal(types.size, 0)
  assert.equal(bodies.size, 0)
  const provider = ctx.plugin((scope: Context) => {
    scope.provide('sidebarRightTabs', {
      register: (definition: { id: string }) => {
        assert.equal(types.has(definition.id), false)
        types.set(definition.id, definition)
        return () => types.delete(definition.id)
      },
    })
  })
  await provider.await()
  await setImmediate()
  assert.equal(types.size, 1)
  const definition = types.get(MARKET_TAB_ID)
  assert.equal(definition.kind, MARKET_TAB_ID)
  assert.equal(definition.guide[0].id, MARKET_TAB_ID)
  assert.equal(definition.title(), '插件市场Pro')
  assert.equal(definition.guide[0].title(), '插件市场Pro')
  assert.equal(definition.guide[0].description(), zh['sidebar.description'])
  dictionary = en
  assert.equal(definition.title(), 'DSH Market Pro')
  assert.equal(definition.guide[0].title(), 'DSH Market Pro')
  assert.equal(bodies.get(MARKET_TAB_ID).entry.inject(), face)
  assert.equal(bodies.get(MARKET_TAB_ID).component, MarketSidebar)
  await feature.dispose()
  assert.equal(types.size, 0)
  assert.equal(bodies.size, 0)
  const reloaded = ctx.plugin((scope: Context) => registerMarketSidebar(scope, () => face))
  await reloaded.await()
  await setImmediate()
  assert.equal(types.size, 1)
  await provider.dispose()
  await setImmediate()
  assert.equal(types.size, 0)
  assert.equal(bodies.size, 0)
  await reloaded.dispose()
})

test('sidebar dismissal closes its own tab after the shared market hand-off', () => {
  let closed = 0
  const loadCatalog = () => undefined
  const wrapper = MarketSidebar({
    useTabInfo: () => ({ tab: { actions: { close: () => { closed++ } } } }),
    loadCatalog,
  })
  const market = wrapper.props.children.props.children
  assert.equal(market.props.loadCatalog, loadCatalog)
  assert.equal(closed, 0)
  market.props.close()
  assert.equal(closed, 1)
})

function fakeScrollHost(options: {
  scrollTop?: number
  ancestors?: Record<string, any>
  descendants?: Record<string, any>
} = {}) {
  const calls: Array<ScrollToOptions | undefined> = []
  const host = {
    scrollTop: options.scrollTop ?? 0,
    calls,
    scrollTo(arg?: ScrollToOptions) { calls.push(arg) },
    closest(selector: string) { return options.ancestors?.[selector] ?? null },
    querySelector(selector: string) { return options.descendants?.[selector] ?? null },
  }
  return host
}

test('scrollResultsContainerToTop ignores hidden plugin panels instead of jumping the shared host scroller', () => {
  const hostBody = fakeScrollHost({ scrollTop: 600 })
  const pluginTab = fakeScrollHost()
  const hiddenPanel = fakeScrollHost()

  const hiddenList = fakeScrollHost({
    scrollTop: 0,
    ancestors: { '[hidden]': hiddenPanel, '.dsh_market_pluginTab': pluginTab, '[data-plugin-body]': hostBody },
  })
  scrollResultsContainerToTop(hiddenList, 'instant')
  assert.deepEqual(hostBody.calls, [], 'hidden Plugins panel must not scroll shared [data-plugin-body]')

  const visibleList = fakeScrollHost({
    scrollTop: 0,
    ancestors: { '.dsh_market_pluginTab': pluginTab, '[data-plugin-body]': hostBody },
  })
  scrollResultsContainerToTop(visibleList, 'instant')
  assert.deepEqual(hostBody.calls, [{ top: 0, behavior: 'instant' }])

  const standaloneList = fakeScrollHost({
    scrollTop: 0,
    ancestors: { '[data-plugin-body]': hostBody },
  })
  scrollResultsContainerToTop(standaloneList)
  assert.equal(hostBody.calls.length, 1, 'standalone surface without .dsh_market_pluginTab must not scroll [data-plugin-body]')

  const scrolledOwnList = fakeScrollHost({
    scrollTop: 220,
    ancestors: { '[hidden]': hiddenPanel, '.dsh_market_pluginTab': pluginTab, '[data-plugin-body]': hostBody },
  })
  scrollResultsContainerToTop(scrolledOwnList, 'instant')
  assert.deepEqual(scrolledOwnList.calls, [{ top: 0, behavior: 'instant' }])
  assert.equal(hostBody.calls.length, 1)
})

test('resolveBackToTopScroller delegates to [data-plugin-body] inside MarketPluginTab and keeps sticky positioning', () => {
  const hostBody = fakeScrollHost({ scrollTop: 500 })
  const pluginTab = fakeScrollHost()
  const innerList = fakeScrollHost({ scrollTop: 320 })

  const pluginTabRoot = fakeScrollHost({
    ancestors: { '.dsh_market_pluginTab': pluginTab, '[data-plugin-body]': hostBody },
    descendants: { '[role="tabpanel"]:not([hidden]) .dsh_market_results': innerList },
  })
  assert.equal(resolveBackToTopScroller(pluginTabRoot), hostBody)

  const hiddenPluginTabRoot = fakeScrollHost({
    ancestors: { '[hidden]': fakeScrollHost(), '.dsh_market_pluginTab': pluginTab, '[data-plugin-body]': hostBody },
    descendants: { '[role="tabpanel"]:not([hidden]) .dsh_market_results': innerList },
  })
  assert.equal(resolveBackToTopScroller(hiddenPluginTabRoot), null)

  const standaloneRoot = fakeScrollHost({
    descendants: { '[role="tabpanel"]:not([hidden]) .dsh_market_results': innerList },
  })
  assert.equal(resolveBackToTopScroller(standaloneRoot), innerList)

  const unifiedSectionRoot = fakeScrollHost({
    scrollTop: 340,
    descendants: { '[role="tabpanel"]:not([hidden]) .dsh_market_results': fakeScrollHost({ scrollTop: 0 }) },
  })
  unifiedSectionRoot.closest = (selector: string) => (selector === '[data-unified-scroll="true"]' ? unifiedSectionRoot : null)
  assert.equal(resolveBackToTopScroller(unifiedSectionRoot), unifiedSectionRoot)

  const unifiedResultsList = fakeScrollHost({
    scrollTop: 0,
    ancestors: { '[data-unified-scroll="true"]': unifiedSectionRoot },
  })
  scrollResultsContainerToTop(unifiedResultsList, 'instant')
  assert.deepEqual(unifiedSectionRoot.calls, [{ top: 0, behavior: 'instant' }])

  assert.match(cssText, /\.dsh_market_pluginTab\s+\.dsh_market_backToTop\s*\{[^}]*position:\s*sticky/)
  assert.match(cssText, /\.dsh_market_section\[data-unified-scroll="true"\]\s+\.dsh_market_backToTop\s*\{[^}]*position:\s*sticky/)
})

test('MarketNavUpdateBadge renders sr-only accessible text without aria-label on generic span', async () => {
  const React = await import('react')
  const { createTestRenderer, findAll, loadClientBundle, textOf } = await import('./support/react-test-harness.ts')
  const { MarketNavUpdateBadge: LiveBadge } = await loadClientBundle(`
    export { MarketNavUpdateBadge } from './src/client/sidebar.tsx'
  `)
  const t = (key: keyof typeof zh, params?: Record<string, string>) => {
    let text = zh[key]
    for (const [name, value] of Object.entries(params ?? {})) text = text.replaceAll(`{${name}}`, value)
    return text
  }
  const makeUpdater = (count: number) => ({
    subscribe: () => () => {},
    getSnapshot: () => ({
      available: Object.fromEntries(Array.from({ length: count }, (_, i) => [`pkg-${i}`, '2.0.0'])),
    }),
  })

  const renderer = createTestRenderer()
  assert.equal(
    renderer.render(React.createElement(LiveBadge, { wide: true, pluginUpdater: makeUpdater(0), t })).length,
    0,
  )

  const three = renderer.render(React.createElement(LiveBadge, { wide: true, pluginUpdater: makeUpdater(3), t }))
  const outer = findAll(three, el => el.props.className === 'dsh_market_navBadge')[0]
  assert.ok(outer)
  assert.equal(outer.props['aria-label'], undefined, 'generic span must not carry aria-label')
  assert.equal(outer.props['data-wide'], 'true')
  const visual = findAll([outer], el => el.props['aria-hidden'] === 'true')[0]
  const srOnly = findAll([outer], el => el.props.className === 'dsh_market_srOnly')[0]
  assert.equal(textOf(visual!), '3')
  assert.equal(textOf(srOnly!), '有 3 个插件可更新')

  const capped = renderer.render(React.createElement(LiveBadge, { wide: false, pluginUpdater: makeUpdater(120), t }))
  const outerCapped = findAll(capped, el => el.props.className === 'dsh_market_navBadge')[0]
  assert.equal(outerCapped?.props['data-wide'], 'false')
  assert.equal(textOf(findAll([outerCapped!], el => el.props['aria-hidden'] === 'true')[0]!), '99+')
  assert.equal(textOf(findAll([outerCapped!], el => el.props.className === 'dsh_market_srOnly')[0]!), '有 120 个插件可更新')
})
