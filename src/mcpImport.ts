/**
 * Host-side local MCP configuration scanner and importer for third-party
 * developer tools (Codex, Claude Code, Kimi Code, ZCode, Antigravity).
 *
 * Security invariants:
 * - Reads only command/args/cwd or remote URL; env, headers, tokens, and OAuth
 *   fields are never read or persisted.
 * - Rejects plaintext secrets in args/URLs and `${...}` template strings.
 * - Syntax error messages from parsers are never logged or forwarded to the
 *   browser because they may quote secret-bearing config lines.
 * - Import picks are authenticated against a per-instance HMAC-SHA256 digest
 *   computed over the exact fields that will be written to `dsh-mcp-manager`
 *   Settings, preventing TOCTOU drift between preview and write.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { parse as parseToml } from 'smol-toml'
import type {
  McpImportBlock,
  McpImportItem,
  McpImportItemResult,
  McpImportRequest,
  McpImportResult,
  McpImportScanResult,
  McpImportSource,
  McpImportSourceKind,
} from './contract.ts'
import {
  firstPlaintextSecretArgIndex,
  formatMaskedCommand,
  hasPlaintextSecretUrl,
  inspectMcpContext,
  readManagerSettings,
  type McpLoaderEntry,
} from './mcp.ts'
import { maskUrl, SERVER_NAME_PATTERN } from './mcpShapes.ts'

export interface McpImportService {
  scanImports(): Promise<McpImportScanResult>
  importServers(request: McpImportRequest): Promise<McpImportResult>
}

export interface McpImportServiceOptions {
  readonly ctx: Context
  readonly entries: () => Iterable<McpLoaderEntry>
  readonly resolveHome?: () => string
  readonly resolveEnv?: (name: string) => string | undefined
}

type Table = Readonly<Record<string, unknown>>

interface FoundEntry {
  readonly name: string
  readonly project?: string
  readonly disabled: boolean
}

type FoundServer = FoundEntry & (
  | { readonly transport: 'stdio'; readonly command: string; readonly args: readonly string[]; readonly cwd: string }
  | { readonly transport: 'streamable-http'; readonly url: string }
  | { readonly blocked: McpImportBlock }
)

interface ImportAdapter<Kind extends McpImportSourceKind = McpImportSourceKind> {
  readonly kind: Kind
  locate(inherited: (name: string) => string | undefined, home: string): string
  read(text: string): FoundServer[]
}

interface LaunchEnvironmentFace {
  getFrom?(name: string, sources: readonly string[]): { readonly value?: string } | undefined
}

interface ManagerListFace {
  list?(): readonly { readonly name: string; readonly configured?: boolean }[]
}

interface ExistingServerRecord {
  readonly name: string
  readonly transport: 'stdio' | 'streamable-http' | 'unknown'
  readonly command: string
  readonly args: readonly string[]
  readonly cwd: string
  readonly url: string
  readonly editableShape: boolean
}

interface ResolvedCandidate {
  readonly id: string
  readonly kind: McpImportSourceKind
  readonly name: string
  readonly project?: string
  readonly disabled: boolean
  readonly digest: string
  readonly entry?:
    | { readonly transport: 'stdio'; readonly command: string; readonly args: readonly string[]; readonly cwd: string }
    | { readonly transport: 'streamable-http'; readonly url: string }
  readonly targetPreview?: string
  readonly blocked?: McpImportBlock
  readonly held: boolean
}

const TEMPLATE_EXPR = /\$\{[^}]*\}/
const CODEX_APP_ENTRIES = new Set(['node_repl', 'computer-use'])
const CLAUDE_REMOTE_TYPES = new Set(['http', 'streamable-http'])
const ZCODE_REMOTE_TYPES = new Set(['http', 'remote', 'streamableHttp'])

function isTable(value: unknown): value is Table {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function tableAt(owner: Table, key: string): Table {
  const value = owner[key] ?? {}
  if (!isTable(value)) throw new TypeError(`${key} is not an object`)
  return value
}

function fileIn(named: string | undefined, fallback: string, file: string): string {
  const trimmed = named?.trim()
  return resolve(trimmed ? trimmed : fallback, file)
}

function userHome(inherited: (name: string) => string | undefined, home: string): string {
  return inherited('HOME')?.trim() || inherited('USERPROFILE')?.trim() || home
}

class Fields {
  private readonly table: Table
  private first: string | undefined

  constructor(table: Table) {
    this.table = table
  }

  get bad(): string | undefined {
    return this.first
  }

  text(key: string): string | undefined {
    return this.read(key, (value): value is string => typeof value === 'string')
  }

  list(key: string): readonly string[] {
    return this.read(
      key,
      (value): value is readonly string[] => Array.isArray(value) && value.every(item => typeof item === 'string'),
    ) ?? []
  }

  flag(key: string): boolean | undefined {
    return this.read(key, (value): value is boolean => typeof value === 'boolean')
  }

  private read<T>(key: string, guard: (value: unknown) => value is T): T | undefined {
    const value = this.table[key]
    if (value === undefined || guard(value)) return value
    this.first ??= key
    return undefined
  }
}

function entryBlock(field: string | undefined): McpImportBlock | undefined {
  return field === undefined ? undefined : { kind: 'entry', detail: field }
}

function blockedServer(shown: Pick<FoundEntry, 'name' | 'project'>, blocked: McpImportBlock): FoundServer {
  return { ...shown, disabled: false, blocked }
}

function isCodexAppCommand(command: string): boolean {
  return command.includes('/ChatGPT.app/') || (!command.startsWith('/') && command.includes('.app/'))
}

const codexAdapter: ImportAdapter<'codex'> = {
  kind: 'codex',
  locate: (inherited, home) => fileIn(inherited('CODEX_HOME'), join(userHome(inherited, home), '.codex'), 'config.toml'),
  read(text: string): FoundServer[] {
    const parsed = parseToml(text) as Record<string, unknown>
    const servers = parsed.mcp_servers ?? {}
    if (!isTable(servers)) throw new TypeError('mcp_servers is not a table')
    return Object.entries(servers).map(([name, entry]) => {
      if (!isTable(entry)) return blockedServer({ name }, { kind: 'entry', detail: `mcp_servers.${name}` })
      const fields = new Fields(entry)
      const command = fields.text('command')
      const general = () => {
        const environment = fields.text('environment_id')
        return {
          disabled: fields.flag('enabled') === false,
          elsewhere: environment === undefined || environment === 'local' ? undefined : environment,
        }
      }
      if (command !== undefined) {
        const args = fields.list('args')
        const cwd = fields.text('cwd') ?? ''
        const { disabled, elsewhere } = general()
        const blocked = entryBlock(fields.bad)
          ?? (CODEX_APP_ENTRIES.has(name) && isCodexAppCommand(command) ? { kind: 'app-entry' } as const : undefined)
          ?? (elsewhere === undefined ? undefined : { kind: 'environment', detail: elsewhere } as const)
        if (blocked !== undefined) return blockedServer({ name }, blocked)
        return { name, disabled, transport: 'stdio', command, args, cwd }
      }
      const url = fields.text('url')
      if (url !== undefined) {
        const { disabled, elsewhere } = general()
        const blocked = entryBlock(fields.bad)
          ?? (elsewhere === undefined ? undefined : { kind: 'environment', detail: elsewhere } as const)
        if (blocked !== undefined) return blockedServer({ name }, blocked)
        return { name, disabled, transport: 'streamable-http', url }
      }
      return blockedServer({ name }, { kind: 'entry', detail: fields.bad ?? 'command' })
    })
  },
}

const claudeCodeAdapter: ImportAdapter<'claude-code'> = {
  kind: 'claude-code',
  locate: (inherited, home) => fileIn(inherited('CLAUDE_CONFIG_DIR'), userHome(inherited, home), '.claude.json'),
  read(text: string): FoundServer[] {
    const document: unknown = JSON.parse(text)
    if (!isTable(document)) throw new TypeError('the document is not an object')
    const parseEntry = (name: string, entry: unknown, scope: { readonly project?: string; readonly disabled: boolean }): FoundServer => {
      if (!isTable(entry)) return blockedServer({ name, ...(scope.project ? { project: scope.project } : {}) }, { kind: 'entry', detail: `mcpServers.${name}` })
      const fields = new Fields(entry)
      const type = fields.text('type') ?? 'stdio'
      const command = fields.text('command')
      const url = fields.text('url')
      const base = scope.project !== undefined ? { name, project: scope.project } : { name }
      if (type === 'stdio') {
        const args = fields.list('args')
        if (command === undefined || fields.bad !== undefined) {
          return blockedServer(base, { kind: 'entry', detail: fields.bad ?? (url === undefined ? 'command' : 'type') })
        }
        return { ...base, disabled: scope.disabled, transport: 'stdio', command, args, cwd: scope.project ?? '' }
      }
      if (!CLAUDE_REMOTE_TYPES.has(type)) return blockedServer(base, { kind: 'transport', detail: type })
      if (url === undefined || fields.bad !== undefined) return blockedServer(base, { kind: 'entry', detail: fields.bad ?? 'url' })
      return { ...base, disabled: scope.disabled, transport: 'streamable-http', url }
    }
    const user = Object.entries(tableAt(document, 'mcpServers')).map(([name, entry]) => parseEntry(name, entry, { disabled: false }))
    const projects = tableAt(document, 'projects')
    const local = Object.keys(projects).flatMap((project) => {
      const rawSettings = projects[project]
      if (!isTable(rawSettings)) return []
      const rawServers = rawSettings.mcpServers
      if (!isTable(rawServers)) return []
      const off = rawSettings.disabledMcpServers
      return Object.entries(rawServers).map(([name, entry]) => parseEntry(name, entry, {
        project,
        disabled: Array.isArray(off) && off.includes(name),
      }))
    })
    return [...user, ...local]
  },
}

const kimiCodeAdapter: ImportAdapter<'kimi-code'> = {
  kind: 'kimi-code',
  locate: (inherited, home) => fileIn(inherited('KIMI_CODE_HOME'), join(userHome(inherited, home), '.kimi-code'), 'mcp.json'),
  read(text: string): FoundServer[] {
    const document: unknown = JSON.parse(text)
    if (!isTable(document)) throw new TypeError('the document is not an object')
    return Object.entries(tableAt(document, 'mcpServers')).map(([name, entry]) => {
      if (!isTable(entry)) return blockedServer({ name }, { kind: 'entry', detail: `mcpServers.${name}` })
      const fields = new Fields(entry)
      const transport = 'transport' in entry
        ? fields.text('transport')
        : typeof entry.command === 'string'
          ? 'stdio'
          : typeof entry.url === 'string'
            ? 'http'
            : undefined
      if (transport === undefined) return blockedServer({ name }, { kind: 'entry', detail: fields.bad ?? 'command' })
      if (transport === 'stdio') {
        const command = fields.text('command')
        const args = fields.list('args')
        const cwd = fields.text('cwd') ?? ''
        const disabled = fields.flag('enabled') === false
        const executor = fields.text('executor') ?? 'local'
        const environment = fields.text('environment_id') ?? 'local'
        if (command === undefined || fields.bad !== undefined) return blockedServer({ name }, { kind: 'entry', detail: fields.bad ?? 'command' })
        if (executor !== 'local') return blockedServer({ name }, { kind: 'entry', detail: 'executor' })
        if (environment !== 'local') return blockedServer({ name }, { kind: 'environment', detail: environment })
        return { name, disabled, transport: 'stdio', command, args, cwd }
      }
      if (transport === 'http') {
        const url = fields.text('url')
        const disabled = fields.flag('enabled') === false
        if (url === undefined || fields.bad !== undefined) return blockedServer({ name }, { kind: 'entry', detail: fields.bad ?? 'url' })
        return { name, disabled, transport: 'streamable-http', url }
      }
      return blockedServer({ name }, { kind: 'transport', detail: transport })
    })
  },
}

const zcodeAdapter: ImportAdapter<'zcode'> = {
  kind: 'zcode',
  locate: (inherited, home) => resolve(userHome(inherited, home), '.zcode', 'cli', 'config.json'),
  read(text: string): FoundServer[] {
    const document: unknown = JSON.parse(text)
    if (!isTable(document)) throw new TypeError('the document is not an object')
    return Object.entries(tableAt(tableAt(document, 'mcp'), 'servers')).map(([name, entry]) => {
      if (!isTable(entry)) return blockedServer({ name }, { kind: 'entry', detail: `mcp.servers.${name}` })
      const fields = new Fields(entry)
      const type = 'type' in entry
        ? fields.text('type')
        : typeof entry.command === 'string'
          ? 'stdio'
          : typeof entry.url === 'string'
            ? 'http'
            : undefined
      const disabled = fields.flag('enabled') === false || fields.flag('enable') === false
      if (type === undefined) return blockedServer({ name }, { kind: 'entry', detail: fields.bad ?? 'command' })
      if (type === 'stdio') {
        const command = fields.text('command')
        const args = fields.list('args')
        const cwd = fields.text('cwd') ?? ''
        if (command === undefined || fields.bad !== undefined) return blockedServer({ name }, { kind: 'entry', detail: fields.bad ?? 'command' })
        return { name, disabled, transport: 'stdio', command, args, cwd }
      }
      if (!ZCODE_REMOTE_TYPES.has(type)) return blockedServer({ name }, { kind: 'transport', detail: type })
      const url = fields.text('url')
      if (url === undefined || fields.bad !== undefined) return blockedServer({ name }, { kind: 'entry', detail: fields.bad ?? 'url' })
      return { name, disabled, transport: 'streamable-http', url }
    })
  },
}

const antigravityAdapter: ImportAdapter<'antigravity'> = {
  kind: 'antigravity',
  locate: (inherited, home) => resolve(userHome(inherited, home), '.gemini', 'config', 'mcp_config.json'),
  read(text: string): FoundServer[] {
    if (text.trim() === '') return []
    const document: unknown = JSON.parse(text)
    if (!isTable(document)) throw new TypeError('the document is not an object')
    return Object.entries(tableAt(document, 'mcpServers')).map(([name, entry]) => {
      if (!isTable(entry)) return blockedServer({ name }, { kind: 'entry', detail: `mcpServers.${name}` })
      const fields = new Fields(entry)
      const disabled = fields.flag('disabled') === true
      const command = fields.text('command')
      if (command !== undefined) {
        const args = fields.list('args')
        const cwd = fields.text('cwd') ?? ''
        if (fields.bad !== undefined) return blockedServer({ name }, { kind: 'entry', detail: fields.bad })
        return { name, disabled, transport: 'stdio', command, args, cwd }
      }
      const url = fields.text('url') ?? fields.text('serverUrl')
      if (url === undefined || fields.bad !== undefined) return blockedServer({ name }, { kind: 'entry', detail: fields.bad ?? 'command' })
      return { name, disabled, transport: 'streamable-http', url }
    })
  },
}

const ADAPTERS: readonly ImportAdapter[] = [
  codexAdapter,
  claudeCodeAdapter,
  kimiCodeAdapter,
  zcodeAdapter,
  antigravityAdapter,
]

const MAX_SERVERS_PER_SOURCE = 500
const MAX_ID_LENGTH = 2048
const MAX_NAME_LENGTH = 240
const MAX_PROJECT_LENGTH = 4096
const MAX_PATH_LENGTH = 4096
const MAX_TARGET_PREVIEW_LENGTH = 2048
const MAX_BLOCK_DETAIL_ENTRY = 200
const MAX_BLOCK_DETAIL_SHORT = 120

function clipText(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max)
}

function sanitizeBlock(block: McpImportBlock): McpImportBlock {
  switch (block.kind) {
    case 'entry':
      return { kind: 'entry', detail: clipText(block.detail, MAX_BLOCK_DETAIL_ENTRY) }
    case 'transport':
    case 'environment':
    case 'name-taken':
      return { kind: block.kind, detail: clipText(block.detail, MAX_BLOCK_DETAIL_SHORT) }
    default:
      return block
  }
}

function itemIdOf(kind: McpImportSourceKind, project: string | undefined, name: string): string {
  const raw = JSON.stringify([kind, project ?? null, name])
  if (raw.length <= MAX_ID_LENGTH) return raw
  const hash = createHash('sha256').update(raw).digest('hex')
  return JSON.stringify([kind, `sha256:${hash}`, clipText(name, 120)])
}

function normalizedServerKey(name: string): string {
  return name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_')
}

function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (trimmed === '' || /[\u0000-\u001f\u007f-\u009f]/.test(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:')
      && parsed.hostname !== ''
      && parsed.username === ''
      && parsed.password === ''
  } catch {
    return false
  }
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

function matchesExistingEntry(
  existing: ExistingServerRecord,
  candidate:
    | { readonly transport: 'stdio'; readonly command: string; readonly args: readonly string[]; readonly cwd: string }
    | { readonly transport: 'streamable-http'; readonly url: string },
): boolean {
  if (!existing.editableShape || existing.transport !== candidate.transport) return false
  if (candidate.transport === 'stdio') {
    return existing.command === candidate.command
      && sameStringArray(existing.args, candidate.args)
      && existing.cwd === candidate.cwd
  }
  return existing.url === candidate.url
}

function isAllowedLocalDirectory(path: string): boolean {
  if (path === '' || /[\u0000-\u001f\u007f-\u009f]/.test(path)) return false
  // Reject Windows UNC paths (`\\server\share`) and relative paths so scanning
  // never triggers outbound SMB requests or depends on Host process cwd.
  if (path.startsWith('\\\\') || path.startsWith('//')) return false
  return /^(?:[A-Za-z]:[\\/]|\/)/.test(path)
}

async function directoriesAmong(paths: Iterable<string>): Promise<ReadonlySet<string>> {
  const distinct = [...new Set(paths)].filter(isAllowedLocalDirectory)
  const found = new Set<string>()
  let cursor = 0
  const workers = Math.min(8, distinct.length)
  await Promise.all(Array.from({ length: workers }, async () => {
    for (;;) {
      const index = cursor
      cursor += 1
      if (index >= distinct.length) break
      const path = distinct[index]!
      try {
        if ((await stat(path)).isDirectory()) found.add(path)
      } catch {
        // Non-existent or inaccessible directory stays out of the allowed set.
      }
    }
  }))
  return found
}

function safeService<T>(ctx: Context, name: string): T | undefined {
  try {
    return (ctx as unknown as { get(name: string): T | undefined }).get(name)
  } catch {
    return undefined
  }
}

function makeEnvReader(ctx: Context, override?: (name: string) => string | undefined): (name: string) => string | undefined {
  if (override !== undefined) return override
  const launchEnv = safeService<LaunchEnvironmentFace>(ctx, 'launchEnvironment')
  if (launchEnv !== undefined && typeof launchEnv.getFrom === 'function') {
    return (name: string) => launchEnv.getFrom!(name, ['process'])?.value
  }
  return (name: string) => process.env[name]
}

function readExistingServers(ctx: Context, entries: readonly McpLoaderEntry[]): {
  readonly managerEntry: string | null
  readonly writable: boolean
  readonly byKey: Map<string, ExistingServerRecord[]>
} {
  const hostContext = inspectMcpContext(ctx, entries)
  const settingsInfo = readManagerSettings(ctx, hostContext.managerEntry)
  const byKey = new Map<string, ExistingServerRecord[]>()

  const put = (record: ExistingServerRecord): void => {
    const key = normalizedServerKey(record.name)
    if (key === '') return
    const list = byKey.get(key)
    if (list === undefined) {
      byKey.set(key, [record])
      return
    }
    if (!list.some(item => item.name === record.name)) list.push(record)
  }

  for (const [name, entry] of Object.entries(settingsInfo.servers)) {
    const transport = entry.transport === 'stdio' || entry.transport === 'streamable-http' ? entry.transport : 'unknown'
    const command = typeof entry.command === 'string' ? entry.command.trim() : ''
    const args = Array.isArray(entry.args) ? entry.args.filter((item): item is string => typeof item === 'string') : []
    const cwd = typeof entry.cwd === 'string' ? entry.cwd.trim() : ''
    const url = typeof entry.url === 'string' ? entry.url.trim() : ''
    put({
      name,
      transport,
      command,
      args,
      cwd,
      url,
      editableShape: transport === 'stdio' || transport === 'streamable-http',
    })
  }

  for (const row of hostContext.serverRows ?? []) {
    const transport = row.transport === 'stdio' || row.transport === 'streamable-http' ? row.transport : 'unknown'
    put({
      name: row.name,
      transport,
      command: row.command.trim(),
      args: row.args,
      cwd: (row.cwd ?? '').trim(),
      url: row.url.trim(),
      editableShape: transport === 'stdio' || transport === 'streamable-http',
    })
  }

  for (const server of hostContext.unmanaged) {
    if (server.serverName === '') continue
    put({
      name: server.serverName,
      transport: server.transport,
      command: server.command.trim(),
      args: server.args,
      cwd: '',
      url: server.url.trim(),
      editableShape: false,
    })
  }

  const runtimeViews = safeService<ManagerListFace>(ctx, 'mcpManager')?.list?.() ?? []
  for (const view of runtimeViews) {
    if (view.configured === false) continue
    put({
      name: view.name,
      transport: 'unknown',
      command: '',
      args: [],
      cwd: '',
      url: '',
      editableShape: false,
    })
  }

  return {
    managerEntry: hostContext.managerEntry,
    writable: settingsInfo.writable,
    byKey,
  }
}

function validateServerShape(found: Exclude<FoundServer, { readonly blocked: McpImportBlock }>, existingDirs: ReadonlySet<string>): McpImportBlock | undefined {
  if (!SERVER_NAME_PATTERN.test(found.name)) return { kind: 'name' }
  if (found.transport === 'stdio') {
    const command = found.command.trim()
    if (command === '') return { kind: 'command' }
    if (found.args.some(arg => arg === '' || arg !== arg.trim())) return { kind: 'entry', detail: 'args' }
    if ([command, ...found.args, found.cwd].some(text => TEMPLATE_EXPR.test(text))) return { kind: 'template' }
    if (firstPlaintextSecretArgIndex(found.args) >= 0) return { kind: 'secret' }
    const cwd = found.cwd.trim()
    if (cwd !== '' && !existingDirs.has(cwd)) return { kind: 'directory' }
    return undefined
  }
  const url = found.url.trim()
  if (TEMPLATE_EXPR.test(url)) return { kind: 'template' }
  if (!isValidHttpUrl(url)) return { kind: 'url' }
  if (hasPlaintextSecretUrl(url)) return { kind: 'secret' }
  return undefined
}

function isNotFound(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}

function equalHex(left: string, right: string): boolean {
  if (left.length === 0 || left.length !== right.length) return false
  const leftBuf = Buffer.from(left, 'utf8')
  const rightBuf = Buffer.from(right, 'utf8')
  return leftBuf.length === rightBuf.length && timingSafeEqual(leftBuf, rightBuf)
}

export function createMcpImportService(options: McpImportServiceOptions): McpImportService {
  const hmacKey = randomBytes(32)
  let writeChain: Promise<unknown> = Promise.resolve()

  const digestOf = (payload: unknown): string =>
    createHmac('sha256', hmacKey).update(JSON.stringify(payload)).digest('hex')

  const MAX_IMPORT_FILE_BYTES = 16 * 1024 * 1024

  const scanInternal = async (): Promise<{
    readonly writable: boolean
    readonly managerEntry: string | null
    readonly existing: Map<string, ExistingServerRecord[]>
    readonly sources: readonly McpImportSource[]
    readonly candidates: ReadonlyMap<string, ResolvedCandidate>
  }> => {
    const inherited = makeEnvReader(options.ctx, options.resolveEnv)
    const home = options.resolveHome ? options.resolveHome() : homedir()
    const entries = [...options.entries()]
    const existingState = readExistingServers(options.ctx, entries)

    const rawSources = await Promise.all(ADAPTERS.map(async (adapter) => {
      const path = adapter.locate(inherited, home)
      let text: string
      try {
        const info = await stat(path)
        if (!info.isFile() || info.size > MAX_IMPORT_FILE_BYTES) {
          console.warn('[dsh-market-pro] MCP import skipped %s: not a regular file within size limit', path)
          return { kind: adapter.kind, path, state: 'unreadable' as const, reason: 'access' as const }
        }
        text = await readFile(path, 'utf8')
      } catch (error) {
        if (isNotFound(error)) return { kind: adapter.kind, path, state: 'missing' as const }
        const message = error instanceof Error ? error.message : String(error)
        console.warn('[dsh-market-pro] MCP import could not read %s: %s', path, message)
        return { kind: adapter.kind, path, state: 'unreadable' as const, reason: 'access' as const }
      }
      try {
        const found = adapter.read(text)
        return { kind: adapter.kind, path, state: 'read' as const, found }
      } catch {
        // Parser errors may quote secrets from the source file; log only a static reason.
        console.warn('[dsh-market-pro] MCP import could not parse %s: invalid syntax or structure', path)
        return { kind: adapter.kind, path, state: 'unreadable' as const, reason: 'syntax' as const }
      }
    }))

    const dirsToCheck: string[] = []
    for (const source of rawSources) {
      if (source.state !== 'read') continue
      for (const found of source.found) {
        if (!('blocked' in found) && found.transport === 'stdio' && found.cwd.trim() !== '') {
          dirsToCheck.push(found.cwd.trim())
        }
      }
    }
    const existingDirs = await directoriesAmong(dirsToCheck)

    const sources: McpImportSource[] = []
    const candidates = new Map<string, ResolvedCandidate>()

    for (const source of rawSources) {
      if (source.state !== 'read') {
        sources.push({
          kind: source.kind,
          path: clipText(source.path, MAX_PATH_LENGTH),
          state: source.state,
          ...(source.state === 'unreadable' ? { reason: source.reason } : {}),
          servers: [],
          held: 0,
        })
        continue
      }

      const items: McpImportItem[] = []
      let held = 0
      const pushItem = (item: McpImportItem): void => {
        if (items.length < MAX_SERVERS_PER_SOURCE) items.push(item)
      }

      for (const found of source.found) {
        const id = itemIdOf(source.kind, found.project, found.name)
        const wireName = clipText(found.name, MAX_NAME_LENGTH)
        const wireProject = found.project !== undefined ? clipText(found.project, MAX_PROJECT_LENGTH) : undefined
        if ('blocked' in found) {
          const blocked = sanitizeBlock(found.blocked)
          const digest = digestOf({ id, blocked })
          const resolved: ResolvedCandidate = {
            id,
            kind: source.kind,
            name: found.name,
            ...(found.project !== undefined ? { project: found.project } : {}),
            disabled: found.disabled,
            digest,
            blocked,
            held: false,
          }
          candidates.set(id, resolved)
          pushItem({
            id,
            digest,
            name: wireName,
            ...(wireProject !== undefined ? { project: wireProject } : {}),
            disabled: found.disabled,
            blocked,
          })
          continue
        }

        const rawShapeBlock = validateServerShape(found, existingDirs)
        if (rawShapeBlock !== undefined) {
          const shapeBlock = sanitizeBlock(rawShapeBlock)
          const digest = digestOf({ id, blocked: shapeBlock })
          const resolved: ResolvedCandidate = {
            id,
            kind: source.kind,
            name: found.name,
            ...(found.project !== undefined ? { project: found.project } : {}),
            disabled: found.disabled,
            digest,
            blocked: shapeBlock,
            held: false,
          }
          candidates.set(id, resolved)
          pushItem({
            id,
            digest,
            name: wireName,
            ...(wireProject !== undefined ? { project: wireProject } : {}),
            disabled: found.disabled,
            blocked: shapeBlock,
          })
          continue
        }

        const normalizedEntry = found.transport === 'stdio'
          ? {
              transport: 'stdio' as const,
              command: found.command.trim(),
              args: [...found.args],
              cwd: found.cwd.trim(),
            }
          : {
              transport: 'streamable-http' as const,
              url: found.url.trim(),
            }

        const existingList = existingState.byKey.get(normalizedServerKey(found.name))
        if (existingList !== undefined && existingList.length > 0) {
          if (existingList.some(existing => matchesExistingEntry(existing, normalizedEntry))) {
            held += 1
            candidates.set(id, {
              id,
              kind: source.kind,
              name: found.name,
              ...(found.project !== undefined ? { project: found.project } : {}),
              disabled: found.disabled,
              digest: '',
              held: true,
            })
            continue
          }
          const existing = existingList[0]!
          const takenBlock = sanitizeBlock({ kind: 'name-taken', detail: existing.name })
          const digest = digestOf({ id, blocked: takenBlock })
          candidates.set(id, {
            id,
            kind: source.kind,
            name: found.name,
            ...(found.project !== undefined ? { project: found.project } : {}),
            disabled: found.disabled,
            digest,
            blocked: takenBlock,
            held: false,
          })
          pushItem({
            id,
            digest,
            name: wireName,
            ...(wireProject !== undefined ? { project: wireProject } : {}),
            disabled: found.disabled,
            blocked: takenBlock,
          })
          continue
        }

        const digest = digestOf({ id, entry: normalizedEntry })
        const targetPreview = clipText(
          normalizedEntry.transport === 'stdio'
            ? formatMaskedCommand(normalizedEntry.command, normalizedEntry.args)
            : maskUrl(normalizedEntry.url),
          MAX_TARGET_PREVIEW_LENGTH,
        )

        const resolved: ResolvedCandidate = {
          id,
          kind: source.kind,
          name: found.name,
          ...(found.project !== undefined ? { project: found.project } : {}),
          disabled: found.disabled,
          digest,
          entry: normalizedEntry,
          targetPreview,
          held: false,
        }
        candidates.set(id, resolved)
        pushItem({
          id,
          digest,
          name: wireName,
          ...(wireProject !== undefined ? { project: wireProject } : {}),
          disabled: found.disabled,
          transport: normalizedEntry.transport,
          targetPreview,
        })
      }

      sources.push({
        kind: source.kind,
        path: clipText(source.path, MAX_PATH_LENGTH),
        state: 'read',
        servers: items,
        held,
      })
    }

    return {
      writable: existingState.writable,
      managerEntry: existingState.managerEntry,
      existing: existingState.byKey,
      sources,
      candidates,
    }
  }

  return {
    async scanImports(): Promise<McpImportScanResult> {
      const scanned = await scanInternal()
      return {
        writable: scanned.writable,
        managerEntry: scanned.managerEntry,
        sources: scanned.sources,
      }
    },

    importServers(request: McpImportRequest): Promise<McpImportResult> {
      const task = writeChain.then(async (): Promise<McpImportResult> => {
        if (request.picks.length === 0) {
          return { importedCount: 0, results: [] }
        }
        const scanned = await scanInternal()
        if (scanned.managerEntry === null) {
          return {
            importedCount: 0,
            results: request.picks.map(pick => ({ id: pick.id, status: 'failed' as const, message: 'MCP manager is unavailable' })),
            error: 'MCP manager is unavailable',
          }
        }
        if (!scanned.writable) {
          return {
            importedCount: 0,
            results: request.picks.map(pick => ({ id: pick.id, status: 'failed' as const, message: 'Settings are read-only' })),
            error: 'Settings are read-only',
          }
        }

        const results: McpImportItemResult[] = []
        const batchTakenKeys = new Set<string>(scanned.existing.keys())
        let importedCount = 0

        for (const pick of request.picks) {
          const candidate = scanned.candidates.get(pick.id)
          if (
            candidate === undefined
            || candidate.held
            || candidate.blocked !== undefined
            || candidate.entry === undefined
            || !equalHex(candidate.digest, pick.digest)
          ) {
            results.push({ id: pick.id, status: 'skipped' })
            continue
          }

          const key = normalizedServerKey(candidate.name)
          if (batchTakenKeys.has(key)) {
            results.push({ id: pick.id, status: 'skipped' })
            continue
          }

          const latestSettings = readManagerSettings(options.ctx, scanned.managerEntry)
          if (!latestSettings.writable || latestSettings.settings === undefined) {
            results.push({ id: pick.id, status: 'failed', message: 'Settings are read-only' })
            continue
          }

          if (Object.keys(latestSettings.servers).some(existingName => normalizedServerKey(existingName) === key)) {
            batchTakenKeys.add(key)
            results.push({ id: pick.id, status: 'skipped' })
            continue
          }

          const value = candidate.entry.transport === 'stdio'
            ? {
                transport: 'stdio',
                command: candidate.entry.command,
                args: [...candidate.entry.args],
                env: {},
                ...(candidate.entry.cwd !== '' ? { cwd: candidate.entry.cwd } : {}),
                enabled: true,
              }
            : {
                transport: 'streamable-http',
                url: candidate.entry.url,
                headers: {},
                enabled: true,
              }

          try {
            await latestSettings.settings.mutate(
              scanned.managerEntry,
              [{ op: 'set', path: ['servers', candidate.name], value }],
              latestSettings.revision,
            )
            batchTakenKeys.add(key)
            importedCount += 1
            results.push({ id: pick.id, status: 'imported' })
          } catch (error) {
            const raw = error instanceof Error ? error.message : String(error)
            const message = clipText(raw, 2000)
            results.push({ id: pick.id, status: 'failed', message: message === '' ? 'write failed' : message })
          }
        }

        return { importedCount, results }
      })
      writeChain = task.catch(() => undefined)
      return task
    },
  }
}
