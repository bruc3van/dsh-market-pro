import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { createNotificationCenter } from '../src/client/notifications.ts'
import { createSkillInstaller } from '../src/client/skillInstaller.ts'
import { zh, type SafeMarketLocaleKey } from '../src/client/locales.ts'
import { findFeaturedSkillById } from '../src/skillsFeatured.ts'
import { createTestRenderer, findAll, loadClientBundle, textOf } from './support/react-test-harness.ts'
import * as RealReact from 'react'

const t = (key: SafeMarketLocaleKey, params?: Record<string, string>) => {
  let out: string = zh[key]
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.replaceAll(`{${k}}`, v)
    }
  }
  return out
}

test('createNotificationCenter caps stack at 4, deduplicates, pauses timers, and cleans up mounted DOM', async () => {
  let fakeNow = 1_000
  const center = createNotificationCenter({ maxItems: 4, now: () => fakeNow })

  center.push({ tone: 'info', title: 'First', dedupeKey: 'k1', durationMs: 0 })
  center.push({ tone: 'success', title: 'Second', durationMs: 0 })
  center.push({ tone: 'warning', title: 'Third', durationMs: 0 })
  center.push({ tone: 'error', title: 'Fourth', durationMs: 0 })
  center.push({ tone: 'info', title: 'Fifth', durationMs: 0 })
  assert.equal(center.getSnapshot().length, 4)
  assert.deepEqual(
    center.getSnapshot().map(item => item.title),
    ['Fifth', 'Fourth', 'Third', 'Second'],
  )

  center.push({ tone: 'success', title: 'Second Updated', dedupeKey: 'k2', durationMs: 0 })
  center.push({ tone: 'success', title: 'Second Replaced', dedupeKey: 'k2', durationMs: 0 })
  assert.equal(center.getSnapshot().length, 4)
  assert.equal(center.getSnapshot()[0]?.title, 'Second Replaced')
  assert.equal(center.getSnapshot().filter(item => item.dedupeKey === 'k2').length, 1)

  center.clear()
  const timedId = center.push({ tone: 'success', title: 'Auto', durationMs: 60 })
  fakeNow += 25
  center.pause(timedId)
  await new Promise(resolve => setTimeout(resolve, 75))
  assert.equal(center.getSnapshot().length, 1, 'paused notification must not dismiss while hovered/focused')
  center.resume(timedId)
  await new Promise(resolve => setTimeout(resolve, 60))
  assert.equal(center.getSnapshot().length, 0)

  // Minimal DOM mock for mountDom verification (no innerHTML, clean cleanup)
  const makeNode = (tagName: string) => {
    const attrs = new Map<string, string>()
    const listeners = new Map<string, Array<(e?: any) => void>>()
    const children: any[] = []
    const node: any = {
      tagName: tagName.toUpperCase(),
      id: '',
      className: '',
      type: '',
      textContent: '',
      children,
      parentNode: null as any,
      setAttribute(name: string, value: string) { attrs.set(name, String(value)) },
      getAttribute(name: string) { return attrs.get(name) ?? null },
      appendChild(child: any) {
        if (child.parentNode) child.parentNode.removeChild(child)
        child.parentNode = node
        children.push(child)
        return child
      },
      insertBefore(child: any, ref: any) {
        if (child.parentNode) child.parentNode.removeChild(child)
        child.parentNode = node
        const idx = ref === null ? -1 : children.indexOf(ref)
        if (idx >= 0) children.splice(idx, 0, child)
        else children.push(child)
        return child
      },
      removeChild(child: any) {
        const idx = children.indexOf(child)
        if (idx >= 0) children.splice(idx, 1)
        child.parentNode = null
      },
      remove() {
        node.parentNode?.removeChild(node)
      },
      contains(target: any) {
        if (target === node) return true
        return children.some((c: any) => c.contains?.(target))
      },
      addEventListener(type: string, fn: (e?: any) => void) {
        const list = listeners.get(type) ?? []
        list.push(fn)
        listeners.set(type, list)
      },
      click() {
        for (const fn of listeners.get('click') ?? []) fn()
      },
    }
    return node
  }

  const prevDocument = (globalThis as any).document
  const body = makeNode('body')
  ;(globalThis as any).document = {
    body,
    createElement: (tag: string) => makeNode(tag),
    createElementNS: (_ns: string, tag: string) => makeNode(tag),
    getElementById: (id: string) => body.children.find((c: any) => c.id === id) ?? null,
  }
  try {
    let actionClicks = 0
    const dispose = center.mountDom({ ariaLabel: '操作通知', closeLabel: '关闭' })
    const stack = body.children[0]
    assert.equal(stack.id, 'dsh-market-pro-toast-stack')
    assert.equal(stack.className, 'dsh_market_toastStack')

    center.push({
      tone: 'success',
      title: '插件安装完成',
      detail: 'demo-plugin',
      action: { label: '查看结果', onClick: () => { actionClicks += 1 } },
      durationMs: 0,
    })
    assert.equal(stack.children.length, 1)
    const toast = stack.children[0]
    assert.equal(toast.getAttribute('data-tone'), 'success')
    const actionBtn = toast.children[1].children[2].children[0]
    assert.equal(actionBtn.textContent, '查看结果')
    actionBtn.click()
    assert.equal(actionClicks, 1)
    assert.equal(stack.children.length, 0)

    dispose()
    assert.equal(body.children.length, 0)
  } finally {
    ;(globalThis as any).document = prevDocument
  }
})

test('createSkillInstaller persists across modal unmounts and aborts only on explicit cancel()', async () => {
  const outcomes: string[] = []
  let resolveInstall: ((value: any) => void) | undefined
  let capturedSignal: AbortSignal | undefined
  const item = {
    id: 'demo/repo/skill-one',
    name: 'skill-one',
    source: 'demo/repo',
    path: 'skills/skill-one',
    category: 'development-workflow' as const,
    official: true,
    commit: 'abcdef1234567890abcdef1234567890abcdef12',
    installs: 100,
    descriptionZh: '示例技能',
    descriptionEn: 'Demo skill',
  }

  const installer = createSkillInstaller(
    async (_request, signal) => {
      capturedSignal = signal
      return await new Promise((resolve) => {
        resolveInstall = (value) => resolve(value)
        signal?.addEventListener('abort', () => {
          resolve({ ok: false, id: item.id, name: item.name, scope: 'user-dsh', targetPath: '', fileCount: 0, hasScripts: false, code: 'cancelled', error: 'cancelled' })
        })
      })
    },
    { onSettled: outcome => { outcomes.push(outcome.status) } },
  )

  const pending = installer.start(item, { scope: 'user-dsh' })
  assert.equal(installer.getSnapshot().phase, 'installing')
  assert.equal(capturedSignal?.aborted, false)

  // Concurrent start is ignored while installing
  await installer.start(item, { scope: 'user-agents' })
  assert.equal(installer.getSnapshot().scope, 'user-dsh')

  resolveInstall?.({ ok: true, id: item.id, name: item.name, scope: 'user-dsh', targetPath: '/tmp/skill-one', fileCount: 3, hasScripts: false })
  await pending
  assert.equal(installer.getSnapshot().phase, 'done')
  assert.equal(installer.getSnapshot().revision, 1)
  assert.deepEqual(outcomes, ['done'])

  installer.reset()
  assert.equal(installer.getSnapshot().phase, 'idle')

  const cancelPending = installer.start(item, { scope: 'user-dsh' })
  assert.equal(capturedSignal?.aborted, false)
  installer.cancel()
  assert.equal(capturedSignal?.aborted, true)
  await cancelPending
  assert.equal(installer.getSnapshot().phase, 'error')
  assert.equal(installer.getSnapshot().cancelled, true)
  assert.deepEqual(outcomes, ['done', 'cancelled'])
})

async function loadBundleWithModalStub(contents: string) {
  const modalStubPlugin = {
    name: 'modal-stub',
    setup(pluginBuild: any) {
      pluginBuild.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
        path: 'primitives-modal-stub',
        namespace: 'modal-stub',
      }))
      pluginBuild.onLoad({ filter: /.*/, namespace: 'modal-stub' }, () => ({
        contents: `
          import { createElement, Fragment } from 'react'
          const icon = () => null
          export const Button = ({ children, onClick, disabled, className, 'aria-label': ariaLabel }) =>
            createElement('button', { type: 'button', onClick, disabled, className, 'aria-label': ariaLabel }, children)
          export const Switch = () => null
          export const Menu = () => null
          export const Tooltip = ({ children }) => createElement(Fragment, null, children)
          export const StateDot = icon
          export const TextShimmer = ({ children }) => createElement(Fragment, null, children)
          export const IconChevronDownOutlineRegular = icon
          export const IconChevronRightOutlineMedium = icon
          export const IconCloseOutlineRegular = icon
          export const IconInfoOutlineRegular = icon
          export const Modal = ({ open, onClose, title, children }) =>
            open ? createElement('div', { 'data-modal-stub': 'true', 'data-title': title, 'data-onclose': onClose }, children) : null
        `,
        loader: 'js',
      }))
    },
  }
  const built = await build({
    stdin: {
      contents,
      resolveDir: fileURLToPath(new URL('..', import.meta.url)),
      loader: 'ts',
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    plugins: [modalStubPlugin],
  })
  const mod = { exports: {} as Record<string, any> }
  const { createRequire } = await import('node:module')
  const req = createRequire(import.meta.url)
  const stubHooks = {
    useState: (init: any) => [typeof init === 'function' ? init() : init, () => {}],
    useRef: (init: any) => ({ current: init }),
    useMemo: (fn: any) => fn(),
    useCallback: (fn: any) => fn,
    useEffect: () => {},
    useLayoutEffect: () => {},
    useId: () => ':r0:',
    useSyncExternalStore: (_sub: any, get: any) => get(),
  }
  const reactStub = {
    ...RealReact,
    useState: (init: any) => activeHooks.useState(init),
    useRef: (init: any) => activeHooks.useRef(init),
    useMemo: (fn: any, deps: any) => activeHooks.useMemo(fn, deps),
    useCallback: (fn: any, deps: any) => activeHooks.useCallback(fn, deps),
    useEffect: (fn: any, deps: any) => activeHooks.useEffect(fn, deps),
    useLayoutEffect: () => {},
    useId: () => ':r0:',
    useSyncExternalStore: (_sub: any, get: any) => get(),
  }
  let activeHooks: any = stubHooks
  const setHooks = (h: any) => { activeHooks = h }
  const run = new Function('require', 'module', 'exports', built.outputFiles[0]!.text)
  run((id: string) => (id === 'react' ? reactStub : req(id)), mod, mod.exports)
  return { ...mod.exports, setHooks }
}

test('running modals block Modal.onClose (backdrop/Escape) and surface busy guard hint', async () => {
  const { BatchUpdatePanel, BatchUninstallPanel, PluginUpdatePanel, PluginDowngradePanel, setHooks } = await loadBundleWithModalStub(`
    export { BatchUpdatePanel } from './src/client/BatchUpdatePanel.tsx'
    export { BatchUninstallPanel } from './src/client/BatchUninstallPanel.tsx'
    export { PluginUpdatePanel } from './src/client/PluginUpdatePanel.tsx'
    export { PluginDowngradePanel } from './src/client/PluginDowngradePanel.tsx'
  `)

  const renderWithGuardCheck = (renderEl: (onClose: () => void) => any) => {
    const slots: any[] = []
    let idx = 0
    const hooks = {
      useState: (init: any) => {
        const cur = idx++
        if (!(cur in slots)) slots[cur] = typeof init === 'function' ? init() : init
        return [slots[cur], (next: any) => {
          slots[cur] = typeof next === 'function' ? next(slots[cur]) : next
        }]
      },
      useRef: (init: any) => {
        const cur = idx++
        if (!(cur in slots)) slots[cur] = { current: init }
        return slots[cur]
      },
      useMemo: (fn: any) => fn(),
      useCallback: (fn: any) => fn,
      useEffect: () => {},
    }
    setHooks(hooks)

    let closedCount = 0
    const evaluateTree = () => {
      idx = 0
      const el = renderEl(() => { closedCount += 1 })
      const expand = (node: any): any[] => {
        if (!node || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') {
          return typeof node === 'string' || typeof node === 'number' ? [{ kind: 'text', value: String(node) }] : []
        }
        if (Array.isArray(node)) return node.flatMap(expand)
        if (typeof node.type === 'function') return expand(node.type(node.props ?? {}))
        return [{ kind: 'element', type: node.type, props: node.props ?? {}, children: expand(node.props?.children) }]
      }
      return expand(el)
    }

    const initialTree = evaluateTree()
    const modal = findAll(initialTree, n => n.props['data-modal-stub'] === 'true')[0]!
    assert.ok(modal, 'expected stubbed Modal node')
    assert.equal(findAll(initialTree, n => n.props.className === 'dsh_market_modalGuardHint').length, 0)

    // Simulate Escape / backdrop click via Modal.onClose
    modal.props['data-onclose']()
    assert.equal(closedCount, 0, 'Modal.onClose must NOT close parent modal while busy')

    const afterAttemptTree = evaluateTree()
    const guardHints = findAll(afterAttemptTree, n => n.props.className === 'dsh_market_modalGuardHint')
    assert.equal(guardHints.length, 1, 'guard hint must appear after blocked close attempt')
    assert.match(textOf(guardHints[0]!), new RegExp(zh['task.runInBackground']))
  }

  renderWithGuardCheck(onClose => RealReact.createElement(BatchUpdatePanel, {
    packages: [],
    open: true,
    state: {
      phase: 'idle', packageName: '', installed: '', choices: [], selected: '', message: '', warnings: [], omitted: 0, revision: 0,
      available: {}, availableDetails: {}, ignored: {},
      batch: { phase: 'running', currentIndex: 0, stopRequested: false, items: [{ packageName: 'demo-a', from: '1.0.0', to: '1.1.0', kind: 'registry', source: { registry: '' }, prerelease: false, self: false, status: 'running' }] },
    },
    updater: { requestStopBatch: () => {}, resetBatch: () => {} },
    t,
    onClose,
    onBackground: () => {},
  }))

  renderWithGuardCheck(onClose => RealReact.createElement(BatchUninstallPanel, {
    open: true,
    state: {
      phase: 'running', currentIndex: 0, stopRequested: false, revision: 0,
      items: [{ packageName: 'demo-b', version: '1.0.0', self: false, inBox: false, unregistered: false, status: 'running' }],
    },
    uninstaller: { requestStop: () => {}, reset: () => {} },
    packages: [],
    t,
    onClose,
    onBackground: () => {},
  }))

  renderWithGuardCheck(onClose => RealReact.createElement(PluginUpdatePanel, {
    open: true,
    state: {
      phase: 'updating', packageName: 'demo-u', installed: '1.0.0', choices: [], selected: '', message: '', warnings: [], omitted: 0, step: 'installing', revision: 0,
      available: {}, availableDetails: {}, ignored: {}, batch: { phase: 'idle', items: [], currentIndex: -1, stopRequested: false },
    },
    updater: { close: () => {}, select: () => {}, unignore: () => {}, ignoreVersion: () => {}, ignoreAllUpdates: () => {}, check: async () => {}, confirm: async () => {} },
    t,
    onClose,
    onBackground: () => {},
  }))

  renderWithGuardCheck(onClose => RealReact.createElement(PluginDowngradePanel, {
    open: true,
    state: {
      phase: 'downgrading', packageName: 'demo-d', installed: '2.0.0', registry: 'https://registry.npmjs.org', isSelf: false,
      choices: [], selected: '', totalVersions: 1, message: '', step: 'installing', revision: 0,
    },
    downgrader: { close: () => {}, select: () => {}, open: async () => {}, confirm: async () => {} },
    t,
    onClose,
    onBackground: () => {},
  }))
})

test('modal close guards block dismissal while busy and trigger background callback cleanly via react-test-harness', async () => {
  // Using real react-test-harness hooks + testing explicit background buttons across all panels
  const { BatchUpdatePanel, BatchUninstallPanel, DirectInstallPanel, ManualInstallPanel, PluginUpdatePanel, PluginDowngradePanel } = await loadClientBundle(`
    export { BatchUpdatePanel } from './src/client/BatchUpdatePanel.tsx'
    export { BatchUninstallPanel } from './src/client/BatchUninstallPanel.tsx'
    export { DirectInstallPanel } from './src/client/DirectInstallPanel.tsx'
    export { ManualInstallPanel } from './src/client/ManualInstallPanel.tsx'
    export { PluginUpdatePanel } from './src/client/PluginUpdatePanel.tsx'
    export { PluginDowngradePanel } from './src/client/PluginDowngradePanel.tsx'
  `)

  // 1. BatchUpdatePanel while running: header close button disabled, Run in background triggers onBackground without calling resetBatch/stop
  let batchClosed = 0
  let batchBackgrounded = 0
  let batchStopped = 0
  let batchReset = 0
  const batchTree = createTestRenderer().render(RealReact.createElement(BatchUpdatePanel, {
    packages: [],
    open: true,
    state: {
      phase: 'idle',
      packageName: '',
      installed: '',
      choices: [],
      selected: '',
      message: '',
      warnings: [],
      omitted: 0,
      revision: 0,
      available: {},
      availableDetails: {},
      ignored: {},
      batch: {
        phase: 'running',
        currentIndex: 0,
        stopRequested: false,
        items: [{ packageName: 'demo-a', from: '1.0.0', to: '1.1.0', kind: 'registry', source: { registry: '' }, prerelease: false, self: false, status: 'running' }],
      },
    },
    updater: {
      requestStopBatch: () => { batchStopped += 1 },
      resetBatch: () => { batchReset += 1 },
    },
    t,
    onClose: () => { batchClosed += 1 },
    onBackground: () => { batchBackgrounded += 1 },
  }))
  const closeBtn = findAll(batchTree, n => n.type === 'button' && n.props['aria-label'] === zh['direct.close'])[0]!
  assert.equal(closeBtn.props.disabled, true, 'BatchUpdatePanel header close must be disabled while running')
  const bgBtn = findAll(batchTree, n => n.type === 'button' && textOf(n).includes(zh['task.runInBackground']))[0]
  assert.ok(bgBtn, 'BatchUpdatePanel must render Run in background button while running')
  bgBtn.props.onClick()
  assert.equal(batchBackgrounded, 1)
  assert.equal(batchClosed, 0)
  assert.equal(batchStopped, 0)
  assert.equal(batchReset, 0)

  // 2. BatchUninstallPanel while running: header close button disabled, Run in background triggers onBackground without calling reset/requestStop
  let uninstallClosed = 0
  let uninstallBackgrounded = 0
  let uninstallStopped = 0
  let uninstallReset = 0
  const uninstallTree = createTestRenderer().render(RealReact.createElement(BatchUninstallPanel, {
    open: true,
    state: {
      phase: 'running',
      currentIndex: 0,
      stopRequested: false,
      revision: 0,
      items: [{ packageName: 'demo-b', version: '1.0.0', self: false, inBox: false, unregistered: false, status: 'running' }],
    },
    uninstaller: {
      requestStop: () => { uninstallStopped += 1 },
      reset: () => { uninstallReset += 1 },
    },
    packages: [],
    t,
    onClose: () => { uninstallClosed += 1 },
    onBackground: () => { uninstallBackgrounded += 1 },
  }))
  const uCloseBtn = findAll(uninstallTree, n => n.type === 'button' && n.props['aria-label'] === zh['direct.close'])[0]!
  assert.equal(uCloseBtn.props.disabled, true, 'BatchUninstallPanel header close must be disabled while running')
  const uBgBtn = findAll(uninstallTree, n => n.type === 'button' && textOf(n).includes(zh['task.runInBackground']))[0]
  assert.ok(uBgBtn, 'BatchUninstallPanel must render Run in background button while running')
  uBgBtn.props.onClick()
  assert.equal(uninstallBackgrounded, 1)
  assert.equal(uninstallClosed, 0)
  assert.equal(uninstallStopped, 0)
  assert.equal(uninstallReset, 0)

  // 3. DirectInstallPanel & ManualInstallPanel & PluginUpdatePanel & PluginDowngradePanel while busy: render Run in background
  let directBg = 0
  const directTree = createTestRenderer().render(RealReact.createElement(DirectInstallPanel, {
    open: true,
    item: null,
    installer: {
      subscribe: () => () => {},
      getSnapshot: () => ({
        phase: 'installing',
        origin: 'catalog',
        spec: 'demo-c@1.0.0',
        message: '',
        pendingBuilds: [],
        recovering: false,
        queue: [{ spec: 'demo-c@1.0.0', phase: 'installing', message: '' }],
      }),
      cancel: async () => {},
      reset: () => {},
    },
    t,
    onClose: () => {},
    onBackground: () => { directBg += 1 },
    onInstalled: () => {},
    onReview: async () => false,
    reviewBusy: false,
    reviewAvailable: true,
    reviewMessage: '',
  }))
  const dBgBtn = findAll(directTree, n => n.type === 'button' && textOf(n).includes(zh['task.runInBackground']))[0]
  assert.ok(dBgBtn, 'DirectInstallPanel must render Run in background button while installing')
  dBgBtn.props.onClick()
  assert.equal(directBg, 1)

  let manualBg = 0
  const manualTree = createTestRenderer().render(RealReact.createElement(ManualInstallPanel, {
    open: true,
    installer: {
      subscribe: () => () => {},
      getSnapshot: () => ({
        phase: 'installing',
        origin: 'manual',
        spec: 'demo-manual@1.0.0',
        manualTitle: 'Demo Manual',
        message: '',
        pendingBuilds: [],
        recovering: false,
        queue: [{ spec: 'demo-manual@1.0.0', phase: 'installing', message: '' }],
      }),
      listRegistries: async () => null,
      cancel: async () => {},
      reset: () => {},
    },
    t,
    onClose: () => {},
    onBackground: () => { manualBg += 1 },
    onInstalled: () => {},
    onReview: async () => false,
    reviewBusy: false,
    reviewAvailable: true,
    reviewMessage: '',
  }))
  const mBgBtn = findAll(manualTree, n => n.type === 'button' && textOf(n).includes(zh['task.runInBackground']))[0]
  assert.ok(mBgBtn, 'ManualInstallPanel must render Run in background button while installing')
  mBgBtn.props.onClick()
  assert.equal(manualBg, 1)

  let updateBg = 0
  const updateTree = createTestRenderer().render(RealReact.createElement(PluginUpdatePanel, {
    open: true,
    state: {
      phase: 'updating',
      packageName: 'demo-u',
      installed: '1.0.0',
      choices: [],
      selected: '',
      message: '',
      warnings: [],
      omitted: 0,
      step: 'installing',
      revision: 0,
      available: {},
      availableDetails: {},
      ignored: {},
      batch: { phase: 'idle', items: [], currentIndex: -1, stopRequested: false },
    },
    updater: { close: () => {}, select: () => {}, unignore: () => {}, ignoreVersion: () => {}, ignoreAllUpdates: () => {}, check: async () => {}, confirm: async () => {} },
    t,
    onClose: () => {},
    onBackground: () => { updateBg += 1 },
  }))
  const pBgBtn = findAll(updateTree, n => n.type === 'button' && textOf(n).includes(zh['task.runInBackground']))[0]
  assert.ok(pBgBtn, 'PluginUpdatePanel must render Run in background button while updating')
  pBgBtn.props.onClick()
  assert.equal(updateBg, 1)

  let downgradeBg = 0
  const downgradeTree = createTestRenderer().render(RealReact.createElement(PluginDowngradePanel, {
    open: true,
    state: {
      phase: 'downgrading',
      packageName: 'demo-d',
      installed: '2.0.0',
      registry: 'https://registry.npmjs.org',
      isSelf: false,
      choices: [],
      selected: '',
      totalVersions: 1,
      message: '',
      step: 'installing',
      revision: 0,
    },
    downgrader: { close: () => {}, select: () => {}, open: async () => {}, confirm: async () => {} },
    t,
    onClose: () => {},
    onBackground: () => { downgradeBg += 1 },
  }))
  const dgBgBtn = findAll(downgradeTree, n => n.type === 'button' && textOf(n).includes(zh['task.runInBackground']))[0]
  assert.ok(dgBgBtn, 'PluginDowngradePanel must render Run in background button while downgrading')
  dgBgBtn.props.onClick()
  assert.equal(downgradeBg, 1)
})

test('SkillsView keeps shared skillInstaller running when modal closes/backgrounds', async () => {
  const { SkillsView } = await loadClientBundle(`export { SkillsView } from './src/client/SkillsView.tsx'`)
  let signalFromHost: AbortSignal | undefined
  let resolveInstall: ((v: any) => void) | undefined
  const installer = createSkillInstaller(async (_req, signal) => {
    signalFromHost = signal
    return await new Promise(resolve => { resolveInstall = resolve })
  })
  const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
  const pending = installer.start(item, { scope: 'user-dsh' })
  let bgClicks = 0
  const tree = createTestRenderer().render(RealReact.createElement(SkillsView, {
    t,
    listSkills: async () => ({ skills: [], complete: true, error: '' }),
    skillsSession: { getSnapshot: () => 'ready', subscribe: () => () => {} },
    skillInstaller: installer,
    openSkillItem: item,
    onOpenSkillItemChange: () => {},
    onBackgroundSkillInstall: () => { bgClicks += 1 },
    canOpenFolder: async () => false,
    openFolder: async () => {},
  }))
  const skillBgBtn = findAll(tree, n => n.type === 'button' && textOf(n).includes(zh['task.runInBackground']))[0]
  assert.ok(skillBgBtn, 'FeaturedSkillModal must render Run in background while installing')
  skillBgBtn.props.onClick()
  assert.equal(bgClicks, 1)
  assert.equal(signalFromHost?.aborted, false, 'backgrounding skill install must not abort')
  resolveInstall?.({ ok: true, id: item.id, name: item.name, scope: 'user-dsh', targetPath: '/tmp/s', fileCount: 2, hasScripts: false })
  await pending
  assert.equal(installer.getSnapshot().phase, 'done')
})

test('SkillsView offers project installation only after resolving a local session', async () => {
  const { SkillsView } = await loadClientBundle(`export { SkillsView } from './src/client/SkillsView.tsx'`)
  const remote = Promise.withResolvers<{ host: string; cwd: string; skills: []; complete: true; error: '' }>()
  let session = 'remote'
  let sessionChanged: (() => void) | undefined
  const renderer = createTestRenderer()
  const element = RealReact.createElement(SkillsView, {
    t,
    listSkills: async () => session === 'remote' ? remote.promise : { cwd: '/local/project', skills: [], complete: true, error: '' },
    skillsSession: {
      getSnapshot: () => session,
      subscribe(listener: () => void) { sessionChanged = listener; return () => { sessionChanged = undefined } },
    },
    openSkillItem: findFeaturedSkillById('vercel-labs/skills/find-skills')!,
    canOpenFolder: async () => false,
    openFolder: async () => {},
  })
  const projectOptions = () => findAll(renderer.render(element), node => node.type === 'input' && node.props.value === 'project-dsh')

  assert.equal(projectOptions().length, 0)
  renderer.flushEffects()
  remote.resolve({ host: 'remote', cwd: '/remote/project', skills: [], complete: true, error: '' })
  await new Promise<void>(resolve => setImmediate(resolve))
  assert.equal(projectOptions().length, 0)
  session = 'local'
  sessionChanged?.()
  assert.equal(projectOptions().length, 0)
  await new Promise<void>(resolve => setImmediate(resolve))
  assert.equal(projectOptions().length, 1)
})

test('DirectInstallPanel shows result and build-script approval when reopened after backgrounding', async () => {
  const { DirectInstallPanel } = await loadClientBundle(`
    export { DirectInstallPanel } from './src/client/DirectInstallPanel.tsx'
  `)
  const pluginItem = {
    fullName: 'owner/demo-plugin',
    owner: 'owner',
    name: 'demo-plugin',
    packageName: 'dsh-demo-plugin',
    url: 'https://github.com/owner/demo-plugin',
    description: 'Demo',
    stars: 10,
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
      targets: [{ install: 'dsh-demo-plugin@1.0.0', profile: 'dsh', note: '' }],
      tasks: [],
      requirements: [],
      note: '',
      manual: '',
    },
  }

  let approveCalls = 0
  let snapshot: any = {
    phase: 'failed',
    origin: 'catalog',
    spec: 'dsh-demo-plugin@1.0.0',
    message: 'build scripts pending',
    pendingBuilds: ['esbuild'],
    recovering: false,
    queue: [{ spec: 'dsh-demo-plugin@1.0.0', phase: 'failed', message: '' }],
  }
  const installer = {
    subscribe: () => () => {},
    getSnapshot: () => snapshot,
    start: async () => {},
    approve: async () => { approveCalls += 1 },
    cancel: async () => {},
    retry: async () => {},
    recover: async () => {},
    reset: () => {},
  }

  // Reopening with the matching catalog item after backgrounding (submitted=false) must show build-script approval
  const approvalTree = createTestRenderer().render(RealReact.createElement(DirectInstallPanel, {
    open: true,
    item: pluginItem,
    installer,
    t,
    onClose: () => {},
    onBackground: () => {},
    onInstalled: () => {},
    onReview: async () => false,
    reviewBusy: false,
    reviewAvailable: true,
    reviewMessage: '',
  }))
  const allowBtn = findAll(approvalTree, n => n.type === 'button' && textOf(n).includes(zh['direct.allowContinue']))[0]
  assert.ok(allowBtn, 'reopened DirectInstallPanel must render build-script approval action')
  allowBtn.props.onClick()
  assert.equal(approveCalls, 1)

  // Reopening after background install finished must render Finish instead of pre-install form
  snapshot = {
    phase: 'done',
    origin: 'catalog',
    spec: 'dsh-demo-plugin@1.0.0',
    application: 'applied',
    message: '',
    pendingBuilds: [],
    recovering: false,
    queue: [{ spec: 'dsh-demo-plugin@1.0.0', phase: 'done', application: 'applied', message: '' }],
  }
  const doneTree = createTestRenderer().render(RealReact.createElement(DirectInstallPanel, {
    open: true,
    item: pluginItem,
    installer,
    t,
    onClose: () => {},
    onBackground: () => {},
    onInstalled: () => {},
    onReview: async () => false,
    reviewBusy: false,
    reviewAvailable: true,
    reviewMessage: '',
  }))
  const finishBtn = findAll(doneTree, n => n.type === 'button' && textOf(n).includes(zh['direct.finish']))[0]
  assert.ok(finishBtn, 'reopened DirectInstallPanel must render Finish button for completed background install')
})

test('notifications keep toast paused while focused after pointer leaves, and resume only after both leave', async () => {
  const makeNode = (tagName: string) => {
    const attrs = new Map<string, string>()
    const listeners = new Map<string, Array<(e?: any) => void>>()
    const children: any[] = []
    const node: any = {
      tagName: tagName.toUpperCase(),
      id: '',
      className: '',
      type: '',
      textContent: '',
      children,
      parentNode: null as any,
      setAttribute(name: string, value: string) { attrs.set(name, String(value)) },
      getAttribute(name: string) { return attrs.get(name) ?? null },
      appendChild(child: any) {
        if (child.parentNode) child.parentNode.removeChild(child)
        child.parentNode = node
        children.push(child)
        return child
      },
      insertBefore(child: any, ref: any) {
        if (child.parentNode) child.parentNode.removeChild(child)
        child.parentNode = node
        const idx = ref === null ? -1 : children.indexOf(ref)
        if (idx >= 0) children.splice(idx, 0, child)
        else children.push(child)
        return child
      },
      removeChild(child: any) {
        const idx = children.indexOf(child)
        if (idx >= 0) children.splice(idx, 1)
        child.parentNode = null
      },
      remove() { node.parentNode?.removeChild(node) },
      contains(target: any) {
        if (target === node) return true
        return children.some((c: any) => c.contains?.(target))
      },
      addEventListener(type: string, fn: (e?: any) => void) {
        const list = listeners.get(type) ?? []
        list.push(fn)
        listeners.set(type, list)
      },
      dispatch(type: string, event: any = {}) {
        for (const fn of listeners.get(type) ?? []) fn(event)
      },
    }
    return node
  }

  const prevDocument = (globalThis as any).document
  const body = makeNode('body')
  ;(globalThis as any).document = {
    body,
    createElement: (tag: string) => makeNode(tag),
    createElementNS: (_ns: string, tag: string) => makeNode(tag),
    getElementById: (id: string) => body.children.find((c: any) => c.id === id) ?? null,
  }
  try {
    const center = createNotificationCenter()
    const dispose = center.mountDom()
    center.push({ tone: 'info', title: 'Hover+Focus', durationMs: 50 })
    const toast = body.children[0].children[0]
    toast.dispatch('pointerenter')
    toast.dispatch('focusin')
    toast.dispatch('pointerleave')
    await new Promise(resolve => setTimeout(resolve, 75))
    assert.equal(center.getSnapshot().length, 1, 'toast must stay paused while still focused after pointerleave')
    toast.dispatch('focusout', { relatedTarget: null })
    await new Promise(resolve => setTimeout(resolve, 75))
    assert.equal(center.getSnapshot().length, 0, 'toast must dismiss after both pointer and focus leave')
    dispose()
  } finally {
    ;(globalThis as any).document = prevDocument
  }
})

test('notifications mountDom marks Windows desktop only and tolerates missing navigator', () => {
  const makeNode = (tagName: string) => {
    const attrs = new Map<string, string>()
    const children: any[] = []
    const node: any = {
      tagName: tagName.toUpperCase(),
      id: '',
      className: '',
      type: '',
      textContent: '',
      children,
      parentNode: null as any,
      setAttribute(name: string, value: string) { attrs.set(name, String(value)) },
      getAttribute(name: string) { return attrs.get(name) ?? null },
      appendChild(child: any) {
        if (child.parentNode) child.parentNode.removeChild(child)
        child.parentNode = node
        children.push(child)
        return child
      },
      insertBefore(child: any, ref: any) {
        if (child.parentNode) child.parentNode.removeChild(child)
        child.parentNode = node
        const idx = ref === null ? -1 : children.indexOf(ref)
        if (idx >= 0) children.splice(idx, 0, child)
        else children.push(child)
        return child
      },
      removeChild(child: any) {
        const idx = children.indexOf(child)
        if (idx >= 0) children.splice(idx, 1)
        child.parentNode = null
      },
      remove() { node.parentNode?.removeChild(node) },
      contains(target: any) {
        if (target === node) return true
        return children.some((c: any) => c.contains?.(target))
      },
      addEventListener() {},
    }
    return node
  }

  const prevDocument = (globalThis as any).document
  const prevNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const body = makeNode('body')
  ;(globalThis as any).document = {
    body,
    createElement: (tag: string) => makeNode(tag),
    createElementNS: (_ns: string, tag: string) => makeNode(tag),
    getElementById: (id: string) => body.children.find((c: any) => c.id === id) ?? null,
  }
  const setNavigator = (value: unknown) => {
    Object.defineProperty(globalThis, 'navigator', {
      value,
      configurable: true,
      writable: true,
      enumerable: true,
    })
  }
  try {
    const center = createNotificationCenter()

    // 1. Missing navigator must not throw
    setNavigator(undefined)
    let dispose = center.mountDom()
    assert.equal(body.children[0].getAttribute('data-platform'), null)
    dispose()

    // 2. Windows Web browser (desktop: false) must not shift toast stack
    setNavigator({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' })
    dispose = center.mountDom({ desktop: false })
    assert.equal(body.children[0].getAttribute('data-platform'), null)
    dispose()

    // 3. Windows desktop (desktop: true) marks data-platform="windows"
    dispose = center.mountDom({ desktop: true })
    assert.equal(body.children[0].getAttribute('data-platform'), 'windows')
    dispose()

    // 4. Windows Electron UA without explicit override still marks data-platform="windows"
    setNavigator({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Electron/33.0.0' })
    dispose = center.mountDom()
    assert.equal(body.children[0].getAttribute('data-platform'), 'windows')
    dispose()

    // 5. macOS desktop must not set data-platform="windows"
    setNavigator({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Electron/33.0.0' })
    dispose = center.mountDom({ desktop: true })
    assert.equal(body.children[0].getAttribute('data-platform'), null)
    dispose()
  } finally {
    ;(globalThis as any).document = prevDocument
    if (prevNavigatorDesc) Object.defineProperty(globalThis, 'navigator', prevNavigatorDesc)
    else delete (globalThis as any).navigator
  }
})

test('MarketSection routes background toast via focusTask with unified dedupeKey and ignores idle reopen', async () => {
  const { MarketSection } = await loadClientBundle(`
    export { MarketSection } from './src/client/MarketSection.tsx'
  `)
  const notifications = createNotificationCenter()
  const focusedTargets: string[] = []
  let taskFocusListener: ((target: any) => void) | undefined
  let directSnap: any = {
    phase: 'installing',
    origin: 'catalog',
    spec: 'demo-pkg@1.0.0',
    message: '',
    pendingBuilds: [],
    recovering: false,
    queue: [{ spec: 'demo-pkg@1.0.0', phase: 'installing', message: '' }],
  }
  const directListeners = new Set<() => void>()
  const directInstaller = {
    getSnapshot: () => directSnap,
    subscribe: (fn: () => void) => { directListeners.add(fn); return () => { directListeners.delete(fn) } },
    start: async () => {},
    approve: async () => {},
    cancel: async () => {},
    retry: async () => {},
    recover: async () => {},
    reset: () => {},
  }
  const idleDowngrade = {
    phase: 'idle', packageName: '', installed: '', registry: '', isSelf: false,
    choices: [], selected: '', totalVersions: 0, message: '', revision: 0,
  }
  let downgradeSnap: any = idleDowngrade
  const downgrader = {
    getSnapshot: () => downgradeSnap,
    subscribe: () => () => {},
    open: async () => {},
    select: () => {},
    confirm: async () => {},
    close: () => {},
  }
  const renderer = createTestRenderer()
  const element = RealReact.createElement(MarketSection, {
    useScope: (select: (snap: unknown) => unknown) => select({
      value: { enabled: true, aiAssistantEnabled: false, telemetryEnabled: false, featuredRandomEnabled: false, includePrereleaseUpdates: false },
      settingsReady: true,
      profile: 'web',
      version: '1.25.0',
      dshVersion: '0.2.2-rc.5',
    }),
    loadCatalog: async () => ({ catalog: null, stale: false, error: '' }),
    peekCatalog: () => null,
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
    directInstaller,
    pluginDowngrader: downgrader,
    notifications,
    focusTask: (target: string) => { focusedTargets.push(target) },
    subscribeTaskFocus: (listener: (target: any) => void) => {
      taskFocusListener = listener
      return () => { taskFocusListener = undefined }
    },
    close: () => {},
    t,
  })

  const prevWindow = (globalThis as any).window
  ;(globalThis as any).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
  }
  try {
    renderer.render(element)
    renderer.flushEffects()

    // Reopen running direct-install task via taskFocus, verify Cancel & Run in background are enabled despite directBusy
    taskFocusListener?.('direct-install')
    const openTree = renderer.render(element)
    const bgBtn = findAll(openTree, n => n.type === 'button' && textOf(n).includes(zh['task.runInBackground']))[0]
    assert.ok(bgBtn, 'direct-install modal must show Run in background')
    const footerFieldset = findAll(openTree, n => n.type === 'fieldset' && String(n.props.className ?? '').includes('dsh_market_installFooter'))[0]
    assert.equal(footerFieldset?.props.disabled, false, 'directBusy must not disable direct modal own footer actions')

    bgBtn.props.onClick()
    const toast = notifications.getSnapshot()[0]
    assert.ok(toast)
    assert.equal(toast.dedupeKey, 'direct-install')
    toast.action?.onClick()
    assert.deepEqual(focusedTargets, ['direct-install'])

    // Reopening an idle downgrade task must not open an empty downgrade modal
    taskFocusListener?.('downgrade')
    const afterIdleReopen = renderer.render(element)
    const downgradeRecheck = findAll(afterIdleReopen, n => n.type === 'button' && textOf(n).includes(zh['downgrade.recheck']))
    assert.equal(downgradeRecheck.length, 0)

    directSnap = { ...directSnap, phase: 'idle' }
    downgradeSnap = {
      ...idleDowngrade, phase: 'unknown', packageName: 'demo', installed: '2.0.0', selected: '1.0.0',
      pending: { packageName: 'demo', requestId: 'lost', from: '2.0.0', to: '1.0.0', removedFirst: true, wasEnabled: true },
    }
    const blocked = renderer.render(element)
    const addPlugin = findAll(blocked, n => n.type === 'button' && textOf(n).includes(zh['manual.open']))[0]
    assert.equal(addPlugin?.props.disabled, true)
    assert.equal(findAll(blocked, n => n.props.className === 'dsh_market_bgTaskDismiss').length, 0)
    const chip = findAll(blocked, n => n.props.className === 'dsh_market_bgTaskChip')[0]
    assert.ok(textOf(chip).includes(zh['direct.recover']))
    chip.props.onClick()
    const recovery = renderer.render(element)
    assert.equal(findAll(recovery, n => n.props.className === 'dsh_market_directClose')[0]?.props.disabled, true)
    const actions = findAll(recovery, n => n.type === 'button')
    assert.ok(actions.some(n => textOf(n) === zh['downgrade.discard']))
    assert.ok(actions.some(n => textOf(n) === zh['direct.recover']))
    actions.find(n => textOf(n) === zh['downgrade.later'])!.props.onClick()
    assert.ok(notifications.getSnapshot().some(item => item.dedupeKey === 'plugin-downgrade'))
    assert.equal(findAll(renderer.render(element), n => n.props.className === 'dsh_market_bgTaskChip').length, 1)
    downgradeSnap = idleDowngrade
    const unblocked = renderer.render(element)
    assert.equal(findAll(unblocked, n => n.type === 'button' && textOf(n).includes(zh['manual.open']))[0]?.props.disabled, false)

    directSnap = { ...directSnap, phase: 'unknown' }
    for (const listener of directListeners) listener()
    const unknownTree = renderer.render(element)
    assert.equal(findAll(unknownTree, n => n.props.className === 'dsh_market_bgTaskDismiss').length, 0)
    const pending = findAll(unknownTree, n => n.props.className === 'dsh_market_bgTaskChip')[0]
    assert.ok(textOf(pending).includes(zh['direct.recover']))
    pending.props.onClick()
    const reopened = renderer.render(element)
    assert.ok(findAll(reopened, n => n.type === 'button' && textOf(n) === zh['direct.recover']).length)
    notifications.clear()
  } finally {
    ;(globalThis as any).window = prevWindow
  }
})
