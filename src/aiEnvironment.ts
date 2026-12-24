/**
 * Bounded, secret-free runtime environment summary for `dsh_market_pro`.
 */
import { clip } from './aiSanitize.ts'
import type { AiOfficialConnectorsReport } from './aiConnectors.ts'
import { classifyIncompatibleItems, type CompatibilityDirection } from './compatibility.ts'
import type { MarketInstalledResult, McpHostContext } from './contract.ts'

export interface AiEnvironmentResult {
  readonly profile: string
  readonly dshVersion?: string
  readonly installedError: string
  readonly installedPackages: readonly {
    readonly packageName: string
    readonly version: string
    readonly enabled: boolean
    readonly repository?: string
    readonly self?: true
    readonly inBox?: true
    readonly hostError?: {
      readonly code: string
      readonly direction?: CompatibilityDirection
      readonly requirements?: string
    }
  }[]
  readonly mcp: {
    readonly managerActive: boolean
    readonly toolGroups: readonly {
      readonly server: string
      readonly toolCount: number
      readonly sampleTools: readonly string[]
    }[]
    readonly serverRows?: readonly { name: string; enabled: boolean }[]
    readonly unmanagedServers: readonly {
      readonly serverName: string
      readonly transport: string
      readonly enabled: boolean
      readonly phase: string | null
    }[]
    readonly toolsError?: string
  }
  readonly officialConnectors?: {
    readonly supported: boolean
    readonly total: number
    readonly installedCount: number
    readonly connectedCount: number
    readonly connectors: readonly {
      readonly id: string
      readonly packageName: string
      readonly kind: 'cli-skill' | 'mcp-oauth'
      readonly installed: boolean
      readonly enabled: boolean
      readonly installedVersion?: string
      readonly accountPhase?: string
    }[]
  }
}

/** Build a secret-free, sanitized summary of installed plugins and MCP servers in this profile. */
export function buildAiEnvironment(
  profile: string,
  installed: MarketInstalledResult,
  mcp: McpHostContext,
  dshVersion?: string,
  officialConnectors?: AiOfficialConnectorsReport,
): AiEnvironmentResult {
  return {
    profile: clip(profile, 80),
    ...(dshVersion ? { dshVersion: clip(dshVersion, 60) } : {}),
    installedError: clip(installed.error, 200),
    installedPackages: installed.packages.slice(0, 100).map((pkg) => {
      let hostError: NonNullable<AiEnvironmentResult['installedPackages'][number]['hostError']> | undefined
      if (pkg.hostError !== undefined) {
        if (pkg.hostError.code === 'incompatible-version') {
          const info = classifyIncompatibleItems(pkg.hostError.incompatible, dshVersion)
          hostError = {
            code: 'incompatible-version',
            direction: info.direction,
            ...(info.requirementsText ? { requirements: clip(info.requirementsText, 200) } : {}),
          }
        } else {
          hostError = { code: clip(pkg.hostError.code, 60) }
        }
      }
      return {
        packageName: clip(pkg.packageName, 120),
        version: clip(pkg.version, 60),
        enabled: pkg.enabled,
        ...(pkg.repository !== '' ? { repository: clip(pkg.repository, 140) } : {}),
        ...(pkg.self ? { self: true as const } : {}),
        ...(pkg.inBox ? { inBox: true as const } : {}),
        ...(hostError !== undefined ? { hostError } : {}),
      }
    }),
    mcp: {
      managerActive: mcp.managerActive,
      toolGroups: mcp.tools.slice(0, 40).map(group => ({
        server: clip(group.server, 80),
        toolCount: group.tools.length,
        sampleTools: group.tools.slice(0, 8).map(tool => clip(tool.name, 80)),
      })),
      ...(mcp.serverRows && { serverRows: mcp.serverRows.slice(0, 40).map(row => ({ name: clip(row.name, 80), enabled: row.enabled })) }),
      unmanagedServers: mcp.unmanaged.slice(0, 40).map(server => ({
        serverName: clip(server.serverName, 80),
        transport: server.transport,
        enabled: server.enabled,
        phase: server.phase,
      })),
      ...(mcp.toolsError !== '' ? { toolsError: clip(mcp.toolsError, 200) } : {}),
    },
    ...(officialConnectors !== undefined
      ? {
          officialConnectors: {
            supported: officialConnectors.supported,
            total: officialConnectors.connectors.length,
            installedCount: officialConnectors.installedCount,
            connectedCount: officialConnectors.connectedCount,
            connectors: officialConnectors.connectors.map(item => ({
              id: item.id,
              packageName: item.packageName,
              kind: item.kind,
              installed: item.installed,
              enabled: item.enabled,
              ...(item.installedVersion !== undefined ? { installedVersion: item.installedVersion } : {}),
              ...(item.accountPhase !== undefined ? { accountPhase: item.accountPhase } : {}),
            })),
          },
        }
      : {}),
  }
}
