import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import type { MarketInstalledPackage, PluginReleaseNotesReader } from '../src/contract.ts'
import {
  extractReleaseNotes,
  extractReleaseNotesPreview,
  formatReleaseNotesPlainText,
  tokenizeInline,
} from '../src/releaseNotesFormat.ts'
import { en, zh } from '../src/client/locales.ts'
import { cssText } from '../src/client/styles.ts'
import type { MarketLocale } from '../src/client/copy.ts'
import { createTestRenderer, findAll, loadClientBundle, textOf, withHookDispatcher } from './support/react-test-harness.ts'

function createLocale(lang: 'zh' | 'en'): MarketLocale {
  const dict = lang === 'en' ? en : zh
  return (key, params) => {
    let text = dict[key]
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replaceAll(`{${k}}`, v)
      }
    }
    return text
  }
}

const DSH_CONTEXT_RELEASE = `## Install / Update

Install or update the \`dsh-context\` plugin on [DeepSeek Harness](https://www.deepseek.com/harness/) with the released [NPM package](https://www.npmjs.com/package/dsh-context):

在 [DeepSeek Harness](https://www.deepseek.com/harness/) 中通过已发布的 [NPM 包](https://www.npmjs.com/package/dsh-context) 安装或更新 \`dsh-context\` 插件：

| Install | Update |
| --- | --- |
| Open **Plugins** → Click **Add plugin** → Type \`dsh-context\` → Click **Install**.<br><img src="https://cdn.jsdelivr.net/gh/bowenliang123/dsh-context@main/docs/add-plugin-wizard.png" alt="Add plugin wizard" width="100%"> | Open **Plugins** → Open the \`dsh-context\` detail page → Click **Update**.<br><img src="https://cdn.jsdelivr.net/gh/bowenliang123/dsh-context@main/docs/update-plugin-wizard.png" alt="Update button on the plugin detail page" width="100%"> |

## What's New

- **Token Stats donut ring closes the unattributed segment** — the unattributed arc and its legend dot now use a defined theme color, so the ring no longer shows a gap in the app or web.

### Fixes

- **Paint the unattributed token ring segment with a defined theme color** ([96587cec](https://github.com/bowenliang123/dsh-context/commit/96587cecbe89cecd9e4cbe08fd8cb07f775467a4))
  - The unattributed segment and unknown-key/Ungrouped fallbacks referenced \`var(--color-gray-400)\`, which is absent from the Tailwind \`@theme static\` tokens, leaving the arc unstroked and the legend dot transparent.

## Commits

- fix(overview): paint unattributed token ring segment with defined theme color ([96587cec](https://github.com/bowenliang123/dsh-context/commit/96587cecbe89cecd9e4cbe08fd8cb07f775467a4))
- chore(release): 0.101.2 ([f784e60e](https://github.com/bowenliang123/dsh-context/commit/f784e60ecfc0676f5843f1aa9b3c0a9d3a25366e))

[v0.101.1...v0.101.2](https://github.com/bowenliang123/dsh-context/compare/v0.101.1...v0.101.2) · 2 commits

## Contributors

- @bowenliang123`

const DSH_PET_RELEASE = `# dsh-pet v0.4.14

## 📦 安装 / 更新

\`\`\`bash
dsh plugin --profile web add dsh-pet@0.4.14
\`\`\`

> 显式指定版本安装，避免本地缓存命中旧版。

## ✨ 新功能

- **独立模式配置**：独立模式可以把配置存到程序目录，不再只能写用户目录。
- **笔记**：新增笔记面板，标题与代码块按层级排版。

## 🐛 修复

- **版本依赖兼容**：\`peerDependencies\` 去掉版本上界。（#474）

**Full Changelog**: https://github.com/PC2005-cloud/dsh-pet/compare/v0.4.13...v0.4.14`

const BETTER_SIDEBAR_RELEASE = `## 🚀 安装 / Installation

\`\`\`sh
dsh plugin --profile web add dsh-better-sidebar@0.37.0
\`\`\`

| 你的 DSH 版本 / Your DSH | 对应插件版本 / Plugin Version |
| --- | --- |
| **0.4.0-rc.1+** | **\`v0.37.0\`** |

> [!IMPORTANT]
> 插件版本必须与宿主线匹配。

---

## 🇨🇳 中文｜本版更新

### ⚡ DSH 0.4（0.4.0-rc.1）适配

- 关联服务键名迁移为 0.4 的 \`:\` 形态。

### 🩹 其他修复

- 后台任务不再把已展开的侧边栏切走。

---

## 🇺🇸 English | What's New

### ⚡ DSH 0.4 (0.4.0-rc.1) Support

- Migrated service keys to the 0.4 colon form.

### 🩹 Other Fixes

- Background tasks no longer switch away from an expanded sidebar.

---

## 🤝 贡献者与致谢 / Contributors & thanks

| 贡献者 / Contributor | PR |
| --- | --- |
| @alice | #1 |`

const DS_BOT_RELEASE = `<!-- downloads -->
## Download / 下载

| System / 系统 | Download / 下载 | Size / 大小 |
|---|---|---|
| **Windows 10/11**<br>Double-click to install | [DS-Bot-0.4.15-win-x64.exe](https://github.com/Fei-Craft/DS-Bot/releases/download/v0.4.15/DS-Bot-0.4.15-win-x64.exe) | 382 MB |

### 🐛 Fixed
- **Sidebar remount offset guard**: guarded \`chatRoom\` left-offset ownership ([#4186](https://github.com/Fei-Craft/DS-Bot/pull/4186))

### 🙏 Contributors
Thanks to @alice.

**Full Changelog**: https://github.com/Fei-Craft/DS-Bot/compare/v0.4.14...v0.4.15`

test('extractReleaseNotes skips install tables, commits, and contributors for dsh-context', () => {
  const full = extractReleaseNotes(DSH_CONTEXT_RELEASE, { locale: 'zh', packageName: 'dsh-context', version: '0.101.2' })
  assert.deepEqual(full.sections.map(section => section.heading), ["What's New", 'Fixes'])

  const plain = formatReleaseNotesPlainText(full)
  assert.doesNotMatch(plain, /Install \/ Update|Open Plugins|Add plugin wizard|Contributors|bowenliang123|chore\(release\)/)
  assert.doesNotMatch(plain, /\n{3,}/)
  assert.match(plain, /Token Stats donut ring closes the unattributed segment/)
  assert.match(plain, /Paint the unattributed token ring segment with a defined theme color \(96587cec\)/)
  assert.match(plain, /var\(--color-gray-400\)/)

  const preview = extractReleaseNotesPreview(DSH_CONTEXT_RELEASE, { locale: 'zh', packageName: 'dsh-context', version: '0.101.2' })
  assert.deepEqual(preview.sections.map(section => section.heading), ["What's New", 'Fixes'])
})

test('extractReleaseNotes removes redundant version headers, install blocks, download tables, and HTML comments', () => {
  const pet = extractReleaseNotes(DSH_PET_RELEASE, { locale: 'zh', packageName: 'dsh-pet', version: '0.4.14' })
  assert.deepEqual(pet.sections.map(section => section.heading), ['✨ 新功能', '🐛 修复'])
  const petPlain = formatReleaseNotesPlainText(pet)
  assert.doesNotMatch(petPlain, /dsh-pet@0\.4\.14|安装 \/ 更新|Full Changelog/)
  assert.match(petPlain, /独立模式配置/)
  assert.match(petPlain, /peerDependencies/)

  const bot = extractReleaseNotes(DS_BOT_RELEASE, { locale: 'en', packageName: 'ds-bot', version: '0.4.15' })
  assert.deepEqual(bot.sections.map(section => section.heading), ['🐛 Fixed'])
  const botPlain = formatReleaseNotesPlainText(bot)
  assert.doesNotMatch(botPlain, /downloads|DS-Bot-0\.4\.15-win-x64|Thanks to @alice|Full Changelog/)
  assert.match(botPlain, /Sidebar remount offset guard.*#4186/)
})

test('extractReleaseNotes preserves technical angle brackets and underscore identifiers', () => {
  const raw = `Support DSH 0.4.0-rc.1 host runtime (engines.dsh <0.5.0), Cordis 4.3 remote:<namespace> lookup, host-independent AI tools (dsh_market_pro / dsh_mcp_pro / layout_canvas_storyboard), and \`modsearch config set parallel.apiKey <key>\`.

## Changes

- fix(compat): support DSH 0.4.0-rc.1 host runtime and Cordis 4.3 remotes

**Full Changelog**: https://github.com/bruc3van/dsh-market-pro/compare/v1.32.2...v1.32.3`

  const extracted = extractReleaseNotes(raw, { locale: 'zh', packageName: 'dsh-market-pro', version: '1.32.3' })
  const plain = formatReleaseNotesPlainText(extracted)
  assert.match(plain, /engines\.dsh <0\.5\.0/)
  assert.match(plain, /remote:<namespace>/)
  assert.match(plain, /dsh_market_pro/)
  assert.match(plain, /layout_canvas_storyboard/)
  assert.match(plain, /parallel\.apiKey <key>/)
  assert.doesNotMatch(plain, /Full Changelog/)
})

test('extractReleaseNotes selects matching language branches across explicit, bold, implicit, and per-bullet bilingual formats', () => {
  const sidebarZh = formatReleaseNotesPlainText(
    extractReleaseNotes(BETTER_SIDEBAR_RELEASE, { locale: 'zh', packageName: 'dsh-better-sidebar', version: '0.37.0' }),
  )
  assert.match(sidebarZh, /关联服务键名迁移/)
  assert.doesNotMatch(sidebarZh, /Migrated service keys|安装 \/ Installation|贡献者/)

  const sidebarEn = formatReleaseNotesPlainText(
    extractReleaseNotes(BETTER_SIDEBAR_RELEASE, { locale: 'en', packageName: 'dsh-better-sidebar', version: '0.37.0' }),
  )
  assert.match(sidebarEn, /Migrated service keys/)
  assert.doesNotMatch(sidebarEn, /关联服务键名迁移|安装 \/ Installation|贡献者/)

  const mobile = `**zh-Hans**\n\n- 反向 Tailcat 实验设置移到独立页面。\n\n**zh-Hant**\n\n- 反向 Tailcat 實驗設定移至獨立頁面。\n\n**en**\n\n- Experimental Reverse Tailcat settings now have a dedicated page.`
  const mobileZh = extractReleaseNotes(mobile, { locale: 'zh' })
  assert.equal(mobileZh.sections[0]?.heading, '')
  assert.match(formatReleaseNotesPlainText(mobileZh), /实验设置移到独立页面/)
  assert.doesNotMatch(formatReleaseNotesPlainText(mobileZh), /實驗設定|dedicated page/)

  const mobileEn = extractReleaseNotes(mobile, { locale: 'en' })
  assert.match(formatReleaseNotesPlainText(mobileEn), /dedicated page/)
  assert.doesNotMatch(formatReleaseNotesPlainText(mobileEn), /实验设置/)

  const mnemon = `## dsh-mnemon v1.0.8\n\n### English\n\n- **DSH compatibility.** Run on DSH 0.4.0-rc.1.\n\n### 简体中文\n\n- **兼容 DSH 0.4.0-rc.1**：可直接安装运行。`
  assert.match(formatReleaseNotesPlainText(extractReleaseNotes(mnemon, { locale: 'zh', packageName: 'dsh-mnemon', version: '1.0.8' })), /兼容 DSH/)
  assert.doesNotMatch(formatReleaseNotesPlainText(extractReleaseNotes(mnemon, { locale: 'zh', packageName: 'dsh-mnemon', version: '1.0.8' })), /DSH compatibility/)
  assert.match(formatReleaseNotesPlainText(extractReleaseNotes(mnemon, { locale: 'en', packageName: 'dsh-mnemon', version: '1.0.8' })), /DSH compatibility/)

  const remote = `### 预览和协作\n\n- 在 AI 工作记录中查看运行状态。\n- 修复 Docker 服务停止后仍占用端口的问题。\n\n### Preview and team sessions\n\n- Open Progress and Preview in AI activity.\n- Fixed a Docker service issue leaving a port in use.`
  assert.match(formatReleaseNotesPlainText(extractReleaseNotes(remote, { locale: 'zh' })), /预览和协作/)
  assert.doesNotMatch(formatReleaseNotesPlainText(extractReleaseNotes(remote, { locale: 'zh' })), /Preview and team sessions/)
  assert.match(formatReleaseNotesPlainText(extractReleaseNotes(remote, { locale: 'en' })), /Preview and team sessions/)
  assert.doesNotMatch(formatReleaseNotesPlainText(extractReleaseNotes(remote, { locale: 'en' })), /预览和协作/)

  const im = `### Fixed / 修复\n\n- QQ 发送提问遇到临时故障时会自动重试。（#755）\n  QQ retries temporary delivery failures automatically. (#755)`
  assert.match(formatReleaseNotesPlainText(extractReleaseNotes(im, { locale: 'zh' })), /会自动重试/)
  assert.doesNotMatch(formatReleaseNotesPlainText(extractReleaseNotes(im, { locale: 'zh' })), /temporary delivery failures/)
  assert.match(formatReleaseNotesPlainText(extractReleaseNotes(im, { locale: 'en' })), /temporary delivery failures/)
  assert.doesNotMatch(formatReleaseNotesPlainText(extractReleaseNotes(im, { locale: 'en' })), /会自动重试/)
})

test('extractReleaseNotes handles install-only fallback, legacy blank-line body_text, code fences, and boundary truncation', () => {
  const installOnly = `## Installation\n\nRun \`npm install demo@1.0.0\` to update.`
  const fallback = extractReleaseNotes(installOnly, { locale: 'en' })
  assert.ok(fallback.sections.length > 0)
  assert.match(formatReleaseNotesPlainText(fallback), /npm install demo@1\.0\.0/)

  const legacyText = 'Summary line\n\n\n\n\nSecond paragraph\n\n\n\nThird line'
  const legacyPlain = formatReleaseNotesPlainText(extractReleaseNotes(legacyText, { locale: 'en' }))
  assert.doesNotMatch(legacyPlain, /\n{3,}/)
  assert.match(legacyPlain, /Summary line[\s\S]*Second paragraph[\s\S]*Third line/)

  const fenced = `## Changes\n\n\`\`\`sh\n# not a heading\n- not a bullet\necho ok\n\`\`\``
  const fencedDoc = extractReleaseNotes(fenced, { locale: 'en' })
  assert.equal(fencedDoc.sections.length, 1)
  assert.equal(fencedDoc.sections[0]?.blocks[0]?.kind, 'code')
  assert.match(fencedDoc.sections[0]?.blocks[0]?.text ?? '', /# not a heading\n- not a bullet/)

  const longBullets = [
    '## Changes',
    ...Array.from({ length: 12 }, (_, idx) => `- **Feature ${String(idx + 1)}** — improves release note extraction and rendering across every plugin in the ecosystem with clear boundaries.`),
  ].join('\n')
  const preview = extractReleaseNotesPreview(longBullets, { locale: 'en', maxChars: 220, maxItems: 5 })
  assert.equal(preview.truncated, true)
  const previewPlain = formatReleaseNotesPlainText(preview)
  assert.ok(previewPlain.length <= 300)
  assert.doesNotMatch(previewPlain, /\b[A-Za-z]{1,2}…$/)

  const tokens = tokenizeInline('**Bold** and `code_name` plain')
  assert.deepEqual(tokens, [
    { kind: 'strong', text: 'Bold' },
    { kind: 'text', text: ' and ' },
    { kind: 'code', text: 'code_name' },
    { kind: 'text', text: ' plain' },
  ])
})

interface FakeNode {
  tagName: string
  id: string
  className: string
  textContent: string
  attrs: Map<string, string>
  style: Record<string, string>
  children: FakeNode[]
  parentNode: FakeNode | null
  listeners: Map<string, Set<(event: any) => void>>
  isConnected: boolean
  rect: { left: number; top: number; right: number; bottom: number; width: number; height: number }
  readonly firstChild: FakeNode | null
  appendChild(child: FakeNode): FakeNode
  removeChild(child: FakeNode): FakeNode
  remove(): void
  setAttribute(name: string, value: string): void
  getAttribute(name: string): string | null
  removeAttribute(name: string): void
  addEventListener(type: string, listener: (event: any) => void): void
  removeEventListener(type: string, listener: (event: any) => void): void
  dispatch(type: string, event?: Record<string, unknown>): void
  contains(target: unknown): boolean
  getBoundingClientRect(): { left: number; top: number; right: number; bottom: number; width: number; height: number }
  matches(selector: string): boolean
}

function makeFakeElement(tagName: string): FakeNode {
  const node: FakeNode = {
    tagName: tagName.toUpperCase(),
    id: '',
    className: '',
    textContent: '',
    attrs: new Map(),
    style: {},
    children: [],
    parentNode: null,
    listeners: new Map(),
    isConnected: true,
    rect: { left: 400, top: 360, right: 520, bottom: 392, width: 120, height: 32 },
    get firstChild() {
      return node.children[0] ?? null
    },
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child)
      child.parentNode = node
      node.children.push(child)
      return child
    },
    removeChild(child) {
      const idx = node.children.indexOf(child)
      if (idx >= 0) node.children.splice(idx, 1)
      child.parentNode = null
      return child
    },
    remove() {
      if (node.parentNode) node.parentNode.removeChild(node)
    },
    setAttribute(name, value) {
      if (name === 'id') node.id = value
      node.attrs.set(name, value)
    },
    getAttribute(name) {
      if (name === 'id') return node.id || null
      return node.attrs.get(name) ?? null
    },
    removeAttribute(name) {
      node.attrs.delete(name)
    },
    addEventListener(type, listener) {
      const set = node.listeners.get(type) ?? new Set()
      set.add(listener)
      node.listeners.set(type, set)
    },
    removeEventListener(type, listener) {
      node.listeners.get(type)?.delete(listener)
    },
    dispatch(type, event = {}) {
      for (const listener of [...(node.listeners.get(type) ?? [])]) {
        listener(event)
      }
    },
    contains(target) {
      if (target === node) return true
      return node.children.some(child => child.contains(target))
    },
    getBoundingClientRect() {
      return node.rect
    },
    matches(selector) {
      return selector === ':focus-visible'
    },
  }
  return node
}

function collectFakeText(node: FakeNode): string {
  if (node.tagName === '#TEXT') return node.textContent
  if (node.children.length === 0) return node.textContent
  return node.children.map(collectFakeText).join(' ')
}

function findFakeElements(root: FakeNode, predicate: (node: FakeNode) => boolean): FakeNode[] {
  const hits: FakeNode[] = []
  const visit = (node: FakeNode) => {
    if (predicate(node)) hits.push(node)
    for (const child of node.children) visit(child)
  }
  visit(root)
  return hits
}

test('PluginReleaseNotes renders structured extracted sections inside details panel', async () => {
  const { PluginReleaseNotes } = await loadClientBundle(`
    export { PluginReleaseNotes } from './src/client/PluginReleaseNotes.tsx'
  `)
  const plugin: MarketInstalledPackage = {
    packageName: 'dsh-context',
    version: '0.101.1',
    description: '',
    repository: 'bowenliang123/dsh-context',
    self: false,
    inBox: false,
    unregistered: false,
    enabled: true,
    entries: [],
    error: '',
  }
  const read: PluginReleaseNotesReader = async () => ({
    status: 'ready',
    text: DSH_CONTEXT_RELEASE,
    url: 'https://github.com/bowenliang123/dsh-context/releases/tag/v0.101.2',
  })
  const t = createLocale('zh')
  const renderer = createTestRenderer()

  const initial = renderer.render(createElement(PluginReleaseNotes, { plugin, version: '0.101.2', read, t }))
  const details = findAll(initial, node => node.type === 'details')[0]
  assert.ok(details)
  details.props.onToggle({ currentTarget: { open: true } })
  await new Promise(resolve => setTimeout(resolve, 10))

  const loaded = renderer.render(createElement(PluginReleaseNotes, { plugin, version: '0.101.2', read, t }))
  const container = findAll(loaded, node => node.props.className === 'dsh_market_releaseNotes')[0]
  assert.ok(container)
  assert.equal(container.type, 'div')

  const headings = findAll(loaded, node => node.props.className === 'dsh_market_notesHeading').map(textOf)
  assert.deepEqual(headings, ["What's New", 'Fixes'])

  const codeNodes = findAll(loaded, node => node.props.className === 'dsh_market_notesInlineCode').map(textOf)
  assert.ok(codeNodes.includes('var(--color-gray-400)'))

  const bodyText = textOf(container)
  assert.doesNotMatch(bodyText, /Install \/ Update|Open Plugins/)

  const sourceLink = findAll(loaded, node => node.type === 'a')[0]
  assert.equal(sourceLink?.props.href, 'https://github.com/bowenliang123/dsh-context/releases/tag/v0.101.2')
})

test('PluginReleaseNotesTooltip preserves direct anchor, mounts interactive popover, supports hover bridge, Escape, and single-active coordination', { timeout: 10_000 }, async t => {
  const { PluginReleaseNotesTooltip } = await loadClientBundle(`
    export { PluginReleaseNotesTooltip } from './src/client/PluginReleaseNotes.tsx'
  `)

  const fakeBody = makeFakeElement('body')
  const windowListeners = new Map<string, Set<(event: any) => void>>()
  const prevDocument = (globalThis as any).document
  const prevWindow = (globalThis as any).window
  ;(globalThis as any).document = {
    body: fakeBody,
    createElement: (tag: string) => {
      const el = makeFakeElement(tag)
      if (tag === 'div') el.rect = { left: 0, top: 0, right: 360, bottom: 200, width: 360, height: 200 }
      return el
    },
    createTextNode: (value: string) => {
      const textNode = makeFakeElement('#TEXT')
      textNode.textContent = value
      return textNode
    },
  }
  ;(globalThis as any).window = {
    innerWidth: 1280,
    innerHeight: 800,
    addEventListener(type: string, listener: (event: any) => void) {
      const set = windowListeners.get(type) ?? new Set()
      set.add(listener)
      windowListeners.set(type, set)
    },
    removeEventListener(type: string, listener: (event: any) => void) {
      windowListeners.get(type)?.delete(listener)
    },
  }
  const dispatchWindow = (type: string, event: Record<string, unknown> = {}) => {
    for (const listener of [...(windowListeners.get(type) ?? [])]) listener(event)
  }
  t.after(() => {
    ;(globalThis as any).document = prevDocument
    ;(globalThis as any).window = prevWindow
  })

  const makeMountedInstance = (
    plugin: MarketInstalledPackage,
    version: string,
    read: PluginReleaseNotesReader,
  ) => {
    const slots: { value: any; deps?: readonly unknown[]; cleanup?: (() => void) | void }[] = []
    let mounted = true
    let lastAnchorEl: any = null
    const locale = createLocale('zh')

    const runRender = () => {
      if (!mounted) return null
      let cursor = 0
      const pending: (() => void)[] = []
      const nextSlot = (init: () => unknown) => {
        const index = cursor++
        if (index >= slots.length) slots.push({ value: init() })
        return slots[index]!
      }
      const tree = withHookDispatcher({
        useState(initial) {
          const slot = nextSlot(() => (typeof initial === 'function' ? (initial as () => unknown)() : initial))
          const setState = (next: any) => {
            const nextVal = typeof next === 'function' ? next(slot.value) : next
            if (Object.is(nextVal, slot.value)) return
            slot.value = nextVal
            queueMicrotask(runRender)
          }
          return [slot.value, setState]
        },
        useRef(initial) {
          return nextSlot(() => ({ current: initial })).value
        },
        useMemo(factory, deps) {
          const index = cursor++
          if (index >= slots.length) slots.push({ value: undefined })
          const existing = slots[index]
          if (existing && existing.deps && deps && existing.deps.length === deps.length && existing.deps.every((d, i) => Object.is(d, deps[i]))) {
            return existing.value
          }
          const value = factory()
          slots[index] = { value, deps }
          return value
        },
        useEffect(effect, deps) {
          const index = cursor++
          if (index >= slots.length) slots.push({ value: undefined })
          const existing = slots[index]
          const unchanged = existing !== undefined && existing.deps !== undefined && deps !== undefined
            && existing.deps.length === deps.length
            && existing.deps.every((d, i) => Object.is(d, deps[i]))
          if (unchanged) return
          pending.push(() => {
            if (typeof existing?.cleanup === 'function') existing.cleanup()
            const cleanup = effect()
            slots[index] = { value: effect, deps, cleanup }
          })
        },
        useId() {
          return nextSlot(() => `pop-${plugin.packageName}`).value
        },
      }, () => PluginReleaseNotesTooltip({
        plugin,
        version,
        read,
        t: locale,
        anchor: createElement('button', { type: 'button', className: 'dsh_market_button' }, `更新到 v${version}`),
      }))
      lastAnchorEl = tree
      for (const fn of pending) fn()
      return tree
    }

    const unmount = () => {
      mounted = false
      for (const slot of slots) {
        if (typeof slot.cleanup === 'function') slot.cleanup()
      }
    }

    runRender()
    return {
      getAnchor: () => lastAnchorEl,
      rerender: runRender,
      unmount,
    }
  }

  let readCount = 0
  let abortedCount = 0
  const pluginA: MarketInstalledPackage = {
    packageName: 'dsh-context',
    version: '0.101.1',
    description: '',
    repository: 'bowenliang123/dsh-context',
    self: false,
    inBox: false,
    unregistered: false,
    enabled: true,
    entries: [],
    error: '',
  }
  const pluginB: MarketInstalledPackage = {
    ...pluginA,
    packageName: 'dsh-pet',
    repository: 'PC2005-cloud/dsh-pet',
  }

  const instA = makeMountedInstance(pluginA, '0.101.2', async (_req, signal) => {
    readCount += 1
    signal.addEventListener('abort', () => { abortedCount += 1 })
    return {
      status: 'ready',
      text: DSH_CONTEXT_RELEASE,
      url: 'https://github.com/bowenliang123/dsh-context/releases/tag/v0.101.2',
    }
  })
  const instB = makeMountedInstance(pluginB, '0.4.14', async () => ({
    status: 'ready',
    text: DSH_PET_RELEASE,
    url: 'https://github.com/PC2005-cloud/dsh-pet/releases/tag/v0.4.14',
  }))
  t.after(() => {
    instA.unmount()
    instB.unmount()
  })

  // Direct child button is preserved (no wrapper element around anchor).
  assert.equal(instA.getAnchor().type, 'button')
  assert.equal(instA.getAnchor().props.className, 'dsh_market_button')

  const anchorDomA = makeFakeElement('button')
  // Touch pointer events do not open the hover popover.
  instA.getAnchor().props.onPointerEnter({ pointerType: 'touch', currentTarget: anchorDomA })
  await new Promise(resolve => setTimeout(resolve, 380))
  assert.equal(fakeBody.children.length, 0)
  assert.equal(readCount, 0)

  // Mouse hover opens popover after delay, extracts real notes, and shows version + GitHub link.
  instA.getAnchor().props.onPointerEnter({ pointerType: 'mouse', currentTarget: anchorDomA })
  await new Promise(resolve => setTimeout(resolve, 380))
  assert.equal(readCount, 1)
  assert.equal(fakeBody.children.length, 1)
  const popA = fakeBody.children[0]!
  assert.equal(popA.className, 'dsh_market_notesPopover')
  assert.equal(popA.getAttribute('data-side'), 'top')
  const popText = collectFakeText(popA)
  assert.match(popText, /v0\.101\.2/)
  assert.match(popText, /What's New/)
  assert.match(popText, /Token Stats donut ring/)
  assert.doesNotMatch(popText, /Install \/ Update|Open Plugins/)
  const links = findFakeElements(popA, el => el.tagName === 'A')
  assert.equal(links[0]?.getAttribute('href'), 'https://github.com/bowenliang123/dsh-context/releases/tag/v0.101.2')

  // Pointer moving from anchor to popover keeps it open during the grace period.
  instA.getAnchor().props.onPointerLeave({})
  popA.dispatch('pointerenter')
  await new Promise(resolve => setTimeout(resolve, 220))
  assert.equal(fakeBody.children.length, 1)

  // Scrolling inside the popover body does not dismiss it.
  const innerBody = findFakeElements(popA, el => el.className === 'dsh_market_notesPopoverBody')[0]!
  dispatchWindow('scroll', { target: innerBody })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(fakeBody.children.length, 1)

  // Opening a second card's popover dismisses the first (single-active coordination).
  const anchorDomB = makeFakeElement('button')
  anchorDomB.rect = { left: 900, top: 24, right: 1040, bottom: 56, width: 140, height: 32 }
  instB.getAnchor().props.onPointerEnter({ pointerType: 'mouse', currentTarget: anchorDomB })
  await new Promise(resolve => setTimeout(resolve, 380))
  assert.equal(fakeBody.children.length, 1)
  const popB = fakeBody.children[0]!
  assert.equal(popB.getAttribute('data-side'), 'bottom')
  assert.match(collectFakeText(popB), /v0\.4\.14/)
  assert.match(collectFakeText(popB), /独立模式配置/)

  // Pressing Escape immediately dismisses the open popover.
  dispatchWindow('keydown', { key: 'Escape' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(fakeBody.children.length, 0)
  assert.equal(abortedCount, 0)
})

test('extractReleaseNotes defends against deep nesting, unclosed brackets, inline code combinations, details blocks, and preview truncation gaps', () => {
  // Issue 2: 32KB pathological nested links & unclosed brackets finish linearly without stack overflow.
  const nestedStart = Date.now()
  const deepNested = '['.repeat(6_000) + 'payload' + '](u)'.repeat(6_000)
  const nestedDoc = extractReleaseNotes(deepNested, { locale: 'en' })
  assert.ok(nestedDoc.sections.length > 0)
  assert.ok(Date.now() - nestedStart < 500)

  const unclosedStart = Date.now()
  const unclosedDoc = extractReleaseNotes('['.repeat(32_000), { locale: 'en' })
  assert.ok(unclosedDoc.sections.length > 0)
  assert.ok(Date.now() - unclosedStart < 500)

  // Issue 3: code inside links, code inside bold, and multi-backtick code spans.
  const inlineCombo = [
    '## Changes',
    '- Updated [`usePluginReleaseNotes`](https://github.com/org/repo/pull/42) hook.',
    '- **Fix `remote:<namespace>` lookup** for DSH 0.4.',
    '- Supports ``foo `bar` baz`` literals cleanly.',
  ].join('\n')
  const comboDoc = extractReleaseNotes(inlineCombo, { locale: 'en' })
  const comboList = comboDoc.sections[0]?.blocks[0]
  assert.equal(comboList?.kind, 'list')
  assert.equal(comboList.items[0]?.text, 'Updated `usePluginReleaseNotes` hook.')
  assert.doesNotMatch(formatReleaseNotesPlainText(comboDoc), /https:\/\/github\.com|\*\*/)
  assert.deepEqual(tokenizeInline(comboList.items[1]!.text), [
    { kind: 'strong', text: 'Fix ' },
    { kind: 'code', text: 'remote:<namespace>', strong: true },
    { kind: 'strong', text: ' lookup' },
    { kind: 'text', text: ' for DSH 0.4.' },
  ])
  assert.deepEqual(tokenizeInline(comboList.items[2]!.text), [
    { kind: 'text', text: 'Supports ' },
    { kind: 'code', text: 'foo `bar` baz' },
    { kind: 'text', text: ' literals cleanly.' },
  ])

  // Issue 4: multi-line and single-line <details> keep subsequent content inside the original parent/locale branch.
  const withDetails = `## 🇨🇳 中文

<details>
<summary>Commits</summary>
- chore: release bump
</details>

<details><summary>Details</summary>单行补充信息</details>

- 真正重要的中文后续条目

## English

- Real English change`

  const detailsEn = formatReleaseNotesPlainText(extractReleaseNotes(withDetails, { locale: 'en' }))
  assert.match(detailsEn, /Real English change/)
  assert.doesNotMatch(detailsEn, /真正重要的中文后续条目|单行补充信息|release bump/)

  const detailsZh = formatReleaseNotesPlainText(extractReleaseNotes(withDetails, { locale: 'zh' }))
  assert.match(detailsZh, /真正重要的中文后续条目/)
  assert.doesNotMatch(detailsZh, /Real English change|release bump/)

  // Issue 5: truncated list item stops subsequent paragraphs and sections; exact-fit token gets ellipsis; code respects maxParagraphs.
  const multiSection = [
    '## First',
    '- First sentence ends cleanly here. Second sentence pushes past the budget limit so it truncates early.',
    '- Second item that must not be skipped over.',
    '',
    'Trailing paragraph in First that must not stitch after truncation.',
    '',
    '## Next Section',
    '- Unrelated later section item.',
  ].join('\n')
  const clippedPreview = extractReleaseNotesPreview(multiSection, { locale: 'en', maxChars: 60 })
  assert.equal(clippedPreview.truncated, true)
  const clippedText = formatReleaseNotesPlainText(clippedPreview)
  assert.doesNotMatch(clippedText, /Trailing paragraph|Next Section|Unrelated later/)
  assert.match(clippedText, /…$/)

  const exactTokenInput = `**${'a'.repeat(48)}** trailing text that overflows past limit`
  const exactTokenPreview = extractReleaseNotesPreview(exactTokenInput, { locale: 'en', maxChars: 48 })
  assert.equal(exactTokenPreview.truncated, true)
  assert.match(formatReleaseNotesPlainText(exactTokenPreview), /…$/)

  const multiCode = [
    '## Code',
    '```txt\nblock1\n```',
    '',
    '```txt\nblock2\n```',
  ].join('\n')
  const codePreview = extractReleaseNotesPreview(multiCode, { locale: 'en', maxParagraphs: 1 })
  assert.equal(codePreview.truncated, true)
  assert.equal(codePreview.sections[0]?.blocks.length, 1)
})

test('PluginReleaseNotesTooltip fixes singleton identity across rerenders, short-viewport clamping, hidden/invalid auto-close, a11y semantics, and strict URL guards', { timeout: 10_000 }, async t => {
  const { PluginReleaseNotes, PluginReleaseNotesTooltip } = await loadClientBundle(`
    export { PluginReleaseNotes, PluginReleaseNotesTooltip } from './src/client/PluginReleaseNotes.tsx'
  `)

  // Issue 7: CSS focus-visible ring for link, popover body, and details panel.
  assert.match(cssText, /\.dsh_market_notesSourceLink:focus-visible/)
  assert.match(cssText, /\.dsh_market_notesPopoverBody:focus-visible/)

  // Issue 8: PluginReleaseNotes rejects unsafe release URLs.
  const plugin: MarketInstalledPackage = {
    packageName: 'dsh-context',
    version: '0.101.1',
    description: '',
    repository: 'bowenliang123/dsh-context',
    self: false,
    inBox: false,
    unregistered: false,
    enabled: true,
    entries: [],
    error: '',
  }
  const tZh = createLocale('zh')
  const unsafeRenderer = createTestRenderer()
  const unsafeRead: PluginReleaseNotesReader = async () => ({
    status: 'ready',
    text: '- **Fix `remote:<namespace>`**',
    url: 'https://github.com/bad url/with space',
  })
  const initDetails = unsafeRenderer.render(createElement(PluginReleaseNotes, { plugin, version: '0.101.2', read: unsafeRead, t: tZh }))
  findAll(initDetails, node => node.type === 'details')[0]!.props.onToggle({ currentTarget: { open: true } })
  await new Promise(resolve => setTimeout(resolve, 10))
  const loadedDetails = unsafeRenderer.render(createElement(PluginReleaseNotes, { plugin, version: '0.101.2', read: unsafeRead, t: tZh }))
  assert.equal(findAll(loadedDetails, node => node.type === 'a').length, 0)
  assert.ok(findAll(loadedDetails, node => node.type === 'strong').some(node => textOf(node) === 'remote:<namespace>'))

  // Fake DOM for tooltip lifecycle tests (Issues 1, 6, 7, 8).
  const fakeBody = makeFakeElement('body')
  const windowListeners = new Map<string, Set<(event: any) => void>>()
  const prevDocument = (globalThis as any).document
  const prevWindow = (globalThis as any).window
  let viewportHeight = 800
  ;(globalThis as any).document = {
    body: fakeBody,
    createElement: (tag: string) => {
      const el = makeFakeElement(tag)
      if (tag === 'div') el.rect = { left: 0, top: 0, right: 360, bottom: 260, width: 360, height: 260 }
      return el
    },
    createTextNode: (value: string) => {
      const textNode = makeFakeElement('#TEXT')
      textNode.textContent = value
      return textNode
    },
  }
  ;(globalThis as any).window = {
    innerWidth: 1280,
    get innerHeight() { return viewportHeight },
    addEventListener(type: string, listener: (event: any) => void) {
      const set = windowListeners.get(type) ?? new Set()
      set.add(listener)
      windowListeners.set(type, set)
    },
    removeEventListener(type: string, listener: (event: any) => void) {
      windowListeners.get(type)?.delete(listener)
    },
  }
  t.after(() => {
    ;(globalThis as any).document = prevDocument
    ;(globalThis as any).window = prevWindow
  })

  let currentPlugin = plugin
  let currentVersion = '0.101.2'
  let loadCalls = 0
  let abortCalls = 0
  const slots: { value: any; deps?: readonly unknown[]; cleanup?: (() => void) | void }[] = []
  let mounted = true
  let lastAnchor: any = null

  const renderTooltip = () => {
    if (!mounted) return
    let cursor = 0
    const pending: (() => void)[] = []
    const nextSlot = (init: () => unknown) => {
      const index = cursor++
      if (index >= slots.length) slots.push({ value: init() })
      return slots[index]!
    }
    lastAnchor = withHookDispatcher({
      useState(initial) {
        const slot = nextSlot(() => (typeof initial === 'function' ? (initial as () => unknown)() : initial))
        const setState = (next: any) => {
          const nextVal = typeof next === 'function' ? next(slot.value) : next
          if (Object.is(nextVal, slot.value)) return
          slot.value = nextVal
          queueMicrotask(renderTooltip)
        }
        return [slot.value, setState]
      },
      useRef(initial) {
        return nextSlot(() => ({ current: initial })).value
      },
      useMemo(factory, deps) {
        const index = cursor++
        if (index >= slots.length) slots.push({ value: undefined })
        const existing = slots[index]
        if (existing?.deps && deps && existing.deps.length === deps.length && existing.deps.every((d, i) => Object.is(d, deps[i]))) {
          return existing.value
        }
        const value = factory()
        slots[index] = { value, deps }
        return value
      },
      useEffect(effect, deps) {
        const index = cursor++
        if (index >= slots.length) slots.push({ value: undefined })
        const existing = slots[index]
        const unchanged = existing !== undefined && existing.deps !== undefined && deps !== undefined
          && existing.deps.length === deps.length
          && existing.deps.every((d, i) => Object.is(d, deps[i]))
        if (unchanged) return
        pending.push(() => {
          if (typeof existing?.cleanup === 'function') existing.cleanup()
          const cleanup = effect()
          slots[index] = { value: effect, deps, cleanup }
        })
      },
      useId() {
        return nextSlot(() => 'pop-reg').value
      },
    }, () => PluginReleaseNotesTooltip({
      plugin: currentPlugin,
      version: currentVersion,
      read: async (_req, signal) => {
        loadCalls += 1
        signal.addEventListener('abort', () => { abortCalls += 1 })
        return {
          status: 'ready',
          text: DSH_CONTEXT_RELEASE,
          url: 'https://github.com/',
        }
      },
      t: tZh,
      anchor: createElement('button', { type: 'button', className: 'dsh_market_button' }, '更新到 v0.101.2'),
    }))
    for (const fn of pending) fn()
  }

  t.after(() => {
    mounted = false
    for (const slot of slots) {
      if (typeof slot.cleanup === 'function') slot.cleanup()
    }
  })

  renderTooltip()
  const anchorDom = makeFakeElement('button')

  // Open once, verify region semantics, no aria-describedby dump, body tabIndex=0, and unsafe root URL rejected.
  lastAnchor.props.onPointerEnter({ pointerType: 'mouse', currentTarget: anchorDom })
  await new Promise(resolve => setTimeout(resolve, 380))
  assert.equal(fakeBody.children.length, 1)
  assert.equal(loadCalls, 1)
  const pop = fakeBody.children[0]!
  assert.equal(pop.getAttribute('role'), 'region')
  assert.equal(pop.getAttribute('aria-label'), '更新日志 v0.101.2')
  assert.equal(lastAnchor.props['aria-describedby'], undefined)
  const bodyEl = findFakeElements(pop, el => el.className === 'dsh_market_notesPopoverBody')[0]!
  assert.equal(bodyEl.getAttribute('tabindex'), '0')
  assert.equal(findFakeElements(pop, el => el.tagName === 'A').length, 0)

  // Issue 1: moving pointer from popover back onto anchor button must NOT self-dismiss or cancel.
  lastAnchor.props.onPointerLeave({})
  pop.dispatch('pointerenter')
  pop.dispatch('pointerleave')
  lastAnchor.props.onPointerEnter({ pointerType: 'mouse', currentTarget: anchorDom })
  await new Promise(resolve => setTimeout(resolve, 380))
  assert.equal(fakeBody.children.length, 1)
  assert.equal(abortCalls, 0)

  // Issue 1: closing and reopening the same instance works cleanly without self-dismissing.
  lastAnchor.props.onClick({})
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(fakeBody.children.length, 0)
  lastAnchor.props.onPointerEnter({ pointerType: 'mouse', currentTarget: anchorDom })
  await new Promise(resolve => setTimeout(resolve, 380))
  assert.equal(fakeBody.children.length, 1)

  // Issue 6: short viewport dynamically caps popover and body maxHeight so it fits the available side.
  viewportHeight = 320
  anchorDom.rect = { left: 400, top: 150, right: 520, bottom: 182, width: 120, height: 32 }
  for (const listener of [...(windowListeners.get('resize') ?? [])]) listener({})
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(fakeBody.children.length, 1)
  const shortPop = fakeBody.children[0]!
  assert.ok(parseInt(shortPop.style.maxHeight || '999', 10) <= 130)

  // Issue 6: hidden 0x0 anchor closes popover immediately.
  viewportHeight = 800
  anchorDom.rect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }
  for (const listener of [...(windowListeners.get('resize') ?? [])]) listener({})
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(fakeBody.children.length, 0)

  // Issue 6: invalid version/error transition closes an open popover.
  anchorDom.rect = { left: 400, top: 360, right: 520, bottom: 392, width: 120, height: 32 }
  lastAnchor.props.onPointerEnter({ pointerType: 'mouse', currentTarget: anchorDom })
  await new Promise(resolve => setTimeout(resolve, 380))
  assert.equal(fakeBody.children.length, 1)
  currentPlugin = { ...plugin, error: 'broken' }
  renderTooltip()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(fakeBody.children.length, 0)
})
