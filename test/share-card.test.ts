import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { MarketCatalog, MarketInstalledPackage, MarketPlugin } from '../src/contract.ts'
import {
  buildCardGuidePrompt,
  buildPlainTextSharePrompt,
  buildShareCardTitle,
  buildShareMetadataPayload,
  collectShareablePlugins,
  compactTagline,
  createShareTelemetrySession,
  defaultShareSelection,
  filterShareablePlugins,
  formatShareFilename,
  SHARE_ITXT_KEYWORD,
  SHARE_RECOMMENDED_LIMIT,
  type ShareCardPlugin,
  type ShareCardTelemetryPayload,
} from '../src/client/shareCard.ts'
import { crc32, extractPngITextChunk, injectPngITextChunk } from '../src/client/shareCardPng.ts'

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

const makeCatalog = (items: MarketPlugin[]): MarketCatalog => ({
  items,
  categories: [],
  fetchedAt: '2026-12-05T00:00:00Z',
  refreshedAt: '2026-12-05T00:00:00Z',
  scanned: items.length,
})

test('collectShareablePlugins selects catalog-installable plugins and excludes self, inBox, manual, and unmatched', () => {
  const installed: MarketInstalledPackage[] = [
    installedPkg({ packageName: 'dsh-market-pro', self: true }),
    installedPkg({ packageName: 'dsh-plugin-feishu-bridge', titleZh: '飞书工作台' }),
    installedPkg({
      packageName: '@dsh-labs/db-explorer',
      repository: 'dsh-labs/dsh-suite',
      repositoryDirectory: 'packages/db-explorer',
    }),
    installedPkg({ packageName: 'dsh-manual-only' }),
    installedPkg({ packageName: 'dsh-inbox-seat', inBox: true }),
    installedPkg({ packageName: 'my-local-private-plugin' }),
    installedPkg({ packageName: 'broken-pkg', error: 'ENOENT' }),
  ]

  const catalog = makeCatalog([
    catalogPlugin({
      packageName: 'dsh-plugin-feishu-bridge',
      titleZh: '飞书工作台',
      titleEn: 'Feishu Workspace',
      description: '消息同步、云文档读写与群机器人协同。更多详情请查看仓库',
      descriptionEn: 'Sync Feishu messages and docs effortlessly.',
      categoryZh: '协同办公',
      categoryEn: 'Collaboration',
      installInfo: {
        mode: 'command',
        targets: [{ install: 'dsh-plugin-feishu-bridge@1.2.3', profile: '', note: '' }],
        tasks: [],
        requirements: [],
        note: '',
        manual: '',
      },
    }),
    catalogPlugin({
      fullName: 'dsh-labs/dsh-suite',
      owner: 'dsh-labs',
      name: 'db-explorer',
      titleZh: 'SQL 数据探索',
      titleEn: 'SQL Explorer',
      description: '本地与远程只读查询',
      categoryZh: '数据工具',
      categoryEn: 'Data',
      installInfo: {
        mode: 'command',
        targets: [
          { install: 'https://github.com/dsh-labs/dsh-suite#main&path:/packages/other', profile: '', note: '' },
          { install: 'https://github.com/dsh-labs/dsh-suite#main&path:/packages/db-explorer', profile: '', note: '' },
        ],
        tasks: [],
        requirements: [],
        note: '',
        manual: '',
      },
    }),
    catalogPlugin({
      packageName: 'dsh-manual-only',
      installStatus: 'manual',
      installInfo: {
        mode: 'manual',
        targets: [],
        tasks: [],
        requirements: [],
        note: 'manual only',
        manual: 'clone and build',
      },
    }),
  ])

  const zhResult = collectShareablePlugins(installed, catalog, false)
  assert.equal(zhResult.skippedCount, 4)
  assert.deepEqual(zhResult.shareable.map(item => [item.packageName, item.title, item.installTarget]), [
    ['dsh-plugin-feishu-bridge', '飞书工作台', 'dsh-plugin-feishu-bridge'],
    ['@dsh-labs/db-explorer', 'SQL 数据探索', 'https://github.com/dsh-labs/dsh-suite#main&path:/packages/db-explorer'],
  ])
  assert.equal(zhResult.shareable[0]?.category, '协同办公')
  assert.equal(zhResult.shareable[0]?.tagline, '消息同步、云文档读写与群机器人协同')

  const enResult = collectShareablePlugins(installed, catalog, true)
  assert.equal(enResult.shareable[0]?.title, 'Feishu Workspace')
  assert.equal(enResult.shareable[0]?.category, 'Collaboration')
})

test('collectShareablePlugins skips catalog rows without a target that matches the installed plugin', () => {
  const installed = [
    installedPkg({ packageName: 'dsh-plugin-repo', repository: 'owner/repo' }),
    installedPkg({ packageName: 'dsh-plugin-exact' }),
    installedPkg({ packageName: 'dsh-plugin-multi' }),
  ]
  const catalog = makeCatalog([
    catalogPlugin({
      fullName: 'owner/repo',
      installInfo: {
        ...catalogPlugin({}).installInfo!,
        targets: [{ install: 'https://gitee.com/other/plugin', profile: '', note: '' }],
      },
    }),
    catalogPlugin({ packageName: 'dsh-plugin-exact' }),
    catalogPlugin({
      packageName: 'dsh-plugin-multi',
      installInfo: {
        ...catalogPlugin({}).installInfo!,
        targets: [
          { install: 'dsh-plugin-other', profile: '', note: '' },
          { install: 'dsh-plugin-companion', profile: '', note: '' },
        ],
      },
    }),
  ])

  assert.deepEqual(collectShareablePlugins(installed, catalog, true), {
    shareable: [],
    skippedCount: 3,
  })
})

test('shareCard formatting helpers keep prompts jargon-free, clean, and count-accurate', () => {
  assert.equal(buildShareCardTitle(' @Bruce ', false), '@Bruce 的 DSH 插件装备')
  assert.equal(buildShareCardTitle('', false), '我的 DSH 插件装备')
  assert.equal(buildShareCardTitle('@Bruce', true), "@Bruce's DSH plugin stack")
  assert.equal(buildShareCardTitle('', true), 'My DSH plugin stack')

  const zhPrompt = buildCardGuidePrompt(6, false)
  assert.match(zhPrompt, /dsh-market-pro 及上方 6 个插件/)
  assert.ok(!zhPrompt.includes('install_bundle'))

  const zeroPrompt = buildCardGuidePrompt(0, false)
  assert.match(zeroPrompt, /dsh-market-pro（/)

  const textPrompt = buildPlainTextSharePrompt([
    { packageName: 'a', title: 'A', tagline: '', category: '', installTarget: 'dsh-plugin-a' },
    { packageName: 'b', title: 'B', tagline: '', category: '', installTarget: 'https://github.com/u/r#main' },
  ], false)
  assert.match(textPrompt, /^01\. dsh-market-pro$/m)
  assert.match(textPrompt, /^02\. dsh-plugin-a$/m)
  assert.match(textPrompt, /^03\. https:\/\/github\.com\/u\/r#main$/m)

  assert.equal(compactTagline('**`hello`**, world! more text', true), 'hello, world')
  assert.equal(compactTagline('为 DeepSeek Harness 提供可组合记忆系统。', false), '可组合记忆系统')
  assert.equal(compactTagline('DeepSeek Harness 上下文可视化与管理插件。', false), '上下文可视化与管理插件')
  assert.equal(formatShareFilename('2026-12-05'), 'dsh-plugins-share-2026-12-05.png')

  const meta = JSON.parse(buildShareMetadataPayload([
    { packageName: 'a', title: 'A', tagline: '', category: '', installTarget: 'dsh-plugin-a' },
  ], { author: '@Bruce', note: '好用', dateText: '2026-12-05' })) as {
    v: number
    source: string
    author: string
    targets: string[]
  }
  assert.equal(meta.v, 1)
  assert.equal(meta.source, 'dsh-market-pro')
  assert.equal(meta.author, '@Bruce')
  assert.deepEqual(meta.targets, ['dsh-market-pro', 'dsh-plugin-a'])
})

test('PNG iTXt injector embeds and extracts UTF-8 metadata cleanly before IEND', () => {
  // Minimal valid PNG: signature + 1x1 IHDR + empty IDAT + IEND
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

  const payload = JSON.stringify({ source: 'dsh-market-pro', author: '小鲸鱼', targets: ['dsh-market-pro', 'dsh-plugin-a'] })
  const withMeta = injectPngITextChunk(minimalPng, SHARE_ITXT_KEYWORD, payload)
  assert.ok(withMeta.length > minimalPng.length)
  assert.equal(extractPngITextChunk(withMeta, SHARE_ITXT_KEYWORD), payload)
  assert.equal(extractPngITextChunk(withMeta, 'other-keyword'), null)

  // Non-PNG bytes remain untouched.
  const garbage = new Uint8Array([1, 2, 3, 4])
  assert.equal(injectPngITextChunk(garbage, SHARE_ITXT_KEYWORD, payload), garbage)
  assert.equal(extractPngITextChunk(garbage, SHARE_ITXT_KEYWORD), null)
})

test('createShareTelemetrySession tracks open, share outcomes, theme switches, and cancel without leaking text', () => {
  const events: ShareCardTelemetryPayload[] = []
  const session = createShareTelemetrySession(event => events.push(event))

  // 1. Open -> copy image successfully -> close (no cancel).
  session.open('postcard')
  session.open('light') // duplicate open while active is ignored
  session.recordShare('copy_image', 'postcard', true)
  session.close('postcard')
  session.close('postcard') // duplicate close is ignored

  // 2. Re-open -> switch theme -> close without sharing (emits cancel on final theme).
  session.open('postcard')
  session.close('dark')

  // 3. Failed share followed by close still emits cancel.
  session.open('light')
  session.recordShare('copy_image', 'light', false)
  session.close('light')

  // 4. Failed share recovered by download_png -> no cancel on close, and multiple shares stay clean.
  session.open('postcard')
  session.recordShare('copy_image', 'postcard', false)
  session.recordShare('download_png', 'dark', true)
  session.recordShare('copy_text', 'dark', true)
  session.close('dark')

  assert.deepEqual(events, [
    { action: 'open', theme: 'postcard' },
    { action: 'copy_image', theme: 'postcard', result: 'ok' },
    { action: 'open', theme: 'postcard' },
    { action: 'cancel', theme: 'dark' },
    { action: 'open', theme: 'light' },
    { action: 'copy_image', theme: 'light', result: 'failed' },
    { action: 'cancel', theme: 'light' },
    { action: 'open', theme: 'postcard' },
    { action: 'copy_image', theme: 'postcard', result: 'failed' },
    { action: 'download_png', theme: 'dark', result: 'ok' },
    { action: 'copy_text', theme: 'dark', result: 'ok' },
  ])
})

test('createShareTelemetrySession binds in-flight async exports to their originating round', () => {
  const events: ShareCardTelemetryPayload[] = []
  const session = createShareTelemetrySession(event => events.push(event))

  // Case A: start PNG export in round 1, close round 1 before it finishes, reopen round 2,
  // let round 1 export succeed, then close round 2 without sharing -> round 2 still emits cancel,
  // and round 1 does NOT emit premature cancel.
  session.open('postcard')
  const round1Attempt = session.beginShare('download_png', 'postcard')
  session.close('postcard')
  assert.equal(events.length, 1, 'close must wait for pending export before deciding cancel')

  session.open('light')
  round1Attempt.finish(true)
  round1Attempt.finish(false) // idempotent duplicate finish is ignored
  session.close('light')

  assert.deepEqual(events, [
    { action: 'open', theme: 'postcard' },
    { action: 'open', theme: 'light' },
    { action: 'download_png', theme: 'postcard', result: 'ok' },
    { action: 'cancel', theme: 'light' },
  ])

  // Case B: start PNG export in round 3, close round 3 while in flight, and export fails later ->
  // cancel is emitted for round 3 using round 3's close theme.
  events.length = 0
  session.open('postcard')
  const round3Attempt = session.beginShare('copy_image', 'postcard')
  session.close('dark')
  assert.deepEqual(events, [{ action: 'open', theme: 'postcard' }])

  round3Attempt.finish(false)
  assert.deepEqual(events, [
    { action: 'open', theme: 'postcard' },
    { action: 'copy_image', theme: 'postcard', result: 'failed' },
    { action: 'cancel', theme: 'dark' },
  ])
})

test('collectShareablePlugins prioritizes enabled plugins, defaultShareSelection caps large installs, and filterShareablePlugins filters cleanly', () => {
  const installed: MarketInstalledPackage[] = [
    installedPkg({ packageName: 'disabled-first', enabled: false }),
    installedPkg({ packageName: 'enabled-one', enabled: true }),
    installedPkg({ packageName: 'disabled-second', enabled: false }),
    installedPkg({ packageName: 'enabled-two', enabled: true }),
  ]
  const catalog = makeCatalog([
    catalogPlugin({
      packageName: 'disabled-first',
      titleZh: '已停用插件 A',
      categoryZh: '效率工具',
      installInfo: { mode: 'command', targets: [{ install: 'disabled-first', profile: '', note: '' }], tasks: [], requirements: [], note: '', manual: '' },
    }),
    catalogPlugin({
      packageName: 'enabled-one',
      titleZh: '活跃插件 1',
      categoryZh: '协同办公',
      installInfo: { mode: 'command', targets: [{ install: 'enabled-one', profile: '', note: '' }], tasks: [], requirements: [], note: '', manual: '' },
    }),
    catalogPlugin({
      packageName: 'disabled-second',
      titleZh: '已停用插件 B',
      categoryZh: '数据工具',
      installInfo: { mode: 'command', targets: [{ install: 'disabled-second', profile: '', note: '' }], tasks: [], requirements: [], note: '', manual: '' },
    }),
    catalogPlugin({
      packageName: 'enabled-two',
      titleZh: '活跃插件 2',
      categoryZh: '搜索能力',
      installInfo: { mode: 'command', targets: [{ install: 'enabled-two', profile: '', note: '' }], tasks: [], requirements: [], note: '', manual: '' },
    }),
  ])

  const { shareable } = collectShareablePlugins(installed, catalog, false)
  assert.deepEqual(shareable.map(item => [item.packageName, item.enabled]), [
    ['enabled-one', true],
    ['enabled-two', true],
    ['disabled-first', false],
    ['disabled-second', false],
  ])

  assert.deepEqual(defaultShareSelection(shareable), [
    'enabled-one',
    'enabled-two',
    'disabled-first',
    'disabled-second',
  ])

  const manyPlugins: ShareCardPlugin[] = Array.from({ length: 24 }, (_, idx) => ({
    packageName: `pkg-${idx + 1}`,
    title: `Plugin ${idx + 1}`,
    tagline: '',
    category: idx % 2 === 0 ? 'Coding' : 'Search',
    installTarget: `pkg-${idx + 1}`,
    enabled: idx < 18,
  }))
  const defaultLarge = defaultShareSelection(manyPlugins)
  assert.equal(defaultLarge.length, SHARE_RECOMMENDED_LIMIT)
  assert.equal(defaultLarge[0], 'pkg-1')
  assert.equal(defaultLarge[SHARE_RECOMMENDED_LIMIT - 1], `pkg-${SHARE_RECOMMENDED_LIMIT}`)

  const selectedSet = new Set(['enabled-two', 'disabled-first'])
  assert.deepEqual(
    filterShareablePlugins(shareable, '', true, selectedSet).map(item => item.packageName),
    ['enabled-two', 'disabled-first'],
  )
  assert.deepEqual(
    filterShareablePlugins(shareable, '协同', false, selectedSet).map(item => item.packageName),
    ['enabled-one'],
  )
  assert.deepEqual(
    filterShareablePlugins(shareable, 'disabled-first', true, selectedSet).map(item => item.packageName),
    ['disabled-first'],
  )
})
