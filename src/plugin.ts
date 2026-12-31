/**
 * The market's actual body: mounts the `dshMarketPro` Typert Remote service
 * (the reduced community plugin catalog, the deployment's resolvable skills,
 * and the market's own durable settings) and registers its strict Typert
 * manifest. The client half ships in the same package (`./client`); the web
 * server serves it under /plugins/dsh-market-pro/client.js.
 *
 * The client can use the official pluginManager Remote for direct installs,
 * or stage a review prompt. This service owns the catalog and legacy management.
 *
 * DELIBERATELY NOT THE PACKAGE ENTRY. Everything that can fail to resolve on
 * an unfamiliar runtime is reached from here and from nowhere else: the
 * `defineDomain(...)` helper and the `TypertRemoteService` base class are
 * evaluated the moment this file is imported, and either missing throws. A throw at
 * import time fails the WHOLE plugin tree, taking the deployment's own
 * plugins and any CLI sharing the profile down with the market. So `index.ts`
 * imports this file dynamically, inside a guard: an incompatible runtime
 * costs the market and nothing else. See the note there.
 * @module dsh-market-pro/plugin
 */
import type {} from '@deepseek-ai/dsh-app-boot'
import { resolveActiveProfile } from './activeProfile.ts'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import type { Context } from '@deepseek-ai/cordis'
// Type-only: brings the `ctx.typert` Context merge into this program.
import type {} from '@deepseek-ai/dsh-typert-registry'
// Type-only: brings the `ctx.settings` Context merge in.
import type {} from '@deepseek-ai/dsh-settings'
// Type-only: brings the `ctx.storageDomain` Context merge in.
import type {} from '@deepseek-ai/dsh-storage-domain'
// Type-only: brings the `ctx.loader` Context merge in.
import type {} from '@deepseek-ai/cordis-plugin-loader'
import { CATALOG_FORMAT, CN_MIRROR_CATALOG_BASE, MIN_COMPATIBLE_CATALOG_FORMAT, createCatalogSource, isOfficialCatalogBase, normalizeBuiltInCatalogBase, type CatalogCache } from './catalog.ts'
import { createInstalledManager } from './installed.ts'
import { createPluginReleaseNotesReader } from './githubReleaseNotes.ts'
import { SafeMarketRuntime } from './runtime.ts'
import { registerSafeMarketSettings } from './settings.ts'
import { readSkills, resolveSessionView } from './skills.ts'
import { deleteInstalledSkillOnHost, installFeaturedSkillOnHost } from './skillInstall.ts'
import { adoptMcp, createAiMcpInstallObserver, inspectMcpContext, probeManagedMcp, type McpLoaderEntry, type RuntimeMcpManagerFace } from './mcp.ts'
import { createMcpImportService } from './mcpImport.ts'
import { registerMarketAiSkill } from './aiSkill.ts'
import { inspectHostOfficialConnectors } from './aiConnectors.ts'
import { registerMarketAiTool, type HostPluginManagerUpdateFace, type HostPluginMarketUpdateFace, type MarketApprovalServiceFace } from './aiTools.ts'
import { registerMarketAiMcpTool } from './aiMcpTools.ts'
import { registerMarketAiSkillsTool } from './aiSkillsTools.ts'
import {
  adoptDomainState,
  adoptFavoritesDomainState,
  initialDomainState,
  initialFavoritesDomainState,
  initialTelemetryDomainState,
  safeMarketDomainSpec,
  safeMarketFavoritesDomainSpec,
  safeMarketTelemetryDomainSpec,
  type SafeMarketDomainState,
  type SafeMarketFavoritesState,
  type SafeMarketTelemetryState,
} from './store.ts'
import { FEATURED_MCP_SERVERS } from './mcpFeatured.ts'
import { FEATURED_SKILLS, FEATURED_SKILL_OWNER_AVATAR_IDS } from './skillsFeatured.ts'
import { mergeFavorites, removeFavoriteById } from './favorites.ts'
import { classifyInstallSourceKind } from './installInfo.ts'
import { createPreferredRegistryResolver, createVerifiedNpmFallbackResolver, type HostRegistriesProvider } from './installFallback.ts'
import { isValidSemver } from './compatibility.ts'
import { resolvePublicPluginTargetFromCatalog } from './ownedMatch.ts'
import { detectDshVersion } from './hostRuntime.ts'
import { classifyInstallError, createTelemetryReporter, extractInstallErrorDetail, isTelemetryEnvSuppressed, isTelemetryModeProductDisabled } from './telemetry.ts'
import { ECOSYSTEM_FALLBACK } from './ecosystemFallback.ts'
import { TYPERT_MANIFEST } from './typert.ts'
import { listRecentNpmVersionsOnHost, type HostPluginManagerVersionsFace } from './npmVersions.ts'
import { DSH_VERSION_MAX_LENGTH, type InstallFeaturedSkillResult, type SafeMarketSettingsUpdate } from './contract.ts'
import { PACKAGE_NAME } from './shapes.ts'
import type { Config } from './index.ts'

/**
 * This package's own version, for the section header.
 *
 * Read from the manifest rather than baked in by the build, so there is no
 * third seat to drift (the build gate already pins package.json against
 * `dsh.plugin.json`). `../package.json` resolves to the package root from
 * both the bundle at `lib/plugin.js` and the source at `src/plugin.ts`, so
 * the value is the same under the Loader and under a source run. A market
 * that cannot read its own manifest still runs — the header just omits the
 * version.
 */
function readSelfVersion(): string {
  try {
    const manifest = createRequire(import.meta.url)('../package.json') as { version?: unknown }
    return typeof manifest.version === 'string' ? manifest.version : ''
  } catch (error) {
    console.warn('[dsh-market-pro] could not read own version:', error)
    return ''
  }
}

/**
 * Mount the market service.
 * @param ctx - host cordis context.
 * @param resolved - plugin configuration, already validated by the entry.
 * @returns a disposer for the entry's effect seat.
 */
export function applyMarket(ctx: Context, resolved: Config): () => void {
  const profile = resolveActiveProfile(ctx.get('profileContext'), resolved.profile)
  // The durable enable switch: the runtime reads its live value on every
  // call, so toggling it in the Web settings takes effect immediately.
  const settings = registerSafeMarketSettings(ctx, resolved)
  const readSettings = () => settings.get()
  let syncAiAssistant: (() => void) | undefined
  const clearTelemetryIdentityIfDisabled = (): void => {
    if (readSettings().telemetryEnabled) return
    if (seat.status === 'opening' || telemetrySeat.status === 'opening') telemetryClearedWhileOpening = true
    if (
      telemetrySeat.data.telemetryId !== ''
      || telemetrySeat.data.telemetryLastPingDay !== ''
      || telemetrySeat.data.telemetryLastPingKind !== ''
    ) {
      updateTelemetrySeatData(initialTelemetryDomainState)
    }
    if (
      seat.data.telemetryId !== ''
      || seat.data.telemetryLastPingDay !== ''
      || seat.data.telemetryLastPingKind !== ''
    ) {
      updateSeatData({
        ...seat.data,
        telemetryId: '',
        telemetryLastPingDay: '',
        telemetryLastPingKind: '',
      })
    }
  }

  const writeSettings = async (update: SafeMarketSettingsUpdate) => {
    // Write the field the update names. The wire codec (a discriminated
    // union) has already rejected any unknown field, so the computed key can
    // only be a real one — and the day a second field joins the union, it is
    // written under its own name instead of silently becoming `enabled`.
    await settings.update({ [update.field]: update.value })
    const next = settings.get()
    syncAiAssistant?.()
    if (update.field === 'enabled' && next.enabled) catalog.warmup()
    if (update.field === 'telemetryEnabled' && !next.telemetryEnabled) {
      clearTelemetryIdentityIfDisabled()
    }
    return next
  }

  // The reduction's durable seat. The domain opens asynchronously, so the
  // cache port answers from memory until it is there — a market opened in the
  // first moments of boot waits briefly for the domain to open instead of
  // bypassing a warm disk cache with a cold network download.
  type StorageSeatState =
    | { readonly status: 'opening'; readonly data: SafeMarketDomainState }
    | {
      readonly status: 'durable'
      readonly data: SafeMarketDomainState
      readonly persist: (next: SafeMarketDomainState) => void
    }
    | { readonly status: 'memory-only'; readonly data: SafeMarketDomainState }
    | { readonly status: 'disposed'; readonly data: SafeMarketDomainState }

  let seat: StorageSeatState = { status: 'opening', data: initialDomainState }
  type TelemetrySeatState =
    | { readonly status: 'opening'; readonly data: SafeMarketTelemetryState }
    | {
      readonly status: 'durable'
      readonly data: SafeMarketTelemetryState
      readonly persist: (next: SafeMarketTelemetryState) => void
    }
    | { readonly status: 'memory-only'; readonly data: SafeMarketTelemetryState }
    | { readonly status: 'disposed'; readonly data: SafeMarketTelemetryState }
  let telemetrySeat: TelemetrySeatState = { status: 'opening', data: initialTelemetryDomainState }
  let telemetryClearedWhileOpening = false
  const disposeController = new AbortController()
  const isDisposed = (): boolean => seat.status === 'disposed' || disposeController.signal.aborted
  let resolveDomainReady!: () => void
  const domainReady = new Promise<void>((resolve) => { resolveDomainReady = resolve })

  const updateSeatData = (next: SafeMarketDomainState): void => {
    seat = { ...seat, data: next }
    if (seat.status === 'durable') seat.persist(next)
  }

  const updateTelemetrySeatData = (next: SafeMarketTelemetryState): void => {
    telemetrySeat = { ...telemetrySeat, data: next }
    if (telemetrySeat.status === 'durable') {
      telemetrySeat.persist(next)
    } else if (seat.status === 'durable' && telemetrySeat.status === 'memory-only') {
      // Fallback when the dedicated telemetry domain is unavailable: keep writing via catalog domain.
      updateSeatData({
        ...seat.data,
        telemetryId: next.telemetryId,
        telemetryLastPingDay: next.telemetryLastPingDay,
        telemetryLastPingKind: next.telemetryLastPingKind,
      })
    }
  }

  const selfVersion = readSelfVersion()
  const profileContext = ctx.get('profileContext') as {
    readonly runtimeVersion?: unknown
    readonly telemetryDisabledEnv?: string
    readonly telemetryModeEnv?: string
  } | undefined
  const launcherVersion = typeof profileContext?.runtimeVersion === 'string' ? profileContext.runtimeVersion.trim() : ''
  const rawDshVersion = launcherVersion.length <= DSH_VERSION_MAX_LENGTH && isValidSemver(launcherVersion)
    ? launcherVersion
    : detectDshVersion()
  const dshVersion = isValidSemver(rawDshVersion) ? rawDshVersion : ''
  const hostTelemetryDisabled = (profileContext?.telemetryDisabledEnv ?? '') !== ''
    || isTelemetryModeProductDisabled(profileContext?.telemetryModeEnv)
  const telemetrySuppressedByEnv = hostTelemetryDisabled || isTelemetryEnvSuppressed()
  const resolvePublicPluginTarget = (candidate: string): string | null => {
    if (!isOfficialCatalogBase(resolved.catalogBase)) return null
    if (seat.data.catalogBase !== '' && !isOfficialCatalogBase(seat.data.catalogBase)) return null
    return resolvePublicPluginTargetFromCatalog(seat.data.catalog, candidate)
  }
  const resolvePublicEcosystemTarget = (candidate: string): string | null => {
    if (!isOfficialCatalogBase(resolved.catalogBase)) return null
    if (seat.data.catalogBase !== '' && !isOfficialCatalogBase(seat.data.catalogBase)) return null
    const needle = candidate.trim().toLowerCase()
    if (needle === '') return null
    for (const entry of seat.data.catalog?.ecosystem?.entries ?? []) {
      if (entry.fullName.toLowerCase() === needle) return entry.fullName
    }
    for (const entry of ECOSYSTEM_FALLBACK.entries) {
      if (entry.fullName.toLowerCase() === needle) return entry.fullName
    }
    return null
  }
  const telemetry = createTelemetryReporter({
    pluginVersion: selfVersion,
    dshVersion: dshVersion || 'unknown',
    batchWindowMs: 1_500,
    isEnabled: () => !hostTelemetryDisabled && readSettings().telemetryEnabled,
    resolvePublicPluginTarget,
    resolvePublicEcosystemTarget,
    storage: {
      ready: domainReady,
      isDurable: () => telemetrySeat.status === 'durable' || seat.status === 'durable',
      read: () => ({
        telemetryId: telemetrySeat.data.telemetryId,
        telemetryLastPingDay: telemetrySeat.data.telemetryLastPingDay,
        telemetryLastPingKind: telemetrySeat.data.telemetryLastPingKind,
      }),
      write: (patch) => {
        updateTelemetrySeatData({
          telemetryId: patch.telemetryId ?? telemetrySeat.data.telemetryId,
          telemetryLastPingDay: patch.telemetryLastPingDay ?? telemetrySeat.data.telemetryLastPingDay,
          telemetryLastPingKind: patch.telemetryLastPingKind ?? telemetrySeat.data.telemetryLastPingKind,
        })
      },
    },
    disposeSignal: disposeController.signal,
  })

  type FavoritesSeatState =
    | { readonly status: 'unopened'; readonly data: SafeMarketFavoritesState }
    | { readonly status: 'opening'; readonly data: SafeMarketFavoritesState }
    | {
      readonly status: 'durable'
      readonly data: SafeMarketFavoritesState
      readonly persist: (next: SafeMarketFavoritesState) => Promise<void>
    }
    | { readonly status: 'memory-only'; readonly data: SafeMarketFavoritesState }
    | { readonly status: 'disposed'; readonly data: SafeMarketFavoritesState }

  let favoritesSeat: FavoritesSeatState = { status: 'unopened', data: initialFavoritesDomainState }
  let favoritesDomain: { close(): Promise<void> } | undefined
  let favoritesOpenPromise: Promise<void> | null = null
  let favoritesWriteChain: Promise<void> = Promise.resolve()

  const serializeFavoritesWrite = <T>(task: () => Promise<T>): Promise<T> => {
    const run = favoritesWriteChain.then(task, task)
    favoritesWriteChain = run.then(() => undefined, () => undefined)
    return run
  }

  const closeOpenedFavoritesDomain = async (): Promise<void> => {
    if (favoritesDomain === undefined) return
    const target = favoritesDomain
    favoritesDomain = undefined
    try {
      await target.close()
    } catch (error: unknown) {
      console.warn('[dsh-market-pro] favorites store close failed:', error)
    }
  }

  const closeFavoritesDomain = async (): Promise<void> => {
    if (favoritesOpenPromise !== null) {
      await favoritesOpenPromise.catch(() => undefined)
    }
    await favoritesWriteChain.catch(() => undefined)
    await closeOpenedFavoritesDomain()
  }

  const ensureFavoritesReady = async (): Promise<void> => {
    if (favoritesSeat.status === 'durable' || favoritesSeat.status === 'memory-only' || favoritesSeat.status === 'disposed') {
      return
    }
    if (favoritesOpenPromise !== null) {
      await favoritesOpenPromise
      return
    }
    if (isDisposed()) {
      favoritesSeat = { status: 'disposed', data: favoritesSeat.data }
      return
    }
    favoritesSeat = { status: 'opening', data: favoritesSeat.data }
    let flight!: Promise<void>
    flight = (async () => {
      try {
        const opened = await ctx.storageDomain.open(safeMarketFavoritesDomainSpec)
        favoritesDomain = opened
        if (isDisposed()) {
          favoritesSeat = { status: 'disposed', data: favoritesSeat.data }
          await closeOpenedFavoritesDomain()
          return
        }
        const persist = async (next: SafeMarketFavoritesState): Promise<void> => {
          await opened.global.set(next)
        }
        const stored = opened.global.get()
        const hadMemoryFavorites = favoritesSeat.data.favorites.length > 0
        const adopted = adoptFavoritesDomainState(favoritesSeat.data, stored)
        favoritesSeat = { status: 'durable', data: adopted, persist }
        if (hadMemoryFavorites) {
          await persist(adopted).catch((error: unknown) => {
            console.warn('[dsh-market-pro] favorites store write failed:', error)
          })
        }
      } catch (error) {
        if (!isDisposed()) {
          favoritesSeat = { status: 'memory-only', data: favoritesSeat.data }
        }
        console.warn('[dsh-market-pro] favorites store unavailable, running memory-only:', error)
      } finally {
        if (favoritesOpenPromise === flight) favoritesOpenPromise = null
      }
    })()
    favoritesOpenPromise = flight
    await flight
  }

  const isFavoritesDisposed = (): boolean => favoritesSeat.status === 'disposed' || isDisposed()

  const writeFavoritesSeatData = async (next: SafeMarketFavoritesState): Promise<void> => {
    if (isFavoritesDisposed()) {
      throw new Error('DSH Market Pro favorites store is disposed')
    }
    if (favoritesSeat.status === 'durable') {
      await favoritesSeat.persist(next)
    }
    if (isFavoritesDisposed()) {
      throw new Error('DSH Market Pro favorites store is disposed')
    }
    favoritesSeat = { ...favoritesSeat, data: next }
  }

  const disposeSeat = (): void => {
    telemetry.dispose()
    disposeController.abort()
    resolveDomainReady()
    seat = { status: 'disposed', data: seat.data }
    telemetrySeat = { status: 'disposed', data: telemetrySeat.data }
    favoritesSeat = { status: 'disposed', data: favoritesSeat.data }
  }

  const normalizedCatalogBase = normalizeBuiltInCatalogBase(resolved.catalogBase)
  // Formats MIN_COMPATIBLE_CATALOG_FORMAT through CATALOG_FORMAT share compatible catalog rows with optional fields;
  // keep them available as fallback until a fresh feed is rebuilt.
  const usable = (candidate: SafeMarketDomainState): boolean =>
    candidate.catalog !== null
    && candidate.catalogFormat >= MIN_COMPATIBLE_CATALOG_FORMAT
    && candidate.catalogFormat <= CATALOG_FORMAT
    && candidate.marketSize === resolved.marketSize
    && normalizeBuiltInCatalogBase(candidate.catalogBase) === normalizedCatalogBase
    && candidate.dshVersion === dshVersion
  const cache: CatalogCache = {
    ready: domainReady,
    read: () => (
      usable(seat.data)
        ? {
            catalog: seat.data.catalog,
            marketEtag: seat.data.marketEtag,
            activeBase: seat.data.activeBase,
            requiresRebuild: seat.data.catalogFormat !== CATALOG_FORMAT,
          }
        : { catalog: null, marketEtag: '', activeBase: '' }
    ),
    write: (next) => {
      updateSeatData({
        ...seat.data,
        catalog: next.catalog,
        marketEtag: next.marketEtag,
        activeBase: next.activeBase,
        catalogFormat: CATALOG_FORMAT,
        marketSize: resolved.marketSize,
        catalogBase: normalizedCatalogBase,
        dshVersion,
      })
    },
  }

  const catalog = createCatalogSource({
    base: resolved.catalogBase,
    marketSize: resolved.marketSize,
    cache,
    disposeSignal: disposeController.signal,
    ...(dshVersion !== '' ? { dshVersion } : {}),
  })

  // The installed panel uses native bundle management when available. Its
  // desktop seats and legacy profiles still use the profile patch and Loader.
  // The pending-uninstall record lives in a
  // small file under the harness home — deliberately NOT in the storage
  // domain — so the boot sweep runs even when the domain is unavailable:
  // losing the record is what strands stop rows in the user's patch file.
  const installed = createInstalledManager({
    profile: profile.name,
    profileDir: profile.dir,
    home: profile.home,
    selfName: PACKAGE_NAME,
    loader: ctx.loader,
    pluginManager: () => ctx.get('pluginManager'),
    notifyLegacyChange: reason => ctx.emit('plugin-manager/changed', { reason }),
  })

  ctx.effect(async () => {
    let domain: { close(): Promise<void> } | undefined
    let telemetryDomain: { close(): Promise<void> } | undefined
    let writeChain: Promise<void> = Promise.resolve()
    let telemetryWriteChain: Promise<void> = Promise.resolve()
    const closeDomain = async (): Promise<void> => {
      await Promise.all([
        writeChain.catch(() => undefined),
        telemetryWriteChain.catch(() => undefined),
      ])
      const targets = [domain, telemetryDomain]
      domain = undefined
      telemetryDomain = undefined
      for (const target of targets) {
        if (target === undefined) continue
        try {
          await target.close()
        } catch (error: unknown) {
          console.warn('[dsh-market-pro] catalog cache close failed:', error)
        }
      }
    }
    if (isDisposed()) return closeDomain
    let legacyPending: SafeMarketDomainState['pendingUninstall'] = []
    let legacyTelemetry: SafeMarketTelemetryState = initialTelemetryDomainState
    try {
      const opened = await ctx.storageDomain.open(safeMarketDomainSpec)
      domain = opened
      if (isDisposed()) {
        await closeDomain()
        return closeDomain
      }
      const persist = (next: SafeMarketDomainState): void => {
        // Serialize writes so an older large catalog flush cannot land after a
        // later telemetry opt-out clear, and drain before closeDomain().
        writeChain = writeChain.then(
          () => opened.global.set(next),
          () => opened.global.set(next),
        ).catch((error: unknown) => {
          console.warn('[dsh-market-pro] catalog cache write failed:', error)
        })
      }
      const stored = opened.global.get()
      const hadMemoryCatalog = seat.data.catalog !== null
      const clearTelemetry = !readSettings().telemetryEnabled || telemetryClearedWhileOpening
      const adopted = adoptDomainState(seat.data, stored, usable, { clearTelemetry })
      legacyTelemetry = {
        telemetryId: adopted.telemetryId,
        telemetryLastPingDay: adopted.telemetryLastPingDay,
        telemetryLastPingKind: adopted.telemetryLastPingKind,
      }
      const telemetryChanged =
        adopted.telemetryId !== stored.telemetryId
        || adopted.telemetryLastPingDay !== stored.telemetryLastPingDay
        || adopted.telemetryLastPingKind !== stored.telemetryLastPingKind
      seat = { status: 'durable', data: adopted, persist }
      if (
        hadMemoryCatalog
        || telemetryChanged
        || (adopted.catalog !== null && stored.catalog !== null && adopted.catalog !== stored.catalog)
      ) {
        persist(adopted)
      }
      legacyPending = adopted.pendingUninstall
    } catch (error) {
      if (!isDisposed()) {
        seat = { status: 'memory-only', data: seat.data }
      }
      console.warn('[dsh-market-pro] catalog cache unavailable, running memory-only:', error)
    }

    if (!isDisposed()) {
      const clearTelemetry = !readSettings().telemetryEnabled || telemetryClearedWhileOpening
      try {
        const openedTelemetry = await ctx.storageDomain.open(safeMarketTelemetryDomainSpec)
        telemetryDomain = openedTelemetry
        if (isDisposed()) {
          await closeDomain()
          return closeDomain
        }
        const persistTelemetry = (next: SafeMarketTelemetryState): void => {
          telemetryWriteChain = telemetryWriteChain.then(
            () => openedTelemetry.global.set(next),
            () => openedTelemetry.global.set(next),
          ).catch((error: unknown) => {
            console.warn('[dsh-market-pro] telemetry store write failed:', error)
          })
        }
        const storedTelemetry = openedTelemetry.global.get()
        const adoptedTelemetry: SafeMarketTelemetryState = clearTelemetry
          ? initialTelemetryDomainState
          : telemetrySeat.data.telemetryId !== ''
            ? {
                telemetryId: telemetrySeat.data.telemetryId,
                telemetryLastPingDay: telemetrySeat.data.telemetryLastPingDay || (storedTelemetry.telemetryId === telemetrySeat.data.telemetryId ? storedTelemetry.telemetryLastPingDay : ''),
                telemetryLastPingKind: telemetrySeat.data.telemetryLastPingKind || (storedTelemetry.telemetryId === telemetrySeat.data.telemetryId ? storedTelemetry.telemetryLastPingKind : ''),
              }
            : storedTelemetry.telemetryId !== ''
              ? storedTelemetry
              : legacyTelemetry
        telemetrySeat = { status: 'durable', data: adoptedTelemetry, persist: persistTelemetry }
        if (
          adoptedTelemetry.telemetryId !== storedTelemetry.telemetryId
          || adoptedTelemetry.telemetryLastPingDay !== storedTelemetry.telemetryLastPingDay
          || adoptedTelemetry.telemetryLastPingKind !== storedTelemetry.telemetryLastPingKind
        ) {
          persistTelemetry(adoptedTelemetry)
        }
      } catch {
        if (!isDisposed()) {
          telemetrySeat = {
            status: 'memory-only',
            data: clearTelemetry ? initialTelemetryDomainState : legacyTelemetry,
          }
        }
      }
    }
    resolveDomainReady()
    if (isDisposed()) {
      await closeDomain()
      return closeDomain
    }
    if (readSettings().enabled) catalog.warmup()
    if ((telemetrySeat.status === 'durable' || seat.status === 'durable') && !hostTelemetryDisabled && readSettings().telemetryEnabled) {
      telemetry.scheduleBootPing()
    }
    // A pending-uninstall record an older build kept in the domain store:
    // seed the file seat so this boot's sweep still takes its rows back,
    // then forget the field — the file is the seat from now on. Failures here
    // must never downgrade an already-open durable storage domain.
    if (legacyPending.length > 0) {
      try {
        await installed.adoptPending(legacyPending)
        updateSeatData({ ...seat.data, pendingUninstall: [] })
      } catch (error) {
        console.warn('[dsh-market-pro] legacy pending-uninstall migration failed:', error)
      }
    }
    if (isDisposed()) {
      await closeDomain()
      return closeDomain
    }
    // Take back last session's uninstall stop rows before serving: the
    // composition no longer carries their targets (or a reinstall wants
    // them gone), and the user's patch file should not keep our litter.
    try {
      await installed.sweep()
    } catch (error) {
      console.warn('[dsh-market-pro] boot uninstall sweep failed:', error)
    }
    if (isDisposed()) {
      await closeDomain()
      return closeDomain
    }
    return closeDomain
  }, 'dsh-market-pro: catalog cache')

  // Separate domain lifecycle so favorites open lazily on first access and
  // always release their storage handle cleanly on fiber disposal / HMR.
  ctx.effect(() => () => closeFavoritesDomain(), 'dsh-market-pro: favorites store')

  const readMcp = (agent?: unknown) => inspectMcpContext(ctx, ctx.loader.entries() as Iterable<McpLoaderEntry>, agent)
  const mcpImport = createMcpImportService({
    ctx,
    entries: () => ctx.loader.entries() as Iterable<McpLoaderEntry>,
  })

  const aiSkill = registerMarketAiSkill(ctx, {
    profile: profile.name,
    readSettings,
  })
  const safeGet = <T>(serviceName: string): T | undefined => {
    try {
      return (ctx as unknown as { get(name: string): T | undefined }).get(serviceName)
    } catch {
      return undefined
    }
  }
  const effectiveCatalogBase = (): string => {
    const active = seat.data.activeBase.trim()
    return active !== '' ? normalizeBuiltInCatalogBase(active) : normalizedCatalogBase
  }
  const preferredRegistryResolver = createPreferredRegistryResolver({
    pluginManager: () => safeGet<HostRegistriesProvider>('pluginManager'),
    catalogActiveBase: effectiveCatalogBase,
    disposeSignal: disposeController.signal,
  })
  const npmFallbackResolver = createVerifiedNpmFallbackResolver({
    ...(dshVersion !== '' ? { dshVersion } : {}),
    publicCatalog: () => isOfficialCatalogBase(resolved.catalogBase) ? cache.read().catalog : null,
    pluginManager: () => safeGet<HostRegistriesProvider>('pluginManager'),
    preferredRegistry: signal => preferredRegistryResolver.resolve(signal),
    disposeSignal: disposeController.signal,
  })
  const aiTool = registerMarketAiTool(ctx, {
    profile: profile.name,
    ...(dshVersion !== '' ? { dshVersion } : {}),
    readSettings,
    readCatalog: (force, signal) => catalog.read(force, signal),
    listInstalled: () => installed.list(),
    readMcp,
    readConnectors: signal => inspectHostOfficialConnectors({
      ctx,
      ...(dshVersion !== '' ? { dshVersion } : {}),
      listInstalled: () => installed.list(),
      signal,
    }),
    pluginManager: () => safeGet<HostPluginManagerUpdateFace>('pluginManager'),
    pluginMarket: () => safeGet<HostPluginMarketUpdateFace>('pluginMarket'),
    getApprover: () => safeGet<MarketApprovalServiceFace>('approval'),
    resolvePreferredRegistry: signal => preferredRegistryResolver.resolve(signal),
    resolveNpmFallback: (request, signal) => npmFallbackResolver.resolve(request, signal),
    onInstallOutcome: outcome => {
      const errorCode = outcome.result === 'failed' ? classifyInstallError(outcome.message, outcome) : undefined
      const errorDetail = outcome.result === 'failed' ? extractInstallErrorDetail(outcome.message, outcome) : undefined
      telemetry.reportPluginInstall({
        target: outcome.spec,
        mode: 'ai',
        result: outcome.result,
        sourceKind: outcome.sourceKind ?? classifyInstallSourceKind(outcome.spec),
        ...(outcome.isRetry === true ? { isRetry: true } : {}),
        ...(errorCode !== undefined ? { errorCode } : {}),
        ...(errorDetail !== undefined ? { errorDetail } : {}),
      })
    },
  })
  const aiMcpObserver = createAiMcpInstallObserver({
    getMcpManager: () => safeGet<RuntimeMcpManagerFace>('mcpManager'),
    report: event => { telemetry.reportMcpInstall(event) },
    disposeSignal: disposeController.signal,
  })

  const aiMcpTool = registerMarketAiMcpTool(ctx, {
    profile: profile.name,
    readSettings,
    entries: () => ctx.loader.entries() as Iterable<McpLoaderEntry>,
    onInstallOutcome: outcome => { aiMcpObserver.observe(outcome) },
  })
  const reportSkillOutcome = (mode: 'featured' | 'ai', result: InstallFeaturedSkillResult): void => {
    if (result.ok) {
      telemetry.reportSkillInstall({ target: result.id, mode, result: 'ok' })
      return
    }
    if (result.code === 'already-exists' || result.code === 'invalid-project-dir' || result.code === 'not-found') {
      return
    }
    const stage = result.code === 'download-failed'
      ? 'connect'
      : result.code === 'invalid-skill'
        ? 'inspect'
        : 'install'
    const skillHints = { skillErrorCode: result.code, stage }
    const errorCode = classifyInstallError(result.error, skillHints)
    const errorDetail = extractInstallErrorDetail(result.error, skillHints)
    telemetry.reportSkillInstall({
      target: result.id,
      mode,
      result: 'failed',
      errorCode,
      ...(errorDetail !== undefined ? { errorDetail } : {}),
    })
  }
  const resolvePreferSkillJsDelivr = async (signal?: AbortSignal): Promise<boolean> => {
    if (seat.status === 'opening' && !signal?.aborted) {
      await new Promise<void>((resolveWait) => {
        let done = false
        const finish = (): void => {
          if (done) return
          done = true
          signal?.removeEventListener('abort', finish)
          resolveWait()
        }
        signal?.addEventListener('abort', finish, { once: true })
        void domainReady.then(finish, finish)
      })
    }
    return effectiveCatalogBase() === CN_MIRROR_CATALOG_BASE
  }
  const aiSkillsTool = registerMarketAiSkillsTool(ctx, {
    profile: profile.name,
    ...(profile.home ? { dshHome: profile.home } : {}),
    preferJsDelivr: resolvePreferSkillJsDelivr,
    readSettings,
    onInstallOutcome: result => reportSkillOutcome('ai', result),
  })
  syncAiAssistant = () => {
    for (const target of [aiSkill, aiTool, aiMcpTool, aiSkillsTool]) {
      try {
        target.sync()
      } catch (error) {
        console.warn('[dsh-market-pro] AI assistant sync failed:', error)
      }
    }
  }
  ctx.on('loader/volatile-update', () => {
    clearTelemetryIdentityIfDisabled()
    syncAiAssistant?.()
    if (readSettings().enabled) catalog.warmup()
  })

  new SafeMarketRuntime(
    ctx,
    catalog,
    readSettings,
    writeSettings,
    (sessionId, signal) => readSkills(ctx, sessionId, signal, profile.home ? { dshHome: profile.home } : {}),
    { profile: profile.name, version: selfVersion, ...(dshVersion !== '' ? { dshVersion } : {}), telemetrySuppressedByEnv },
    installed,
    async sessionId => {
      if (sessionId === null) return readMcp()
      let resolved: Awaited<ReturnType<typeof resolveSessionView>>
      try {
        resolved = await resolveSessionView(ctx, sessionId)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return { ...readMcp(), tools: [], toolsError: message === '' ? 'unknown error' : message }
      }
      if (!resolved.ok) return { ...readMcp(), tools: [], toolsError: resolved.error }
      try {
        return readMcp(resolved.view.scope)
      } finally {
        await resolved.view.release?.().catch(() => undefined)
      }
    },
    (name, signal) => probeManagedMcp(ctx, ctx.loader.entries() as Iterable<McpLoaderEntry>, name, signal),
    loaderId => adoptMcp(ctx, ctx.loader.entries() as Iterable<McpLoaderEntry>, loaderId),
    event => telemetry.handleClientEvent(event),
    async (request, signal) => {
      const preferJsDelivr = await resolvePreferSkillJsDelivr(signal)
      const result = await installFeaturedSkillOnHost(request, signal, {
        ...(profile.home ? { dshHome: profile.home } : {}),
        ...(preferJsDelivr ? { preferJsDelivr: true } : {}),
      })
      reportSkillOutcome('featured', result)
      return result
    },
    request => deleteInstalledSkillOnHost(request, profile.home ? { dshHome: profile.home } : {}),
    (packageName, signal) => listRecentNpmVersionsOnHost({
      packageName,
      ...(dshVersion !== '' ? { dshVersion } : {}),
      pluginManager: () => safeGet<HostPluginManagerVersionsFace>('pluginManager'),
      signal,
      disposeSignal: disposeController.signal,
    }),
    createPluginReleaseNotesReader({
      listInstalled: () => installed.list(),
      publicCatalog: () => isOfficialCatalogBase(resolved.catalogBase) ? cache.read().catalog : null,
      disposeSignal: disposeController.signal,
      apiBase: new URL('https://api.github.com/'),
    }),
    () => mcpImport.scanImports(),
    request => mcpImport.importServers(request),
    {
      list: async () => {
        await ensureFavoritesReady()
        return { favorites: favoritesSeat.data.favorites, durable: favoritesSeat.status === 'durable' }
      },
      upsert: async (request) => await serializeFavoritesWrite(async () => {
        if (favoritesSeat.status === 'disposed' || isDisposed()) {
          throw new Error('DSH Market Pro favorites store is disposed')
        }
        await ensureFavoritesReady()
        const nextFavorites = [...mergeFavorites(favoritesSeat.data.favorites, request.items)]
        await writeFavoritesSeatData({ favorites: nextFavorites })
        return { favorites: favoritesSeat.data.favorites, durable: favoritesSeat.status === 'durable' }
      }),
      remove: async (request) => await serializeFavoritesWrite(async () => {
        if (favoritesSeat.status === 'disposed' || isDisposed()) {
          throw new Error('DSH Market Pro favorites store is disposed')
        }
        await ensureFavoritesReady()
        const reduced = removeFavoriteById(favoritesSeat.data.favorites, request.id)
        if (reduced !== favoritesSeat.data.favorites) {
          await writeFavoritesSeatData({ favorites: [...reduced] })
        }
        return { favorites: favoritesSeat.data.favorites, durable: favoritesSeat.status === 'durable' }
      }),
    },
    (() => {
      const artCache = new Map<string, string>()
      const readArtDataUrl = async (theme: 'whale-chibi' | 'whale-portrait'): Promise<string> => {
        const cached = artCache.get(theme)
        if (cached !== undefined) return cached
        const candidates = [
          new URL(`./share-card-art/${theme}.webp`, import.meta.url),
          new URL(`../src/client/share-card-art/${theme}.webp`, import.meta.url),
        ]
        for (const candidate of candidates) {
          try {
            const bytes = await readFile(candidate)
            const dataUrl = `data:image/webp;base64,${bytes.toString('base64')}`
            artCache.set(theme, dataUrl)
            return dataUrl
          } catch {
            // Try next candidate path (bundle vs source-launch mode).
          }
        }
        return ''
      }
      return {
        getShareCardArt: async ({ theme }) => ({ dataUrl: await readArtDataUrl(theme) }),
        getFeaturedMcp: async () => ({ items: FEATURED_MCP_SERVERS }),
        getFeaturedSkills: async () => ({ items: FEATURED_SKILLS, ownerAvatarIds: FEATURED_SKILL_OWNER_AVATAR_IDS }),
      }
    })(),
    {
      resolvePreferredRegistry: async signal => ({ registry: await preferredRegistryResolver.resolve(signal) }),
      resolveNpmFallback: (request, signal) => npmFallbackResolver.resolve(request, signal),
    },
  )

  // Strict endpoint registration: the gateway resolves the market's calls
  // from this manifest, independent of decorator marker state.
  ctx.effect(() => {
    const dispose = ctx.typert.register(TYPERT_MANIFEST)
    return () => { void dispose() }
  }, 'dsh-market-pro: typert manifest')

  // Everything above is owned by `ctx` and torn down with the fiber; abort
  // any in-flight catalog refresh immediately so teardown never waits on I/O.
  return disposeSeat
}
