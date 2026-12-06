import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { en, type SafeMarketLocaleKey } from '../src/client/locales.ts'
import type { MarketCatalog, MarketInstalledPackage, MarketPlugin } from '../src/contract.ts'
import {
  SHARE_CARD_THEMES,
  type ShareCardPlugin,
  type ShareCardTelemetryPayload,
} from '../src/client/shareCard.ts'
import type { SingleSharePlugin } from '../src/client/shareCardSingle.ts'
import { layoutFlowPills } from '../src/client/shareCardCanvasPrimitives.ts'
import { renderSpotlightShareCard } from '../src/client/shareCardSpotlightLayout.ts'
import { renderStackShareCard } from '../src/client/shareCardStackLayout.ts'
import { createTestRenderer, findAll, loadClientBundle, textOf } from './support/react-test-harness.ts'

interface MockFillTextCall {
  readonly text: string
  readonly x: number
  readonly y: number
}

function createMockCanvas() {
  const texts: MockFillTextCall[] = []
  let font = "400 12px sans-serif"

  const approxCharWidth = (ch: string): number => {
    const match = /(\d+(?:\.\d+)?)px/.exec(font)
    const size = match ? Number(match[1]) : 12
    return ch.charCodeAt(0) > 127 ? size : size * 0.6
  }

  const measureWidth = (value: string): number =>
    Array.from(value).reduce((sum, ch) => sum + approxCharWidth(ch), 0)

  const gradient = () => ({ addColorStop: () => {} })

  const ctx: any = {
    get font() { return font },
    set font(value: string) { font = value },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetY: 0,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save: () => {},
    restore: () => {},
    scale: () => {},
    translate: () => {},
    setTransform: () => {},
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    setLineDash: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    bezierCurveTo: () => {},
    arc: () => {},
    rect: () => {},
    clip: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    createPattern: () => null,
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    drawImage: () => {},
    fillText(text: string, x: number, y: number) {
      texts.push({ text, x, y })
    },
    measureText(text: string) {
      return { width: measureWidth(text) }
    },
  }

  const canvas: any = {
    width: 0,
    height: 0,
    getContext: (kind: string) => (kind === '2d' ? ctx : null),
  }

  return { canvas: canvas as HTMLCanvasElement, ctx: ctx as CanvasRenderingContext2D, texts }
}

const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
  let out = en[key]
  if (params) {
    for (const [k, v] of Object.entries(params)) out = out.replace(`{${k}}`, v)
  }
  return out
}

const makeSampleSinglePlugin = (overrides: Partial<SingleSharePlugin> = {}): SingleSharePlugin => ({
  id: 'package:dsh-context',
  title: 'Context Inspector',
  identifier: 'dsh-context',
  description: 'Inspect live session context usage across turns, tools, and memory entries.',
  editorialReason: 'Essential for diagnosing prompt bloat.',
  category: 'Knowledge',
  author: 'bowenliang123',
  version: '0.86.0',
  stars: 1450,
  npmWeeklyDownloads: 860,
  language: 'TypeScript',
  license: 'MIT',
  updatedAt: '2026-12-03',
  dshEngine: '>=0.2.2-rc.1',
  url: 'https://github.com/bowenliang123/dsh-context',
  repositorySlug: 'bowenliang123/dsh-context',
  installKind: 'command',
  installTargets: ['dsh-context', 'dsh-context-a', 'dsh-context-b', 'dsh-context-c', 'dsh-context-d'],
  tasks: ['Visualize context tokens per turn', 'Export snapshot reports'],
  requirements: ['Node >= 22'],
  installNote: 'Enable in sidebar after install.',
  keywords: ['context', 'telemetry', 'sidebar'],
  badges: ['Featured', 'Installed'],
  ...overrides,
})

test('layoutFlowPills truncates overflowing pill labels so text never exceeds maxWidth', () => {
  const { ctx } = createMockCanvas()
  const maxWidth = 140
  const padX = 8
  const font = '500 11px sans-serif'
  const laid = layoutFlowPills(
    ctx,
    [
      { label: 'short' },
      { label: 'an-extremely-long-plugin-author-or-keyword-pill-that-must-be-truncated-cleanly' },
    ],
    20,
    40,
    maxWidth,
    font,
    padX,
    6,
    6,
    22,
  )

  assert.equal(laid.pills.length, 2)
  const truncated = laid.pills[1]!
  assert.ok(truncated.label.endsWith('…'), `expected ellipsis truncation, got ${truncated.label}`)
  assert.ok(truncated.width <= maxWidth, `pill width ${truncated.width} exceeded ${maxWidth}`)
  ctx.font = font
  assert.ok(
    ctx.measureText(truncated.label).width + padX * 2 <= maxWidth + 1,
    'rendered label width must fit inside clamped pill box',
  )
})

test('renderSpotlightShareCard renders all themes, minimal/rich variants, >4 install targets, and includePrompt=false', () => {
  const richPlugin = makeSampleSinglePlugin()
  for (const theme of SHARE_CARD_THEMES) {
    const { canvas, texts } = createMockCanvas()
    const size = renderSpotlightShareCard(canvas, richPlugin, {
      theme,
      author: '@Bruce',
      note: 'Worth installing!',
      includePrompt: true,
      dateText: '2026-12-06',
      english: true,
    })
    assert.equal(size.logicalWidth, 736)
    assert.ok(size.logicalHeight > 500)
    assert.equal(canvas.width, 736 * 2)
    assert.ok(texts.some(entry => entry.text.includes('Context Inspector')))
    assert.ok(texts.some(entry => entry.text === '+ 1 more targets'))
    assert.ok(texts.some(entry => entry.text === 'Installation instructions for DSH'))
  }

  const minimalPlugin = makeSampleSinglePlugin({
    editorialReason: undefined,
    tasks: [],
    keywords: [],
    requirements: [],
    installNote: undefined,
    url: undefined,
    repositorySlug: undefined,
    installKind: 'official-builtin',
    installTargets: ['@deepseek-ai/builtin'],
    badges: ['Official'],
  })
  const { canvas: minCanvas, texts: minTexts } = createMockCanvas()
  const minSize = renderSpotlightShareCard(minCanvas, minimalPlugin, {
    theme: 'light',
    author: '',
    note: '',
    includePrompt: false,
    dateText: '2026-12-06',
    english: false,
  })
  assert.ok(minSize.logicalHeight > 350)
  assert.ok(minTexts.some(entry => entry.text === '由 DSH 插件市场 Pro 生成'))
  assert.ok(!minTexts.some(entry => entry.text === '给 DSH 的安装指令'))
})

test('renderStackShareCard renders stack cards cleanly onto mock 2D canvas', () => {
  const plugins: ShareCardPlugin[] = [
    { packageName: 'dsh-a', title: 'Plugin A', tagline: 'Helpful description.', category: 'Coding', installTarget: 'dsh-a' },
    { packageName: 'dsh-b', title: 'Plugin B', tagline: 'Another plugin.', category: 'Search', installTarget: 'dsh-b' },
  ]
  const { canvas, texts } = createMockCanvas()
  const size = renderStackShareCard(canvas, plugins, {
    theme: 'whale-chibi',
    author: '@Bruce',
    note: 'My stack',
    includePrompt: true,
    dateText: '2026-12-06',
    english: true,
  })
  assert.equal(size.logicalWidth, 736)
  assert.ok(size.logicalHeight > 400)
  assert.ok(texts.some(entry => entry.text === 'DSH plugin stack'))
  assert.ok(texts.some(entry => entry.text === '2 picks'))
})

test('SharePluginsPanel and ShareSinglePluginPanel keep theme telemetry consistent across dialogs and wait for catalogLoading', async () => {
  const storage = new Map<string, string>()
  const prevStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, val: string) => { storage.set(key, String(val)) },
      removeItem: (key: string) => { storage.delete(key) },
    },
  })

  const copiedTexts: string[] = []
  const prevClipboard = Object.getOwnPropertyDescriptor(globalThis.navigator, 'clipboard')
  Object.defineProperty(globalThis.navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => { copiedTexts.push(text) },
    },
  })

  try {
    const { SharePluginsPanel, ShareSinglePluginPanel } = await loadClientBundle(`
      export { SharePluginsPanel } from './src/client/SharePluginsPanel.tsx'
      export { ShareSinglePluginPanel } from './src/client/ShareSinglePluginPanel.tsx'
    `)

    const catalogItem: MarketPlugin = {
      fullName: 'owner/demo',
      owner: 'owner',
      name: 'demo',
      packageName: 'dsh-plugin-demo',
      url: 'https://github.com/owner/demo',
      description: 'Demo plugin description.',
      stars: 200,
      language: 'TypeScript',
      license: 'MIT',
      pushedAt: '2026-12-01T00:00:00Z',
      defaultBranch: 'main',
      category: 'efficiency',
      categoryZh: '效率增强',
      categoryEn: 'Efficiency',
      installStatus: 'command',
      installInfo: {
        mode: 'command',
        targets: [{ install: 'dsh-plugin-demo', profile: '', note: '' }],
        tasks: [],
        requirements: [],
        note: '',
        manual: '',
      },
    }
    const catalog: MarketCatalog = {
      items: [catalogItem],
      categories: [],
      fetchedAt: '2026-12-06T00:00:00Z',
      refreshedAt: '2026-12-06T00:00:00Z',
      scanned: 1,
    }
    const pkg: MarketInstalledPackage = {
      packageName: 'dsh-plugin-demo',
      version: '1.0.0',
      description: '',
      repository: 'owner/demo',
      self: false,
      inBox: false,
      unregistered: false,
      enabled: true,
      entries: [],
      error: '',
      heldDown: false,
    }

    // 1. Bug 3.5a: Opening SharePluginsPanel while catalogLoading=true delays telemetry open until ready.
    const stackEvents: ShareCardTelemetryPayload[] = []
    const stackRenderer = createTestRenderer()
    const renderStack = (open: boolean, catalogLoading: boolean) => createElement(SharePluginsPanel, {
      open,
      packages: [pkg],
      catalog: catalogLoading ? null : catalog,
      catalogLoading,
      english: true,
      t: translate,
      onTelemetry: (e: ShareCardTelemetryPayload) => stackEvents.push(e),
      onClose: () => {},
    })

    let stackTree = stackRenderer.render(renderStack(true, true))
    stackRenderer.flushEffects()
    assert.equal(stackEvents.length, 0, 'must not emit premature stack open while catalogLoading is true')

    stackTree = stackRenderer.render(renderStack(true, false))
    stackRenderer.flushEffects()
    assert.deepEqual(stackEvents, [{ action: 'open', theme: 'whale-chibi', mode: 'single' }])

    // Switch theme in SharePluginsPanel -> persisted to localStorage as 'light'
    const lightBtn = findAll(stackTree, n => n.type === 'button' && textOf(n) === en['share.theme.light'])[0]!
    lightBtn.props.onClick()
    stackRenderer.render(renderStack(false, false))
    stackRenderer.flushEffects()
    assert.deepEqual(stackEvents[1], { action: 'cancel', theme: 'light', mode: 'single' })

    // 2. Bug 3.2 regression: ShareSinglePluginPanel opens directly with persisted 'light' theme (not stale 'whale-chibi').
    const singleEvents: ShareCardTelemetryPayload[] = []
    const singleRenderer = createTestRenderer()
    const pluginOne = makeSampleSinglePlugin({ id: 'pkg:one', title: 'Plugin One', identifier: 'dsh-one', installTargets: ['dsh-one'] })
    const pluginTwo = makeSampleSinglePlugin({ id: 'pkg:two', title: 'Plugin Two', identifier: 'dsh-two', installTargets: ['dsh-two'] })

    const renderSingle = (open: boolean, plugin: SingleSharePlugin | null) => createElement(ShareSinglePluginPanel, {
      open,
      plugin,
      english: true,
      t: translate,
      onTelemetry: (e: ShareCardTelemetryPayload) => singleEvents.push(e),
      onClose: () => {},
    })

    let singleTree = singleRenderer.render(renderSingle(true, pluginOne))
    singleRenderer.flushEffects()
    assert.deepEqual(singleEvents, [{ action: 'open', theme: 'light', mode: 'single' }])

    // Edit note + copy plain text -> no cancel emitted when closed
    const noteInputs = findAll(singleTree, n => n.type === 'input' && n.props.maxLength === 80)
    assert.equal(noteInputs.length, 1)
    noteInputs[0]!.props.onChange({ target: { value: 'Custom pick' } })
    singleTree = singleRenderer.render(renderSingle(true, pluginOne))
    const copyTextBtn = findAll(singleTree, n => n.type === 'button' && textOf(n) === en['share.copyText'])[0]!
    await copyTextBtn.props.onClick()
    assert.equal(copiedTexts.length, 1)
    assert.match(copiedTexts[0]!, /02\. dsh-one/)

    // Switching plugin while open closes round 1 cleanly (no cancel because shared) and opens round 2
    singleTree = singleRenderer.render(renderSingle(true, pluginTwo))
    singleRenderer.flushEffects()
    singleRenderer.render(renderSingle(false, null))
    singleRenderer.flushEffects()

    assert.deepEqual(singleEvents, [
      { action: 'open', theme: 'light', mode: 'single' },
      { action: 'copy_text', theme: 'light', mode: 'single', result: 'ok' },
      { action: 'open', theme: 'light', mode: 'single' },
      { action: 'cancel', theme: 'light', mode: 'single' },
    ])
  } finally {
    if (prevStorage) Object.defineProperty(globalThis, 'localStorage', prevStorage)
    else delete (globalThis as any).localStorage
    if (prevClipboard) Object.defineProperty(globalThis.navigator, 'clipboard', prevClipboard)
  }
})
