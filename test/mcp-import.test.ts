import assert from 'node:assert/strict'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import React from 'react'
import { Context } from '@deepseek-ai/cordis'
import { createMcpImportService } from '../src/mcpImport.ts'
import {
  mcpImportRequestSchema,
  mcpImportResultSchema,
  mcpImportScanResultSchema,
  SAFE_MARKET_INVOCATIONS,
} from '../src/contract.ts'
import type { McpLoaderEntry } from '../src/mcp.ts'
import {
  buildMcpImportPicks,
  defaultMcpImportPicks,
  findClashingImportNames,
  groupImportSourceServers,
  initialMcpImportSource,
  selectedImportCommands,
  toggleMcpImportPick,
} from '../src/client/mcpImportModel.ts'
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

interface MemorySettingsStore {
  writable: boolean
  revision: number
  servers: Record<string, Record<string, unknown>>
  failNextFor?: string
}

function createRealHostBench(options: {
  readonly root: string
  readonly envValues: Readonly<Record<string, string | undefined>>
  readonly initialServers?: Readonly<Record<string, Record<string, unknown>>>
  readonly writable?: boolean
}) {
  const ctx = new Context()
  const store: MemorySettingsStore = {
    writable: options.writable ?? true,
    revision: 1,
    servers: structuredClone(options.initialServers ?? {}) as Record<string, Record<string, unknown>>,
  }

  ctx.provide('settings', {
    get writable() { return store.writable },
    describe: () => [{
      ns: 'mcp-manager',
      revision: store.revision,
      value: { servers: structuredClone(store.servers) },
    }],
    mutate: async (
      ns: string,
      ops: readonly { readonly op: 'set'; readonly path: readonly string[]; readonly value: unknown }[],
      expectedRevision?: number,
    ) => {
      if (ns !== 'mcp-manager') throw new Error(`unknown namespace ${ns}`)
      if (!store.writable) throw new Error('settings are read-only')
      if (expectedRevision !== undefined && expectedRevision !== store.revision) {
        throw new Error('revision conflict')
      }
      for (const op of ops) {
        if (op.op === 'set' && op.path[0] === 'servers' && op.path[1]) {
          if (store.failNextFor === op.path[1]) {
            store.failNextFor = undefined
            throw new Error(`simulated write refusal for ${op.path[1]}`)
          }
          store.servers[op.path[1]] = structuredClone(op.value) as Record<string, unknown>
        }
      }
      store.revision += 1
    },
  } as never)

  const entries: McpLoaderEntry[] = [{
    id: 'include:mcp-manager',
    disabled: false,
    options: { id: 'mcp-manager', name: '@deepseek-ai/dsh-mcp-manager', config: {} },
    fiber: { state: 2 },
  }]

  const service = createMcpImportService({
    ctx,
    entries: () => entries,
    resolveHome: () => join(options.root, 'home'),
    resolveEnv: name => options.envValues[name],
  })

  const scanDescriptor = SAFE_MARKET_INVOCATIONS.find(item => item.method === 'scanMcpImports')
  const importDescriptor = SAFE_MARKET_INVOCATIONS.find(item => item.method === 'importMcpServers')
  assert.ok(scanDescriptor, 'scanMcpImports invocation descriptor must exist')
  assert.ok(importDescriptor, 'importMcpServers invocation descriptor must exist')

  const wire = {
    async scanMcpImports() {
      const result = await service.scanImports()
      return mcpImportScanResultSchema.parse(result)
    },
    async importMcpServers(request: Parameters<typeof service.importServers>[0]) {
      const parsedReq = mcpImportRequestSchema.parse(request)
      const result = await service.importServers(parsedReq)
      return mcpImportResultSchema.parse(result)
    },
  }

  return { ctx, store, service, runtime: wire }
}

test('createMcpImportService scans all 5 local tools, strips secrets, blocks unsafe entries, and imports via SafeMarketRuntime', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'dsh-market-pro-mcp-import-')))
  try {
    const codexDir = join(root, 'codex')
    const claudeDir = join(root, 'claude')
    const kimiDir = join(root, 'kimi')
    const userHome = join(root, 'user-home')
    const projectOk = join(root, 'proj-ok')
    const projectGone = join(root, 'proj-missing')

    const paths = {
      codex: join(codexDir, 'config.toml'),
      claude: join(claudeDir, '.claude.json'),
      kimi: join(kimiDir, 'mcp.json'),
      zcode: join(userHome, '.zcode', 'cli', 'config.json'),
      antigravity: join(userHome, '.gemini', 'config', 'mcp_config.json'),
    }
    for (const filePath of Object.values(paths)) await mkdir(dirname(filePath), { recursive: true })
    await mkdir(projectOk, { recursive: true })

    await writeFile(paths.codex, [
      '[mcp_servers.codex_files]',
      'command = "npx"',
      'args = ["-y", "@example/files"]',
      '[mcp_servers.codex_files.env]',
      'API_TOKEN = "sk-live-secret-1234567890"',
      '',
      '[mcp_servers.existing_docs]',
      'url = "https://docs.example/mcp"',
      '',
      '[mcp_servers.conflict_name]',
      'url = "https://other.example/mcp"',
      '',
      '[mcp_servers.secret_arg]',
      'command = "npx"',
      'args = ["--token", "sk-live-secret-argument-1234567890"]',
    ].join('\n'))

    await writeFile(paths.claude, JSON.stringify({
      mcpServers: {
        claude_wiki: {
          type: 'http',
          url: 'https://wiki.example/mcp',
          headers: { Authorization: 'Bearer claude-live-secret' },
        },
        legacy_sse: { type: 'sse', url: 'https://legacy.example/sse' },
        template_url: { type: 'http', url: 'https://api.example/${MY_KEY}' },
      },
      projects: {
        [projectOk]: {
          mcpServers: {
            proj_tool: { command: 'node', args: ['server.js'] },
            proj_off: { command: 'node', args: ['off.js'] },
          },
          disabledMcpServers: ['proj_off'],
        },
        [projectGone]: {
          mcpServers: {
            missing_dir_tool: { command: 'node', args: ['gone.js'] },
          },
        },
      },
    }))

    await writeFile(paths.kimi, JSON.stringify({
      mcpServers: {
        kimi_notes: { url: 'https://notes.example/mcp', headers: { 'X-Api-Key': 'kimi-secret' } },
        kimi_remote_env: { command: 'node', args: ['box.js'], environment_id: 'devbox' },
      },
    }))

    await writeFile(paths.zcode, JSON.stringify({
      mcp: {
        servers: {
          zcode_maps: { type: 'streamableHttp', url: 'https://maps.example/mcp' },
          zcode_secret_url: { type: 'remote', url: 'https://maps.example/mcp?api_key=plaintext-secret' },
        },
      },
    }))

    await writeFile(paths.antigravity, JSON.stringify({
      mcpServers: {
        ag_search: { serverUrl: 'https://search.example/mcp', oauth: { clientSecret: 'ag-oauth-secret' } },
        // Same name as codex_files to test cross-source duplicate pick skipping
        codex_files: { serverUrl: 'https://dup.example/mcp' },
      },
    }))

    const bench = createRealHostBench({
      root,
      envValues: {
        CODEX_HOME: codexDir,
        CLAUDE_CONFIG_DIR: claudeDir,
        KIMI_CODE_HOME: kimiDir,
        HOME: userHome,
      },
      initialServers: {
        existing_docs: { transport: 'streamable-http', url: 'https://docs.example/mcp', headers: {}, enabled: true },
        conflict_name: { transport: 'streamable-http', url: 'https://original.example/mcp', headers: {}, enabled: true },
      },
    })

    try {
      const scan = await bench.runtime.scanMcpImports()
      assert.equal(scan.writable, true)
      assert.equal(scan.managerEntry, 'mcp-manager')
      assert.equal(scan.sources.length, 5)

      // No secret value from any file may leak across the wire.
      const wireJson = JSON.stringify(scan)
      assert.doesNotMatch(wireJson, /sk-live-secret|claude-live-secret|kimi-secret|plaintext-secret|ag-oauth-secret/)

      const byKind = new Map(scan.sources.map(src => [src.kind, src]))
      const codex = byKind.get('codex')!
      assert.equal(codex.state, 'read')
      assert.equal(codex.held, 1, 'existing_docs matches existing settings identically and counts as held')
      assert.equal(codex.servers.find(item => item.name === 'existing_docs'), undefined)
      assert.deepEqual(codex.servers.find(item => item.name === 'conflict_name')?.blocked, { kind: 'name-taken', detail: 'conflict_name' })
      assert.deepEqual(codex.servers.find(item => item.name === 'secret_arg')?.blocked, { kind: 'secret' })
      const codexFiles = codex.servers.find(item => item.name === 'codex_files')!
      assert.equal(codexFiles.blocked, undefined)
      assert.equal(codexFiles.transport, 'stdio')
      assert.equal(codexFiles.targetPreview, 'npx -y @example/files')

      const claude = byKind.get('claude-code')!
      assert.deepEqual(claude.servers.find(item => item.name === 'legacy_sse')?.blocked, { kind: 'transport', detail: 'sse' })
      assert.deepEqual(claude.servers.find(item => item.name === 'template_url')?.blocked, { kind: 'template' })
      assert.deepEqual(claude.servers.find(item => item.name === 'missing_dir_tool')?.blocked, { kind: 'directory' })
      assert.equal(claude.servers.find(item => item.name === 'proj_off')?.disabled, true)
      const projTool = claude.servers.find(item => item.name === 'proj_tool')!
      assert.equal(projTool.project, projectOk)
      assert.equal(projTool.blocked, undefined)

      const kimi = byKind.get('kimi-code')!
      assert.deepEqual(kimi.servers.find(item => item.name === 'kimi_remote_env')?.blocked, { kind: 'environment', detail: 'devbox' })

      const zcode = byKind.get('zcode')!
      assert.deepEqual(zcode.servers.find(item => item.name === 'zcode_secret_url')?.blocked, { kind: 'secret' })

      const ag = byKind.get('antigravity')!
      const agSearch = ag.servers.find(item => item.name === 'ag_search')!
      const agDup = ag.servers.find(item => item.name === 'codex_files')!
      assert.equal(agSearch.blocked, undefined)

      // Tampered digest is skipped without writing.
      const tampered = await bench.runtime.importMcpServers({
        picks: [{ id: agSearch.id, digest: '0'.repeat(64) }],
      })
      assert.equal(tampered.importedCount, 0)
      assert.deepEqual(tampered.results, [{ id: agSearch.id, status: 'skipped' }])

      // Partial-failure isolation + duplicate name skip in one batch.
      bench.store.failNextFor = 'kimi_notes'
      const kimiNotes = kimi.servers.find(item => item.name === 'kimi_notes')!
      const zcodeMaps = zcode.servers.find(item => item.name === 'zcode_maps')!
      const batchResult = await bench.runtime.importMcpServers({
        picks: [
          { id: codexFiles.id, digest: codexFiles.digest },
          { id: agDup.id, digest: agDup.digest },
          { id: kimiNotes.id, digest: kimiNotes.digest },
          { id: projTool.id, digest: projTool.digest },
          { id: zcodeMaps.id, digest: zcodeMaps.digest },
          { id: agSearch.id, digest: agSearch.digest },
        ],
      })
      assert.equal(batchResult.importedCount, 4)
      assert.deepEqual(
        batchResult.results.map(r => [r.id, r.status]),
        [
          [codexFiles.id, 'imported'],
          [agDup.id, 'skipped'],
          [kimiNotes.id, 'failed'],
          [projTool.id, 'imported'],
          [zcodeMaps.id, 'imported'],
          [agSearch.id, 'imported'],
        ],
      )

      // Imported entries have secrets stripped and enabled: true.
      assert.deepEqual(bench.store.servers.codex_files, {
        transport: 'stdio',
        command: 'npx',
        args: ['-y', '@example/files'],
        env: {},
        enabled: true,
      })
      assert.deepEqual(bench.store.servers.proj_tool, {
        transport: 'stdio',
        command: 'node',
        args: ['server.js'],
        env: {},
        cwd: projectOk,
        enabled: true,
      })
      assert.deepEqual(bench.store.servers.ag_search, {
        transport: 'streamable-http',
        url: 'https://search.example/mcp',
        headers: {},
        enabled: true,
      })

      // Second scan marks newly imported servers as held.
      const rescan = await bench.runtime.scanMcpImports()
      assert.equal(rescan.sources.find(s => s.kind === 'codex')?.held, 2)
      assert.equal(rescan.sources.find(s => s.kind === 'zcode')?.held, 1)

      // File mutation after scan causes stale digest to be skipped.
      const claudeWiki = claude.servers.find(item => item.name === 'claude_wiki')!
      await writeFile(paths.claude, JSON.stringify({
        mcpServers: { claude_wiki: { type: 'http', url: 'https://changed.example/mcp' } },
      }))
      const staleResult = await bench.runtime.importMcpServers({
        picks: [{ id: claudeWiki.id, digest: claudeWiki.digest }],
      })
      assert.equal(staleResult.importedCount, 0)
      assert.deepEqual(staleResult.results, [{ id: claudeWiki.id, status: 'skipped' }])

      // Corrupted syntax file reports reason: 'syntax' cleanly.
      await writeFile(paths.kimi, '{"mcpServers":{"broken":{"env":{"TOKEN":"top-secret-syntax"')
      const syntaxScan = await bench.runtime.scanMcpImports()
      const brokenKimi = syntaxScan.sources.find(s => s.kind === 'kimi-code')!
      assert.equal(brokenKimi.state, 'unreadable')
      assert.equal(brokenKimi.reason, 'syntax')
      assert.doesNotMatch(JSON.stringify(brokenKimi), /top-secret-syntax/)
    } finally {
      await bench.ctx.fiber.dispose()
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('mcpImportModel helpers and McpImportModal enforce stdio risk consent before importing', async () => {
  const sources = [
    {
      kind: 'codex' as const,
      path: '/home/.codex/config.toml',
      state: 'read' as const,
      held: 0,
      servers: [
        { id: '["codex",null,"files"]', digest: 'a'.repeat(64), name: 'files', disabled: false, transport: 'stdio' as const, targetPreview: 'npx -y @example/files' },
        { id: '["codex",null,"off"]', digest: 'b'.repeat(64), name: 'off', disabled: true, transport: 'streamable-http' as const, targetPreview: 'https://off.example/mcp' },
      ],
    },
    {
      kind: 'claude-code' as const,
      path: '/home/.claude.json',
      state: 'read' as const,
      held: 1,
      servers: [
        { id: '["claude-code","/repo","files"]', digest: 'c'.repeat(64), name: 'files', project: '/repo', disabled: false, transport: 'streamable-http' as const, targetPreview: 'https://dup.example/mcp' },
      ],
    },
  ]

  assert.equal(initialMcpImportSource(sources), 'codex')
  const defaults = defaultMcpImportPicks(sources)
  assert.equal(defaults.has('["codex",null,"files"]'), true)
  assert.equal(defaults.has('["codex",null,"off"]'), false)
  assert.equal(defaults.has('["claude-code","/repo","files"]'), false, 'duplicate name skipped from default selection')

  const bothSelected = toggleMcpImportPick(defaults, '["claude-code","/repo","files"]')
  assert.equal(findClashingImportNames(sources, bothSelected).has('FILES'), true)
  assert.equal(selectedImportCommands(sources, defaults).length, 1)
  assert.equal(buildMcpImportPicks(sources, defaults).length, 1)
  assert.equal(groupImportSourceServers(sources[1]!).length, 1)

  // React render test for McpImportModal
  const bundle = await loadClientBundle(`
    export { McpImportModal } from './src/client/McpImportModal.tsx'
  `)
  const { McpImportModal } = bundle
  const importedPayloads: unknown[] = []
  const controller = {
    scanLocalImports: async () => ({ writable: true, managerEntry: 'mcp-manager', sources }),
    importLocalServers: async (req: unknown) => {
      importedPayloads.push(req)
      return { importedCount: 1, results: [{ id: '["codex",null,"files"]', status: 'imported' as const }] }
    },
  }

  const renderer = createTestRenderer()
  let nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    onClose: () => {},
  }))
  renderer.flushEffects()
  await new Promise(resolve => setTimeout(resolve, 10))
  nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    onClose: () => {},
  }))

  // Submit button must be disabled until stdio trust checkbox is checked.
  let submitBtn = findAll(nodes, el => el.type === 'button' && textOf(el).includes('导入所选'))[0]
  assert.ok(submitBtn, 'expected import submit button')
  assert.equal(submitBtn.props.disabled, true)

  const trustBox = findAll(nodes, el => el.type === 'input' && el.props.type === 'checkbox').at(-1)
  assert.ok(trustBox, 'expected stdio risk trust checkbox')
  trustBox.props.onChange({ target: { checked: true } })

  nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    onClose: () => {},
  }))
  submitBtn = findAll(nodes, el => el.type === 'button' && textOf(el).includes('导入所选'))[0]
  assert.equal(submitBtn?.props.disabled, false)
  submitBtn!.props.onClick()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(importedPayloads.length, 1)
})

test('createMcpImportService bounds oversize fields and >500 entries to satisfy strict Zod wire codecs', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'dsh-market-pro-mcp-bounds-')))
  try {
    const claudeDir = join(root, 'claude')
    await mkdir(claudeDir, { recursive: true })
    const longName = `srv_${'a'.repeat(300)}`
    const longTransport = `sse_${'x'.repeat(250)}`
    const longArg = 'arg_'.repeat(700)
    const manyServers: Record<string, unknown> = {
      [longName]: { type: 'http', url: 'https://long-name.example/mcp' },
      bad_transport: { type: longTransport, url: 'https://bad-transport.example/mcp' },
      long_cmd: { command: 'node', args: [longArg] },
    }
    for (let i = 0; i < 520; i += 1) {
      manyServers[`srv_${i}`] = { type: 'http', url: `https://s${i}.example/mcp` }
    }
    const longProjectKey = `/very/long/project/${'segment/'.repeat(300)}dir`
    await writeFile(join(claudeDir, '.claude.json'), JSON.stringify({
      mcpServers: manyServers,
      projects: {
        [longProjectKey]: {
          mcpServers: {
            deep_http: { type: 'http', url: 'https://deep.example/mcp' },
          },
        },
      },
    }))

    const bench = createRealHostBench({
      root,
      envValues: { CLAUDE_CONFIG_DIR: claudeDir },
    })
    try {
      // bench.runtime.scanMcpImports parses output through strict mcpImportScanResultSchema.
      const scan = await bench.runtime.scanMcpImports()
      const claude = scan.sources.find(src => src.kind === 'claude-code')!
      assert.equal(claude.state, 'read')
      assert.equal(claude.servers.length, 500)
      assert.equal(claude.servers[0]!.name.length, 240)
      assert.equal(claude.servers[1]!.blocked?.kind, 'transport')
      if (claude.servers[1]!.blocked?.kind === 'transport') {
        assert.equal(claude.servers[1]!.blocked.detail.length, 120)
      }
      assert.equal(claude.servers[2]!.targetPreview?.length, 2048)

      // Also verify hashed long-id server can be scanned and imported cleanly.
      await writeFile(join(claudeDir, '.claude.json'), JSON.stringify({
        projects: {
          [longProjectKey]: {
            mcpServers: {
              deep_http: { type: 'http', url: 'https://deep.example/mcp' },
            },
          },
        },
      }))
      const longIdScan = await bench.runtime.scanMcpImports()
      const deepItem = longIdScan.sources.find(src => src.kind === 'claude-code')!.servers[0]!
      assert.ok(deepItem.id.length <= 2048)
      assert.ok(deepItem.id.includes('sha256:'))
      const imported = await bench.runtime.importMcpServers({
        picks: [{ id: deepItem.id, digest: deepItem.digest }],
      })
      assert.equal(imported.importedCount, 1)
      assert.equal(bench.store.servers.deep_http?.url, 'https://deep.example/mcp')
    } finally {
      await bench.ctx.fiber.dispose()
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('createMcpImportService skips concurrent server conflicts, clips oversize write errors, and validates zcode type', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'dsh-market-pro-mcp-regress-')))
  try {
    const codexDir = join(root, 'codex')
    const zcodeDir = join(root, 'home', '.zcode', 'cli')
    await mkdir(codexDir, { recursive: true })
    await mkdir(zcodeDir, { recursive: true })
    await writeFile(join(codexDir, 'config.toml'), [
      '[mcp_servers.alpha]',
      'url = "https://alpha.example/mcp"',
      '',
      '[mcp_servers.beta]',
      'url = "https://beta.example/mcp"',
    ].join('\n'))
    await writeFile(join(zcodeDir, 'config.json'), JSON.stringify({
      mcp: {
        servers: {
          bad_type: { type: 123, command: 'node', args: ['server.js'] },
        },
      },
    }))

    // 1. Concurrent write conflict during batch import + trimmed CODEX_HOME + HOME fallback for zcode
    const bench = createRealHostBench({
      root,
      envValues: {
        CODEX_HOME: `  ${codexDir}  `,
        HOME: join(root, 'home'),
      },
    })
    try {
      const scan = await bench.runtime.scanMcpImports()
      const codex = scan.sources.find(src => src.kind === 'codex')!
      const zcode = scan.sources.find(src => src.kind === 'zcode')!
      assert.equal(codex.state, 'read')
      assert.equal(zcode.state, 'read')
      assert.deepEqual(zcode.servers[0]?.blocked, { kind: 'entry', detail: 'type' })

      const alpha = codex.servers.find(s => s.name === 'alpha')!
      const beta = codex.servers.find(s => s.name === 'beta')!

      // Simulate another writer adding 'beta' right after 'alpha' is written (before 'beta' is written).
      const settingsService = bench.ctx.get('settings') as {
        mutate: (ns: string, ops: readonly { op: string; path: readonly string[]; value?: Record<string, unknown> }[], expected?: number) => Promise<number>
      }
      const origMutate = settingsService.mutate
      let mutateCalls = 0
      settingsService.mutate = async (ns, ops, expected) => {
        mutateCalls += 1
        const rev = await origMutate(ns, ops, expected)
        if (mutateCalls === 1) {
          bench.store.servers.BETA = { transport: 'streamable-http', url: 'https://existing-concurrent.example/mcp', enabled: true }
          bench.store.revision += 1
        }
        return rev
      }

      const res = await bench.runtime.importMcpServers({
        picks: [
          { id: alpha.id, digest: alpha.digest },
          { id: beta.id, digest: beta.digest },
        ],
      })
      assert.equal(res.importedCount, 1)
      assert.deepEqual(res.results, [
        { id: alpha.id, status: 'imported' },
        { id: beta.id, status: 'skipped' },
      ])
      assert.equal(bench.store.servers.BETA?.url, 'https://existing-concurrent.example/mcp', 'concurrent existing entry must not be overwritten')

      // 2. Oversize error message (>2000 chars) is clipped to satisfy strict Zod codec.
      await writeFile(join(codexDir, 'config.toml'), [
        '[mcp_servers.gamma]',
        'url = "https://gamma.example/mcp"',
      ].join('\n'))
      const scan2 = await bench.runtime.scanMcpImports()
      const gamma = scan2.sources.find(src => src.kind === 'codex')!.servers[0]!
      settingsService.mutate = async () => {
        throw new Error(`boom:${'x'.repeat(2500)}`)
      }
      const failedRes = await bench.runtime.importMcpServers({
        picks: [{ id: gamma.id, digest: gamma.digest }],
      })
      assert.equal(failedRes.importedCount, 0)
      assert.equal(failedRes.results[0]?.status, 'failed')
      assert.equal(failedRes.results[0]?.message?.length, 2000)
    } finally {
      await bench.ctx.fiber.dispose()
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('McpImportModal keeps tab label outside count span, supports tab ARIA/keyboard nav, and batches >200 picks', async () => {
  const bundle = await loadClientBundle(`
    export { McpImportModal } from './src/client/McpImportModal.tsx'
  `)
  const { McpImportModal } = bundle

  const manyServers = Array.from({ length: 205 }, (_, i) => ({
    id: `["codex",null,"srv_${i}"]`,
    digest: String(i).padStart(64, 'a'),
    name: `srv_${i}`,
    disabled: false,
    transport: 'streamable-http' as const,
    targetPreview: `https://s${i}.example/mcp`,
  }))
  const sources = [
    { kind: 'codex' as const, path: '/home/.codex/config.toml', state: 'read' as const, held: 0, servers: manyServers },
    { kind: 'claude-code' as const, path: '/home/.claude.json', state: 'missing' as const, held: 0, servers: [] },
  ]
  const batchSizes: number[] = []
  const controller = {
    scanLocalImports: async () => ({ writable: true, managerEntry: 'mcp-manager', sources }),
    importLocalServers: async (req: { picks: readonly { id: string }[] }) => {
      batchSizes.push(req.picks.length)
      return {
        importedCount: req.picks.length,
        results: req.picks.map(pick => ({ id: pick.id, status: 'imported' as const })),
      }
    },
  }

  const renderer = createTestRenderer()
  let nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    onClose: () => {},
  }))
  renderer.flushEffects()
  await new Promise(resolve => setTimeout(resolve, 10))
  nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    onClose: () => {},
  }))

  // Issue 6: tool label must be a direct text child; only the numeric count sits in <span>.
  const tabs = findAll(nodes, el => el.type === 'button' && el.props.role === 'tab')
  assert.equal(tabs.length, 2)
  const codexTab = tabs[0]!
  const childSpans = findAll([codexTab], el => el.type === 'span')
  assert.equal(childSpans.length, 1)
  assert.equal(textOf(childSpans[0]!), '205')
  assert.equal(codexTab.props.tabIndex, 0)
  assert.equal(tabs[1]!.props.tabIndex, -1)

  // Issue 7: tabpanel aria-labelledby and ArrowRight keyboard switching.
  const panel = findAll(nodes, el => el.props.role === 'tabpanel')[0]
  assert.ok(panel, 'expected role=tabpanel')
  assert.equal(panel.props.id, codexTab.props['aria-controls'])
  assert.equal(panel.props['aria-labelledby'], codexTab.props.id)

  let prevented = false
  codexTab.props.onKeyDown({ key: 'ArrowRight', preventDefault: () => { prevented = true } })
  assert.equal(prevented, true)
  nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    onClose: () => {},
  }))
  const tabsAfterKey = findAll(nodes, el => el.type === 'button' && el.props.role === 'tab')
  assert.equal(tabsAfterKey[1]!.props['aria-selected'], true)

  // Issue 7: submitting 205 picks chunks into [200, 5] batches.
  const submitBtn = findAll(nodes, el => el.type === 'button' && textOf(el).includes('导入所选'))[0]!
  submitBtn.props.onClick()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.deepEqual(batchSizes, [200, 5])
})

test('defaultMcpImportPicks leaves project-local servers unchecked, toggleMcpImportPick enforces cross-source mutual exclusion, and serverRow cwd dedupes as held', async () => {
  const sources = [
    {
      kind: 'codex' as const,
      path: '/home/.codex/config.toml',
      state: 'read' as const,
      held: 0,
      servers: [
        { id: 'codex:shared', digest: 'a', name: 'shared-docs', disabled: false, transport: 'streamable-http' as const, targetPreview: 'https://a.example/mcp' },
      ],
    },
    {
      kind: 'claude-code' as const,
      path: '/home/.claude.json',
      state: 'read' as const,
      held: 0,
      servers: [
        { id: 'claude:shared', digest: 'b', name: 'shared_docs', disabled: false, transport: 'streamable-http' as const, targetPreview: 'https://b.example/mcp' },
        { id: 'claude:local', digest: 'c', name: 'proj_script', project: '/work/app', disabled: false, transport: 'stdio' as const, targetPreview: 'node run.js' },
      ],
    },
  ]

  const defaults = defaultMcpImportPicks(sources)
  assert.equal(defaults.has('codex:shared'), true)
  assert.equal(defaults.has('claude:shared'), false)
  assert.equal(defaults.has('claude:local'), false, 'project-local Claude Code servers must stay unchecked by default')

  const toggled = toggleMcpImportPick(defaults, 'claude:shared', sources)
  assert.equal(toggled.has('claude:shared'), true)
  assert.equal(toggled.has('codex:shared'), false, 'picking a normalized duplicate replaces the previous pick')

  const root = await realpath(await mkdtemp(join(tmpdir(), 'dsh-market-pro-server-row-cwd-')))
  try {
    const claudeDir = join(root, 'claude')
    const projectDir = join(root, 'proj')
    await mkdir(claudeDir, { recursive: true })
    await mkdir(projectDir, { recursive: true })
    await writeFile(join(claudeDir, '.claude.json'), JSON.stringify({
      projects: {
        [projectDir]: {
          mcpServers: {
            local_helper: { command: 'node', args: ['helper.js'] },
          },
        },
      },
    }))
    const ctx = new Context()
    const entries: McpLoaderEntry[] = [
      { id: 'include:mcp-manager', disabled: false, options: { id: 'mcp-manager', name: '@deepseek-ai/dsh-mcp-manager', config: {} }, fiber: { state: 2 } },
      {
        id: 'include:mcp-server-local-helper',
        disabled: false,
        options: {
          id: 'mcp-server-local-helper',
          name: '@deepseek-ai/dsh-mcp-manager/server',
          config: { serverName: 'local_helper', transport: 'stdio', command: 'node', args: ['helper.js'], cwd: projectDir },
        },
        fiber: { state: 2 },
      },
    ]
    const service = createMcpImportService({
      ctx,
      entries: () => entries,
      resolveHome: () => join(root, 'home'),
      resolveEnv: name => (name === 'CLAUDE_CONFIG_DIR' ? claudeDir : undefined),
    })
    const scan = await service.scanImports()
    const claude = scan.sources.find(src => src.kind === 'claude-code')!
    assert.equal(claude.held, 1, 'standalone server row with matching cwd should deduplicate as held rather than name-taken')
    assert.equal(claude.servers.length, 0)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('McpImportModal rescans and shows a status notice when all submitted picks are skipped', async () => {
  const bundle = await loadClientBundle(`
    export { McpImportModal } from './src/client/McpImportModal.tsx'
  `)
  const { McpImportModal } = bundle

  let scanCalls = 0
  const pushedNotices: { tone: string; title: string; detail?: string }[] = []
  const controller = {
    scanLocalImports: async () => {
      scanCalls += 1
      return {
        writable: true,
        managerEntry: 'mcp-manager',
        sources: [{
          kind: 'codex' as const,
          path: '/home/.codex/config.toml',
          state: 'read' as const,
          held: scanCalls > 1 ? 1 : 0,
          servers: scanCalls > 1
            ? []
            : [{
                id: '["codex",null,"stale_srv"]',
                digest: 'a'.repeat(64),
                name: 'stale_srv',
                disabled: false,
                transport: 'streamable-http' as const,
                targetPreview: 'https://stale.example/mcp',
              }],
        }],
      }
    },
    importLocalServers: async (req: { picks: readonly { id: string }[] }) => ({
      importedCount: 0,
      results: req.picks.map(pick => ({ id: pick.id, status: 'skipped' as const })),
    }),
  }

  const renderer = createTestRenderer()
  const notifications = {
    push: (item: { tone: string; title: string; detail?: string }) => { pushedNotices.push(item) },
  }
  let nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    notifications,
    onClose: () => {},
  }))
  renderer.flushEffects()
  await new Promise(resolve => setTimeout(resolve, 10))
  nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    notifications,
    onClose: () => {},
  }))

  const submitBtn = findAll(nodes, el => el.type === 'button' && textOf(el).includes('导入所选'))[0]!
  submitBtn.props.onClick()
  await new Promise(resolve => setTimeout(resolve, 20))
  nodes = renderer.render(React.createElement(McpImportModal, {
    t: tZh,
    controller,
    notifications,
    onClose: () => {},
  }))

  assert.equal(scanCalls, 2)
  assert.equal(pushedNotices.length, 1)
  assert.equal(pushedNotices[0]?.title, zh['mcp.import.allSkippedTitle'])
  const statusNotices = findAll(nodes, el => el.props.role === 'status' && textOf(el).includes(zh['mcp.import.allSkippedDetail']))
  assert.equal(statusNotices.length, 1)
})
