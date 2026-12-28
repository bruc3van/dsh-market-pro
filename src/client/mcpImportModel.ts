/**
 * Pure selection, grouping, and collision-detection helpers for the local
 * multi-tool MCP import modal.
 */
import type { McpImportItem, McpImportPick, McpImportSource, McpImportSourceKind } from '../contract.ts'

export const MCP_IMPORT_SOURCE_ORDER: readonly McpImportSourceKind[] = [
  'codex',
  'claude-code',
  'kimi-code',
  'zcode',
  'antigravity',
]

export const MCP_IMPORT_TOOL_LABELS: Readonly<Record<McpImportSourceKind, string>> = {
  codex: 'Codex',
  'claude-code': 'Claude Code',
  'kimi-code': 'Kimi Code',
  zcode: 'ZCode',
  antigravity: 'Antigravity',
}

export function normalizeImportName(name: string): string {
  return name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_')
}

export function importableCountOf(source: McpImportSource): number {
  return source.servers.filter(item => item.blocked === undefined).length
}

export function initialMcpImportSource(sources: readonly McpImportSource[]): McpImportSourceKind {
  const withImportable = sources.find(source => source.state === 'read' && importableCountOf(source) > 0)
  if (withImportable !== undefined) return withImportable.kind
  const withAny = sources.find(source => source.state === 'read' && (source.servers.length > 0 || source.held > 0))
  if (withAny !== undefined) return withAny.kind
  const unreadable = sources.find(source => source.state === 'unreadable')
  if (unreadable !== undefined) return unreadable.kind
  return sources[0]?.kind ?? MCP_IMPORT_SOURCE_ORDER[0]!
}

export function defaultMcpImportPicks(sources: readonly McpImportSource[]): ReadonlySet<string> {
  const selected = new Set<string>()
  const claimedNames = new Set<string>()
  for (const source of sources) {
    if (source.state !== 'read') continue
    for (const item of source.servers) {
      // Leave disabled and project-local (e.g. Claude Code local-scope) servers unchecked by default:
      // importing promotes them to profile-wide scope across all sessions.
      if (item.blocked !== undefined || item.disabled || item.project !== undefined) continue
      const key = normalizeImportName(item.name)
      if (claimedNames.has(key)) continue
      claimedNames.add(key)
      selected.add(item.id)
    }
  }
  return selected
}

export function toggleMcpImportPick(
  selected: ReadonlySet<string>,
  id: string,
  sources?: readonly McpImportSource[],
): ReadonlySet<string> {
  const next = new Set(selected)
  if (next.has(id)) {
    next.delete(id)
    return next
  }
  if (sources !== undefined) {
    let targetKey: string | undefined
    for (const source of sources) {
      const found = source.servers.find(item => item.id === id)
      if (found !== undefined) {
        targetKey = normalizeImportName(found.name)
        break
      }
    }
    if (targetKey !== undefined) {
      for (const source of sources) {
        for (const item of source.servers) {
          if (item.id !== id && next.has(item.id) && normalizeImportName(item.name) === targetKey) {
            next.delete(item.id)
          }
        }
      }
    }
  }
  next.add(id)
  return next
}

export function findClashingImportNames(
  sources: readonly McpImportSource[],
  selected: ReadonlySet<string>,
): ReadonlySet<string> {
  const counts = new Map<string, number>()
  for (const source of sources) {
    for (const item of source.servers) {
      if (!selected.has(item.id) || item.blocked !== undefined) continue
      const key = normalizeImportName(item.name)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  const clashes = new Set<string>()
  for (const [key, count] of counts) {
    if (count > 1) clashes.add(key)
  }
  return clashes
}

export interface McpImportGroup {
  readonly project: string | null
  readonly items: readonly McpImportItem[]
}

export function groupImportSourceServers(source: McpImportSource): readonly McpImportGroup[] {
  const order: (string | null)[] = []
  const byProject = new Map<string | null, McpImportItem[]>()
  for (const item of source.servers) {
    const key = item.project ?? null
    let bucket = byProject.get(key)
    if (bucket === undefined) {
      bucket = []
      byProject.set(key, bucket)
      order.push(key)
    }
    bucket.push(item)
  }
  // User-level (`null`) always renders first.
  order.sort((a, b) => (a === null ? -1 : b === null ? 1 : 0))
  return order.map(project => ({ project, items: byProject.get(project)! }))
}

export interface SelectedImportCommand {
  readonly id: string
  readonly name: string
  readonly command: string
}

export function selectedImportCommands(
  sources: readonly McpImportSource[],
  selected: ReadonlySet<string>,
): readonly SelectedImportCommand[] {
  const commands: SelectedImportCommand[] = []
  for (const source of sources) {
    for (const item of source.servers) {
      if (!selected.has(item.id) || item.blocked !== undefined) continue
      if (item.transport === 'stdio' && item.targetPreview) {
        commands.push({ id: item.id, name: item.name, command: item.targetPreview })
      }
    }
  }
  return commands
}

export function buildMcpImportPicks(
  sources: readonly McpImportSource[],
  selected: ReadonlySet<string>,
): readonly McpImportPick[] {
  const picks: McpImportPick[] = []
  for (const source of sources) {
    for (const item of source.servers) {
      if (!selected.has(item.id) || item.blocked !== undefined) continue
      picks.push({ id: item.id, digest: item.digest })
    }
  }
  return picks
}
