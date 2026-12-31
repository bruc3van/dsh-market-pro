/**
 * The safe-market Host Remote service (`ctx.dshMarketPro`, wire namespace
 * `dshMarketPro`). Registered as a TypertRemoteService so the Host Gateway
 * exports its `@Remote` methods to the Web client under
 * `/api/dshMarketPro/<method>`.
 *
 * The catalog read lives here rather than in the browser for two reasons:
 * network reads share a durable cache across clients, and remote text is
 * sanitized on one side of the wire before any renderer sees it.
 */
import type { Context } from '@deepseek-ai/cordis'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type { CatalogSource } from './catalog.ts'
import type { InstalledManager } from './installed.ts'
import type {
  McpAdoptRequest,
  McpAdoptResult,
  McpHostContext,
  McpImportRequest,
  McpImportResult,
  McpImportScanResult,
  McpProbeResult,
} from './contract.ts'
import type {
  DeleteInstalledSkillRequest,
  DeleteInstalledSkillResult,
  FeaturedMcpCatalogResult,
  FeaturedSkillsCatalogResult,
  InstallFeaturedSkillRequest,
  InstallFeaturedSkillResult,
  MarketCatalogResult,
  MarketEnvironment,
  MarketFavoritesResult,
  MarketInstalledResult,
  MarketSkillsResult,
  PluginReleaseNotesReader,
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
} from './contract.ts'

/** Market service: the reduced catalog, the plugin's durable settings, and the installed-panel verbs. */
export class SafeMarketRuntime extends TypertRemoteService {
  /**
   * Register the service under the `dshMarketPro` key (the wire namespace).
   * @param ctx - owning cordis context.
   * @param catalog - the catalog reader.
   * @param readSettings - live settings read.
   * @param writeSettings - durable settings write.
   * @param installed - the installed-plugin manager.
   */
  constructor(
    ctx: Context,
    private readonly catalog: CatalogSource,
    private readonly readSettings: () => SafeMarketSettings,
    private readonly writeSettings: (update: SafeMarketSettingsUpdate) => Promise<SafeMarketSettings>,
    private readonly readSkills: (sessionId: string, signal: AbortSignal) => Promise<MarketSkillsResult>,
    private readonly environment: MarketEnvironment,
    private readonly installed: InstalledManager,
    private readonly readMcp: (sessionId: string | null) => Promise<McpHostContext>,
    private readonly probe: (name: string, signal: AbortSignal) => Promise<McpProbeResult>,
    private readonly adopt: (loaderId: string) => Promise<McpAdoptResult>,
    private readonly telemetry?: (event: TelemetryClientEvent) => void,
    private readonly installSkill?: (request: InstallFeaturedSkillRequest, signal: AbortSignal) => Promise<InstallFeaturedSkillResult>,
    private readonly deleteSkill?: (request: DeleteInstalledSkillRequest) => Promise<DeleteInstalledSkillResult>,
    private readonly readRecentNpmVersions?: (packageName: string, signal: AbortSignal) => Promise<RecentNpmVersionsResult>,
    private readonly readReleaseNotes?: PluginReleaseNotesReader,
    private readonly scanImports?: () => Promise<McpImportScanResult>,
    private readonly importServers?: (request: McpImportRequest) => Promise<McpImportResult>,
    private readonly favorites?: {
      readonly list: () => Promise<MarketFavoritesResult>
      readonly upsert: (request: UpsertFavoritesRequest) => Promise<MarketFavoritesResult>
      readonly remove: (request: RemoveFavoriteRequest) => Promise<MarketFavoritesResult>
    },
    private readonly assets?: {
      readonly getShareCardArt: (request: ShareCardArtRequest) => Promise<ShareCardArtResult>
      readonly getFeaturedMcp: () => Promise<FeaturedMcpCatalogResult>
      readonly getFeaturedSkills: () => Promise<FeaturedSkillsCatalogResult>
    },
    private readonly installSupport?: {
      readonly resolvePreferredRegistry?: (signal: AbortSignal) => Promise<PreferredRegistryResult>
      readonly resolveNpmFallback?: (request: ResolveNpmFallbackRequest, signal: AbortSignal) => Promise<VerifiedNpmFallbackResult>
    },
  ) {
    super(ctx, 'dshMarketPro')
  }

  /**
   * The deployment facts the browser needs to NAME the install command —
   * which profile an install would change. This plugin never runs it.
   */
  @Remote
  describe(): MarketEnvironment {
    return this.environment
  }

  /**
   * The skills the addressed session can currently resolve.
   *
   * Read-only, and deliberately not gated on the market switch: listing what
   * is already installed reaches nothing outside this machine, so it answers
   * whether or not the user has turned the catalog on.
   * @param sessionId - the Session whose directory and preset select the
   *   layers; a cold Session is read, never resumed.
   * @param signal - caller lifetime; discovery races it.
   * @returns the merged skill list, and whether discovery was complete.
   */
  @Remote
  async listSkills(sessionId: string, signal: AbortSignal): Promise<MarketSkillsResult> {
    return await this.readSkills(sessionId, signal)
  }

  /** Read the resolved durable settings through the plugin-owned wire. */
  @Remote
  getSettings(): SafeMarketSettings {
    return this.readSettings()
  }

  /** Persist one settings field and return the resolved section. */
  @Remote
  updateSettings(update: SafeMarketSettingsUpdate): Promise<SafeMarketSettings> {
    return this.writeSettings(update)
  }

  /**
   * Read the reduced community catalog.
   *
   * Refuses while the market is off: the switch is what authorizes this Host
   * to reach the snapshot at all, so a disabled market must not be reachable
   * by asking the wire directly.
   * @param force - bypass the refresh interval (a user gesture, not a poll).
   * @param signal - caller lifetime; the reads race it.
   * @returns the catalog, or the reason it could not be read.
   */
  @Remote
  async getCatalog(force: boolean, signal: AbortSignal): Promise<MarketCatalogResult> {
    if (!this.readSettings().enabled) {
      throw new Error('DSH Market Pro is disabled in Settings')
    }
    return await this.catalog.read(force, signal)
  }

  /** Conditional catalog sync that returns `notModified: true` when the client already holds the active snapshot. */
  @Remote
  async syncCatalog(request: SyncCatalogRequest, signal: AbortSignal): Promise<MarketCatalogResult> {
    if (!this.readSettings().enabled) {
      throw new Error('DSH Market Pro is disabled in Settings')
    }
    if (this.catalog.sync !== undefined) {
      return await this.catalog.sync(request, signal)
    }
    const result = await this.catalog.read(request.force, signal)
    if (
      request.knownSnapshotId
      && result.catalog !== null
      && result.catalog.snapshotId === request.knownSnapshotId
    ) {
      return {
        catalog: null,
        notModified: true,
        refreshedAt: result.catalog.refreshedAt,
        stale: result.stale,
        error: result.error,
      }
    }
    return result
  }

  @Remote
  async getPluginReleaseNotes(request: PluginReleaseNotesRequest, signal: AbortSignal): Promise<PluginReleaseNotesResult> {
    if (!this.readSettings().enabled || this.readReleaseNotes === undefined) return { status: 'unavailable' }
    return await this.readReleaseNotes(request, signal)
  }

  /**
   * The plugins installed into this profile, with live enable state.
   *
   * Like the skills read, deliberately not gated on the market switch: the
   * answer comes from this machine's own profile files and Loader tree, so it
   * reaches nothing outside and answers whether or not the catalog is on.
   */
  @Remote
  async listInstalled(): Promise<MarketInstalledResult> {
    return await this.installed.list()
  }

  /**
   * Enable or disable one installed package: durable rows in the profile's own
   * patch layer, then a live nudge so the change applies without a restart.
   */
  @Remote
  async setInstalledEnabled(update: SetInstalledEnabledUpdate): Promise<MarketInstalledResult> {
    return await this.installed.setEnabled(update.packageName, update.enabled)
  }

  /**
   * Uninstall one installed package. A user plugin is stopped, then pruned
   * with `pnpm remove` (lockfile and `node_modules` included); an in-box
   * seat is dropped from the manifest and its copied directory is deleted.
   * The next boot's sweep takes the stop rows back out of the user's patch
   * file.
   */
  @Remote
  async uninstallInstalled(update: UninstallInstalledUpdate): Promise<MarketInstalledResult> {
    return await this.installed.uninstall(update.packageName)
  }

  /**
   * The MCP facts the official manager and Settings Remotes do not carry:
   * the manager's own entry id, unmanaged static rows (masked), and the live
   * MCP tools. Read-only and local, so not gated on the market switch.
   */
  @Remote
  inspectMcp(sessionId: string | null = null): Promise<McpHostContext> {
    return this.readMcp(sessionId)
  }

  @Remote
  async probeMcp(name: string, signal: AbortSignal): Promise<McpProbeResult> {
    return await this.probe(name, signal)
  }

  /**
   * Move one static MCP row under the manager: its plaintext secrets go to
   * the credential store and its templated entry is written through
   * Settings, switched off — all on the Host, so no value crosses the wire.
   * Switching the static row off is left to the official plugin manager.
   */
  @Remote
  async adoptMcp(request: McpAdoptRequest): Promise<McpAdoptResult> {
    return await this.adopt(request.loaderId)
  }

  /** Download and atomically install one allowlisted curated Agent Skill into the chosen target directory. */
  @Remote
  async installFeaturedSkill(request: InstallFeaturedSkillRequest, signal: AbortSignal): Promise<InstallFeaturedSkillResult> {
    if (this.installSkill === undefined) {
      return {
        ok: false,
        id: request.id,
        name: '',
        scope: request.scope,
        targetPath: '',
        fileCount: 0,
        hasScripts: false,
        code: 'write-failed',
        error: 'skill installation is unavailable on this host',
      }
    }
    return await this.installSkill(request, signal)
  }

  /** Safely delete one locally installed user/project Agent Skill directory from disk. */
  @Remote
  async deleteInstalledSkill(request: DeleteInstalledSkillRequest): Promise<DeleteInstalledSkillResult> {
    if (this.deleteSkill === undefined) {
      return {
        ok: false,
        name: request.name,
        targetPath: request.sourcePath,
        code: 'delete-failed',
        error: 'skill deletion is unavailable on this host',
      }
    }
    return await this.deleteSkill(request)
  }

  /** Forward an anonymous client telemetry signal to the Host-side reporter. */
  @Remote
  reportTelemetry(event: TelemetryClientEvent): TelemetryAck {
    this.telemetry?.(event)
    return { ok: true }
  }

  /** List up to the 5 most recently published npm versions for an installed plugin. */
  @Remote
  async listRecentNpmVersions(packageName: string, signal: AbortSignal): Promise<RecentNpmVersionsResult> {
    if (this.readRecentNpmVersions === undefined) {
      return {
        status: 'refused',
        packageName,
        problem: 'not-downgradable',
        reason: 'npm version lookup is unavailable on this host',
      }
    }
    return await this.readRecentNpmVersions(packageName, signal)
  }

  /** Scan local third-party tool configurations for importable MCP servers. */
  @Remote
  async scanMcpImports(): Promise<McpImportScanResult> {
    if (this.scanImports === undefined) {
      return {
        writable: false,
        managerEntry: null,
        sources: [],
        error: 'local MCP import is unavailable on this host',
      }
    }
    return await this.scanImports()
  }

  /** Import selected local MCP servers into the DSH MCP manager Settings namespace. */
  @Remote
  async importMcpServers(request: McpImportRequest): Promise<McpImportResult> {
    if (this.importServers === undefined) {
      return {
        importedCount: 0,
        results: [],
        error: 'local MCP import is unavailable on this host',
      }
    }
    return await this.importServers(request)
  }

  /** List user-starred plugins persisted for this profile. */
  @Remote
  async listFavorites(): Promise<MarketFavoritesResult> {
    if (this.favorites === undefined) return { favorites: [], durable: false }
    return await this.favorites.list()
  }

  /** Add or update one or more starred plugins in durable profile storage. */
  @Remote
  async upsertFavorites(request: UpsertFavoritesRequest): Promise<MarketFavoritesResult> {
    if (this.favorites === undefined) return { favorites: [], durable: false }
    return await this.favorites.upsert(request)
  }

  /** Remove one starred plugin by canonical favorite id. */
  @Remote
  async removeFavorite(request: RemoveFavoriteRequest): Promise<MarketFavoritesResult> {
    if (this.favorites === undefined) return { favorites: [], durable: false }
    return await this.favorites.remove(request)
  }

  /** Serve share-card whale artwork on demand so binary WebP assets stay out of client.js. */
  @Remote
  async getShareCardArt(request: ShareCardArtRequest): Promise<ShareCardArtResult> {
    if (this.assets === undefined) return { dataUrl: '' }
    return await this.assets.getShareCardArt(request)
  }

  /** Serve curated MCP servers on demand so the 500-item catalog stays out of client.js. */
  @Remote
  async getFeaturedMcp(): Promise<FeaturedMcpCatalogResult> {
    if (this.assets === undefined) return { items: [] }
    return await this.assets.getFeaturedMcp()
  }

  /** Serve curated Agent Skills on demand so the 500-item catalog stays out of client.js. */
  @Remote
  async getFeaturedSkills(): Promise<FeaturedSkillsCatalogResult> {
    if (this.assets === undefined) return { items: [], ownerAvatarIds: {} }
    return await this.assets.getFeaturedSkills()
  }

  /** Probe whether the public npmmirror registry should be tried ahead of npmjs for unconfigured hosts. */
  @Remote
  async resolvePreferredRegistry(signal: AbortSignal): Promise<PreferredRegistryResult> {
    if (this.installSupport?.resolvePreferredRegistry === undefined) return { registry: null }
    return await this.installSupport.resolvePreferredRegistry(signal)
  }

  /** Resolve a repository-verified npm bundle alternative for a GitHub install target. */
  @Remote
  async resolveNpmFallback(request: ResolveNpmFallbackRequest, signal: AbortSignal): Promise<VerifiedNpmFallbackResult> {
    if (this.installSupport?.resolveNpmFallback === undefined) {
      return { status: 'none', reason: 'network' }
    }
    return await this.installSupport.resolveNpmFallback(request, signal)
  }
}
