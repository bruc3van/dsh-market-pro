import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import type { MarketCatalog, MarketInstalledPackage, MarketPlugin } from '../src/contract.ts'
import type { HostBundleInfo } from '../src/client/officialBundles.ts'
import { en, type SafeMarketLocaleKey } from '../src/client/locales.ts'
import { formatCompactCount } from '../src/client/rows.ts'
import {
  buildCardGuidePrompt,
  buildPlainTextSharePrompt,
  buildShareMetadataPayload,
  cleanDetailedDescription,
  SHARE_ITXT_KEYWORD,
  type ShareCardPlugin,
  type ShareCardTelemetryPayload,
} from '../src/client/shareCard.ts'
import {
  buildShareDocumentMetadata,
  buildShareDocumentPlainText,
  buildSingleCardGuidePrompt,
  buildSinglePlainTextSharePrompt,
  buildSingleShareMetadataPayload,
  buildSingleSharePluginFromCatalog,
  buildSingleSharePluginFromInstalled,
  buildSingleSharePluginFromOfficial,
  defaultSingleShareNote,
  resolveSingleSharePluginForPackage,
  selectHighlightKeywords,
} from '../src/client/shareCardSingle.ts'
import { crc32, extractPngITextChunk, injectPngITextChunk } from '../src/client/shareCardPng.ts'
import { createTestRenderer, findAll, loadClientBundle, textOf } from './support/react-test-harness.ts'

const installedPkg = (overrides: Partial<MarketInstalledPackage>): MarketInstalledPackage => ({
  packageName: 'dsh-plugin-demo',
  version: '1.0.0',
  description: '',
  repository: '',
  self: false,
  inBox: false,
  unregistered: false,
  enabled: true,
  entries: [],
  error: '',
  heldDown: false,
  ...overrides,
})

const catalogPlugin = (overrides: Partial<MarketPlugin>): MarketPlugin => ({
  fullName: 'owner/demo',
  owner: 'owner',
  name: 'demo',
  url: 'https://github.com/owner/demo',
  description: '插件默认简介',
  stars: 100,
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
  ...overrides,
})

const makeMinimalPng = (): Uint8Array => {
  const makeChunk = (type: string, data: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + data.length)
    const dv = new DataView(out.buffer)
    dv.setUint32(0, data.length, false)
    for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i)
    out.set(data, 8)
    dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false)
    return out
  }
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = makeChunk('IHDR', new Uint8Array([0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]))
  const iend = makeChunk('IEND', new Uint8Array(0))
  const minimalPng = new Uint8Array(sig.length + ihdr.length + iend.length)
  minimalPng.set(sig, 0)
  minimalPng.set(ihdr, sig.length)
  minimalPng.set(iend, sig.length + ihdr.length)
  return minimalPng
}

test('single-plugin share formatting preserves full descriptions, compacts counts, and filters generic keywords', () => {
  assert.equal(
    cleanDetailedDescription('## Title\n**`dsh-context`** 为 DeepSeek Harness 提供上下文可视化。\n\n> 支持[仪表盘](https://example.com)，要求 DSH >= 0.2.2。'),
    'Title dsh-context 为 DeepSeek Harness 提供上下文可视化。 支持仪表盘，要求 DSH >= 0.2.2。',
  )
  assert.equal(formatCompactCount(420), '420')
  assert.equal(formatCompactCount(1998), '2.0k')
  assert.equal(formatCompactCount(12400), '12k')

  assert.deepEqual(
    selectHighlightKeywords(['dsh', 'dsh-plugin', 'Context', 'context', 'Sidebar', 'Telemetry', 'Debug', 'Trace', 'Chart', 'Extra']),
    ['Context', 'Sidebar', 'Telemetry', 'Debug', 'Trace', 'Chart'],
  )
  assert.deepEqual(
    selectHighlightKeywords(['dsh', 'cordis', 'DSH']),
    ['dsh', 'cordis'],
  )
})

test('buildSingleSharePluginFromCatalog handles featured+owned, multi-target, manual, and repo-only items', () => {
  const richItem = catalogPlugin({
    fullName: 'bowenliang123/dsh-context',
    owner: 'bowenliang123',
    name: 'dsh-context',
    packageName: 'dsh-context',
    titleZh: '上下文可视化',
    titleEn: 'Context Inspector',
    description: '第一句说明功能。第二句补充侧边栏与仪表盘能力。',
    descriptionEn: 'First sentence. Second sentence with dashboard support.',
    stars: 1450,
    npmWeeklyDownloads: 860,
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: '2026-12-03T10:00:00Z',
    addedAt: '2026-11-18',
    category: 'knowledge',
    categoryZh: '知识与研究',
    categoryEn: 'Knowledge',
    keywords: ['dsh-plugin', 'context', 'telemetry', 'sidebar'],
    installInfo: {
      mode: 'command',
      targets: [
        { install: 'dsh-context@0.86.0', profile: '', note: '', dshEngine: '>=0.2.2-rc.1' },
        { install: 'https://github.com/bowenliang123/dsh-context#main&path:/packages/cli', profile: '', note: '' },
      ],
      tasks: ['查看实时上下文占用与构成', '在侧边栏浏览压缩快照'],
      requirements: ['DSH >= 0.2.2-rc.1'],
      note: '安装后可在侧边栏开启上下文面板',
      manual: '',
    },
  })

  const zhSpotlight = buildSingleSharePluginFromCatalog(richItem, {
    owned: installedPkg({ packageName: 'dsh-context', version: '0.86.0' }),
    reason: '编辑推荐：排查上下文膨胀必备工具',
    english: false,
  })
  assert.equal(zhSpotlight.title, '上下文可视化')
  assert.equal(zhSpotlight.identifier, 'dsh-context')
  assert.equal(zhSpotlight.description, '第一句说明功能。第二句补充侧边栏与仪表盘能力。')
  assert.equal(zhSpotlight.editorialReason, '排查上下文膨胀必备工具')
  assert.equal(zhSpotlight.version, '0.86.0')
  assert.equal(zhSpotlight.stars, 1450)
  assert.equal(zhSpotlight.npmWeeklyDownloads, 860)
  assert.equal(zhSpotlight.dshEngine, '>=0.2.2-rc.1')
  assert.equal(zhSpotlight.installKind, 'command')
  assert.deepEqual(zhSpotlight.installTargets, [
    'dsh-context',
    'https://github.com/bowenliang123/dsh-context#main&path:/packages/cli',
  ])
  assert.deepEqual(zhSpotlight.badges, ['精选', '已安装'])
  assert.deepEqual(zhSpotlight.keywords, ['context', 'telemetry', 'sidebar'])
  assert.equal(zhSpotlight.tasks.length, 2)

  const manualItem = catalogPlugin({
    fullName: 'acme/manual-plugin',
    owner: 'acme',
    name: 'manual-plugin',
    installStatus: 'manual',
    installInfo: {
      mode: 'manual',
      targets: [],
      tasks: [],
      requirements: ['Node 22'],
      note: '',
      manual: 'Clone and run pnpm build locally.',
    },
  })
  const manualSpotlight = buildSingleSharePluginFromCatalog(manualItem, { english: true })
  assert.equal(manualSpotlight.installKind, 'manual')
  assert.deepEqual(manualSpotlight.installTargets, [])
  assert.equal(manualSpotlight.installNote, 'Clone and run pnpm build locally.')

  const repoOnlyItem = catalogPlugin({
    fullName: 'acme/repo-only',
    owner: 'acme',
    name: 'repo-only',
    installStatus: 'none',
    installInfo: undefined,
  })
  const repoOnlySpotlight = buildSingleSharePluginFromCatalog(repoOnlyItem, { english: true })
  assert.equal(repoOnlySpotlight.installKind, 'repo-only')
  assert.deepEqual(repoOnlySpotlight.installTargets, [])

  const subscriptionItem = catalogPlugin({
    fullName: 'ysr666/dsh-vision-router',
    owner: 'ysr666',
    name: 'dsh-vision-router',
    packageName: 'dsh-vision-router',
    keywords: ['deepseek-harness', 'dsh', 'vision', 'vision-tools', 'multimodal', 'ocr'],
    installInfo: {
      mode: 'command',
      targets: [{ install: 'dsh-vision-router', profile: '', note: '', dshEngine: '>=0.2.1-rc.5 <0.3.0-0' }],
      tasks: ['deepseek-harness', 'dsh', 'vision', 'vision-tools'],
      requirements: ['DSH >=0.2.1-rc.5 <0.3.0-0', 'Node 22'],
      note: '',
      manual: '',
    },
  })
  const subSpotlight = buildSingleSharePluginFromCatalog(subscriptionItem, { english: false })
  assert.deepEqual(subSpotlight.tasks, [])
  assert.deepEqual(subSpotlight.keywords, ['vision', 'vision-tools', 'multimodal', 'ocr'])
  assert.equal(subSpotlight.dshEngine, '>=0.2.1-rc.5 <0.3.0-0')
  assert.deepEqual(subSpotlight.requirements, ['Node 22'])
})

test('buildSingleSharePluginFromInstalled resolves monorepo subpackages, self package, manual catalog entries, and unmatched packages', () => {
  const monorepoMatched = catalogPlugin({
    fullName: 'dsh-labs/dsh-suite',
    owner: 'dsh-labs',
    name: 'dsh-suite',
    stars: 320,
    categoryZh: '数据工具',
    categoryEn: 'Data',
    installInfo: {
      mode: 'command',
      targets: [
        { install: 'https://github.com/dsh-labs/dsh-suite#main&path:/packages/alpha', profile: '', note: '' },
        { install: 'https://github.com/dsh-labs/dsh-suite#main&path:/packages/db-explorer', profile: '', note: '' },
      ],
      tasks: ['Run read-only queries'],
      requirements: [],
      note: '',
      manual: '',
    },
  })
  const monoInstalled = installedPkg({
    packageName: '@dsh-labs/db-explorer',
    version: '1.4.0',
    repository: 'dsh-labs/dsh-suite',
    repositoryDirectory: 'packages/db-explorer',
    titleZh: 'SQL 数据探索',
  })
  const monoShare = buildSingleSharePluginFromInstalled(monoInstalled, { matched: monorepoMatched, english: false })
  assert.equal(monoShare.installKind, 'command')
  assert.deepEqual(monoShare.installTargets, [
    'https://github.com/dsh-labs/dsh-suite#main&path:/packages/db-explorer',
  ])
  assert.equal(monoShare.stars, 320)
  assert.equal(monoShare.version, '1.4.0')
  assert.deepEqual(monoShare.badges, ['已安装'])

  const selfInstalled = installedPkg({
    packageName: 'dsh-market-pro',
    version: '1.22.2',
    self: true,
    inBox: true,
    titleZh: 'DSH 插件市场 Pro',
    descriptionZh: '面向 Agent 的 AI 原生插件市场',
  })
  const selfShare = buildSingleSharePluginFromInstalled(selfInstalled, { english: false })
  assert.equal(selfShare.isSelf, true)
  assert.equal(selfShare.installKind, 'command')
  assert.deepEqual(selfShare.installTargets, ['dsh-market-pro'])
  assert.equal(selfShare.repositorySlug, 'bruc3van/dsh-market-pro')

  const localInstalled = installedPkg({
    packageName: 'my-custom-plugin',
    version: '0.2.0',
    description: 'Private helper plugin',
  })
  const localShare = buildSingleSharePluginFromInstalled(localInstalled, { english: true })
  assert.equal(localShare.installKind, 'command')
  assert.deepEqual(localShare.installTargets, ['my-custom-plugin'])
  assert.deepEqual(localShare.badges, ['Installed'])

  // Regression: a catalog plugin marked `mode: 'manual'` must stay `manual` even when installed with inBox=false.
  const catalogManual = catalogPlugin({
    fullName: 'acme/manual-local',
    packageName: 'dsh-manual-local',
    installStatus: 'manual',
    installInfo: {
      mode: 'manual',
      targets: [],
      tasks: [],
      requirements: [],
      note: 'Requires manual clone',
      manual: 'Build locally',
    },
  })
  const manualLocalShare = buildSingleSharePluginFromInstalled(
    installedPkg({ packageName: 'dsh-manual-local', inBox: false, repository: 'acme/manual-local' }),
    { matched: catalogManual, english: true },
  )
  assert.equal(manualLocalShare.installKind, 'manual')
  assert.deepEqual(manualLocalShare.installTargets, [])

  // Regression: invalid fallback package specs are rejected by isInstallSpec instead of emitting broken commands.
  const badLocalShare = buildSingleSharePluginFromInstalled(
    installedPkg({ packageName: 'bad pkg name', inBox: false, repository: '' }),
    { english: true },
  )
  assert.equal(badLocalShare.installKind, 'manual')
  assert.deepEqual(badLocalShare.installTargets, [])
})

test('buildSingleSharePluginFromOfficial distinguishes builtin vs on-demand bundles', () => {
  const builtinBundle: HostBundleInfo = {
    name: '@deepseek-ai/dsh-experimental-auto-review',
    official: true,
    availability: 'installation',
    version: '0.2.2-rc.5',
    meta: {
      title: { zh: '自动授权审查', en: 'Auto review' },
      description: { zh: '每次工具调用前自动审查。', en: 'Review tool calls automatically.' },
    },
    installed: true,
    optional: true,
    removable: false,
    enabled: true,
    rows: [],
  }
  const builtinShare = buildSingleSharePluginFromOfficial(builtinBundle, false)
  assert.equal(builtinShare.title, '自动授权审查')
  assert.equal(builtinShare.installKind, 'official-builtin')
  assert.deepEqual(builtinShare.installTargets, ['@deepseek-ai/dsh-experimental-auto-review'])
  assert.deepEqual(builtinShare.badges, ['实验性', '已启用'])

  const onDemandBundle: HostBundleInfo = {
    ...builtinBundle,
    name: '@deepseek-ai/dsh-experimental-voice-input-bundle',
    availability: 'missing',
    installed: false,
    enabled: false,
    installTarget: { spec: '@deepseek-ai/dsh-experimental-voice-input-bundle@0.2.2-rc.5', version: '0.2.2-rc.5' },
  }
  const onDemandShare = buildSingleSharePluginFromOfficial(onDemandBundle, true)
  assert.equal(onDemandShare.installKind, 'command')
  assert.deepEqual(onDemandShare.installTargets, ['@deepseek-ai/dsh-experimental-voice-input-bundle@0.2.2-rc.5'])
  assert.deepEqual(onDemandShare.badges, ['Experimental'])
})

test('single-plugin prompts, iTXt metadata, and ShareCardDocument dispatchers cover all installKinds', () => {
  const selfShare = buildSingleSharePluginFromInstalled(
    installedPkg({ packageName: 'dsh-market-pro', version: '1.22.2', self: true }),
    { english: false },
  )
  const selfPlain = buildSinglePlainTextSharePrompt(selfShare, false)
  assert.match(selfPlain, /^01\. dsh-market-pro$/m)
  assert.doesNotMatch(selfPlain, /^02\. dsh-market-pro$/m)
  assert.equal(buildSingleCardGuidePrompt(selfShare, false), buildCardGuidePrompt(0, false))

  const cmdShare = buildSingleSharePluginFromCatalog(
    catalogPlugin({
      packageName: 'dsh-mole',
      titleZh: 'Mole · 电脑清理',
      installInfo: {
        mode: 'command',
        targets: [{ install: 'dsh-mole', profile: '', note: '' }],
        tasks: [],
        requirements: [],
        note: '',
        manual: '',
      },
    }),
    { english: false },
  )
  const cmdPlain = buildSinglePlainTextSharePrompt(cmdShare, false)
  assert.match(cmdPlain, /^01\. dsh-market-pro$/m)
  assert.match(cmdPlain, /^02\. dsh-mole$/m)
  assert.match(buildSingleCardGuidePrompt(cmdShare, false), /Mole · 电脑清理/)

  const officialShare = buildSingleSharePluginFromOfficial({
    name: '@deepseek-ai/dsh-experimental-auto-review',
    official: true,
    availability: 'installation',
    installed: true,
    optional: true,
    removable: false,
    enabled: true,
    rows: [],
  }, true)
  assert.match(buildSinglePlainTextSharePrompt(officialShare, true), /Plugins -> Experimental/)
  assert.match(buildSingleCardGuidePrompt(officialShare, true), /Enable the built-in official DSH plugin/)

  const manualShare = buildSingleSharePluginFromCatalog(
    catalogPlugin({
      fullName: 'acme/manual-tool',
      installStatus: 'manual',
      installInfo: { mode: 'manual', targets: [], tasks: [], requirements: [], note: '', manual: 'Run make' },
    }),
    { english: false },
  )
  assert.match(buildSinglePlainTextSharePrompt(manualShare, false), /安装说明：Run make/)
  assert.match(buildSingleCardGuidePrompt(manualShare, false), /acme\/manual-tool/)

  const note = defaultSingleShareNote(cmdShare, false)
  assert.ok(note.length > 0)
  const payload = buildSingleShareMetadataPayload(cmdShare, { author: '@Bruce', note, dateText: '2026-12-06' })
  const parsed = JSON.parse(payload) as {
    v: number
    mode: string
    source: string
    author: string
    targets: string[]
    plugin: { title: string; identifier: string }
  }
  assert.equal(parsed.v, 1)
  assert.equal(parsed.mode, 'single')
  assert.equal(parsed.source, 'dsh-market-pro')
  assert.equal(parsed.author, '@Bruce')
  assert.deepEqual(parsed.targets, ['dsh-market-pro', 'dsh-mole'])
  assert.equal(parsed.plugin.identifier, 'dsh-mole')

  const minimalPng = makeMinimalPng()
  const withMeta = injectPngITextChunk(minimalPng, SHARE_ITXT_KEYWORD, payload)
  assert.equal(extractPngITextChunk(withMeta, SHARE_ITXT_KEYWORD), payload)

  // Verify unified ShareCardDocument dispatchers for both modes.
  assert.equal(
    buildShareDocumentPlainText({
      mode: 'single',
      plugin: cmdShare,
      options: { theme: 'light', author: '', note: '', includePrompt: true, dateText: '2026-12-06', english: false },
    }),
    cmdPlain,
  )
  assert.equal(
    buildShareDocumentMetadata({
      mode: 'single',
      plugin: cmdShare,
      options: { theme: 'light', author: '@Bruce', note, dateText: '2026-12-06', includePrompt: true, english: false },
    }),
    payload,
  )
  const stackPlugins: ShareCardPlugin[] = [
    { packageName: 'a', title: 'A', tagline: '', category: '', installTarget: 'dsh-plugin-a' },
  ]
  assert.equal(
    buildShareDocumentPlainText({
      mode: 'stack',
      plugins: stackPlugins,
      options: { theme: 'light', author: '', note: '', includePrompt: true, dateText: '2026-12-06', english: true },
    }),
    buildPlainTextSharePrompt(stackPlugins, true),
  )
  assert.equal(
    buildShareDocumentMetadata({
      mode: 'stack',
      plugins: stackPlugins,
      options: { theme: 'light', author: '@Bruce', note: 'hi', dateText: '2026-12-06', includePrompt: true, english: true },
    }),
    buildShareMetadataPayload(stackPlugins, { author: '@Bruce', note: 'hi', dateText: '2026-12-06' }),
  )
})

test('MarketSection renders per-card share buttons on catalog, installed, and official cards and preserves featured badges', async () => {
  const { MarketSection } = await loadClientBundle(`
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let out = en[key]
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        out = out.replace(`{${k}}`, v)
      }
    }
    return out
  }

  const demoCatalogItem = catalogPlugin({
    fullName: 'owner/demo',
    name: 'demo',
    packageName: 'dsh-plugin-demo',
    titleEn: 'Demo Plugin',
    descriptionEn: 'First sentence. Second sentence for detail.',
  })
  const catalog: MarketCatalog = {
    items: [demoCatalogItem],
    categories: [],
    featured: {
      titleZh: '精选',
      titleEn: 'Featured',
      updatedAt: '2026-12-06',
      count: 1,
      entries: [{ item: demoCatalogItem, reason: "Editor's pick: Essential workflow booster." }],
    },
    fetchedAt: '2026-12-05T00:00:00Z',
    refreshedAt: '2026-12-05T00:00:00Z',
    scanned: 1,
  }

  const installedList: MarketInstalledPackage[] = [
    installedPkg({ packageName: 'dsh-market-pro', version: '1.22.2', self: true, titleEn: 'DSH Market Pro' }),
    installedPkg({ packageName: 'dsh-plugin-demo', version: '1.0.0', titleEn: 'Demo Plugin' }),
  ]

  const officialBundles = {
    getSnapshot: () => ({
      status: 'ready' as const,
      bundles: [{
        name: '@deepseek-ai/dsh-experimental-auto-review',
        official: true,
        availability: 'installation' as const,
        version: '0.2.2-rc.5',
        meta: { title: { en: 'Auto Review' }, description: { en: 'Review tool calls.' } },
        installed: true,
        optional: true,
        removable: false,
        enabled: true,
        rows: [],
      }],
      busy: [],
      uninstalling: [],
      confirmingUninstall: null,
      notice: null,
      error: '',
    }),
    subscribe: () => () => {},
    load: async () => {},
    refresh: async () => {},
    toggle: async () => {},
    update: async () => {},
    requestUninstall: () => {},
    cancelUninstall: () => {},
    confirmUninstallNow: async () => {},
    dismissNotice: () => {},
    dispose: () => {},
  }

  const snapshot = {
    value: { enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false },
    settingsReady: true,
    profile: 'web',
    version: '1.22.2',
  }

  const renderer = createTestRenderer()
  const element = createElement(MarketSection, {
    useScope: (select: (s: typeof snapshot) => unknown) => select(snapshot),
    loadCatalog: async () => ({ catalog, stale: false, error: '' }),
    peekCatalog: () => ({ catalog, stale: false, error: '' }),
    listSkills: async () => ({ skills: [], complete: true, error: '' }),
    skillsSession: { getSnapshot: () => 'ready' as const, subscribe: () => () => {} },
    canOpenFolder: async () => false,
    openFolder: async () => {},
    install: async () => ({ ok: true as const }),
    installIntoNewWorkspace: async () => ({ ok: true as const }),
    chooseWorkspace: async () => ({ ok: false as const, reason: 'cancelled' as const }),
    workspaceReadiness: { getSnapshot: () => 'present' as const, subscribe: () => () => {} },
    listInstalled: async () => ({ packages: installedList, profile: 'web', error: '' }),
    setInstalledEnabled: async () => ({ packages: installedList, profile: 'web', error: '' }),
    uninstallInstalled: async () => ({ packages: installedList, profile: 'web', error: '' }),
    officialBundles,
    close: () => {},
    t: translate,
  })

  let tree = renderer.render(element)
  renderer.flushEffects()
  await new Promise(resolve => setImmediate(resolve))
  tree = renderer.render(element)

  // 1. Catalog card share button opens single-plugin share modal with aria-label
  const catalogShareBtns = findAll(tree, node =>
    node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_cardShareBtn'))
  assert.equal(catalogShareBtns.length, 1)
  assert.equal(catalogShareBtns[0]!.props['aria-label'], 'Share Demo Plugin')
  catalogShareBtns[0]!.props.onClick()
  tree = renderer.render(element)
  const singleTitles = findAll(tree, node => node.type === 'h3' && textOf(node) === en['share.single.title'])
  assert.equal(singleTitles.length, 1)
  assert.equal(
    findAll(tree, node => node.props.className === 'dsh_market_shareSingleSummaryTitle' && textOf(node) === 'Demo Plugin').length,
    1,
  )

  findAll(tree, node => node.type === 'button' && node.props['aria-label'] === en['direct.close'])[0]!.props.onClick()
  tree = renderer.render(element)

  // 2. Installed tab cards each render labeled share button and preserve featured badge/reason
  findAll(tree, node => node.type === 'button' && textOf(node).startsWith(en['installed.chip']))[0]!.props.onClick()
  tree = renderer.render(element)
  const installedShareBtns = findAll(tree, node =>
    node.type === 'button'
    && String(node.props.className ?? '').includes('dsh_market_cardShareBtn')
    && textOf(node) === en['share.cardButton'])
  assert.equal(installedShareBtns.length, 2)
  assert.equal(installedShareBtns[0]!.props['aria-label'], 'Share DSH Market Pro')
  assert.equal(installedShareBtns[1]!.props['aria-label'], 'Share Demo Plugin')
  installedShareBtns[1]!.props.onClick()
  tree = renderer.render(element)
  assert.equal(
    findAll(tree, node => node.props.className === 'dsh_market_shareSingleSummaryId' && textOf(node) === 'dsh-plugin-demo').length,
    1,
  )
  assert.ok(
    findAll(tree, node => node.props.className === 'dsh_market_shareSingleBadges')
      .some(node => textOf(node).includes('Featured')),
    'Installed featured plugin share dialog must keep Featured badge',
  )
  findAll(tree, node => node.type === 'button' && node.props['aria-label'] === en['direct.close'])[0]!.props.onClick()
  tree = renderer.render(element)

  // 3. Official experimental tab card renders share button with aria-label even when no install/uninstall actions exist
  findAll(tree, node => node.type === 'button' && textOf(node).startsWith(en['official.chip']))[0]!.props.onClick()
  tree = renderer.render(element)
  const officialShareBtns = findAll(tree, node =>
    node.type === 'button' && String(node.props.className ?? '').includes('dsh_market_cardShareBtn'))
  assert.equal(officialShareBtns.length, 1)
  assert.equal(officialShareBtns[0]!.props['aria-label'], 'Share Auto Review')
  officialShareBtns[0]!.props.onClick()
  tree = renderer.render(element)
  assert.equal(
    findAll(tree, node => node.props.className === 'dsh_market_shareSingleSummaryTitle' && textOf(node) === 'Auto Review').length,
    1,
  )
})

test('resolveSingleSharePluginForPackage merges featured editorial reasons and SharePluginsPanel auto-switches to single mode when 1 plugin is selected', async () => {
  const featuredEntryItem = catalogPlugin({
    fullName: 'owner/demo',
    packageName: 'dsh-plugin-demo',
    titleZh: '示例插件',
    titleEn: 'Demo Plugin',
    stars: 520,
    installInfo: {
      mode: 'command',
      targets: [{ install: 'dsh-plugin-demo', profile: '', note: '' }],
      tasks: ['Inspect logs quickly'],
      requirements: [],
      note: '',
      manual: '',
    },
  })
  const catalogWithFeatured: MarketCatalog = {
    items: [featuredEntryItem],
    categories: [],
    featured: {
      titleZh: '精选',
      titleEn: 'Featured',
      updatedAt: '2026-12-06',
      count: 1,
      entries: [{ item: featuredEntryItem, reason: '编辑推荐：超实用的日志查看助手' }],
    },
    fetchedAt: '2026-12-06T00:00:00Z',
    refreshedAt: '2026-12-06T00:00:00Z',
    scanned: 1,
  }
  const installed = [
    installedPkg({ packageName: 'dsh-plugin-demo', version: '1.2.0' }),
    installedPkg({ packageName: 'dsh-plugin-second', version: '2.0.0' }),
  ]

  const resolved = resolveSingleSharePluginForPackage('dsh-plugin-demo', installed, catalogWithFeatured, false)
  assert.ok(resolved)
  assert.equal(resolved.editorialReason, '超实用的日志查看助手')
  assert.deepEqual(resolved.badges, ['精选', '已安装'])
  assert.equal(resolved.stars, 520)

  const { SharePluginsPanel } = await loadClientBundle(`
    export { SharePluginsPanel } from './src/client/SharePluginsPanel.tsx'
  `)
  const translate = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
    let out = en[key]
    if (params) {
      for (const [k, v] of Object.entries(params)) out = out.replace(`{${k}}`, v)
    }
    return out
  }
  const telemetryEvents: ShareCardTelemetryPayload[] = []
  const renderer = createTestRenderer()
  const panelEl = (open: boolean) => createElement(SharePluginsPanel, {
    open,
    packages: [installed[0]!],
    catalog: catalogWithFeatured,
    catalogLoading: false,
    english: true,
    t: translate,
    onTelemetry: (event: ShareCardTelemetryPayload) => telemetryEvents.push(event),
    onClose: () => {},
  })

  let tree = renderer.render(panelEl(true))
  renderer.flushEffects()
  tree = renderer.render(panelEl(true))
  assert.equal(
    findAll(tree, node => node.props.className === 'dsh_market_shareHint' && textOf(node) === en['share.singleAutoSwitchNotice']).length,
    1,
  )
  assert.deepEqual(telemetryEvents[0], {
    action: 'open',
    theme: 'whale-chibi',
    mode: 'single',
  })

  renderer.render(panelEl(false))
  renderer.flushEffects()
  assert.deepEqual(telemetryEvents[1], {
    action: 'cancel',
    theme: 'whale-chibi',
    mode: 'single',
  })
})
