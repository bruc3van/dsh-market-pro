import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import {
  findOfficialConnector,
  findOfficialConnectorByMcpServer,
  findOfficialConnectorByPackage,
  isConnectorsSupportedDshVersion,
  OFFICIAL_CONNECTOR_CATALOG,
  searchOfficialConnectors,
} from '../src/connectorsCatalog.ts'
import {
  createConnectorAccountsController,
  isSafeAuthorizationUrl,
  pickConnectorText,
  type ConnectorAccountEntry,
  type ConnectorAccountsFrame,
} from '../src/client/connectorAccounts.ts'
import {
  createOfficialConnectorsController,
  filterOfficialConnectorRows,
} from '../src/client/officialConnectors.ts'
import type { HostBundleInfo } from '../src/client/officialBundles.ts'
import { zh } from '../src/client/locales.ts'
import type { MarketLocale } from '../src/client/copy.ts'
import { createTestRenderer, findAll, loadClientBundle, textOf } from './support/react-test-harness.ts'

const tZh: MarketLocale = (key, params) => {
  let text = (zh as Record<string, string>)[key] ?? key
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, value)
  }
  return text
}

function makeAccount(overrides: Partial<ConnectorAccountEntry> & { key: string }): ConnectorAccountEntry {
  return {
    key: overrides.key,
    ...(overrides.packageName !== undefined ? { packageName: overrides.packageName } : {}),
    copy: overrides.copy ?? {
      title: { zh: '账号状态', en: 'Account' },
      hint: { zh: '授权仅保存在本机凭证库。', en: 'Credentials stay local.' },
    },
    display: overrides.display ?? {
      phase: 'disconnected',
      status: { zh: '未登录', en: 'Signed out' },
      badge: { zh: '未连接', en: 'Not connected' },
      buttons: [{ label: { zh: '登录授权', en: 'Sign in' }, command: { kind: 'start', operation: 'login' }, variant: 'primary' }],
      notes: [],
    },
    ...(overrides.operation !== undefined ? { operation: overrides.operation } : {}),
    ...(overrides.result !== undefined ? { result: overrides.result } : {}),
  }
}

function makeBundle(name: string, overrides: Partial<HostBundleInfo> = {}): HostBundleInfo {
  return {
    name,
    official: false,
    availability: 'profile',
    version: '0.3.0-rc.4',
    installed: true,
    optional: true,
    removable: true,
    enabled: true,
    rows: [],
    ...overrides,
  }
}

function createPushStream<T>() {
  const queue: T[] = []
  let waiter: ((value: IteratorResult<T>) => void) | null = null
  let closed = false
  let aborted = false

  return {
    isAborted: () => aborted,
    push(value: T): void {
      if (closed) return
      if (waiter !== null) {
        const resolve = waiter
        waiter = null
        resolve({ done: false, value })
      } else {
        queue.push(value)
      }
    },
    close(): void {
      closed = true
      if (waiter !== null) {
        const resolve = waiter
        waiter = null
        resolve({ done: true, value: undefined })
      }
    },
    watch(signal?: AbortSignal): AsyncIterable<T> {
      return {
        [Symbol.asyncIterator](): AsyncIterator<T> {
          signal?.addEventListener('abort', () => {
            aborted = true
            if (waiter !== null) {
              const resolve = waiter
              waiter = null
              resolve({ done: true, value: undefined })
            }
          }, { once: true })
          return {
            next(): Promise<IteratorResult<T>> {
              if (signal?.aborted || aborted) return Promise.resolve({ done: true, value: undefined })
              if (queue.length > 0) return Promise.resolve({ done: false, value: queue.shift()! })
              if (closed) return Promise.resolve({ done: true, value: undefined })
              return new Promise((resolve) => { waiter = resolve })
            },
            return(): Promise<IteratorResult<T>> {
              aborted = true
              return Promise.resolve({ done: true, value: undefined })
            },
          }
        },
      }
    },
  }
}

test('official connectors catalog defines all 7 connectors, bilingual search, and DSH version gate', () => {
  assert.equal(OFFICIAL_CONNECTOR_CATALOG.length, 7)
  assert.equal(OFFICIAL_CONNECTOR_CATALOG.filter(item => item.kind === 'cli-skill').length, 4)
  assert.equal(OFFICIAL_CONNECTOR_CATALOG.filter(item => item.kind === 'mcp-oauth').length, 3)

  for (const item of OFFICIAL_CONNECTOR_CATALOG) {
    assert.ok(item.icon.startsWith('data:image/svg+xml;base64,'), `${item.id} icon must be base64 SVG`)
    assert.equal(findOfficialConnectorByPackage(item.packageName)?.id, item.id)
    assert.equal(findOfficialConnector(item.id)?.packageName, item.packageName)
  }

  assert.equal(findOfficialConnectorByMcpServer('notion')?.packageName, '@deepseek-ai/dsh-notion')
  assert.equal(findOfficialConnectorByMcpServer('tencent-docs')?.packageName, '@deepseek-ai/dsh-tencent-docs')
  assert.equal(findOfficialConnectorByMcpServer('linear')?.packageName, '@deepseek-ai/dsh-linear')
  assert.equal(findOfficialConnector('飞书')?.id, 'feishu')
  assert.equal(findOfficialConnector('lark-cli')?.id, 'feishu')

  assert.deepEqual(searchOfficialConnectors('飞书 文档').map(item => item.id), ['feishu'])
  assert.deepEqual(searchOfficialConnectors('oauth mcp').map(item => item.id), ['notion', 'tencent-docs', 'linear'])

  assert.equal(isConnectorsSupportedDshVersion(undefined), false)
  assert.equal(isConnectorsSupportedDshVersion(''), false)
  assert.equal(isConnectorsSupportedDshVersion('0.2.2-rc.5'), false)
  assert.equal(isConnectorsSupportedDshVersion('0.2.3-alpha.1'), true)
  assert.equal(isConnectorsSupportedDshVersion('0.3.0-rc.4'), true)
})

test('createConnectorAccountsController manages watch ref-counting, safe auth URL opening, and operation lifecycle', async () => {
  assert.equal(isSafeAuthorizationUrl('https://open.feishu.cn/authorize'), true)
  assert.equal(isSafeAuthorizationUrl('http://127.0.0.1:4321/callback'), true)
  assert.equal(isSafeAuthorizationUrl('http://localhost:8080/oauth'), true)
  assert.equal(isSafeAuthorizationUrl('http://example.com/oauth'), false)
  assert.equal(isSafeAuthorizationUrl('javascript:alert(1)'), false)
  assert.equal(isSafeAuthorizationUrl('https://user:pass@example.com/oauth'), false)

  const stream = createPushStream<ConnectorAccountsFrame>()
  const openedUrls: string[] = []
  const notices: Array<{ key: string; text: string }> = []
  const started: Array<{ key: string; operation: string }> = []
  const cancelled: Array<{ key: string; id: string }> = []

  const controller = createConnectorAccountsController({
    host: () => ({
      watch: signal => stream.watch(signal),
      start: async (key, operation) => {
        started.push({ key, operation })
        return { ok: true, value: 'op-1' }
      },
      cancel: async (key, id) => {
        cancelled.push({ key, id })
        return { ok: true, value: undefined }
      },
    }),
    openUrl: url => { openedUrls.push(url); return true },
    onNotice: (key, notice) => { notices.push({ key, text: pickConnectorText(notice, false) }) },
    wait: async () => {},
  })

  assert.equal(controller.isAvailable(), true)
  const detachA = controller.attach()
  const detachB = controller.attach()

  const feishu = makeAccount({ key: '@deepseek-ai/dsh-feishu', packageName: '@deepseek-ai/dsh-feishu' })
  stream.push({ accounts: [feishu] })
  await new Promise(resolve => setTimeout(resolve, 10))

  assert.equal(controller.getSnapshot().status, 'ready')
  assert.equal(controller.getSnapshot().byPackageName.get('@deepseek-ai/dsh-feishu')?.key, '@deepseek-ai/dsh-feishu')

  const startErr = await controller.runCommand(feishu, { kind: 'start', operation: 'login' })
  assert.equal(startErr, '')
  assert.deepEqual(started, [{ key: '@deepseek-ai/dsh-feishu', operation: 'login' }])

  // Stream delivers authorization URL for op-1 -> auto-opens once.
  const connecting = makeAccount({
    key: '@deepseek-ai/dsh-feishu',
    packageName: '@deepseek-ai/dsh-feishu',
    operation: { id: 'op-1', authorizationUrl: 'https://accounts.feishu.cn/oauth/authorize' },
    display: {
      phase: 'connecting',
      status: { zh: '等待浏览器授权', en: 'Waiting for browser' },
      buttons: [{ label: { zh: '取消', en: 'Cancel' }, command: { kind: 'cancel' } }],
      notes: [],
    },
  })
  stream.push({ accounts: [connecting] })
  stream.push({ accounts: [connecting] })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.deepEqual(openedUrls, ['https://accounts.feishu.cn/oauth/authorize'])

  // Unsafe URL in open command is rejected.
  const unsafeAccount = makeAccount({
    key: 'mcp:notion',
    operation: { id: 'op-2', authorizationUrl: 'javascript:alert(1)' },
  })
  const unsafeErr = await controller.runCommand(unsafeAccount, { kind: 'open' })
  assert.notEqual(unsafeErr, '')
  assert.deepEqual(openedUrls, ['https://accounts.feishu.cn/oauth/authorize'])

  // Completion frame delivers notice.
  stream.push({
    accounts: [makeAccount({
      key: '@deepseek-ai/dsh-feishu',
      packageName: '@deepseek-ai/dsh-feishu',
      display: { phase: 'connected', status: { zh: '已连接', en: 'Connected' }, buttons: [], notes: [] },
      result: { id: 'op-1', notice: { zh: '飞书账号已连接', en: 'Feishu connected' } },
    })],
  })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.deepEqual(notices, [{ key: '@deepseek-ai/dsh-feishu', text: '飞书账号已连接' }])

  // Cancel command forwards active op id.
  const cancelErr = await controller.runCommand(connecting, { kind: 'cancel' })
  assert.equal(cancelErr, '')
  assert.deepEqual(cancelled, [{ key: '@deepseek-ai/dsh-feishu', id: 'op-1' }])

  // Regression (Issue 6): fast completion where result frame arrives before start() resolves still triggers onNotice.
  const fastStream = createPushStream<ConnectorAccountsFrame>()
  const fastNotices: string[] = []
  let resolveStart!: (value: { ok: true; value: string }) => void
  const fastCtrl = createConnectorAccountsController({
    host: () => ({
      watch: signal => fastStream.watch(signal),
      start: () => new Promise(resolve => { resolveStart = resolve }),
      cancel: async () => ({ ok: true, value: undefined }),
    }),
    onNotice: (_key, notice) => { fastNotices.push(pickConnectorText(notice, false)) },
    wait: async () => {},
  })
  const detachFast = fastCtrl.attach()
  const fastAccount = makeAccount({ key: 'mcp:linear', packageName: '@deepseek-ai/dsh-linear' })
  fastStream.push({ accounts: [fastAccount] })
  await new Promise(resolve => setTimeout(resolve, 10))
  const runPromise = fastCtrl.runCommand(fastAccount, { kind: 'start', operation: 'authorize' })
  fastStream.push({
    accounts: [makeAccount({
      key: 'mcp:linear',
      packageName: '@deepseek-ai/dsh-linear',
      display: { phase: 'connected', status: { zh: '已连接', en: 'Connected' }, buttons: [], notes: [] },
      result: { id: 'fast-op', notice: { zh: 'Linear 授权成功', en: 'Linear connected' } },
    })],
  })
  await new Promise(resolve => setTimeout(resolve, 10))
  resolveStart({ ok: true, value: 'fast-op' })
  assert.equal(await runPromise, '')
  assert.deepEqual(fastNotices, ['Linear 授权成功'])
  detachFast()
  fastCtrl.dispose()

  // Regression (Issue 3): an in-flight older frame with operation=undefined arriving right after start()
  // must not drop followedOps before the new operation becomes active on the watch stream.
  const staleFrameStream = createPushStream<ConnectorAccountsFrame>()
  const staleOpenedUrls: string[] = []
  const staleNotices: string[] = []
  const staleCtrl = createConnectorAccountsController({
    host: () => ({
      watch: signal => staleFrameStream.watch(signal),
      start: async () => ({ ok: true, value: 'op-delayed' }),
      cancel: async () => ({ ok: true, value: undefined }),
    }),
    openUrl: url => { staleOpenedUrls.push(url); return true },
    onNotice: (_key, notice) => { staleNotices.push(pickConnectorText(notice, false)) },
    wait: async () => {},
  })
  const detachStale = staleCtrl.attach()
  const dingtalk = makeAccount({ key: '@deepseek-ai/dsh-dingtalk', packageName: '@deepseek-ai/dsh-dingtalk' })
  staleFrameStream.push({ accounts: [dingtalk] })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(await staleCtrl.runCommand(dingtalk, { kind: 'start', operation: 'login' }), '')
  // Older frame arrives before Host broadcasts op-delayed.
  staleFrameStream.push({ accounts: [dingtalk] })
  await new Promise(resolve => setTimeout(resolve, 10))
  // Now active operation frame arrives -> must still auto-open authorizationUrl.
  staleFrameStream.push({
    accounts: [makeAccount({
      key: '@deepseek-ai/dsh-dingtalk',
      packageName: '@deepseek-ai/dsh-dingtalk',
      operation: { id: 'op-delayed', authorizationUrl: 'https://login.dingtalk.com/oauth2/auth' },
      display: { phase: 'connecting', status: { zh: '等待授权', en: 'Connecting' }, buttons: [], notes: [] },
    })],
  })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.deepEqual(staleOpenedUrls, ['https://login.dingtalk.com/oauth2/auth'])
  // Completion frame arrives -> notice still fires.
  staleFrameStream.push({
    accounts: [makeAccount({
      key: '@deepseek-ai/dsh-dingtalk',
      packageName: '@deepseek-ai/dsh-dingtalk',
      display: { phase: 'connected', status: { zh: '已连接', en: 'Connected' }, buttons: [], notes: [] },
      result: { id: 'op-delayed', notice: { zh: '钉钉已连接', en: 'DingTalk connected' } },
    })],
  })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.deepEqual(staleNotices, ['钉钉已连接'])
  detachStale()
  staleCtrl.dispose()

  // Ref-counted detach stops watch only after last consumer leaves.
  detachA()
  assert.equal(stream.isAborted(), false)
  detachB()
  assert.equal(stream.isAborted(), true)
  controller.dispose()
})

test('createOfficialConnectorsController tracks install/update/toggle/uninstall and filtering', async () => {
  let bundles: HostBundleInfo[] = [
    makeBundle('@deepseek-ai/dsh-feishu', { version: '0.3.0-rc.4', enabled: true }),
    makeBundle('@deepseek-ai/dsh-notion', { version: '0.3.0-rc.2', enabled: true }),
  ]
  const enabledCalls: Array<{ name: string; enabled: boolean }> = []
  const removedCalls: string[] = []
  const installTriggers: Array<{ spec: string; enabled: boolean }> = []

  const controller = createOfficialConnectorsController({
    host: () => ({
      filteredListing: true,
      listBundles: async () => ({ ok: true, value: bundles }),
      setBundleEnabled: async (name, enabled) => {
        enabledCalls.push({ name, enabled })
        bundles = bundles.map(item => (item.name === name ? { ...item, enabled } : item))
        return { ok: true, value: { application: 'applied' } }
      },
      removeBundle: async (name) => {
        removedCalls.push(name)
        bundles = bundles.filter(item => item.name !== name)
        return { ok: true, value: { application: 'applied' } }
      },
    }),
    getDshVersion: () => '0.3.0-rc.4',
  })

  await controller.load()
  const snap = controller.getSnapshot()
  assert.equal(snap.status, 'ready')
  assert.equal(snap.supported, true)
  assert.equal(snap.rows.length, 7)

  const feishu = snap.rows.find(row => row.entry.id === 'feishu')!
  const notion = snap.rows.find(row => row.entry.id === 'notion')!
  const linear = snap.rows.find(row => row.entry.id === 'linear')!
  assert.equal(feishu.installed, true)
  assert.equal(feishu.updatable, false)
  assert.equal(notion.installed, true)
  assert.equal(notion.updatable, true)
  assert.equal(notion.targetVersion, '0.3.0-rc.4')
  assert.equal(linear.installed, false)
  assert.equal(linear.installSpec, '@deepseek-ai/dsh-linear@0.3.0-rc.4')

  // Toggling uninstalled connector routes to onInstall callback.
  await controller.toggle(linear, true, (row, enabled) => {
    installTriggers.push({ spec: row.installSpec, enabled })
  })
  assert.deepEqual(installTriggers, [{ spec: '@deepseek-ai/dsh-linear@0.3.0-rc.4', enabled: true }])

  // Toggling installed connector calls setBundleEnabled.
  await controller.toggle(feishu, false)
  assert.deepEqual(enabledCalls, [{ name: '@deepseek-ai/dsh-feishu', enabled: false }])
  assert.equal(controller.getSnapshot().rows.find(row => row.entry.id === 'feishu')?.enabled, false)

  // Uninstall confirmation flow removes bundle.
  controller.requestUninstall('@deepseek-ai/dsh-notion')
  assert.equal(controller.getSnapshot().confirmingUninstall, '@deepseek-ai/dsh-notion')
  await controller.confirmUninstallNow('@deepseek-ai/dsh-notion')
  assert.deepEqual(removedCalls, ['@deepseek-ai/dsh-notion'])
  assert.equal(controller.getSnapshot().rows.find(row => row.entry.id === 'notion')?.installed, false)

  // Filtering by enabled/disabled state and search query.
  const filteredEnabled = filterOfficialConnectorRows(
    controller.getSnapshot().rows,
    { state: 'enabled', query: '' },
  )
  assert.deepEqual(filteredEnabled.map(row => row.entry.id), [])

  await controller.toggle(controller.getSnapshot().rows.find(row => row.entry.id === 'feishu')!, true)
  const filteredEnabledAfterToggle = filterOfficialConnectorRows(
    controller.getSnapshot().rows,
    { state: 'enabled', query: '' },
  )
  assert.deepEqual(filteredEnabledAfterToggle.map(row => row.entry.id), ['feishu'])

  const filteredDisabledLinear = filterOfficialConnectorRows(
    controller.getSnapshot().rows,
    { state: 'disabled', query: 'linear' },
  )
  assert.deepEqual(filteredDisabledLinear.map(row => row.entry.id), ['linear'])

  // Regression (Issue 4): refresh failure preserves already-loaded installed rows instead of resetting them to not-installed.
  let failNextList = true
  const errController = createOfficialConnectorsController({
    host: () => ({
      filteredListing: true,
      listBundles: async () => (failNextList
        ? { ok: false, error: { message: 'transient host error' } }
        : { ok: true, value: [makeBundle('@deepseek-ai/dsh-feishu', { version: '0.3.0-rc.4', enabled: true })] }),
      setBundleEnabled: async () => ({ ok: true, value: { application: 'applied' } }),
    }),
    getDshVersion: () => '0.3.0-rc.4',
  })
  failNextList = false
  await errController.load()
  assert.equal(errController.getSnapshot().rows.find(row => row.entry.id === 'feishu')?.installed, true)
  failNextList = true
  await errController.refresh()
  assert.equal(errController.getSnapshot().status, 'error')
  assert.equal(errController.getSnapshot().rows.find(row => row.entry.id === 'feishu')?.installed, true)
  errController.dispose()

  // Regression (Issue 11): updatable requires supported DSH version or explicit installTarget.
  const unsupportedCtrl = createOfficialConnectorsController({
    host: () => ({
      filteredListing: true,
      listBundles: async () => ({
        ok: true,
        value: [
          makeBundle('@deepseek-ai/dsh-feishu', { version: '0.2.1', enabled: true }),
          makeBundle('@deepseek-ai/dsh-notion', {
            version: '0.3.0-rc.1',
            enabled: true,
            installTarget: { spec: '@deepseek-ai/dsh-notion@0.3.0-rc.4', version: '0.3.0-rc.4' },
          }),
        ],
      }),
      setBundleEnabled: async () => ({ ok: true, value: { application: 'applied' } }),
    }),
    getDshVersion: () => '',
  })
  await unsupportedCtrl.load()
  assert.equal(unsupportedCtrl.getSnapshot().rows.find(row => row.entry.id === 'feishu')?.updatable, false)
  assert.equal(unsupportedCtrl.getSnapshot().rows.find(row => row.entry.id === 'notion')?.updatable, true)
  unsupportedCtrl.dispose()
  controller.dispose()
})

test('ConnectorsView, ConnectorAccountBox, and McpView render official connectors, confirmation dialogs, and OAuth cards', async () => {
  const bundle = await loadClientBundle(`
    export { ConnectorAccountBox } from './src/client/ConnectorAccountBox.tsx'
    export { ConnectorsView } from './src/client/ConnectorsView.tsx'
    export { McpView } from './src/client/McpView.tsx'
    export { createConnectorAccountsController } from './src/client/connectorAccounts.ts'
    export { createOfficialConnectorsController } from './src/client/officialConnectors.ts'
  `)

  const {
    ConnectorAccountBox,
    ConnectorsView,
    McpView,
    createConnectorAccountsController: createAccountsInBundle,
    createOfficialConnectorsController: createConnectorsInBundle,
  } = bundle

  // 1. ConnectorAccountBox confirmation flow
  const commandsRun: string[] = []
  const boxAccount = makeAccount({
    key: '@deepseek-ai/dsh-feishu',
    packageName: '@deepseek-ai/dsh-feishu',
    display: {
      phase: 'connected',
      status: { zh: '已登录：张三', en: 'Signed in: Zhang San' },
      buttons: [{
        label: { zh: '退出登录', en: 'Sign out' },
        command: { kind: 'start', operation: 'logout' },
        confirm: {
          title: { zh: '确认退出飞书？', en: 'Sign out of Feishu?' },
          body: { zh: '退出后将清除本机授权状态。', en: 'Local session will be cleared.' },
          label: { zh: '确认退出', en: 'Confirm sign out' },
        },
      }],
      notes: [],
    },
  })
  const boxAccountsCtrl = createAccountsInBundle({
    host: () => ({
      watch: () => (async function* () {})(),
      start: async (_key: string, op: string) => { commandsRun.push(op); return { ok: true, value: 'op-logout' } },
      cancel: async () => ({ ok: true, value: undefined }),
    }),
  })
  const boxRenderer = createTestRenderer()
  let boxNodes = boxRenderer.render(React.createElement(ConnectorAccountBox, {
    t: tZh,
    english: false,
    account: boxAccount,
    controller: boxAccountsCtrl,
  }))
  const signOutBtn = findAll(boxNodes, el => el.type === 'button' && textOf(el).includes('退出登录'))[0]
  assert.ok(signOutBtn, 'expected Sign out button')
  signOutBtn.props.onClick()
  boxNodes = boxRenderer.render(React.createElement(ConnectorAccountBox, {
    t: tZh,
    english: false,
    account: boxAccount,
    controller: boxAccountsCtrl,
  }))
  const confirmBtn = findAll(boxNodes, el => el.type === 'button' && textOf(el).includes('确认退出'))[0]
  assert.ok(confirmBtn, 'expected confirmation dialog button')
  assert.equal(commandsRun.length, 0)
  confirmBtn.props.onClick()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.deepEqual(commandsRun, ['logout'])

  // 2. ConnectorsView renders all 7 cards and triggers cross-tab MCP / Skill navigation
  const openedMcp: string[] = []
  const openedSkills: string[] = []
  const connectorCtrl = createConnectorsInBundle({
    host: () => ({
      filteredListing: true,
      listBundles: async () => ({
        ok: true,
        value: [
          makeBundle('@deepseek-ai/dsh-feishu', { version: '0.3.0-rc.4', enabled: true }),
          makeBundle('@deepseek-ai/dsh-notion', { version: '0.3.0-rc.4', enabled: true }),
        ],
      }),
      setBundleEnabled: async () => ({ ok: true, value: { application: 'applied' } }),
      removeBundle: async () => ({ ok: true, value: { application: 'applied' } }),
    }),
    getDshVersion: () => '0.3.0-rc.4',
  })
  await connectorCtrl.load()

  const stream = createPushStream<ConnectorAccountsFrame>()
  const accountsCtrl = createAccountsInBundle({
    host: () => ({
      watch: (signal?: AbortSignal) => stream.watch(signal),
      start: async () => ({ ok: true, value: 'op-1' }),
      cancel: async () => ({ ok: true, value: undefined }),
    }),
  })
  const detach = accountsCtrl.attach()
  stream.push({
    accounts: [
      makeAccount({
        key: 'mcp:notion',
        packageName: '@deepseek-ai/dsh-notion',
        display: {
          phase: 'disconnected',
          status: { zh: '未授权 Notion', en: 'Notion disconnected' },
          buttons: [{ label: { zh: '前往授权', en: 'Authorize' }, command: { kind: 'start', operation: 'authorize' }, variant: 'primary' }],
          notes: [],
        },
      }),
    ],
  })
  await new Promise(resolve => setTimeout(resolve, 10))

  const viewRenderer = createTestRenderer()
  const viewNodes = viewRenderer.render(React.createElement(ConnectorsView, {
    t: tZh,
    english: false,
    connectors: connectorCtrl,
    accounts: accountsCtrl,
    installBusy: false,
    onInstallConnector: () => {},
    onOpenMcp: (name: string) => openedMcp.push(name),
    onOpenSkill: (name: string) => openedSkills.push(name),
  }))
  const cards = findAll(viewNodes, el => el.type === 'li' && String(el.props.className ?? '').includes('dsh_market_connectorCard'))
  assert.equal(cards.length, 7)
  const viewMcpBtn = findAll(viewNodes, el => el.type === 'button' && textOf(el).includes('查看 MCP'))[0]
  const viewSkillBtn = findAll(viewNodes, el => el.type === 'button' && textOf(el).includes('查看技能'))[0]
  assert.ok(viewMcpBtn, 'expected View MCP jump button for installed Notion connector')
  assert.ok(viewSkillBtn, 'expected View Skill jump button for installed Feishu connector')
  viewMcpBtn.props.onClick()
  viewSkillBtn.props.onClick()
  assert.deepEqual(openedMcp, ['notion'])
  assert.deepEqual(openedSkills, ['feishu'])

  // Regression (Issue 5): disabled or uninstalled connectors ignore stale account snapshots in ConnectorsView.
  const disabledConnectorCtrl = createConnectorsInBundle({
    host: () => ({
      filteredListing: true,
      listBundles: async () => ({
        ok: true,
        value: [
          makeBundle('@deepseek-ai/dsh-feishu', { version: '0.3.0-rc.4', enabled: false }),
        ],
      }),
      setBundleEnabled: async () => ({ ok: true, value: { application: 'applied' } }),
      removeBundle: async () => ({ ok: true, value: { application: 'applied' } }),
    }),
    getDshVersion: () => '0.3.0-rc.4',
  })
  await disabledConnectorCtrl.load()
  const staleAccStream = createPushStream<ConnectorAccountsFrame>()
  const staleAccCtrl = createAccountsInBundle({
    host: () => ({
      watch: (signal?: AbortSignal) => staleAccStream.watch(signal),
      start: async () => ({ ok: true, value: 'op-1' }),
      cancel: async () => ({ ok: true, value: undefined }),
    }),
  })
  const detachStaleAcc = staleAccCtrl.attach()
  staleAccStream.push({
    accounts: [
      makeAccount({
        key: '@deepseek-ai/dsh-feishu',
        packageName: '@deepseek-ai/dsh-feishu',
        display: { phase: 'connected', status: { zh: '已连接', en: 'Connected' }, badge: { zh: '已连接', en: 'Connected' }, buttons: [], notes: [] },
      }),
    ],
  })
  await new Promise(resolve => setTimeout(resolve, 10))
  const disabledViewNodes = createTestRenderer().render(React.createElement(ConnectorsView, {
    t: tZh,
    english: false,
    connectors: disabledConnectorCtrl,
    accounts: staleAccCtrl,
    installBusy: false,
    onInstallConnector: () => {},
  }))
  const disabledViewText = disabledViewNodes.map(textOf).join('\n')
  assert.match(disabledViewText, /已连接 0/)
  assert.doesNotMatch(disabledViewText, /已连接：/)
  detachStaleAcc()
  staleAccCtrl.dispose()
  disabledConnectorCtrl.dispose()

  // 3. McpView renders official connector badge, inline compact account box, and Manage connector button
  const jumpedConnector: string[] = []
  const mcpSnapshot = {
    mode: 'full',
    host: { managerEntry: 'mcp-manager', managerActive: true, unmanaged: [], tools: [], toolsError: '' },
    hostError: '',
    views: [],
    watchError: '',
    settings: { ns: 'mcp-manager', revision: 1, value: { servers: {} }, user: { servers: {} } },
    settingsError: '',
    hasSettingsDocument: false,
    rows: [{
      name: 'notion',
      source: 'connector',
      entry: { transport: 'streamable-http', url: 'https://mcp.notion.com/mcp', enabled: true },
      status: { state: 'waiting-authorization', lastError: '' },
      refs: [],
      plaintext: [],
    }, {
      name: 'tencent-docs',
      source: 'connector',
      entry: { transport: 'streamable-http', url: 'https://docs.qq.com/openapi/mcp', enabled: true },
      status: { state: 'connected', toolCount: 3, connectedAt: 0 },
      refs: [],
      plaintext: [],
    }],
    credentials: {},
    busy: {},
    errors: {},
    probes: {},
    notices: {},
    staticToggles: null,
    adopted: {},
  }
  const mcpCtrl = {
    getSnapshot: () => mcpSnapshot,
    subscribe: () => () => {},
    attach: () => () => {},
    refresh: async () => {},
    reset: () => {},
    setEnabled: async () => {},
    remove: async () => {},
    restart: async () => {},
    probe: async () => {},
    save: async () => ({ ok: true as const }),
    setCredential: async () => '',
    clearCredential: async () => '',
    setStaticEnabled: async () => {},
    adopt: async () => {},
    openSettingsDocument: async () => '',
    scanLocalImports: async () => ({ writable: true, managerEntry: 'mcp-manager', sources: [] }),
    importLocalServers: async () => ({ importedCount: 0, results: [] }),
    supports: () => true,
    invalidate: () => {},
    settingsChanged: () => {},
    credentialsChanged: () => {},
  }
  const mcpRenderer = createTestRenderer()
  let mcpNodes = mcpRenderer.render(React.createElement(McpView, {
    t: tZh,
    controller: mcpCtrl,
    connectorAccounts: accountsCtrl,
    onOpenConnector: (id: string) => jumpedConnector.push(id),
    focusConfigured: 'notion',
  }))
  mcpRenderer.flushEffects()
  mcpNodes = mcpRenderer.render(React.createElement(McpView, {
    t: tZh,
    controller: mcpCtrl,
    connectorAccounts: accountsCtrl,
    onOpenConnector: (id: string) => jumpedConnector.push(id),
  }))
  const mcpText = mcpNodes.map(textOf).join('\n')
  assert.match(mcpText, /官方连接器/)
  assert.match(mcpText, /未授权 Notion/)
  const manageBtn = findAll(mcpNodes, el => el.type === 'button' && textOf(el).includes('管理连接器'))[0]
  assert.ok(manageBtn, 'expected Manage connector button on Notion MCP card')
  manageBtn.props.onClick()
  assert.deepEqual(jumpedConnector, ['notion'])

  // Regression (Issue 10): configured MCP search matches official connector Chinese title ("腾讯文档").
  const searchInput = findAll(mcpNodes, el => el.type === 'input' && el.props.type === 'search')[0]
  assert.ok(searchInput, 'expected configured MCP search input')
  searchInput.props.onChange({ target: { value: '腾讯文档' } })
  mcpNodes = mcpRenderer.render(React.createElement(McpView, {
    t: tZh,
    controller: mcpCtrl,
    connectorAccounts: accountsCtrl,
    onOpenConnector: (id: string) => jumpedConnector.push(id),
  }))
  const filteredMcpText = mcpNodes.map(textOf).join('\n')
  assert.match(filteredMcpText, /腾讯文档/)
  assert.doesNotMatch(filteredMcpText, /未授权 Notion/)

  detach()
  accountsCtrl.dispose()
  connectorCtrl.dispose()
})
