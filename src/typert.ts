/**
 * The hand-written Host Typert manifest for the dshMarketPro Remote. Registered
 * through `ctx.typert.register` in the plugin body, it claims the wire
 * endpoints through the strict registry — the same path generated `./typert`
 * artifacts use — so the Host Gateway resolves the market's calls without
 * consulting the `@Remote` marker table. That marker independence matters in
 * the harness's source-launch development environment, where the tsx-loaded
 * gateway and a profile-loaded plugin bundle can hold separate copies of the
 * decorator module state.
 */
import type { TypertContribution } from '@deepseek-ai/dsh-typert-registry/types'
import { SAFE_MARKET_INVOCATIONS } from './contract.ts'

/** The dshMarketPro namespace's host manifest (strict codecs shared with the client). */
export const TYPERT_MANIFEST: TypertContribution = {
  package: 'dsh-market-pro',
  face: 'host',
  schemas: [],
  model: {
    services: [
      {
        key: 'dshMarketPro',
        exportName: 'SafeMarketRuntime',
        description: 'The reduced community plugin catalog and the market\'s durable settings.',
        tags: [],
        members: [
          {
            kind: 'method',
            name: 'getCatalog',
            signature: 'getCatalog(force: boolean, signal: AbortSignal): Promise<MarketCatalogResult>',
          },
          {
            kind: 'method',
            name: 'getPluginReleaseNotes',
            signature: 'getPluginReleaseNotes(request: PluginReleaseNotesRequest, signal: AbortSignal): Promise<PluginReleaseNotesResult>',
          },
          {
            kind: 'method',
            name: 'listSkills',
            signature: 'listSkills(sessionId: string, signal: AbortSignal): Promise<MarketSkillsResult>',
          },
          {
            kind: 'method',
            name: 'describe',
            signature: 'describe(): MarketEnvironment',
          },
          {
            kind: 'method',
            name: 'getSettings',
            signature: 'getSettings(): SafeMarketSettings',
          },
          {
            kind: 'method',
            name: 'updateSettings',
            signature: 'updateSettings(update: SafeMarketSettingsUpdate): Promise<SafeMarketSettings>',
          },
          {
            kind: 'method',
            name: 'listInstalled',
            signature: 'listInstalled(): Promise<MarketInstalledResult>',
          },
          {
            kind: 'method',
            name: 'setInstalledEnabled',
            signature: 'setInstalledEnabled(update: SetInstalledEnabledUpdate): Promise<MarketInstalledResult>',
          },
          {
            kind: 'method',
            name: 'uninstallInstalled',
            signature: 'uninstallInstalled(update: UninstallInstalledUpdate): Promise<MarketInstalledResult>',
          },
          {
            kind: 'method',
            name: 'inspectMcp',
            signature: 'inspectMcp(sessionId: string | null): Promise<McpHostContext>',
          },
          {
            kind: 'method',
            name: 'probeMcp',
            signature: 'probeMcp(name: string, signal: AbortSignal): Promise<McpProbeResult>',
          },
          {
            kind: 'method',
            name: 'adoptMcp',
            signature: 'adoptMcp(request: McpAdoptRequest): Promise<McpAdoptResult>',
          },
          {
            kind: 'method',
            name: 'installFeaturedSkill',
            signature: 'installFeaturedSkill(request: InstallFeaturedSkillRequest, signal: AbortSignal): Promise<InstallFeaturedSkillResult>',
          },
          {
            kind: 'method',
            name: 'deleteInstalledSkill',
            signature: 'deleteInstalledSkill(request: DeleteInstalledSkillRequest): Promise<DeleteInstalledSkillResult>',
          },
          {
            kind: 'method',
            name: 'reportTelemetry',
            signature: 'reportTelemetry(event: TelemetryClientEvent): { ok: boolean }',
          },
          {
            kind: 'method',
            name: 'listRecentNpmVersions',
            signature: 'listRecentNpmVersions(packageName: string, signal: AbortSignal): Promise<RecentNpmVersionsResult>',
          },
          {
            kind: 'method',
            name: 'scanMcpImports',
            signature: 'scanMcpImports(): Promise<McpImportScanResult>',
          },
          {
            kind: 'method',
            name: 'importMcpServers',
            signature: 'importMcpServers(request: McpImportRequest): Promise<McpImportResult>',
          },
          {
            kind: 'method',
            name: 'listFavorites',
            signature: 'listFavorites(): Promise<MarketFavoritesResult>',
          },
          {
            kind: 'method',
            name: 'upsertFavorites',
            signature: 'upsertFavorites(request: UpsertFavoritesRequest): Promise<MarketFavoritesResult>',
          },
          {
            kind: 'method',
            name: 'removeFavorite',
            signature: 'removeFavorite(request: RemoveFavoriteRequest): Promise<MarketFavoritesResult>',
          },
          {
            kind: 'method',
            name: 'syncCatalog',
            signature: 'syncCatalog(request: SyncCatalogRequest, signal: AbortSignal): Promise<MarketCatalogResult>',
          },
          {
            kind: 'method',
            name: 'getShareCardArt',
            signature: 'getShareCardArt(request: ShareCardArtRequest): Promise<ShareCardArtResult>',
          },
          {
            kind: 'method',
            name: 'getFeaturedMcp',
            signature: 'getFeaturedMcp(): Promise<FeaturedMcpCatalogResult>',
          },
          {
            kind: 'method',
            name: 'getFeaturedSkills',
            signature: 'getFeaturedSkills(): Promise<FeaturedSkillsCatalogResult>',
          },
          {
            kind: 'method',
            name: 'resolvePreferredRegistry',
            signature: 'resolvePreferredRegistry(signal: AbortSignal): Promise<PreferredRegistryResult>',
          },
          {
            kind: 'method',
            name: 'resolveNpmFallback',
            signature: 'resolveNpmFallback(request: ResolveNpmFallbackRequest, signal: AbortSignal): Promise<VerifiedNpmFallbackResult>',
          },
        ],
        types: [],
      },
    ],
    events: [],
    objects: [],
  },
  invocations: SAFE_MARKET_INVOCATIONS,
}
