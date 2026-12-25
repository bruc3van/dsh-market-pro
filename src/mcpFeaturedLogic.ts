/**
 * Pure types and identity/filter helpers for curated MCP servers,
 * decoupled from the 500-item static dataset so the browser bundle stays lean.
 */

export type FeaturedMcpCategory =
  | 'developer-tools'
  | 'knowledge-research'
  | 'web-browser'
  | 'media-vision'
  | 'integrations-sharing'
  | 'utilities'
  | 'agents-workflows'

export const FEATURED_MCP_CATEGORIES: readonly FeaturedMcpCategory[] = [
  'developer-tools',
  'knowledge-research',
  'web-browser',
  'media-vision',
  'integrations-sharing',
  'utilities',
  'agents-workflows',
]

const LEGACY_MCP_CATEGORY_ALIASES: Readonly<Record<string, FeaturedMcpCategory>> = {
  dev: 'developer-tools',
  docs: 'knowledge-research',
  search: 'web-browser',
  browser: 'web-browser',
  visual: 'media-vision',
  office: 'integrations-sharing',
  life: 'utilities',
  memory: 'agents-workflows',
}

export function normalizeFeaturedMcpCategory(raw: string): FeaturedMcpCategory | undefined {
  const key = raw.trim().toLowerCase()
  if ((FEATURED_MCP_CATEGORIES as readonly string[]).includes(key)) {
    return key as FeaturedMcpCategory
  }
  return LEGACY_MCP_CATEGORY_ALIASES[key]
}

export interface FeaturedMcpInput {
  readonly key: string
  readonly where: 'env' | 'header' | 'arg'
  readonly flag?: string
  readonly labelZh: string
  readonly labelEn: string
  readonly descriptionZh?: string
  readonly descriptionEn?: string
  readonly placeholder?: string
  readonly secret?: boolean
  readonly required?: boolean
  readonly format?: string
  readonly helpUrl?: string
}

export interface FeaturedMcpServer {
  readonly id: string
  readonly title: string
  readonly publisher: string
  readonly repo?: string
  readonly icon?: string
  readonly homepage: string
  readonly category: FeaturedMcpCategory
  readonly descriptionZh: string
  readonly descriptionEn: string
  readonly keywords?: readonly string[]
  readonly transport: 'stdio' | 'streamable-http'
  readonly command?: string
  readonly args?: readonly string[]
  readonly env?: Readonly<Record<string, string>>
  readonly startupTimeoutMs?: number
  readonly url?: string
  readonly headers?: Readonly<Record<string, string>>
  readonly inputs: readonly FeaturedMcpInput[]
}

const UV_VALUED_OPTS = new Set([
  '--with', '-w', '--with-editable', '--with-requirements', '-p', '--python', '--prerelease',
  '--index', '--index-url', '-i', '--extra-index-url', '--default-index',
  '--resolution', '--constraints', '-c', '--overrides',
])

const basenameLower = (command: string): string =>
  command.trim().replace(/^.*[\\/]/, '').replace(/\.(?:exe|cmd|bat)$/i, '').toLowerCase()

export function mcpIdentityKey(target: {
  readonly transport?: string
  readonly url?: string
  readonly command?: string
  readonly args?: readonly string[]
}): string {
  if (target.transport === 'streamable-http' || target.transport === 'http') {
    const raw = (target.url ?? '').trim()
    if (raw === '') return ''
    try {
      const parsed = new URL(raw)
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}`.toLowerCase().replace(/\/+$/, '')
    } catch {
      return raw.replace(/^(https?:\/\/)[^/?#]+@/i, '$1').split(/[?#]/, 1)[0]!.toLowerCase().replace(/\/+$/, '')
    }
  }
  if (target.transport !== 'stdio') return ''
  let cmd = basenameLower(target.command ?? '')
  let args = [...(target.args ?? [])]
  if (cmd === '') return ''
  if (cmd === 'cmd' && args.length >= 2 && /^\/[ck]$/i.test(args[0]!)) {
    cmd = basenameLower(args[1]!)
    args = args.slice(2)
  }
  const isUv = cmd === 'uvx'
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!.trim()
    if (isUv && UV_VALUED_OPTS.has(arg)) {
      i += 1
      continue
    }
    if (arg === '' || arg.startsWith('-') || arg === 'run' || arg === 'dlx') continue
    const at = arg.lastIndexOf('@')
    const pkg = at > 0 ? arg.slice(0, at) : arg
    return `${cmd} ${pkg.toLowerCase()}`
  }
  return cmd
}

export function pickAvailableServerName(baseId: string, taken: ReadonlySet<string>): string {
  const clean = baseId.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'mcp-server'
  if (!taken.has(clean)) return clean
  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const tail = `-${suffix}`
    const candidate = `${clean.slice(0, 32 - tail.length)}${tail}`
    if (!taken.has(candidate)) return candidate
  }
  return clean
}

export type FeaturedMcpRuntimeFilter = 'all' | 'no-key' | 'http' | 'npx' | 'uvx'

export function matchesFeaturedRuntime(item: FeaturedMcpServer, filter: FeaturedMcpRuntimeFilter): boolean {
  switch (filter) {
    case 'all': return true
    case 'no-key': return !item.inputs.some(input => input.required === true && input.secret === true)
    case 'http': return item.transport === 'streamable-http'
    case 'npx': return item.transport === 'stdio' && item.command === 'npx'
    case 'uvx': return item.transport === 'stdio' && item.command === 'uvx'
  }
}

const featuredMcpSearchCache = new WeakMap<FeaturedMcpServer, string>()

function featuredMcpHaystack(item: FeaturedMcpServer): string {
  let cached = featuredMcpSearchCache.get(item)
  if (cached === undefined) {
    cached = [
      item.id,
      item.title,
      item.publisher,
      item.descriptionZh,
      item.descriptionEn,
      ...(item.keywords ?? []),
      item.command ?? '',
      ...(item.args ?? []),
      item.url ?? '',
    ].join(' ').toLocaleLowerCase()
    featuredMcpSearchCache.set(item, cached)
  }
  return cached
}

export function matchesFeaturedMcp(
  item: FeaturedMcpServer,
  query: string,
  category: FeaturedMcpCategory | 'all',
  runtime: FeaturedMcpRuntimeFilter = 'all',
): boolean {
  if (category !== 'all' && item.category !== category) return false
  if (!matchesFeaturedRuntime(item, runtime)) return false
  const needle = query.trim().toLocaleLowerCase()
  if (needle === '') return true
  const haystack = featuredMcpHaystack(item)
  const terms = needle.split(/\s+/).filter(Boolean)
  return terms.every(term => haystack.includes(term))
}

export function featuredRuntimeBadge(item: FeaturedMcpServer): string {
  if (item.transport === 'streamable-http') return 'HTTP'
  return item.command ?? 'stdio'
}

export function featuredTargetPreview(item: FeaturedMcpServer): string {
  if (item.transport === 'streamable-http') return item.url ?? ''
  return [item.command ?? '', ...(item.args ?? [])].filter(part => part !== '').join(' ')
}

export function hasRequiredInputs(item: FeaturedMcpServer): boolean {
  return item.inputs.some(input => input.required === true)
}

export function hasSecretInputs(item: FeaturedMcpServer): boolean {
  return item.inputs.some(input => input.secret === true)
}
