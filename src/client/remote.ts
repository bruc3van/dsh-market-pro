/**
 * The client-side Typert Remote contribution for the dshMarketPro host service:
 * mounts the shared strict descriptors into `ctx.remote.dshMarketPro`. The
 * descriptors and codecs come from the shared contract module, so the browser
 * bundle and the host manifest stay on one wire definition.
 */
import type { RemoteResult, TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol'
import { SAFE_MARKET_INVOCATIONS } from '../contract.ts'
import type {
  DeleteInstalledSkillRequest,
  DeleteInstalledSkillResult,
  FeaturedMcpCatalogResult,
  FeaturedSkillsCatalogResult,
  InstallFeaturedSkillRequest,
  InstallFeaturedSkillResult,
  McpAdoptRequest,
  McpAdoptResult,
  McpHostContext,
  McpImportRequest,
  McpImportResult,
  McpImportScanResult,
  McpProbeResult,
  MarketCatalogResult,
  MarketEnvironment,
  MarketFavoritesResult,
  MarketInstalledResult,
  MarketSkillsResult,
  PluginReleaseNotesRequest,
  PluginReleaseNotesResult,
  PreferredRegistryResult,
  RecentNpmVersionsResult,
  RemoveFavoriteRequest,
  ResolveNpmFallbackRequest,
  SafeMarketSettings,
  SafeMarketSettingsUpdate,
  SetInstalledEnabledUpdate,
  ShareCardArtRequest,
  ShareCardArtResult,
  SyncCatalogRequest,
  TelemetryAck,
  TelemetryClientEvent,
  UninstallInstalledUpdate,
  UpsertFavoritesRequest,
  VerifiedNpmFallbackResult,
} from '../contract.ts'

/** The dshMarketPro Remote namespace's client contribution. */
export const SAFE_MARKET_REMOTE: TypertRemoteContribution = {
  package: 'dsh-market-pro',
  descriptors: SAFE_MARKET_INVOCATIONS,
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  // Typed face of the mounted namespace. Note: the runtime access is NOT the
  // dotted `ctx.remote.dshMarketPro` read — that path walks the cordis fiber
  // chain and stops at the Loader's runtime-less internal forks between a
  // plugin entry and the root fiber. The plugin resolves the namespace
  // service through `reflectRemote(ctx, 'dshMarketPro')` (`remote:dshMarketPro`,
  // falling back to `remote.dshMarketPro` on pre-0.4 hosts) instead
  // (see client/index.ts).
  /** The `dshMarketPro` namespace face mounted under `ctx.remote.dshMarketPro`. */
  interface TypertRemoteNamespace$6473684d61726b657450726f {
    getCatalog: (force: boolean, signal?: AbortSignal) => Promise<RemoteResult<MarketCatalogResult>>
    getPluginReleaseNotes: (request: PluginReleaseNotesRequest, signal?: AbortSignal) => Promise<RemoteResult<PluginReleaseNotesResult>>
    // The Session id marshals as the first positional argument (wire field
    // `sessionId`), before the cancellation signal.
    listSkills: (sessionId: string, signal?: AbortSignal) => Promise<RemoteResult<MarketSkillsResult>>
    describe: () => Promise<RemoteResult<MarketEnvironment>>
    getSettings: () => Promise<RemoteResult<SafeMarketSettings>>
    updateSettings: (update: SafeMarketSettingsUpdate) => Promise<RemoteResult<SafeMarketSettings>>
    listInstalled: () => Promise<RemoteResult<MarketInstalledResult>>
    setInstalledEnabled: (update: SetInstalledEnabledUpdate) => Promise<RemoteResult<MarketInstalledResult>>
    uninstallInstalled: (update: UninstallInstalledUpdate) => Promise<RemoteResult<MarketInstalledResult>>
    inspectMcp: (sessionId: string | null) => Promise<RemoteResult<McpHostContext>>
    probeMcp: (name: string, signal?: AbortSignal) => Promise<RemoteResult<McpProbeResult>>
    adoptMcp: (request: McpAdoptRequest) => Promise<RemoteResult<McpAdoptResult>>
    installFeaturedSkill: (request: InstallFeaturedSkillRequest, signal?: AbortSignal) => Promise<RemoteResult<InstallFeaturedSkillResult>>
    deleteInstalledSkill: (request: DeleteInstalledSkillRequest) => Promise<RemoteResult<DeleteInstalledSkillResult>>
    reportTelemetry: (event: TelemetryClientEvent) => Promise<RemoteResult<TelemetryAck>>
    listRecentNpmVersions: (packageName: string, signal?: AbortSignal) => Promise<RemoteResult<RecentNpmVersionsResult>>
    scanMcpImports: () => Promise<RemoteResult<McpImportScanResult>>
    importMcpServers: (request: McpImportRequest) => Promise<RemoteResult<McpImportResult>>
    listFavorites: () => Promise<RemoteResult<MarketFavoritesResult>>
    upsertFavorites: (request: UpsertFavoritesRequest) => Promise<RemoteResult<MarketFavoritesResult>>
    removeFavorite: (request: RemoveFavoriteRequest) => Promise<RemoteResult<MarketFavoritesResult>>
    syncCatalog: (request: SyncCatalogRequest, signal?: AbortSignal) => Promise<RemoteResult<MarketCatalogResult>>
    getShareCardArt: (request: ShareCardArtRequest) => Promise<RemoteResult<ShareCardArtResult>>
    getFeaturedMcp: () => Promise<RemoteResult<FeaturedMcpCatalogResult>>
    getFeaturedSkills: () => Promise<RemoteResult<FeaturedSkillsCatalogResult>>
    resolvePreferredRegistry: (signal?: AbortSignal) => Promise<RemoteResult<PreferredRegistryResult>>
    resolveNpmFallback: (request: ResolveNpmFallbackRequest, signal?: AbortSignal) => Promise<RemoteResult<VerifiedNpmFallbackResult>>
  }
  interface TypertRemoteMap {
    'dshMarketPro/getCatalog': (force: boolean, signal?: AbortSignal) => Promise<RemoteResult<MarketCatalogResult>>
    'dshMarketPro/syncCatalog': (request: SyncCatalogRequest, signal?: AbortSignal) => Promise<RemoteResult<MarketCatalogResult>>
    'dshMarketPro/getShareCardArt': (request: ShareCardArtRequest) => Promise<RemoteResult<ShareCardArtResult>>
    'dshMarketPro/getFeaturedMcp': () => Promise<RemoteResult<FeaturedMcpCatalogResult>>
    'dshMarketPro/getFeaturedSkills': () => Promise<RemoteResult<FeaturedSkillsCatalogResult>>
    'dshMarketPro/resolvePreferredRegistry': (signal?: AbortSignal) => Promise<RemoteResult<PreferredRegistryResult>>
    'dshMarketPro/resolveNpmFallback': (request: ResolveNpmFallbackRequest, signal?: AbortSignal) => Promise<RemoteResult<VerifiedNpmFallbackResult>>
    'dshMarketPro/getPluginReleaseNotes': (request: PluginReleaseNotesRequest, signal?: AbortSignal) => Promise<RemoteResult<PluginReleaseNotesResult>>
    'dshMarketPro/listSkills': (sessionId: string, signal?: AbortSignal) => Promise<RemoteResult<MarketSkillsResult>>
    'dshMarketPro/describe': () => Promise<RemoteResult<MarketEnvironment>>
    'dshMarketPro/getSettings': () => Promise<RemoteResult<SafeMarketSettings>>
    'dshMarketPro/updateSettings': (update: SafeMarketSettingsUpdate) => Promise<RemoteResult<SafeMarketSettings>>
    'dshMarketPro/listInstalled': () => Promise<RemoteResult<MarketInstalledResult>>
    'dshMarketPro/setInstalledEnabled': (update: SetInstalledEnabledUpdate) => Promise<RemoteResult<MarketInstalledResult>>
    'dshMarketPro/uninstallInstalled': (update: UninstallInstalledUpdate) => Promise<RemoteResult<MarketInstalledResult>>
    'dshMarketPro/inspectMcp': (sessionId: string | null) => Promise<RemoteResult<McpHostContext>>
    'dshMarketPro/probeMcp': (name: string, signal?: AbortSignal) => Promise<RemoteResult<McpProbeResult>>
    'dshMarketPro/adoptMcp': (request: McpAdoptRequest) => Promise<RemoteResult<McpAdoptResult>>
    'dshMarketPro/installFeaturedSkill': (request: InstallFeaturedSkillRequest, signal?: AbortSignal) => Promise<RemoteResult<InstallFeaturedSkillResult>>
    'dshMarketPro/deleteInstalledSkill': (request: DeleteInstalledSkillRequest) => Promise<RemoteResult<DeleteInstalledSkillResult>>
    'dshMarketPro/reportTelemetry': (event: TelemetryClientEvent) => Promise<RemoteResult<TelemetryAck>>
    'dshMarketPro/listRecentNpmVersions': (packageName: string, signal?: AbortSignal) => Promise<RemoteResult<RecentNpmVersionsResult>>
    'dshMarketPro/scanMcpImports': () => Promise<RemoteResult<McpImportScanResult>>
    'dshMarketPro/importMcpServers': (request: McpImportRequest) => Promise<RemoteResult<McpImportResult>>
    'dshMarketPro/listFavorites': () => Promise<RemoteResult<MarketFavoritesResult>>
    'dshMarketPro/upsertFavorites': (request: UpsertFavoritesRequest) => Promise<RemoteResult<MarketFavoritesResult>>
    'dshMarketPro/removeFavorite': (request: RemoveFavoriteRequest) => Promise<RemoteResult<MarketFavoritesResult>>
  }
  interface TypertRemoteNamespaceMap {
    dshMarketPro: TypertRemoteNamespace$6473684d61726b657450726f
  }
}
