import type { PluginRegistries } from '@deepseek-ai/dsh-plugin-manager/types'
import { CN_MIRROR_CATALOG_BASE } from './catalog.ts'
import { errorText, fetchFollowing, readJson, runMirrorRace } from './catalogTransport.ts'
import {
  boundDshEngineRange,
  compareSemverStrings,
  hasExplicitDshConstraint,
  isValidSemver,
} from './compatibility.ts'
import type {
  MarketCatalog,
  MarketPlugin,
  ResolveNpmFallbackRequest,
  VerifiedNpmFallbackResult,
} from './contract.ts'
import {
  isSafeNpmPackageName,
  normalizeRepoDirectory,
  packageNameFromInstallSpec,
  parseGitHubInstallSpec,
  parseGitHubRepoSlug,
  type GitHubLocator,
} from './installInfo.ts'
import {
  checkVersionCompatibility,
  encodeNpmPackagePath,
  resolveRegistryCandidates,
  type PackumentFetchOutcome,
} from './npmVersions.ts'
import {
  NPMMIRROR_REGISTRY,
  OFFICIAL_NPM_REGISTRY,
  canUsePublicNpmmirrorFastPath,
  normalizePublicRegistryUrl,
  resolvePublicAlternateRegistry,
} from './registryPolicy.ts'
import { isPrereleaseVersion } from './updateCandidate.ts'

export {
  NPMMIRROR_REGISTRY,
  OFFICIAL_NPM_REGISTRY,
  canUsePublicNpmmirrorFastPath,
  normalizePublicRegistryUrl,
  resolvePublicAlternateRegistry,
}

const DEFAULT_PROBE_TIMEOUT_MS = 1_500
const DEFAULT_CACHE_TTL_MS = 30 * 60 * 1_000
const DEFAULT_FAILURE_BACKOFF_MS = 2 * 60 * 1_000
const FALLBACK_CACHE_MAX = 64
const FALLBACK_CACHE_TTL_MS = 5 * 60 * 1_000
const FALLBACK_HEDGE_DELAY_MS = 1_500
const FALLBACK_BODY_GRACE_MS = 8_000
const MAX_FALLBACK_HISTORICAL_VERSIONS = 5
const MAX_VERSION_LENGTH = 80
const MAX_SPEC_LENGTH = 320

export interface HostRegistriesProvider {
  registries?(): Promise<PluginRegistries>
}

export interface PreferredRegistryResolverOptions {
  readonly pluginManager?: () => HostRegistriesProvider | undefined
  readonly catalogActiveBase?: () => string
  readonly fetcher?: typeof fetch
  readonly disposeSignal?: AbortSignal
  readonly probeTimeoutMs?: number
  readonly cacheTtlMs?: number
  readonly failureBackoffMs?: number
  readonly now?: () => number
}

export interface PreferredRegistryResolver {
  resolve(signal?: AbortSignal): Promise<string | null>
}

function combineSignals(
  signals: readonly (AbortSignal | undefined)[],
): AbortSignal | undefined {
  const active = signals.filter((sig): sig is AbortSignal => sig !== undefined)
  if (active.length === 0) return undefined
  if (active.length === 1) return active[0]
  return AbortSignal.any(active)
}

function raceWithSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (signal === undefined) return promise
  if (signal.aborted) return Promise.reject(signal.reason ?? new Error('Request aborted.'))
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? new Error('Request aborted.'))
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(
      value => { signal.removeEventListener('abort', onAbort); resolve(value) },
      error => { signal.removeEventListener('abort', onAbort); reject(error) },
    )
  })
}

/**
 * Resolve whether `https://registry.npmmirror.com/` should be asked first for
 * unconfigured public npm registries while preserving private `.npmrc` settings
 * and the Host's dual-registry fallback plan.
 */
export function createPreferredRegistryResolver(
  options: PreferredRegistryResolverOptions,
): PreferredRegistryResolver {
  const fetcher = options.fetcher ?? fetch
  const probeTimeoutMs = options.probeTimeoutMs ?? DEFAULT_PROBE_TIMEOUT_MS
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS
  const failureBackoffMs = options.failureBackoffMs ?? DEFAULT_FAILURE_BACKOFF_MS
  const now = options.now ?? Date.now

  let cached: { readonly registry: string | null; readonly expiresAt: number } | undefined
  let inFlight: Promise<string | null> | undefined

  const probePublicRegistries = async (): Promise<string | null> => {
    const raceController = new AbortController()
    const timeoutSignal = AbortSignal.timeout(probeTimeoutMs)
    const probeSignal = combineSignals([raceController.signal, timeoutSignal, options.disposeSignal])!
    const candidates = [NPMMIRROR_REGISTRY, OFFICIAL_NPM_REGISTRY] as const

    const winner = await new Promise<string | null>((resolveRace) => {
      let settled = false
      let remaining = candidates.length
      const settle = (value: string | null): void => {
        if (settled) return
        settled = true
        raceController.abort()
        resolveRace(value)
      }
      for (const base of candidates) {
        void (async () => {
          try {
            const response = await fetcher(`${base}-/ping`, {
              method: 'GET',
              headers: { accept: 'application/json' },
              signal: probeSignal,
            })
            const ok = response.ok
            await response.body?.cancel().catch(() => undefined)
            if (ok) {
              settle(base)
              return
            }
          } catch {
            // Treated as a non-winning candidate.
          }
          remaining -= 1
          if (remaining === 0) settle(null)
        })()
      }
    })

    if (winner === NPMMIRROR_REGISTRY) {
      cached = { registry: NPMMIRROR_REGISTRY, expiresAt: now() + cacheTtlMs }
      return NPMMIRROR_REGISTRY
    }
    if (winner === OFFICIAL_NPM_REGISTRY) {
      cached = { registry: null, expiresAt: now() + cacheTtlMs }
      return null
    }
    cached = { registry: null, expiresAt: now() + failureBackoffMs }
    return null
  }

  return {
    async resolve(signal?: AbortSignal): Promise<string | null> {
      const callerSignal = combineSignals([signal, options.disposeSignal])
      if (callerSignal?.aborted) return null

      let hostRegistries: PluginRegistries | undefined
      try {
        const regPromise = options.pluginManager?.()?.registries?.()
        hostRegistries = regPromise !== undefined ? await raceWithSignal(regPromise, callerSignal) : undefined
      } catch {
        return null
      }
      if (callerSignal?.aborted) return null

      const mode = canUsePublicNpmmirrorFastPath(hostRegistries)
      if (mode === 'none') return null
      if (mode === 'npmmirror') return NPMMIRROR_REGISTRY

      if (cached !== undefined && cached.expiresAt > now()) {
        return cached.registry
      }

      if (options.catalogActiveBase?.() === CN_MIRROR_CATALOG_BASE) {
        cached = { registry: NPMMIRROR_REGISTRY, expiresAt: now() + cacheTtlMs }
        return NPMMIRROR_REGISTRY
      }

      if (inFlight === undefined) {
        const pending = probePublicRegistries().finally(() => {
          if (inFlight === pending) inFlight = undefined
        })
        inFlight = pending
      }
      try {
        return await raceWithSignal(inFlight, callerSignal)
      } catch {
        return null
      }
    },
  }
}

function hasValidDshBundle(meta: Record<string, unknown>): boolean {
  const dsh = meta.dsh
  if (dsh === null || typeof dsh !== 'object' || Array.isArray(dsh)) return false
  const bundle = (dsh as { bundle?: unknown }).bundle
  if (bundle === null || typeof bundle !== 'object' || Array.isArray(bundle)) return false
  const patch = (bundle as { patch?: unknown }).patch
  if (typeof patch === 'string') return patch.trim() !== ''
  if (Array.isArray(patch)) {
    return patch.length > 0 && patch.every(item => typeof item === 'string' && item.trim() !== '')
  }
  return false
}

function extractPackumentRepository(
  meta: Record<string, unknown>,
): { readonly slug: string; readonly directory: string; readonly invalidDirectory: boolean } {
  const rawRepo = meta.repository
  let rawUrl = ''
  let rawDir = ''
  if (typeof rawRepo === 'string') {
    rawUrl = rawRepo
  } else if (rawRepo !== null && typeof rawRepo === 'object' && !Array.isArray(rawRepo)) {
    const rec = rawRepo as { url?: unknown; directory?: unknown }
    if (typeof rec.url === 'string') rawUrl = rec.url
    if (typeof rec.directory === 'string') rawDir = rec.directory
  }
  let directory = ''
  let invalidDirectory = false
  if (rawDir.trim() !== '') {
    const normalized = normalizeRepoDirectory(rawDir)
    const explicitRoot = /^\s*(?:\.?\/+|\.)?\s*$/.test(rawDir.replaceAll('\\', '/'))
    if (normalized === '' && !explicitRoot) invalidDirectory = true
    else directory = normalized
  }
  return {
    slug: parseGitHubRepoSlug(rawUrl),
    directory,
    invalidDirectory,
  }
}

function hasExplicitDshEngine(meta: Record<string, unknown>): boolean {
  const engines = meta.engines
  if (engines === null || typeof engines !== 'object' || Array.isArray(engines)) return false
  const raw = (engines as { dsh?: unknown }).dsh
  return typeof raw === 'string' && hasExplicitDshConstraint(boundDshEngineRange(raw))
}

type VersionMetaVerdict = 'ok' | 'not-bundle' | 'repository-mismatch' | 'host-too-old' | 'plugin-too-old'

function evaluateVersionMeta(
  meta: Record<string, unknown>,
  locator: GitHubLocator,
  dshVersion: string | undefined,
): VersionMetaVerdict {
  if (!hasValidDshBundle(meta)) return 'not-bundle'
  const repo = extractPackumentRepository(meta)
  if (repo.invalidDirectory || repo.slug === '' || repo.slug.toLowerCase() !== locator.repository.toLowerCase()) {
    return 'repository-mismatch'
  }
  if (locator.directory !== '' && repo.directory !== '' && repo.directory.toLowerCase() !== locator.directory.toLowerCase()) {
    return 'repository-mismatch'
  }
  if (locator.directory === '' && repo.directory !== '') {
    return 'repository-mismatch'
  }
  const compatIssue = checkVersionCompatibility(meta, dshVersion)
  if (compatIssue !== undefined) {
    return compatIssue.direction === 'plugin-too-old' ? 'plugin-too-old' : 'host-too-old'
  }
  return 'ok'
}

function verdictToFailureReason(
  verdict: Exclude<VersionMetaVerdict, 'ok'>,
): 'repository-mismatch' | 'not-bundle' | 'incompatible' {
  if (verdict === 'host-too-old' || verdict === 'plugin-too-old') return 'incompatible'
  return verdict
}

export interface SelectVerifiedNpmFallbackOptions {
  readonly packageName: string
  readonly registry: string
  readonly dshVersion?: string
  readonly expectedVersion?: string
}

/**
 * Select a strictly repository-verified, bundle-valid, DSH-compatible npm
 * version from a registry packument for a GitHub install target.
 */
export function selectVerifiedNpmFallbackFromPackument(
  packument: unknown,
  locator: GitHubLocator,
  options: SelectVerifiedNpmFallbackOptions,
): VerifiedNpmFallbackResult {
  if (!isSafeNpmPackageName(options.packageName)) {
    return { status: 'none', reason: 'no-candidate-package' }
  }
  const registry = normalizePublicRegistryUrl(options.registry)
  if (registry === null) {
    return { status: 'none', reason: 'network' }
  }
  if (packument === null || typeof packument !== 'object' || Array.isArray(packument)) {
    return { status: 'none', reason: 'not-found' }
  }
  const doc = packument as { versions?: unknown; 'dist-tags'?: unknown }
  if (doc.versions === null || typeof doc.versions !== 'object' || Array.isArray(doc.versions)) {
    return { status: 'none', reason: 'not-found' }
  }
  const versions = doc.versions as Record<string, unknown>
  const distTags = doc['dist-tags'] !== null && typeof doc['dist-tags'] === 'object' && !Array.isArray(doc['dist-tags'])
    ? doc['dist-tags'] as Record<string, unknown>
    : {}
  const isBoundedVersion = (version: string): boolean =>
    version.length <= MAX_VERSION_LENGTH
    && isValidSemver(version)
    && `${options.packageName}@${version}`.length <= MAX_SPEC_LENGTH
  const latestVersion = typeof distTags.latest === 'string' && isBoundedVersion(distTags.latest)
    ? distTags.latest
    : undefined

  const expectedVersion = options.expectedVersion?.trim() || undefined
  const toFound = (version: string): VerifiedNpmFallbackResult => ({
    status: 'found',
    packageName: options.packageName,
    version,
    spec: `${options.packageName}@${version}`,
    registry,
    ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    versionDiffers: expectedVersion !== undefined && expectedVersion !== version,
  })

  let primaryFailure: 'repository-mismatch' | 'not-bundle' | 'incompatible' | 'not-found' = 'not-found'

  if (latestVersion !== undefined) {
    const rawLatest = versions[latestVersion]
    if (rawLatest !== null && typeof rawLatest === 'object' && !Array.isArray(rawLatest)) {
      const verdict = evaluateVersionMeta(rawLatest as Record<string, unknown>, locator, options.dshVersion)
      if (verdict === 'ok') return toFound(latestVersion)
      primaryFailure = verdictToFailureReason(verdict)
      // Older releases never add forward compatibility for a newer DSH host;
      // only fall back to historical versions when latest requires a newer host.
      if (verdict !== 'host-too-old') {
        return { status: 'none', reason: primaryFailure }
      }
    }
  }

  const historical = Object.entries(versions)
    .filter(([version, rawMeta]) => {
      if (version === latestVersion || !isBoundedVersion(version)) return false
      if (rawMeta === null || typeof rawMeta !== 'object' || Array.isArray(rawMeta)) return false
      const meta = rawMeta as Record<string, unknown>
      if (typeof meta.deprecated === 'string' && meta.deprecated.trim() !== '') return false
      if (latestVersion !== undefined && !hasExplicitDshEngine(meta)) return false
      return true
    })
    .map(([version, rawMeta]) => ({ version, meta: rawMeta as Record<string, unknown> }))
    .sort((a, b) => {
      const aPre = isPrereleaseVersion(a.version)
      const bPre = isPrereleaseVersion(b.version)
      if (aPre !== bPre) return aPre ? 1 : -1
      return compareSemverStrings(b.version, a.version) ?? b.version.localeCompare(a.version)
    })
    .slice(0, MAX_FALLBACK_HISTORICAL_VERSIONS)

  for (const candidate of historical) {
    const verdict = evaluateVersionMeta(candidate.meta, locator, options.dshVersion)
    if (verdict === 'ok') return toFound(candidate.version)
    if (primaryFailure === 'not-found') primaryFailure = verdictToFailureReason(verdict)
  }

  return { status: 'none', reason: primaryFailure }
}

function findCatalogCandidateForLocator(
  catalog: MarketCatalog | null | undefined,
  locator: GitHubLocator,
): { readonly packageName?: string } {
  if (!catalog) return {}
  const targetRepo = locator.repository.toLowerCase()
  const targetDir = locator.directory.toLowerCase()
  const matchItems = (items: readonly MarketPlugin[]): { readonly packageName?: string } | undefined => {
    const repoMatches = items.filter(item => item.fullName.toLowerCase() === targetRepo)
    for (const item of repoMatches) {
      const targets = item.installInfo?.targets ?? []
      const explicitPkg = item.packageName && isSafeNpmPackageName(item.packageName) ? item.packageName : ''
      const targetPkg = explicitPkg === '' && targets.length === 1
        ? (() => {
            const candidate = packageNameFromInstallSpec(targets[0]!.install)
            return isSafeNpmPackageName(candidate) ? candidate : ''
          })()
        : ''
      const candidatePkg = explicitPkg || targetPkg
      if (candidatePkg === '') continue
      const exactDirMatch = targets.some((target) => {
        const parsed = parseGitHubInstallSpec(target.install)
        return parsed !== null
          && parsed.repository.toLowerCase() === targetRepo
          && parsed.directory.toLowerCase() === targetDir
      })
      if (targetDir !== '') {
        if (targets.length === 1 && exactDirMatch) {
          return { packageName: candidatePkg }
        }
        continue
      }
      const rootCompatible = targets.every((target) => {
        const parsed = parseGitHubInstallSpec(target.install)
        return parsed === null || parsed.directory === ''
      })
      if (exactDirMatch || (repoMatches.length === 1 && rootCompatible)) {
        return { packageName: candidatePkg }
      }
    }
    return undefined
  }
  const featuredItems = (catalog.featured?.entries ?? []).map(entry => entry.item)
  return matchItems(featuredItems) ?? matchItems(catalog.items) ?? {}
}

type FallbackNoneReason = Extract<VerifiedNpmFallbackResult, { status: 'none' }>['reason']

const REJECTION_PRIORITY: Record<FallbackNoneReason, number> = {
  network: 0,
  'not-found': 1,
  'not-bundle': 2,
  'repository-mismatch': 3,
  incompatible: 4,
  'no-candidate-package': 5,
  'not-github': 6,
}

function pickRejectionReason(
  current: FallbackNoneReason | undefined,
  next: FallbackNoneReason,
): FallbackNoneReason {
  if (current === undefined) return next
  return REJECTION_PRIORITY[next] > REJECTION_PRIORITY[current] ? next : current
}

function prioritizeMirrorRegistry(registries: readonly string[]): readonly string[] {
  const mirrorBase = NPMMIRROR_REGISTRY.replace(/\/$/, '')
  const unique = [...new Set(registries.map(url => url.replace(/\/+$/, '')))]
  if (unique.includes(mirrorBase)) {
    return [mirrorBase, ...unique.filter(url => url !== mirrorBase)]
  }
  return unique
}

export interface VerifiedNpmFallbackResolverOptions {
  readonly dshVersion?: string
  readonly publicCatalog?: () => MarketCatalog | null
  readonly pluginManager?: () => HostRegistriesProvider | undefined
  readonly preferredRegistry?: (signal?: AbortSignal) => Promise<string | null>
  readonly fetchPackument?: (url: string, signal?: AbortSignal) => Promise<PackumentFetchOutcome>
  readonly disposeSignal?: AbortSignal
  readonly now?: () => number
}

export interface VerifiedNpmFallbackResolver {
  resolve(request: ResolveNpmFallbackRequest, signal?: AbortSignal): Promise<VerifiedNpmFallbackResult>
}

export function createVerifiedNpmFallbackResolver(
  options: VerifiedNpmFallbackResolverOptions,
): VerifiedNpmFallbackResolver {
  const now = options.now ?? Date.now
  const cache = new Map<string, { readonly expiresAt: number; readonly result: VerifiedNpmFallbackResult }>()

  const readCache = (key: string): VerifiedNpmFallbackResult | undefined => {
    const entry = cache.get(key)
    if (entry === undefined) return undefined
    if (entry.expiresAt <= now()) {
      cache.delete(key)
      return undefined
    }
    cache.delete(key)
    cache.set(key, entry)
    return entry.result
  }

  const writeCache = (key: string, result: VerifiedNpmFallbackResult): void => {
    if (cache.has(key)) cache.delete(key)
    while (cache.size >= FALLBACK_CACHE_MAX) {
      const oldest = cache.keys().next().value
      if (oldest === undefined) break
      cache.delete(oldest)
    }
    cache.set(key, { expiresAt: now() + FALLBACK_CACHE_TTL_MS, result })
  }

  const defaultFetch = async (
    url: string,
    signal?: AbortSignal,
    onHeaders?: () => void,
  ): Promise<PackumentFetchOutcome> => {
    try {
      const response = await fetchFollowing(url, '', signal)
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined)
        return { ok: false, status: response.status, reason: `HTTP ${String(response.status)}` }
      }
      onHeaders?.()
      const packument = await readJson(response, undefined, signal)
      return { ok: true, packument }
    } catch (error) {
      return { ok: false, reason: errorText(error) }
    }
  }

  return {
    async resolve(request: ResolveNpmFallbackRequest, signal?: AbortSignal): Promise<VerifiedNpmFallbackResult> {
      const locator = parseGitHubInstallSpec(request.spec)
      if (locator === null) return { status: 'none', reason: 'not-github' }

      const explicitPkg = typeof request.packageName === 'string' && isSafeNpmPackageName(request.packageName.trim())
        ? request.packageName.trim()
        : undefined
      const catalogCandidate = explicitPkg === undefined
        ? findCatalogCandidateForLocator(options.publicCatalog?.(), locator)
        : {}
      const packageName = explicitPkg ?? catalogCandidate.packageName
      if (packageName === undefined) return { status: 'none', reason: 'no-candidate-package' }
      const expectedVersion = request.expectedVersion?.trim() || undefined

      const callerSignal = combineSignals([signal, options.disposeSignal])
      if (callerSignal?.aborted) return { status: 'none', reason: 'network' }

      let registries: readonly string[]
      const hostManager = options.pluginManager?.()
      if (typeof hostManager?.registries === 'function') {
        let hostRegistries: PluginRegistries
        try {
          hostRegistries = await raceWithSignal(hostManager.registries(), callerSignal)
        } catch {
          return { status: 'none', reason: 'network' }
        }
        if (callerSignal?.aborted) return { status: 'none', reason: 'network' }
        const resolved = resolveRegistryCandidates(hostRegistries)
        if (resolved.length === 0) {
          // Do not fall back to public registries when Host registries are private/credentialed/unparseable.
          return { status: 'none', reason: 'network' }
        }
        let preferMirror = false
        if (hostRegistries.registry === null && options.preferredRegistry !== undefined) {
          try {
            const preferred = await raceWithSignal(options.preferredRegistry(callerSignal), callerSignal)
            preferMirror = preferred === NPMMIRROR_REGISTRY
          } catch {
            preferMirror = false
          }
          if (callerSignal?.aborted) return { status: 'none', reason: 'network' }
        }
        registries = preferMirror ? prioritizeMirrorRegistry(resolved) : resolved
      } else {
        const defaultPublic = [
          NPMMIRROR_REGISTRY.replace(/\/$/, ''),
          OFFICIAL_NPM_REGISTRY.replace(/\/$/, ''),
        ]
        if (options.preferredRegistry !== undefined) {
          try {
            const preferred = await raceWithSignal(options.preferredRegistry(callerSignal), callerSignal)
            registries = preferred === NPMMIRROR_REGISTRY
              ? defaultPublic
              : [OFFICIAL_NPM_REGISTRY.replace(/\/$/, ''), NPMMIRROR_REGISTRY.replace(/\/$/, '')]
          } catch {
            registries = defaultPublic
          }
          if (callerSignal?.aborted) return { status: 'none', reason: 'network' }
        } else {
          registries = defaultPublic
        }
      }

      const cacheKey = [
        locator.repository.toLowerCase(),
        locator.directory.toLowerCase(),
        packageName.toLowerCase(),
        expectedVersion ?? '',
        options.dshVersion ?? '',
        registries.join(','),
      ].join('\0')
      const cached = readCache(cacheKey)
      if (cached !== undefined) return cached

      const encodedPath = encodeNpmPackagePath(packageName)

      if (options.fetchPackument !== undefined) {
        let notFoundCount = 0
        let hadNetworkError = false
        let bestRejection: FallbackNoneReason | undefined
        for (const registry of registries) {
          if (callerSignal?.aborted) return { status: 'none', reason: 'network' }
          const outcome = await options.fetchPackument(`${registry}/${encodedPath}`, callerSignal)
          if (!outcome.ok) {
            if (outcome.status === 404) notFoundCount += 1
            else hadNetworkError = true
            continue
          }
          const result = selectVerifiedNpmFallbackFromPackument(outcome.packument, locator, {
            packageName,
            registry,
            ...(options.dshVersion !== undefined ? { dshVersion: options.dshVersion } : {}),
            ...(expectedVersion !== undefined ? { expectedVersion } : {}),
          })
          if (result.status === 'found') {
            writeCache(cacheKey, result)
            return result
          }
          bestRejection = pickRejectionReason(bestRejection, result.reason)
        }
        const reason: FallbackNoneReason = bestRejection
          ?? (notFoundCount === registries.length && !hadNetworkError ? 'not-found' : 'network')
        const finalResult: VerifiedNpmFallbackResult = { status: 'none', reason }
        if (!hadNetworkError && reason !== 'network') writeCache(cacheKey, finalResult)
        return finalResult
      }

      let notFoundCount = 0
      let hadNetworkError = false
      let bestRejection: FallbackNoneReason | undefined
      try {
        const result = await runMirrorRace<VerifiedNpmFallbackResult>({
          targets: registries,
          hedgeDelayMs: FALLBACK_HEDGE_DELAY_MS,
          bodyHedgeDelayMs: FALLBACK_BODY_GRACE_MS,
          disposeSignal: callerSignal,
          attempt: async (registry, raceSignal, onHeaders) => {
            const outcome = await defaultFetch(`${registry}/${encodedPath}`, raceSignal, onHeaders)
            if (!outcome.ok) {
              if (outcome.status === 404) notFoundCount += 1
              else hadNetworkError = true
              throw new Error(outcome.reason)
            }
            return selectVerifiedNpmFallbackFromPackument(outcome.packument, locator, {
              packageName,
              registry,
              ...(options.dshVersion !== undefined ? { dshVersion: options.dshVersion } : {}),
              ...(expectedVersion !== undefined ? { expectedVersion } : {}),
            })
          },
          evaluate: (value) => {
            if (value.status === 'found') return { accept: true, value }
            bestRejection = pickRejectionReason(bestRejection, value.reason)
            return { accept: false }
          },
          onExhausted: () => {
            const reason: FallbackNoneReason = bestRejection
              ?? (notFoundCount === registries.length && !hadNetworkError ? 'not-found' : 'network')
            return { status: 'none', reason }
          },
        })
        if (result.status === 'found' || (!hadNetworkError && result.reason !== 'network')) {
          writeCache(cacheKey, result)
        }
        return result
      } catch {
        const reason: FallbackNoneReason = bestRejection
          ?? (notFoundCount === registries.length && !hadNetworkError ? 'not-found' : 'network')
        const finalResult: VerifiedNpmFallbackResult = { status: 'none', reason }
        if (!hadNetworkError && reason !== 'network') writeCache(cacheKey, finalResult)
        return finalResult
      }
    },
  }
}
