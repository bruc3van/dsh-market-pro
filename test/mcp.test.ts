/**
 * Regression tests for the MCP page.
 *
 * Three layers, each pinned where it decides something:
 * - the shared shapes: what counts as a plaintext secret and how it is masked
 *   (the Host scan relies on this before anything crosses the wire);
 * - the Host scan: which Loader rows are the manager and which are static
 *   servers, and that a static row's secrets never leave the Host;
 * - the client model and controller: how the official reads fold into cards,
 *   and that every write is the path-addressed, revision-checked Settings
 *   edit the manager validates — with secrets stored before the entry names them.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import { boot, getDshRuntimeVersion, initProfile, readProfilePatches } from '@deepseek-ai/dsh-app-boot'
import ConfigEditor from '@deepseek-ai/dsh-config-editor'
import Schema from '@deepseek-ai/schemastery'
import Settings from '@deepseek-ai/dsh-settings'
import { parse } from 'yaml'
import { mcpHostContextSchema, type McpHostContext } from '../src/contract.ts'
import { compareSemverStrings } from '../src/compatibility.ts'
import { inspectMcpContext, groupTools, unmanagedOf, type McpLoaderEntry } from '../src/mcp.ts'
import {
  credentialRefsIn, isSecretField, isSecretUrl, looksSecretValue, malformedTemplate, maskUrl, secretArgIndexes,
} from '../src/mcpShapes.ts'
import {
  buildRows, canProbe, canRestart, commandRisks, convertToCredential, draftFromEntry, emptyDraft, entryFromDraft,
  hasDraftContent, isDraftDirty, matchesMcpSearch, parseMcpJsonSnippet, pendingToStore, sanitizeServerName, saveOps,
  splitCommandLine, statusKind, suggestRef, targetOf, validateDraft,
  type McpServerView, type McpSettingsView,
} from '../src/client/mcpModel.ts'
import {
  createMcpController, staticKey, type McpHosts, type McpManagerFace, type McpPluginChange, type McpPluginRow,
} from '../src/client/mcpController.ts'
import {
  MCP_DESCRIPTION_MAX_LENGTH, deleteMcpDescription, getMcpDescription, saveMcpDescription,
} from '../src/client/mcpDescriptions.ts'
import { FEATURED_MCP_SERVERS } from '../src/mcpFeatured.ts'
import { seedFeaturedMcp } from '../src/client/featuredCatalog.ts'
import { featuredForServer, featuredMcpSearchTexts } from '../src/client/mcpFeatured.ts'

seedFeaturedMcp(FEATURED_MCP_SERVERS)

// ——— shapes ———

test('well-known and opaque tokens read as secrets; paths, packages and flags do not', () => {
  assert.ok(looksSecretValue('ctx7sk-00000000-0000-4000-8000-000000000000'))
  assert.ok(looksSecretValue('ghp_abcdefghijklmnopqrstuvwxyz0123456789'))
  assert.ok(looksSecretValue('sk-proj-AbCdEf0123456789xyz'))
  assert.ok(looksSecretValue('Bearer abcdef0123456789'))
  for (const value of ['@upstash/context7-mcp', '-y', 'C:\\Users\\me\\node_modules\\@playwright\\mcp\\cli.js',
    'https://example.com/mcp', '${credential:GITHUB_TOKEN}', 'mcp', '']) {
    assert.equal(looksSecretValue(value), false, value)
  }
})

test('an argument after a secret flag, or in --flag=value form, is a secret position', () => {
  assert.deepEqual(secretArgIndexes(['/c', 'npx', '-y', '@upstash/context7-mcp', '--api-key', 'abc123']), [5])
  assert.deepEqual(secretArgIndexes(['--token=hunter2hunter2', '--port', '3000']), [0])
  assert.deepEqual(secretArgIndexes(['--api-key', '${credential:CTX7}']), [])
})

test('named fields and URL queries follow the same rule, and templates never count', () => {
  assert.ok(isSecretField('GITHUB_TOKEN', 'abc'))
  assert.equal(isSecretField('GITHUB_TOKEN', '${credential:GITHUB_TOKEN}'), false)
  assert.equal(isSecretField('DEBUG', 'true'), false)
  assert.equal(isSecretField('API_KEY_ENABLED', 'true'), false)
  assert.ok(isSecretUrl('https://x.dev/mcp?api_key=abc'))
  assert.equal(isSecretUrl('https://x.dev/mcp?api_key=${credential:X}'), false)
  assert.equal(maskUrl('https://x.dev/mcp?api_key=abc&v=1'), 'https://x.dev/mcp?api_key=••••••&v=1')
})

test('template grammar matches the manager: one well-formed token or a named failure', () => {
  assert.deepEqual(credentialRefsIn('Bearer ${credential:A} ${credential:B_2}'), ['A', 'B_2'])
  assert.equal(malformedTemplate('${credential:A}'), undefined)
  assert.equal(malformedTemplate('${env:HOME}'), '${env:HOME}')
  assert.equal(malformedTemplate('${credential:1BAD}'), '${credential:1BAD}')
})

// ——— Host scan ———

const PHASE_ACTIVE = 2

function entry(id: string, name: string, config?: unknown, extra: Partial<McpLoaderEntry> = {}): McpLoaderEntry {
  return { id: `include:${id}`, disabled: false, options: { id, name, config }, fiber: { state: PHASE_ACTIVE }, ...extra }
}

const context7 = entry('static-mcp-context7', '@deepseek-ai/dsh-mcp-client', {
  serverName: 'context7', transport: 'stdio', command: 'cmd',
  args: ['/c', 'npx', '-y', '@upstash/context7-mcp', '--api-key', 'ctx7sk-00000000-0000-4000-8000-000000000000'],
  env: { CTX7_TOKEN: 'secret-value', LOG: 'info' },
})

test('a static row leaves the Host masked: secret args replaced, env values dropped', () => {
  const view = unmanagedOf(context7)
  assert.equal(view.serverName, 'context7')
  assert.equal(view.loaderId, 'include:static-mcp-context7', 'the plugin manager addresses rows by the Loader identity')
  assert.deepEqual(view.args, ['/c', 'npx', '-y', '@upstash/context7-mcp', '--api-key', '••••••'])
  assert.deepEqual(view.envKeys, ['CTX7_TOKEN', 'LOG'])
  assert.deepEqual(view.plaintextSecrets, ['args[5]', 'env.CTX7_TOKEN'])
  assert.ok(!JSON.stringify(view).includes('ctx7sk-'))
  assert.ok(!JSON.stringify(view).includes('secret-value'))
  assert.equal(view.phase, 'active')
})

test('the scan names the manager entry, lists static rows and groups live tools', () => {
  const ctx = {
    get: (name: string) => name === 'tools'
      ? { definitions: () => [
          { name: 'mcp__context7__resolve-library-id', description: '  Resolve\n a library  ' },
          { name: 'mcp__my__srv__tool', description: 'nested name' },
          { name: 'read_file', description: 'not mcp' },
        ] }
      : name === 'mcpManager' ? { list: () => [{ name: 'my__srv' }] } : undefined,
  } as unknown as Context
  const result: McpHostContext = inspectMcpContext(ctx, [
    entry('mcp-manager', '@deepseek-ai/dsh-mcp-manager', { servers: {} }),
    context7,
    entry('other', 'dsh-market-pro'),
  ])
  assert.equal(result.managerEntry, 'mcp-manager')
  assert.equal(result.managerActive, true)
  assert.deepEqual(result.unmanaged.map(server => server.serverName), ['context7'])
  assert.deepEqual(result.tools.map(group => [group.server, group.tools.length]), [['context7', 1], ['my__srv', 1]])
  assert.equal(result.tools[0]!.tools[0]!.description, 'Resolve a library')
  assert.equal(result.toolsError, '')
  assert.doesNotThrow(() => mcpHostContextSchema.parse(result))
})

if ((compareSemverStrings(getDshRuntimeVersion(), '0.3.0-rc.1') ?? -1) >= 0) {
  test('a custom PTC entry name reports only MCP bindings callable by the viewing scope', async t => {
    const { PtcToolRegistry } = await import('@deepseek-ai/dsh-tool-registry-ptc')
    const { createScope } = await import('@deepseek-ai/dsh-scope')
    const ctx = new Context()
    t.after(() => ctx.fiber.dispose())
    await ctx.plugin((await import('@deepseek-ai/dsh-session-data-persisted')).default)
    await ctx.plugin((await import('@deepseek-ai/dsh-session-projection')).default)
    await ctx.plugin((await import('@deepseek-ai/dsh-system-prompt')).default)
    await ctx.plugin((await import('@deepseek-ai/dsh-tools')).default)
    const registry = new PtcToolRegistry(ctx, { name: 'run_custom_code' })
    ctx.tools.setRoot(registry)
    const viewer = {}
    await ctx.plugin(Object.assign((inner: Context) => {
      const scoped = createScope(inner, viewer)
      scoped.ctx.tools.register({
        name: 'mcp__docs__lookup', description: 'Lookup', parameters: { type: 'object', properties: {} },
        output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
        execute: () => 'ok',
      })
    }, { inject: ['tools'] }))
    assert.deepEqual(ctx.tools.getAll(viewer).map(tool => tool.name), ['run_custom_code'])
    assert.deepEqual(inspectMcpContext(ctx, [], viewer).tools, [
      { server: 'docs', tools: [{ name: 'mcp__docs__lookup', description: 'Lookup' }] },
    ])
    assert.deepEqual(inspectMcpContext(ctx, [], {}).tools, [])
  })
}

test('a runtime without the manager or the tool registry still answers', () => {
  const result = inspectMcpContext({ get: () => { throw new Error('no such service') } } as unknown as Context, [context7])
  assert.equal(result.managerEntry, null)
  assert.equal(result.unmanaged.length, 1)
  assert.notEqual(result.toolsError, '')
  assert.doesNotThrow(() => mcpHostContextSchema.parse(result))
})

test('an unknown server namespace splits at the first separator', () => {
  assert.deepEqual(groupTools([{ name: 'mcp__web__search' }], []).map(group => group.server), ['web'])
})

// ——— model ———

const settingsView: McpSettingsView = {
  ns: 'mcp-manager',
  revision: 7,
  value: {
    servers: {
      mine: { transport: 'stdio', command: 'npx', args: ['-y', 'pkg', '--token', 'abcdefabcdef'], env: {}, enabled: true },
      base: { transport: 'streamable-http', url: 'https://x.dev/mcp', headers: { Authorization: 'Bearer ${credential:X_TOKEN}' }, enabled: true },
      tuned: { transport: 'stdio', command: 'node', args: [], enabled: false },
    },
  },
  base: { servers: { base: {}, tuned: {} } },
  user: { servers: { mine: {}, tuned: { enabled: false } } },
}

const views: McpServerView[] = [
  { name: 'mine', configured: true, status: { state: 'connected', toolCount: 3, connectedAt: 1 } },
  { name: 'base', configured: true, status: { state: 'waiting-credentials', lastError: 'credential "X_TOKEN" is not configured' } },
  { name: 'tuned', configured: true, status: { state: 'disabled' } },
  { name: 'plugin', configured: true, status: { state: 'connecting', attempt: 0 } },
  { name: 'gone', configured: false, status: { state: 'failed', reason: 'cleanup', result: { closeConfirmed: false } } },
]

test('rows carry their source, so each card offers only the verbs Settings allows', () => {
  const rows = buildRows(views, settingsView)
  assert.deepEqual(rows.map(row => [row.name, row.source]), [
    ['mine', 'user'], ['base', 'inherited'], ['tuned', 'overridden'], ['plugin', 'registered'], ['gone', 'retained'],
  ])
  const [mine, base, tuned, plugin, gone] = rows
  assert.deepEqual(mine!.plaintext, ['args[3]'])
  assert.deepEqual(base!.refs, ['X_TOKEN'])
  assert.equal(statusKind(base!.status), 'issue')
  assert.equal(statusKind(gone!.status), 'locked')
  assert.equal(canRestart(tuned!), false, 'a disabled entry is enabled, not restarted')
  assert.equal(canProbe(tuned!), true, 'a disabled entry may be probed first')
  assert.equal(canProbe(gone!), false)
  assert.equal(canRestart(plugin!), true)
  assert.equal(targetOf(mine!.entry), 'npx -y pkg --token ••••••')
})

test('validation mirrors the manager: name grammar, collisions, per-transport fields, templates, timers', () => {
  const draft = { ...emptyDraft(), name: 'bad name', command: '' }
  const codes = (errors: ReturnType<typeof validateDraft>) => errors.map(error => `${error.field}:${error.code}`)
  assert.deepEqual(codes(validateDraft(draft, new Set())), ['name:pattern', 'command:required'])
  assert.deepEqual(codes(validateDraft({ ...draft, name: 'context7', command: 'x' }, new Set(['context7']))), ['name:taken'])
  assert.deepEqual(codes(validateDraft({ ...emptyDraft(), name: 'h', transport: 'streamable-http', url: 'ftp://x' }, new Set())), ['url:scheme'])
  assert.deepEqual(codes(validateDraft({
    ...emptyDraft(), name: 'e', command: 'x', env: [{ key: 'A', value: '${env:A}' }, { key: 'A', value: '' }], startupTimeoutMs: '1.5',
  }, new Set())), ['env:duplicate', 'template:malformed', 'startupTimeoutMs:number'])
})

test('a draft writes only its transport\'s fields and carries the ones it does not render', () => {
  const draft = draftFromEntry('base', serversOfValue('base'))
  assert.equal(draft.transport, 'streamable-http')
  const entry = entryFromDraft({ ...draft, command: 'leftover', extra: { reconnect: { maxAttempts: 3 } } })
  assert.deepEqual(entry, {
    reconnect: { maxAttempts: 3 },
    transport: 'streamable-http', url: 'https://x.dev/mcp', headers: { Authorization: 'Bearer ${credential:X_TOKEN}' }, enabled: true,
  })
})

function serversOfValue(name: string) {
  return (settingsView.value as { servers: Record<string, never> }).servers[name]!
}

test('a rename drops the old key in the same write', () => {
  const draft = { ...draftFromEntry('mine', serversOfValue('mine')), name: 'renamed' }
  const ops = saveOps(draft, 'mine')
  assert.deepEqual(ops[0], { op: 'unset', path: ['servers', 'mine'] })
  assert.deepEqual(ops[1]!.path, ['servers', 'renamed'])
  assert.equal(saveOps(draft, 'renamed').length, 1)
})

test('converting a plaintext value stores it as a pending credential and leaves only the template', () => {
  let draft = { ...emptyDraft(), name: 'gh', command: 'npx', args: ['--api-key', 'abc123', '--token=xyz'],
    env: [{ key: 'GITHUB_TOKEN', value: 'ghp_1' }] }
  draft = convertToCredential(draft, 'args[1]', 'A')
  draft = convertToCredential(draft, 'args[2]', 'B')
  draft = convertToCredential(draft, 'env.GITHUB_TOKEN', 'C')
  assert.deepEqual(draft.args, ['--api-key', '${credential:A}', '--token=${credential:B}'])
  assert.deepEqual(draft.env, [{ key: 'GITHUB_TOKEN', value: '${credential:C}' }])
  assert.deepEqual(draft.pending, [{ ref: 'A', value: 'abc123' }, { ref: 'B', value: 'xyz' }, { ref: 'C', value: 'ghp_1' }])
  // The user typed over one template afterwards: that secret is no longer named and must not be stored.
  assert.deepEqual(pendingToStore({ ...draft, args: ['--api-key', 'typed', '--token=${credential:B}'] }).map(secret => secret.ref), ['B', 'C'])

  const http = convertToCredential({ ...emptyDraft(), transport: 'streamable-http', url: 'https://x/mcp?key=k%261%3D2&v=1',
    headers: [{ key: 'Authorization', value: 'Bearer tok' }] }, 'headers.Authorization', 'H')
  assert.deepEqual(http.headers, [{ key: 'Authorization', value: 'Bearer ${credential:H}' }])
  const url = convertToCredential(http, 'url', 'U')
  assert.equal(url.url, 'https://x/mcp?key=${credential:U}&v=1')
  assert.deepEqual(url.pending.at(-1), { ref: 'U', value: 'k%261%3D2' })
})

test('credential names are legal and do not collide', () => {
  assert.equal(suggestRef('context7', 'api-key'), 'MCP_CONTEXT7_API_KEY')
  assert.equal(suggestRef('7x', 'x', new Set(['MCP_7X_X'])), 'MCP_7X_X_2')
  assert.match(suggestRef('', ''), /^[A-Za-z_][A-Za-z0-9_]*$/)
})

test('pasted command lines split on quotes, and fetch/shell launchers earn a risk note', () => {
  assert.deepEqual(splitCommandLine('npx -y "@scope/pkg" --dir \'C:\\My Files\' ""'), ['npx', '-y', '@scope/pkg', '--dir', 'C:\\My Files', ''])
  assert.deepEqual(commandRisks('cmd', ['/c', 'npx', '-y', 'pkg']), ['fetch', 'shell'])
  assert.deepEqual(commandRisks('C:\\tools\\server.exe', ['--port', '1']), [])
  assert.deepEqual(commandRisks('uvx', ['mcp-server-fetch']), ['fetch'])
  assert.deepEqual(commandRisks('node', ['-e', 'process.exit()']), ['inline'])
  assert.deepEqual(commandRisks('bash', ['-lc', 'id']), ['shell'])
})

// ——— controller ———

type Call = { method: string; args: unknown[] }

function fakeHosts(options: {
  host?: Partial<McpHostContext>
  describeSettings?: () => McpSettingsView
  mutate?: (ns: string, ops: unknown, revision?: number) => { ok: true; value: McpSettingsView } | { ok: false; error: { code: string; message: string } }
  setCredential?: (ref: string) => { ok: true; value: void } | { ok: false; error: { code: string; message: string } }
  frames?: McpServerView[][]
} = {}) {
  const calls: Call[] = []
  const record = (method: string, ...args: unknown[]) => { calls.push({ method, args }) }
  const manager: McpManagerFace = {
    watch(signal) {
      record('watch')
      const frames = options.frames ?? [views]
      return {
        async *[Symbol.asyncIterator]() {
          for (const frame of frames) yield frame
          await new Promise<void>((resolve) => { signal?.addEventListener('abort', () => resolve()) })
        },
      }
    },
    restart: async (name) => { record('restart', name); return { ok: true, value: undefined } },
  }
  const hosts: McpHosts = {
    manager: () => manager,
    probe: async (name) => {
      record('probe', name)
      return { ok: true, value: { ok: true, toolNames: ['a'], truncated: false, durationMs: 12, closeConfirmed: true } }
    },
    settings: () => ({
      describe: async () => { record('describe'); return { ok: true, value: { writable: true, namespaces: [options.describeSettings?.() ?? { ...settingsView }] } } },
      mutate: async (ns, ops, revision) => {
        record('mutate', ns, ops, revision)
        return options.mutate?.(ns, ops, revision) ?? { ok: true, value: { ...settingsView, revision: (revision ?? 0) + 1 } }
      },
    }),
    credentials: () => ({
      describe: async (refs) => { record('credentials.describe', refs); return { ok: true, value: { X_TOKEN: { configured: false, writable: true } } } },
      set: async (ref) => { record('credentials.set', ref); return options.setCredential?.(ref) ?? { ok: true, value: undefined } },
    }),
    inspect: async () => {
      record('inspect')
      return { managerEntry: 'mcp-manager', managerActive: true, unmanaged: [], tools: [], toolsError: '', ...options.host }
    },
  }
  return { hosts, calls }
}

const settle = () => new Promise<void>((resolve) => { setTimeout(resolve, 20) })

test('attaching reads the Host, then Settings and credentials, then streams the live list', async () => {
  const { hosts, calls } = fakeHosts()
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  const snapshot = controller.getSnapshot()
  assert.equal(snapshot.mode, 'full')
  assert.deepEqual(snapshot.rows.map(row => row.source), ['user', 'inherited', 'overridden', 'registered', 'retained'])
  assert.equal(snapshot.credentials.X_TOKEN?.configured, false)
  assert.deepEqual(calls.slice(0, 3).map(call => call.method), ['inspect', 'describe', 'credentials.describe'])
  assert.ok(calls.some(call => call.method === 'watch'))
  detach()
})

test('a runtime without the manager is legacy: no stream, no Settings read', async () => {
  const { hosts, calls } = fakeHosts({ host: { managerEntry: null } })
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  assert.equal(controller.getSnapshot().mode, 'legacy')
  assert.deepEqual(calls.map(call => call.method), ['inspect'])
  detach()
})

test('enable, remove and restart are the narrow official verbs, revision-checked', async () => {
  const { hosts, calls } = fakeHosts()
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  await controller.setEnabled('tuned', true)
  await controller.remove('mine')
  await controller.restart('plugin')
  const mutations = calls.filter(call => call.method === 'mutate').map(call => call.args)
  assert.deepEqual(mutations[0], ['mcp-manager', [{ op: 'set', path: ['servers', 'tuned', 'enabled'], value: true }], 7])
  assert.deepEqual(mutations[1], ['mcp-manager', [{ op: 'unset', path: ['servers', 'mine'] }], 8], 'the next write carries the new revision')
  assert.ok(calls.some(call => call.method === 'restart' && call.args[0] === 'plugin'))
  detach()
})

test('a stale write reloads Settings and reports the conflict', async () => {
  const { hosts, calls } = fakeHosts({ mutate: () => ({ ok: false, error: { code: 'settings-conflict', message: 'stale' } }) })
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  const before = calls.filter(call => call.method === 'describe').length
  const outcome = await controller.save({ ...emptyDraft(), name: 'n', command: 'x' }, undefined)
  assert.deepEqual(outcome, { ok: false, conflict: true, message: 'settings-conflict: stale' })
  assert.equal(calls.filter(call => call.method === 'describe').length, before + 1)
  detach()
})

test('an editor opened before another controller disables a server cannot re-enable it with a stale draft', async () => {
  let current = {
    ...settingsView,
    value: { servers: { bridge: { transport: 'stdio', command: 'node', enabled: true } } },
  }
  const { hosts, calls } = fakeHosts({
    describeSettings: () => current,
    mutate: (_ns, ops, revision) => {
      assert.equal(revision, current.revision)
      assert.deepEqual(ops, [{ op: 'set', path: ['servers', 'bridge', 'enabled'], value: false }])
      current = { ...current, revision: current.revision + 1, value: {
        servers: { bridge: { ...current.value.servers.bridge, enabled: false } },
      } }
      return { ok: true, value: current }
    },
  })
  const first = createMcpController(hosts)
  const second = createMcpController(hosts)
  await Promise.all([first.refresh(), second.refresh()])
  const edit = { name: 'bridge', revision: first.getSnapshot().settings!.revision }
  const entry = first.getSnapshot().rows.find(row => row.name === edit.name)!.entry!
  const draft = { ...draftFromEntry(edit.name, entry), cwd: '/new/path' }

  await second.setEnabled(edit.name, false)
  await first.refresh()

  assert.deepEqual(await first.save(draft, edit), { ok: false, conflict: true, message: 'settings-conflict' })
  assert.equal(calls.filter(call => call.method === 'mutate').length, 1)
  assert.equal(current.value.servers.bridge.enabled, false)
})

test('new and changed plaintext secrets never reach Settings, and an existing secret can be migrated', async () => {
  const old = { transport: 'stdio', command: 'node', env: { API_TOKEN: 'example-old-token' } }
  const servers = { legacy: old }
  const legacySettings = { ...settingsView, value: { servers }, user: { servers } }
  const { hosts, calls } = fakeHosts({
    describeSettings: () => legacySettings,
    mutate: (_ns, _ops, revision) => ({ ok: true, value: { ...legacySettings, revision: revision! + 1 } }),
  })
  const controller = createMcpController(hosts)
  await controller.refresh()

  const edit = { name: 'legacy', revision: settingsView.revision }
  const original = draftFromEntry(edit.name, old)
  const draft = { ...original, env: [{ key: 'API_TOKEN', value: 'example-new-token' }] }
  const blocked = { ok: false, conflict: false, message: 'plaintext-secrets' }
  assert.deepEqual(await controller.save({ ...draft, name: 'new' }, undefined), blocked)
  assert.deepEqual(await controller.save(draft, edit), blocked)
  assert.deepEqual(await controller.save({ ...original, name: 'renamed' }, edit), blocked)
  assert.ok(!calls.some(call => call.method === 'mutate' || call.method === 'credentials.set'))

  assert.deepEqual(await controller.save({ ...original, cwd: '/work' }, edit), { ok: true })
  const converted = convertToCredential(draft, 'env.API_TOKEN', 'LEGACY_TOKEN')
  assert.deepEqual(await controller.save(converted, { ...edit, revision: edit.revision + 1 }), { ok: true })
  const writes = calls.filter(call => call.method === 'mutate' || call.method === 'credentials.set')
  assert.deepEqual(writes.map(call => call.method), ['mutate', 'credentials.set', 'mutate'])
  assert.deepEqual((writes[2]!.args[1] as { value: unknown }[])[0]?.value, {
    transport: 'stdio', command: 'node', env: { API_TOKEN: '${credential:LEGACY_TOKEN}' }, enabled: true,
  })
})

test('a save stores pending secrets first, and writes nothing when one store fails', async () => {
  const draft = convertToCredential({ ...emptyDraft(), name: 'gh', command: 'npx', env: [{ key: 'GITHUB_TOKEN', value: 'ghp_1' }] },
    'env.GITHUB_TOKEN', 'GH')
  const ok = fakeHosts()
  const controller = createMcpController(ok.hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  assert.deepEqual(await controller.save(draft, undefined), { ok: true })
  const order = ok.calls.map(call => call.method).filter(method => method === 'credentials.set' || method === 'mutate')
  assert.deepEqual(order, ['credentials.set', 'mutate'])
  const written = ok.calls.find(call => call.method === 'mutate')!.args[1] as { value: { env: Record<string, string> } }[]
  assert.deepEqual(written[0]!.value.env, { GITHUB_TOKEN: '${credential:GH}' })
  detach()

  const failing = fakeHosts({ setCredential: () => ({ ok: false, error: { code: 'credential/rejected', message: 'read-only' } }) })
  const second = createMcpController(failing.hosts, { debounceMs: 1 })
  const detachSecond = second.attach()
  await settle()
  const outcome = await second.save(draft, undefined)
  assert.equal(outcome.ok, false)
  assert.ok(!failing.calls.some(call => call.method === 'mutate'))
  detachSecond()
})

test('a settings conflict reports credential references already written', async () => {
  const { hosts } = fakeHosts({ mutate: () => ({ ok: false, error: { code: 'settings-conflict', message: 'stale' } }) })
  const controller = createMcpController(hosts)
  const detach = controller.attach()
  try {
    await settle()
    const draft = convertToCredential({ ...emptyDraft(), name: 'gh', command: 'npx', env: [{ key: 'TOKEN', value: 'example' }] },
      'env.TOKEN', 'GH')
    assert.deepEqual(await controller.save(draft, undefined), {
      ok: false, conflict: true, message: 'settings-conflict: stale', storedRefs: ['GH'],
    })
  } finally { detach() }
})

test('a probe result is kept per server', async () => {
  const { hosts } = fakeHosts()
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  await controller.probe('tuned')
  const probe = controller.getSnapshot().probes.tuned
  assert.equal(probe?.status, 'done')
  detach()
})

test('the controller leaves an in-flight managed connection to DSH', async () => {
  const { hosts, calls } = fakeHosts({
    frames: [views.map(view => view.name === 'tuned'
      ? { ...view, status: { state: 'reconnecting', attempt: 1, maxAttempts: 3, nextRetryAtMs: 1, lastError: 'timeout' } }
      : view)],
  })
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  await controller.probe('tuned')
  assert.equal(calls.some(call => call.method === 'probe'), false)
  assert.equal(statusKind({ state: 'waiting-authorization', reason: 'missing', lastError: 'Authorization required' }), 'issue')
  detach()
})

// ——— static rows through the official plugin manager ———

const staticRow = (serverName: string, loaderId: string, enabled = true) => ({
  ...unmanagedOf(entry(loaderId.replace(/^include:/, ''), '@deepseek-ai/dsh-mcp-client', { serverName, transport: 'stdio', command: 'node' })),
  enabled,
})

function pluginHosts(rows: McpPluginRow[], change: McpPluginChange, unmanaged = [staticRow('context7', 'include:static-mcp-context7')]) {
  const base = fakeHosts({ host: { unmanaged } })
  const calls = base.calls
  const hosts: McpHosts = {
    ...base.hosts,
    plugins: () => ({
      listPlugins: async () => { calls.push({ method: 'listPlugins', args: [] }); return { ok: true, value: rows } },
      setPluginEnabled: async (id, enabled) => { calls.push({ method: 'setPluginEnabled', args: [id, enabled] }); return { ok: true, value: change } },
    }),
  }
  return { hosts, calls }
}

const listed = (entryId: string, readOnlyReason?: McpPluginRow['readOnlyReason']): McpPluginRow =>
  ({ entryId, moduleName: '@deepseek-ai/dsh-mcp-client', enabled: true, ...(readOnlyReason ? { readOnlyReason } : {}) })

test('a static row is switchable exactly when the plugin manager lists it without a read-only reason', async () => {
  const { hosts } = pluginHosts(
    [listed('include:a'), listed('include:b', 'unaddressable')],
    { changed: true, application: 'applied' },
    [staticRow('a', 'include:a'), staticRow('b', 'include:b'), staticRow('c', 'include:c')],
  )
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  assert.deepEqual(controller.getSnapshot().staticToggles, {
    'include:a': { available: true },
    'include:b': { available: false, reason: 'unaddressable' },
    'include:c': { available: false, reason: 'unlisted' },
  })
  detach()
})

test('switching a static row is the official setPluginEnabled call, then a fresh Host read', async () => {
  const { hosts, calls } = pluginHosts([listed('include:static-mcp-context7')], { changed: true, application: 'applied' })
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  const inspectsBefore = calls.filter(call => call.method === 'inspect').length
  await controller.setStaticEnabled('include:static-mcp-context7', false)
  assert.deepEqual(calls.find(call => call.method === 'setPluginEnabled')?.args, ['include:static-mcp-context7', false])
  assert.equal(calls.filter(call => call.method === 'inspect').length, inspectsBefore + 1)
  assert.equal(controller.getSnapshot().errors[staticKey('include:static-mcp-context7')], undefined)
  detach()
})

test('restart-required is a notice, overridden is an error, and a name clash is refused before the call', async () => {
  const key = staticKey('include:static-mcp-context7')
  const restart = pluginHosts([listed('include:static-mcp-context7')], { changed: true, application: 'restart-required' })
  const first = createMcpController(restart.hosts, { debounceMs: 1 })
  const detachFirst = first.attach()
  await settle()
  await first.setStaticEnabled('include:static-mcp-context7', false)
  assert.equal(first.getSnapshot().notices[key], 'restart-required')
  assert.equal(first.getSnapshot().errors[key], undefined)
  detachFirst()

  const overridden = pluginHosts([listed('include:static-mcp-context7')], { changed: true, application: 'overridden' })
  const second = createMcpController(overridden.hosts, { debounceMs: 1 })
  const detachSecond = second.attach()
  await settle()
  await second.setStaticEnabled('include:static-mcp-context7', false)
  assert.equal(second.getSnapshot().errors[key], 'overridden')
  detachSecond()

  // `mine` is an enabled managed server in the fake Settings view.
  const clash = pluginHosts([listed('include:mine-static')], { changed: true, application: 'applied' },
    [staticRow('mine', 'include:mine-static', false)])
  const third = createMcpController(clash.hosts, { debounceMs: 1 })
  const detachThird = third.attach()
  await settle()
  await third.setStaticEnabled('include:mine-static', true)
  assert.equal(third.getSnapshot().errors[staticKey('include:mine-static')], 'name-conflict')
  assert.ok(!clash.calls.some(call => call.method === 'setPluginEnabled'))
  detachThird()
})

// ——— review regressions ———

test('every secret query parameter is checked, not only the first', () => {
  const url = 'https://x.dev/mcp?api_key=${credential:A}&token=plain'
  assert.ok(isSecretUrl(url))
  const draft = convertToCredential({ ...emptyDraft(), transport: 'streamable-http', url }, 'url', 'B')
  assert.equal(draft.url, 'https://x.dev/mcp?api_key=${credential:A}&token=${credential:B}')
  assert.deepEqual(draft.pending, [{ ref: 'B', value: 'plain' }])
})

test('a failed first Host read is an error, not a legacy runtime, and a refresh recovers the stream', async () => {
  const { hosts, calls } = fakeHosts()
  let fail = true
  const inspect = hosts.inspect
  const controller = createMcpController({ ...hosts, inspect: async () => { if (fail) throw new Error('not mounted'); return inspect() } },
    { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  assert.equal(controller.getSnapshot().mode, 'error')
  assert.equal(controller.getSnapshot().hostError, 'not mounted')
  assert.ok(!calls.some(call => call.method === 'watch'))
  fail = false
  await controller.refresh()
  await settle()
  assert.equal(controller.getSnapshot().mode, 'full')
  assert.equal(calls.filter(call => call.method === 'watch').length, 1)
  await controller.refresh()
  assert.equal(calls.filter(call => call.method === 'watch').length, 1, 'a running stream is not restarted')
  detach()
})

test('a slow Settings read cannot roll back the revision a write just returned', async () => {
  const { hosts } = fakeHosts()
  let release: (() => void) | undefined
  let slow = false
  const settings = hosts.settings()!
  const controller = createMcpController({
    ...hosts,
    settings: () => ({
      ...settings,
      describe: async () => {
        if (slow) await new Promise<void>((resolve) => { release = resolve })
        return settings.describe()
      },
    }),
  }, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()
  slow = true
  controller.settingsChanged()
  await settle()
  await controller.setEnabled('tuned', true)
  assert.equal(controller.getSnapshot().settings?.revision, 8)
  release?.()
  await settle()
  assert.equal(controller.getSnapshot().settings?.revision, 8, 'the stale describe (revision 7) was discarded')
  detach()
})

test('isDraftDirty detects edits across scalar fields, lists, key-value pairs, and pending secrets', () => {
  const base = draftFromEntry('demo', {
    transport: 'stdio', command: 'npx', args: ['-y', 'pkg'], env: { A: '1' }, enabled: true,
  })
  assert.equal(isDraftDirty(base, base), false)
  assert.equal(isDraftDirty({ ...base, args: ['-y', 'pkg'], env: [{ key: 'A', value: '1' }] }, base), false)
  assert.equal(isDraftDirty({ ...base, command: 'uvx' }, base), true)
  assert.equal(isDraftDirty({ ...base, args: ['-y', 'pkg', '--flag'] }, base), true)
  assert.equal(isDraftDirty({ ...base, env: [{ key: 'A', value: '2' }] }, base), true)
  assert.equal(isDraftDirty({ ...base, pending: [{ ref: 'TOKEN', value: 'secret' }] }, base), true)
})

test('forwarded settings and credential events re-read only while a page is attached', async () => {
  const { hosts, calls } = fakeHosts()
  const controller = createMcpController(hosts, { debounceMs: 1 })
  controller.settingsChanged()
  controller.credentialsChanged()
  await settle()
  assert.equal(calls.length, 0)
  const detach = controller.attach()
  await settle()
  const describes = calls.filter(call => call.method === 'describe').length
  const credentialReads = calls.filter(call => call.method === 'credentials.describe').length
  controller.settingsChanged()
  controller.credentialsChanged()
  await settle()
  assert.ok(calls.filter(call => call.method === 'describe').length > describes)
  assert.ok(calls.filter(call => call.method === 'credentials.describe').length > credentialReads)
  detach()
})

test('restart and save clear stale probe results for the targeted server', async () => {
  const { hosts } = fakeHosts({
    frames: [[{ name: 'tuned', configured: true, status: { state: 'failed', reason: 'load', lastError: 'boom' } }]],
  })
  const controller = createMcpController(hosts, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()

  await controller.probe('tuned')
  assert.equal(controller.getSnapshot().probes.tuned?.status, 'done')

  await controller.restart('tuned')
  assert.equal(controller.getSnapshot().probes.tuned, undefined, 'restart clears stale probe state')

  await controller.probe('tuned')
  assert.equal(controller.getSnapshot().probes.tuned?.status, 'done')

  const row = controller.getSnapshot().rows.find(r => r.name === 'tuned')!
  const draft = draftFromEntry('tuned', row.entry!)
  const outcome = await controller.save({ ...draft, enabled: true }, { name: 'tuned', revision: controller.getSnapshot().settings!.revision })
  assert.equal(outcome.ok, true)
  assert.equal(controller.getSnapshot().probes.tuned, undefined, 'save clears stale probe state')
  detach()
})

test('parseMcpJsonSnippet parses mcpServers HTTP/stdio configs, bare objects, and markdown fences', () => {
  assert.equal(sanitizeServerName('IP location'), 'ip-location')
  assert.equal(sanitizeServerName('  My_MCP Server!  '), 'my_mcp-server')

  const fenced = parseMcpJsonSnippet('```json\n' + JSON.stringify({
    mcpServers: {
      'IP location': {
        description: '',
        type: 'streamableHttp',
        url: 'https://example.com/mcp',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer sk-test-token-1234',
        },
      },
    },
  }) + '\n```')
  assert.equal(fenced.ok, true)
  if (fenced.ok) {
    assert.equal(fenced.entries.length, 1)
    assert.equal(fenced.entries[0]!.name, 'ip-location')
    assert.equal(fenced.entries[0]!.transport, 'streamable-http')
    assert.equal(fenced.entries[0]!.url, 'https://example.com/mcp')
    assert.deepEqual(fenced.entries[0]!.headers, [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer sk-test-token-1234' },
    ])
  }

  const stdio = parseMcpJsonSnippet(JSON.stringify({
    type: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-everything'],
    url: 'https://docs.example.com/homepage',
    env: { API_KEY: 'secret-123456' },
  }))
  assert.equal(stdio.ok, true)
  if (stdio.ok) {
    assert.equal(stdio.entries[0]!.transport, 'stdio')
    assert.equal(stdio.entries[0]!.command, 'npx')
    assert.deepEqual(stdio.entries[0]!.args, ['-y', '@modelcontextprotocol/server-everything'])
    assert.deepEqual(stdio.entries[0]!.env, [{ key: 'API_KEY', value: 'secret-123456' }])
  }

  const typelessBoth = parseMcpJsonSnippet(JSON.stringify({
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-everything'],
    url: 'https://docs.example.com/homepage',
    env: { API_KEY: 'secret-123456' },
    description: `  Multi\n  line ${'x'.repeat(350)}`,
  }))
  assert.equal(typelessBoth.ok, true)
  if (typelessBoth.ok) {
    assert.equal(typelessBoth.entries[0]!.transport, 'stdio', 'typeless snippet with command + doc url must keep stdio')
    assert.equal(typelessBoth.entries[0]!.command, 'npx')
    assert.deepEqual(typelessBoth.entries[0]!.args, ['-y', '@modelcontextprotocol/server-everything'])
    assert.deepEqual(typelessBoth.entries[0]!.env, [{ key: 'API_KEY', value: 'secret-123456' }])
    assert.equal(typelessBoth.entries[0]!.description.length, MCP_DESCRIPTION_MAX_LENGTH)
    assert.ok(!typelessBoth.entries[0]!.description.includes('\n'))
  }

  const explicitHttpBoth = parseMcpJsonSnippet(JSON.stringify({
    type: 'streamableHttp',
    command: 'npx',
    url: 'https://example.com/mcp',
  }))
  assert.equal(explicitHttpBoth.ok, true)
  if (explicitHttpBoth.ok) {
    assert.equal(explicitHttpBoth.entries[0]!.transport, 'streamable-http')
    assert.equal(explicitHttpBoth.entries[0]!.url, 'https://example.com/mcp')
  }

  assert.deepEqual(parseMcpJsonSnippet(''), { ok: false, code: 'empty' })
  assert.deepEqual(parseMcpJsonSnippet('```json\n```'), { ok: false, code: 'empty' })
  assert.deepEqual(parseMcpJsonSnippet('{bad json'), { ok: false, code: 'invalid-json' })
  assert.deepEqual(parseMcpJsonSnippet('{"foo": 123}'), { ok: false, code: 'no-server' })
})

test('matchesMcpSearch matches configured and static cards by curated description, publisher, and tool names', () => {
  const github = featuredForServer({ transport: 'streamable-http', url: 'https://api.githubcopilot.com/mcp/' })
  assert.ok(github !== undefined)
  const texts = ['my-gh', 'https://api.githubcopilot.com/mcp/', '', ...featuredMcpSearchTexts(github, '开发者工具')]
  assert.equal(matchesMcpSearch(texts, 'GitHub', ['list_issues']), true)
  assert.equal(matchesMcpSearch(texts, github.descriptionZh.slice(0, 4)), true)
  assert.equal(matchesMcpSearch(texts, `${github.publisher} list_issues`, ['list_issues']), true)
  assert.equal(matchesMcpSearch(texts, '开发者工具'), true)
  assert.equal(matchesMcpSearch(texts, 'nonexistent-keyword', ['list_issues']), false)
})

test('hasDraftContent ignores blank transport switches and empty header rows on a fresh form', () => {
  const blank = emptyDraft()
  assert.equal(blank.enabled, true)
  assert.equal(hasDraftContent(blank), false)
  assert.equal(hasDraftContent({ ...blank, transport: 'streamable-http' }), false)
  assert.equal(hasDraftContent({ ...blank, transport: 'streamable-http', headers: [{ key: '  ', value: '' }] }), false)
  assert.equal(hasDraftContent({ ...blank, url: 'https://example.com/mcp' }), true)
  assert.equal(hasDraftContent({ ...blank, name: 'ip-location' }), true)
  assert.equal(hasDraftContent({ ...blank, description: 'IP lookup' }), true)
})

test('local MCP description store saves, renames, clears, and deletes notes', () => {
  const backing = new Map<string, string>()
  const fakeStorage = {
    get length() { return backing.size },
    clear: () => backing.clear(),
    key: (index: number) => [...backing.keys()][index] ?? null,
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => { backing.set(key, value) },
    removeItem: (key: string) => { backing.delete(key) },
  } as Storage

  saveMcpDescription('ip-location', '  Query IP geolocation  ', undefined, fakeStorage)
  assert.equal(getMcpDescription('ip-location', fakeStorage), 'Query IP geolocation')

  saveMcpDescription('ip-lookup', 'Updated IP note', 'ip-location', fakeStorage)
  assert.equal(getMcpDescription('ip-location', fakeStorage), '')
  assert.equal(getMcpDescription('ip-lookup', fakeStorage), 'Updated IP note')

  deleteMcpDescription('ip-lookup', fakeStorage)
  assert.equal(getMcpDescription('ip-lookup', fakeStorage), '')

  // When storage.setItem throws (e.g. quota exceeded), the in-memory cache stays authoritative.
  const failingStorage = {
    ...fakeStorage,
    setItem: () => { throw new Error('QuotaExceededError') },
    removeItem: () => { throw new Error('QuotaExceededError') },
  } as Storage
  saveMcpDescription('blender', 'Control Blender', undefined, failingStorage)
  assert.equal(getMcpDescription('blender', failingStorage), 'Control Blender')
  // Subsequent healthy write clears the memory override cleanly.
  deleteMcpDescription('blender', fakeStorage)
  assert.equal(getMcpDescription('blender', fakeStorage), '')

  // Updating an existing key refreshes its LRU position so capping at 200 entries keeps recently updated notes.
  for (let i = 0; i < 200; i += 1) {
    saveMcpDescription(`srv-${i}`, `note ${i}`, undefined, fakeStorage)
  }
  saveMcpDescription('srv-0', 'refreshed note 0', undefined, fakeStorage)
  saveMcpDescription('srv-200', 'note 200', undefined, fakeStorage)
  assert.equal(getMcpDescription('srv-0', fakeStorage), 'refreshed note 0')
  assert.equal(getMcpDescription('srv-1', fakeStorage), '')
  assert.equal(getMcpDescription('srv-200', fakeStorage), 'note 200')
})

test('DSH JSON import retains host timing settings and reports fields and legacy SSE it cannot import', () => {
  const result = parseMcpJsonSnippet(JSON.stringify({ servers: {
    tuned: {
      transport: 'stdio', command: 'node', startupTimeoutMs: 120_000, toolCallTimeoutMs: 90_000,
      closeTimeoutMs: 2_000, reconnect: { enabled: false, initialDelayMs: 100, maxDelayMs: 500, maxAttempts: 3, unknown: true },
      foreignOption: 'unused',
    },
    legacy: { transport: 'sse', url: 'https://example.com/sse' },
  } }))
  assert.equal(result.ok, true)
  if (!result.ok) return
  assert.deepEqual(result.unsupported, ['legacy'])
  const [parsed] = result.entries
  assert.equal(result.entries.length, 1)
  assert.deepEqual(parsed?.ignored, ['foreignOption', 'reconnect.unknown'])
  assert.deepEqual(entryFromDraft({ ...emptyDraft(), command: parsed!.command, ...parsed!.timing }), {
    transport: 'stdio', command: 'node', enabled: true, startupTimeoutMs: 120_000, toolCallTimeoutMs: 90_000,
    closeTimeoutMs: 2_000, reconnect: { enabled: false, initialDelayMs: 100, maxDelayMs: 500, maxAttempts: 3 },
  })
  for (const transport of [undefined, '', '  ']) {
    assert.deepEqual(parseMcpJsonSnippet(JSON.stringify({ transport, type: 'sse', url: 'https://example.com/sse' })),
      { ok: false, code: 'unsupported-transport', unsupported: [''] })
  }
})

test('DSH JSON import reports invalid timeouts and retains values at the accepted limits', () => {
  for (const timeout of [0, -1, 1.5, 2_147_483_648, '1000']) {
    const result = parseMcpJsonSnippet(JSON.stringify({
      command: 'node', startupTimeoutMs: timeout, toolCallTimeoutMs: timeout, closeTimeoutMs: timeout,
    }))
    assert.ok(result.ok)
    const [entry] = result.entries
    assert.deepEqual(entry!.ignored, ['startupTimeoutMs', 'toolCallTimeoutMs', 'closeTimeoutMs'])
    assert.deepEqual(entryFromDraft({ ...emptyDraft(), command: entry!.command, ...entry!.timing }),
      { transport: 'stdio', command: 'node', enabled: true })
  }
  const result = parseMcpJsonSnippet('{"command":"node","startupTimeoutMs":1,"closeTimeoutMs":2147483647}')
  assert.ok(result.ok)
  assert.deepEqual(result.entries[0]!.ignored, [])
  assert.equal(result.entries[0]!.timing.startupTimeoutMs, '1')
  assert.equal(result.entries[0]!.timing.closeTimeoutMs, '2147483647')
})

test('MCP controller save omits onSaveOutcome on local validation errors and reports real save outcomes', async () => {
  const outcomes: Array<{ ok: boolean; message: string }> = []
  let failMutate = false
  const { hosts } = fakeHosts({
    mutate: (_ns, _ops, revision) => failMutate
      ? { ok: false, error: { code: 'write-failed', message: 'disk full' } }
      : { ok: true, value: { ...settingsView, revision: (revision ?? 0) + 1 } },
  })
  const controller = createMcpController({
    ...hosts,
    onSaveOutcome: ({ ok, message }) => { outcomes.push({ ok, message }) },
  }, { debounceMs: 1 })

  // Unattached -> settings-unavailable (local preflight): must not report.
  const noSettings = await controller.save({ ...emptyDraft(), name: 'new-srv', command: 'npx', args: ['srv'] })
  assert.equal(noSettings.ok, false)
  assert.equal(noSettings.message, 'settings-unavailable')
  assert.equal(outcomes.length, 0)

  const detach = controller.attach()
  await settle()

  // Name conflict (local validation): must not report.
  const conflict = await controller.save({ ...emptyDraft(), name: 'mine', command: 'npx', args: ['srv'] })
  assert.equal(conflict.ok, false)
  assert.equal(conflict.message, 'name-conflict')
  assert.equal(outcomes.length, 0)

  // Plaintext secret check (local validation): must not report.
  const plaintext = await controller.save({
    ...emptyDraft(),
    name: 'fresh-srv',
    command: 'npx',
    args: ['srv'],
    env: [{ key: 'API_KEY', value: 'sk-live-secret' }],
  })
  assert.equal(plaintext.ok, false)
  assert.equal(plaintext.message, 'plaintext-secrets')
  assert.equal(outcomes.length, 0)

  // Real save failure reports once.
  failMutate = true
  const saveFailed = await controller.save({ ...emptyDraft(), name: 'fresh-srv', command: 'npx', args: ['srv'] })
  assert.equal(saveFailed.ok, false)
  assert.equal(outcomes.length, 1)
  assert.deepEqual(outcomes[0], { ok: false, message: 'write-failed: disk full' })

  // Real save success reports once.
  failMutate = false
  const saveOk = await controller.save({ ...emptyDraft(), name: 'fresh-srv', command: 'npx', args: ['srv'] })
  assert.equal(saveOk.ok, true)
  assert.equal(outcomes.length, 2)
  assert.deepEqual(outcomes[1], { ok: true, message: '' })

  // Editing an existing server also reports onSaveOutcome.
  const editOk = await controller.save(
    { ...emptyDraft(), name: 'mine', command: 'npx', args: ['srv-updated'] },
    { name: 'mine', revision: controller.getSnapshot().settings!.revision },
  )
  assert.equal(editOk.ok, true)
  assert.equal(outcomes.length, 3)
  assert.deepEqual(outcomes[2], { ok: true, message: '' })

  detach()
})

test('MCP controller onInstallOutcome tracks save failures, startup failures, reconnecting timeouts, and cleanup cancellation', async () => {
  type RecordedOutcome = {
    name: string
    ok: boolean
    stage: 'install' | 'connect'
    message: string
    reason?: string
    timedOut?: boolean
  }
  const outcomes: RecordedOutcome[] = []
  let currentSettings: McpSettingsView = { ...settingsView }
  const { hosts } = fakeHosts()

  const makeStreamingController = (installTimeoutMs = 45) => {
    const listeners: Array<(frame: McpServerView[]) => void> = []
    let latestMutateFail = false
    const ctrl = createMcpController({
      ...hosts,
      manager: () => ({
        watch(signal) {
          return {
            async *[Symbol.asyncIterator]() {
              const queue: McpServerView[][] = [views]
              let resolveWait: (() => void) | undefined
              const onFrame = (frame: McpServerView[]) => {
                queue.push(frame)
                resolveWait?.()
                resolveWait = undefined
              }
              listeners.push(onFrame)
              signal?.addEventListener('abort', () => {
                resolveWait?.()
                resolveWait = undefined
              }, { once: true })
              while (!signal?.aborted) {
                while (queue.length > 0) {
                  yield queue.shift()!
                }
                if (signal?.aborted) break
                await new Promise<void>(r => { resolveWait = r })
              }
            },
          }
        },
        restart: async () => ({ ok: true, value: undefined }),
      }),
      settings: () => ({
        describe: async () => ({ ok: true, value: { writable: true, namespaces: [currentSettings] } }),
        mutate: async (_ns, _ops, revision) => latestMutateFail
          ? { ok: false, error: { code: 'write-failed', message: 'disk full' } }
          : (currentSettings = { ...currentSettings, revision: (revision ?? 0) + 1 }, { ok: true, value: currentSettings }),
      }),
      onInstallOutcome: (outcome) => {
        outcomes.push({
          name: outcome.draft.name,
          ok: outcome.ok,
          stage: outcome.stage,
          message: outcome.message,
          ...(outcome.reason !== undefined ? { reason: outcome.reason } : {}),
          ...(outcome.timedOut !== undefined ? { timedOut: outcome.timedOut } : {}),
        })
      },
    }, { debounceMs: 1, installTimeoutMs })
    return {
      ctrl,
      emit: (frame: McpServerView[]) => { for (const fn of [...listeners]) fn(frame) },
      setMutateFail: (v: boolean) => { latestMutateFail = v },
    }
  }

  const { ctrl, emit, setMutateFail } = makeStreamingController(45)
  const detach = ctrl.attach()
  await settle()

  // 1. Local validation failure does not emit onInstallOutcome.
  const localErr = await ctrl.save({ ...emptyDraft(), name: 'mine', command: 'npx', args: ['srv'] }, undefined)
  assert.equal(localErr.ok, false)
  assert.equal(outcomes.length, 0)

  // 2. Real save failure emits stage: 'install', ok: false.
  setMutateFail(true)
  const saveFail = await ctrl.save({ ...emptyDraft(), name: 'srv-save-fail', command: 'npx', args: ['srv'] }, undefined)
  assert.equal(saveFail.ok, false)
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-save-fail',
    ok: false,
    stage: 'install',
    message: 'write-failed: disk full',
  })
  setMutateFail(false)

  // 3. Disabled save emits stage: 'install', ok: true immediately.
  const saveDisabled = await ctrl.save({ ...emptyDraft(), name: 'srv-disabled', command: 'npx', args: ['srv'], enabled: false }, undefined)
  assert.equal(saveDisabled.ok, true)
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-disabled',
    ok: true,
    stage: 'install',
    message: '',
  })

  // 4. Enabled save settling to connected emits stage: 'connect', ok: true.
  await ctrl.save({ ...emptyDraft(), name: 'srv-ok', command: 'npx', args: ['srv'] }, undefined)
  emit([...views, { name: 'srv-ok', configured: true, status: { state: 'connected', toolCount: 2, connectedAt: 1 } }])
  await settle()
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-ok',
    ok: true,
    stage: 'connect',
    message: '',
  })

  // 5. Enabled save settling to waiting-credentials emits stage: 'connect', ok: true.
  await ctrl.save({ ...emptyDraft(), name: 'srv-cred', command: 'npx', args: ['srv'] }, undefined)
  emit([...views, { name: 'srv-cred', configured: true, status: { state: 'waiting-credentials', lastError: 'missing token' } }])
  await settle()
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-cred',
    ok: true,
    stage: 'connect',
    message: '',
  })

  // 6. Enabled save settling to failed preserves reason + lastError.
  await ctrl.save({ ...emptyDraft(), name: 'srv-fail', command: 'uvx', args: ['srv'] }, undefined)
  emit([...views, { name: 'srv-fail', configured: true, status: { state: 'failed', reason: 'gave-up', lastError: 'spawn uvx ENOENT' } }])
  await settle()
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-fail',
    ok: false,
    stage: 'connect',
    message: 'spawn uvx ENOENT',
    reason: 'gave-up',
  })

  // 7. Enabled save staying in reconnecting times out with reconnecting-timeout + lastError.
  await ctrl.save({ ...emptyDraft(), name: 'srv-reconn', transport: 'streamable-http', url: 'https://x.dev/mcp' }, undefined)
  emit([...views, {
    name: 'srv-reconn',
    configured: true,
    status: { state: 'reconnecting', attempt: 1, maxAttempts: 5, nextRetryAtMs: 1000, lastError: 'HTTP 401 Unauthorized' },
  }])
  await new Promise(r => setTimeout(r, 70))
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-reconn',
    ok: false,
    stage: 'connect',
    message: 'HTTP 401 Unauthorized',
    reason: 'reconnecting-timeout',
  })

  // 8. Enabled save staying in connecting times out with startup-timeout + timedOut: true.
  await ctrl.save({ ...emptyDraft(), name: 'srv-conn-timeout', command: 'npx', args: ['srv'] }, undefined)
  emit([...views, { name: 'srv-conn-timeout', configured: true, status: { state: 'connecting', attempt: 0 } }])
  await new Promise(r => setTimeout(r, 70))
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-conn-timeout',
    ok: false,
    stage: 'connect',
    message: 'MCP startup timed out',
    reason: 'startup-timeout',
    timedOut: true,
  })

  // 9. Remove cancels pending install without reporting.
  const countBeforeRemove = outcomes.length
  await ctrl.save({ ...emptyDraft(), name: 'srv-removed', command: 'npx', args: ['srv'] }, undefined)
  await ctrl.remove('srv-removed')
  await new Promise(r => setTimeout(r, 70))
  assert.equal(outcomes.length, countBeforeRemove)

  // 10. Status transitioning to disabled cancels pending install silently without reporting failure.
  await ctrl.save({ ...emptyDraft(), name: 'srv-turned-off', command: 'npx', args: ['srv'] }, undefined)
  emit([...views, { name: 'srv-turned-off', configured: true, status: { state: 'disabled' } }])
  await new Promise(r => setTimeout(r, 70))
  assert.equal(outcomes.length, countBeforeRemove)

  // 11. Detaching while a pending install is connecting keeps watch alive until settled.
  await ctrl.save({ ...emptyDraft(), name: 'srv-after-detach', command: 'npx', args: ['srv'] }, undefined)
  detach()
  emit([...views, { name: 'srv-after-detach', configured: true, status: { state: 'connected', toolCount: 1, connectedAt: 2 } }])
  await settle()
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-after-detach',
    ok: true,
    stage: 'connect',
    message: '',
  })

  // 12. Without mcpManager mounted, enabled save settles immediately at stage:'install' without timing out.
  const countBeforeNoManager = outcomes.length
  let noManagerSettings: McpSettingsView = { ...settingsView }
  const noManagerCtrl = createMcpController({
    ...hosts,
    manager: () => undefined,
    settings: () => ({
      describe: async () => ({ ok: true, value: { writable: true, namespaces: [noManagerSettings] } }),
      mutate: async (_ns, _ops, revision) => (noManagerSettings = { ...noManagerSettings, revision: (revision ?? 0) + 1 }, { ok: true, value: noManagerSettings }),
    }),
    onInstallOutcome: (outcome) => {
      outcomes.push({
        name: outcome.draft.name,
        ok: outcome.ok,
        stage: outcome.stage,
        message: outcome.message,
        ...(outcome.reason !== undefined ? { reason: outcome.reason } : {}),
        ...(outcome.timedOut !== undefined ? { timedOut: outcome.timedOut } : {}),
      })
    },
  }, { debounceMs: 1, installTimeoutMs: 40 })
  await noManagerCtrl.refresh()
  const noMgrSave = await noManagerCtrl.save({ ...emptyDraft(), name: 'srv-no-mgr', command: 'npx', args: ['srv'] }, undefined)
  assert.equal(noMgrSave.ok, true)
  assert.equal(outcomes.length, countBeforeNoManager + 1)
  assert.deepEqual(outcomes.at(-1), {
    name: 'srv-no-mgr',
    ok: true,
    stage: 'install',
    message: '',
  })
})

test('HTTP edits preserve endpoint-bound OAuth and lazy loading without transferring authorization', () => {
  const oauth = { credentialKey: 'docs' }
  const original = { transport: 'streamable-http', url: 'https://example.org/mcp', oauth, toolLoading: 'on-demand' } as const
  const draft = draftFromEntry('docs', original)
  assert.deepEqual(saveOps(draft, 'docs'), [{ op: 'set', path: ['servers', 'docs'], value: { ...original, enabled: true } }])
  assert.deepEqual(saveOps({ ...draft, name: 'renamed' }, 'docs')[1]?.value.oauth, oauth)
  assert.equal(saveOps({ ...draft, name: 'copy' }, undefined)[0]?.value.oauth, undefined)
  assert.equal(entryFromDraft({ ...draft, url: 'https://other.example/mcp' }).oauth, undefined)
  assert.equal(entryFromDraft({ ...draft, transport: 'stdio' }).oauth, undefined)
  assert.equal(entryFromDraft(draftFromEntry('test', { transport: 'stdio', toolLoading: 'eager' })).toolLoading, 'eager')
  assert.equal(entryFromDraft(draftFromEntry('test', { transport: 'stdio' })).toolLoading, undefined)
  assert.equal(entryFromDraft({ ...draftFromEntry('test', { transport: 'stdio' }), toolLoading: 'on-demand' }).toolLoading, 'on-demand')
})

test('standalone MCP rows stay read-only, preserve cwd/credentialRefs/plaintext, and allow probing/restarting when enabled', async () => {
  const { Context } = await import('@deepseek-ai/cordis')
  const { inspectManagedMcp } = await import('../src/mcp.ts')
  const ctx = new Context()
  const rows = ['online', 'offline'].map(serverName => entry(serverName, '@deepseek-ai/dsh-mcp-manager/server', {
    serverName,
    transport: 'streamable-http',
    url: 'https://example.org/mcp?token=secret-value',
    headers: { Authorization: 'secret-value', 'X-Ref': '${credential:ROW_TOKEN}' },
    oauth: { credentialKey: 'secret-value' },
    toolLoading: 'on-demand',
  }, { disabled: serverName === 'offline' }))
  const host = inspectMcpContext(ctx, rows)
  assert.doesNotMatch(JSON.stringify(host), /secret-value/)
  assert.deepEqual(host.serverRows?.[0]?.credentialRefs, ['ROW_TOKEN'])
  assert.ok(host.serverRows?.[0]?.plaintextSecrets?.includes('headers.Authorization'))
  assert.equal(host.serverRows?.[0]?.toolLoading, 'on-demand')
  const cards = buildRows([{ name: 'online', configured: true, status: { state: 'connected', toolCount: 2, connectedAt: 1 } }], null, host.serverRows)
  assert.deepEqual(cards.map(row => [row.name, row.source, row.status?.state, canRestart(row), canProbe(row)]), [
    ['online', 'connector', 'connected', true, true], ['offline', 'connector', 'disabled', false, false],
  ])
  const missingViewCards = buildRows([], null, host.serverRows)
  assert.deepEqual(missingViewCards.map(row => [row.name, row.status?.state, canRestart(row), canProbe(row)]), [
    ['online', undefined, false, false], ['offline', 'disabled', false, false],
  ])
  assert.deepEqual(cards[0]?.refs, ['ROW_TOKEN'])
  assert.ok(cards[0]?.plaintext.includes('headers.Authorization'))
  assert.equal(cards[0]?.entry?.toolLoading, 'on-demand')
  const inspection = inspectManagedMcp(ctx, rows)
  assert.deepEqual(inspection.takenNames, ['online', 'offline'])
  assert.equal(inspection.managed[0]?.managedBy, 'server-row')
  assert.deepEqual(inspection.managed[0]?.credentialRefs, ['ROW_TOKEN'])
  assert.equal(inspection.managed[1]?.serverRowId, 'include:offline')
  assert.equal(inspection.managed[1]?.enabled, false)

  // Controller still loads credentials for standalone serverRows even when Settings is unavailable.
  const describedRefs: string[][] = []
  const controller = createMcpController({
    manager: () => undefined,
    settings: () => undefined,
    credentials: () => ({
      describe: async refs => {
        describedRefs.push([...refs])
        return { ok: true, value: Object.fromEntries(refs.map(ref => [ref, { configured: true, source: 'file', masked: '****', writable: true }])) }
      },
      set: async () => ({ ok: true, value: { configured: true, source: 'file', masked: '****', writable: true } }),
    }),
    inspect: async () => host,
    probe: async () => ({ ok: true, durationMs: 1, closeConfirmed: true, toolNames: [], truncated: false }),
    adopt: async () => ({ name: 'x', stored: [], reused: [], dropped: [] }),
    debounceMs: 0,
  })
  await controller.refresh()
  assert.deepEqual(describedRefs, [['ROW_TOKEN']])
  assert.equal(controller.getSnapshot().credentials.ROW_TOKEN?.configured, true)
})

test('OAuth-bound HTTP draft rejects URL credential conversion and preserves oauth', () => {
  const oauth = { credentialKey: 'docs' }
  const original = { transport: 'streamable-http', url: 'https://example.org/mcp?token=secret-value', oauth } as const
  const draft = draftFromEntry('docs', original)
  const converted = convertToCredential(draft, 'url', 'DOCS_TOKEN')
  assert.equal(converted, draft)
  assert.equal(entryFromDraft(converted).oauth, oauth)
  assert.equal(entryFromDraft(converted).url, original.url)
})

test('renaming an OAuth server retains its existing URL in the profile Settings', async t => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-market-mcp-rename-')))
  t.after(() => rm(home, { recursive: true, force: true }))
  const dir = join(home, 'profile')
  const ns = 'mcp-rename-fixture'
  const profile = {
    name: 'test', startedBundles: [], dir, patchPath: join(dir, 'cordis.patch.yml'),
    installAnchor: join(home, 'package.json'), cwd: home, home, overlays: [], overlayPaths: [],
  }
  initProfile(dir, [])
  await writeFile(profile.installAnchor, '{"name":"mcp-rename-fixture"}')
  const config = join(dir, 'cordis.yml')
  await writeFile(config, '[]')
  await writeFile(profile.patchPath, JSON.stringify([{ insert: [
    { id: 'config-editor', name: 'cordis:editor' },
    { id: 'settings', name: 'cordis:settings' },
    { id: ns, name: 'cordis:mcp-fixture' },
  ] }]))
  const ctx = await boot('test', config, readProfilePatches('test', profile), ctx => {
    ctx.provide('profileContext', profile)
    Object.assign(ctx.loader.builtins, {
      editor: ConfigEditor,
      settings: Settings,
      'mcp-fixture': { Config: Schema.object({ servers: Schema.dict(Schema.any()).volatile() }), apply() {} },
    })
  })
  try {
    await ctx.loader.await()
    const original = { transport: 'streamable-http', url: 'https://example.org/mcp?token=fixture', oauth: { credentialKey: 'docs' }, enabled: false } as const
    await ctx.settings.mutate(ns, [{ op: 'set', path: ['servers', 'docs'], value: original }])
    const describe = () => ctx.settings.describe().find(row => row.ns === ns)!
    const controller = createMcpController({
      inspect: async () => ({ managerEntry: ns, managerActive: true, unmanaged: [], tools: [], toolsError: '' }),
      manager: () => undefined,
      credentials: () => undefined,
      probe: async () => { throw new Error('Unexpected probe') },
      settings: () => ({
        describe: async () => ({ ok: true, value: { writable: ctx.settings.writable, namespaces: ctx.settings.describe() } }),
        mutate: async (namespace, ops, revision) => {
          await ctx.settings.mutate(namespace, ops, revision)
          return { ok: true, value: describe() }
        },
      }),
    })
    await controller.refresh()
    const draft = { ...draftFromEntry('docs', original), name: 'renamed' }
    const edit = { name: 'docs', revision: describe().revision }
    assert.deepEqual(await controller.save({ ...draft, url: original.url + '-changed' }, edit), {
      ok: false, message: 'plaintext-secrets', conflict: false,
    })
    assert.deepEqual(await controller.save(draft, undefined), { ok: false, message: 'plaintext-secrets', conflict: false })
    assert.deepEqual(await controller.save(draft, edit), { ok: true })
    const expected = { servers: { renamed: original } }
    assert.deepEqual(describe().user, expected)
    const patches = parse(await readFile(profile.patchPath, 'utf8')) as { id?: string; config?: unknown }[]
    assert.deepEqual(patches.find(patch => patch.id === ns)?.config, expected)
  } finally {
    await ctx.fiber.dispose()
  }
})

test('inspectMcpContext groups standalone serverRows containing __ without managed views', () => {
  const ctx = {
    get: (name: string) => name === 'tools'
      ? { definitions: () => [{ name: 'mcp__my__srv__lookup', description: 'Lookup' }] }
      : undefined,
  } as unknown as Context
  const row = entry('my__srv', '@deepseek-ai/dsh-mcp-manager/server', {
    serverName: 'my__srv', transport: 'streamable-http', url: 'https://example.org/mcp',
  })
  const result = inspectMcpContext(ctx, [row])
  assert.deepEqual(result.tools, [{ server: 'my__srv', tools: [{ name: 'mcp__my__srv__lookup', description: 'Lookup' }] }])
})

test('MCP controller preserves error.code and error.cause.code on thrown save failures', async () => {
  const savedOutcomes: Array<{ ok: boolean; message: string }> = []
  let mode: 'direct' | 'cause' = 'direct'
  const { hosts } = fakeHosts({
    mutate: () => {
      if (mode === 'direct') {
        throw Object.assign(new Error('request failed'), { code: 'ETIMEDOUT' })
      }
      throw new Error('fetch failed', { cause: Object.assign(new Error('reset'), { code: 'ECONNRESET' }) })
    },
  })
  const controller = createMcpController({
    ...hosts,
    onSaveOutcome: ({ ok, message }) => { savedOutcomes.push({ ok, message }) },
  }, { debounceMs: 1 })
  const detach = controller.attach()
  await settle()

  const first = await controller.save({ ...emptyDraft(), name: 'srv-a', command: 'npx', args: ['srv-a'] })
  assert.equal(first.ok, false)
  assert.equal(first.message, 'request failed (ETIMEDOUT)')

  mode = 'cause'
  const second = await controller.save({ ...emptyDraft(), name: 'srv-b', command: 'npx', args: ['srv-b'] })
  assert.equal(second.ok, false)
  assert.equal(second.message, 'fetch failed (ECONNRESET)')
  assert.deepEqual(savedOutcomes, [
    { ok: false, message: 'request failed (ETIMEDOUT)' },
    { ok: false, message: 'fetch failed (ECONNRESET)' },
  ])
  detach()
})
