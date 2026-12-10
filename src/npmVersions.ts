/**
 * Host-side npm packument reader for listing the most recently published npm
 * versions of an installed plugin (used for version inspection and downgrade).
 */
import type { BundleInfo, PluginRegistries } from '@deepseek-ai/dsh-plugin-manager/types'
import { errorText, fetchFollowing, readJson } from './catalogTransport.ts'
import {
  classifyRequirementRecord,
  compareSemverStrings,
  isDshVersionRequirementKey,
  isValidSemver,
  satisfiesDshRange,
} from './compatibility.ts'
import type { RecentNpmVersion, RecentNpmVersionsResult } from './contract.ts'
import { desktopSeatBundles, readBundleInfo, readManifest, resolveProfileDir } from './profile.ts'
import { PACKAGE_NAME_PATTERN } from './shapes.ts'
import { isPrereleaseVersion } from './updateCandidate.ts'

/** Default number of recent npm releases returned for downgrade selection. */
export const DEFAULT_NPM_VERSION_LIMIT = 5

const FALLBACK_REGISTRIES = [
  'https://registry.npmmirror.com',
  'https://registry.npmjs.org',
] as const

const MAX_DEPRECATED_LENGTH = 300
const MAX_TAG_LENGTH = 64
const MAX_TAGS = 32
const MAX_VERSION_LENGTH = 80
const MAX_REGISTRY_LENGTH = 512
const MAX_REASON_LENGTH = 2000

export interface HostPluginManagerVersionsFace {
  listBundles(): Promise<readonly (Pick<BundleInfo, 'name' | 'official' | 'availability' | 'version' | 'installed' | 'source' | 'update' | 'readOnlyReason'> & { readonly updatable?: boolean })[]>
  registries?(): Promise<PluginRegistries>
}

export type PackumentFetchOutcome =
  | { readonly ok: true; readonly packument: unknown }
  | { readonly ok: false; readonly status?: number; readonly reason: string }

export interface ListRecentNpmVersionsOptions {
  readonly packageName: string
  readonly profileDir?: string
  readonly profile?: string
  readonly home?: string
  readonly dshVersion?: string
  readonly pluginManager?: () => HostPluginManagerVersionsFace | undefined
  readonly signal?: AbortSignal
  readonly fetchPackument?: (url: string, signal?: AbortSignal) => Promise<PackumentFetchOutcome>
  readonly limit?: number
}

/** Encode an npm package name for registry packument URLs (`@scope/pkg` -> `@scope%2Fpkg`). */
export function encodeNpmPackagePath(packageName: string): string {
  const trimmed = packageName.trim()
  return trimmed.includes('/') ? trimmed.replaceAll('/', '%2F') : trimmed
}

function normalizeRegistryUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (trimmed === '') return null
  try {
    const parsed = new URL(trimmed)
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.host === '' || parsed.username || parsed.password) {
      return null
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '')
    const normalized = `${parsed.origin}${cleanPath}`
    return normalized.length <= MAX_REGISTRY_LENGTH ? normalized : null
  } catch {
    return null
  }
}

/**
 * Resolve deduplicated HTTP(S) registry base URLs in preference order:
 * Host-configured primary/fallbacks/resolved first, then npmmirror & npmjs.
 */
export function resolveRegistryCandidates(
  registries?: {
    readonly registry?: string | null
    readonly fallbackRegistries?: readonly string[]
    readonly resolved?: string | null
  } | null,
): string[] {
  const candidates: Array<string | null | undefined> = [
    registries?.registry,
    ...(registries?.fallbackRegistries ?? []),
    registries?.resolved,
    ...FALLBACK_REGISTRIES,
  ]
  const out: string[] = []
  const seen = new Set<string>()
  for (const candidate of candidates) {
    const normalized = normalizeRegistryUrl(candidate)
    if (normalized === null) continue
    const key = normalized.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(normalized)
  }
  return out
}

function clipText(raw: string, maxLength: number): string {
  const normalized = raw.replace(/\s+/g, ' ').trim()
  return normalized.length <= maxLength ? normalized : normalized.slice(0, maxLength)
}

function checkVersionCompatibility(
  meta: Record<string, unknown>,
  dshVersion: string | undefined,
): RecentNpmVersion['incompatible'] {
  if (!dshVersion || !isValidSemver(dshVersion)) return undefined
  const failedRequirements: Record<string, string> = {}
  const engines = meta.engines
  if (engines !== null && typeof engines === 'object' && !Array.isArray(engines)) {
    const dshRange = (engines as Record<string, unknown>).dsh
    if (typeof dshRange === 'string' && dshRange.trim() !== '' && !satisfiesDshRange(dshVersion, dshRange)) {
      failedRequirements['engines.dsh'] = dshRange.trim().slice(0, 400)
    }
  }
  const peers = meta.peerDependencies
  if (peers !== null && typeof peers === 'object' && !Array.isArray(peers)) {
    for (const [key, value] of Object.entries(peers as Record<string, unknown>)) {
      if (!isDshVersionRequirementKey(key)) continue
      if (typeof value === 'string' && value.trim() !== '' && !satisfiesDshRange(dshVersion, value)) {
        failedRequirements[key.slice(0, 200)] = value.trim().slice(0, 400)
      }
    }
  }
  if (Object.keys(failedRequirements).length === 0) return undefined
  return {
    direction: classifyRequirementRecord(failedRequirements, dshVersion),
    requirements: failedRequirements,
  }
}

/**
 * Select the most recently published npm versions from a raw registry packument,
 * ordered newest publish timestamp first (falling back to SemVer descending).
 */
export function selectRecentNpmVersions(
  packument: unknown,
  options: {
    readonly installed: string
    readonly dshVersion?: string
    readonly limit?: number
  },
): { readonly versions: RecentNpmVersion[]; readonly totalVersions: number } {
  if (packument === null || typeof packument !== 'object' || Array.isArray(packument)) {
    throw new Error('registry packument is not an object')
  }
  const doc = packument as {
    versions?: unknown
    time?: unknown
    'dist-tags'?: unknown
  }
  if (doc.versions === null || typeof doc.versions !== 'object' || Array.isArray(doc.versions)) {
    throw new Error('registry packument does not contain versions')
  }

  const timeMap = doc.time !== null && typeof doc.time === 'object' && !Array.isArray(doc.time)
    ? doc.time as Record<string, unknown>
    : {}
  const tagsByVersion = new Map<string, string[]>()
  if (doc['dist-tags'] !== null && typeof doc['dist-tags'] === 'object' && !Array.isArray(doc['dist-tags'])) {
    for (const [tag, ver] of Object.entries(doc['dist-tags'] as Record<string, unknown>)) {
      if (typeof ver !== 'string') continue
      const cleanTag = clipText(tag, MAX_TAG_LENGTH)
      if (cleanTag === '') continue
      const list = tagsByVersion.get(ver) ?? []
      list.push(cleanTag)
      tagsByVersion.set(ver, list)
    }
    for (const list of tagsByVersion.values()) {
      list.sort((a, b) => (a === 'latest' ? -1 : b === 'latest' ? 1 : a.localeCompare(b)))
    }
  }

  const entries: Array<{
    readonly version: string
    readonly meta: Record<string, unknown>
    readonly publishedAt?: string
    readonly publishedMs: number
  }> = []

  for (const [version, rawMeta] of Object.entries(doc.versions as Record<string, unknown>)) {
    if (!isValidSemver(version) || version.length > MAX_VERSION_LENGTH) continue
    if (rawMeta === null || typeof rawMeta !== 'object' || Array.isArray(rawMeta)) continue
    const rawTime = timeMap[version]
    let publishedAt: string | undefined
    let publishedMs = Number.NEGATIVE_INFINITY
    if (typeof rawTime === 'string' && rawTime.trim() !== '') {
      const parsed = Date.parse(rawTime)
      if (Number.isFinite(parsed)) {
        publishedAt = new Date(parsed).toISOString()
        publishedMs = parsed
      }
    }
    entries.push({
      version,
      meta: rawMeta as Record<string, unknown>,
      ...(publishedAt !== undefined ? { publishedAt } : {}),
      publishedMs,
    })
  }

  entries.sort((a, b) => {
    const aHasTime = Number.isFinite(a.publishedMs)
    const bHasTime = Number.isFinite(b.publishedMs)
    if (aHasTime !== bHasTime) return aHasTime ? -1 : 1
    if (aHasTime && bHasTime && b.publishedMs !== a.publishedMs) {
      return b.publishedMs - a.publishedMs
    }
    return compareSemverStrings(b.version, a.version) ?? b.version.localeCompare(a.version)
  })

  const limit = Math.max(1, options.limit ?? DEFAULT_NPM_VERSION_LIMIT)
  const selected = entries.slice(0, limit).map((entry): RecentNpmVersion => {
    const cmp = compareSemverStrings(entry.version, options.installed)
    const relation: RecentNpmVersion['relation'] = cmp === null
      ? (entry.version === options.installed ? 'current' : 'older')
      : cmp === 0
        ? 'current'
        : cmp > 0
          ? 'newer'
          : 'older'
    const dsh = entry.meta.dsh
    const bundle = Boolean(dsh !== null && typeof dsh === 'object' && !Array.isArray(dsh) && (dsh as { bundle?: unknown }).bundle)
    const rawDeprecated = typeof entry.meta.deprecated === 'string' ? clipText(entry.meta.deprecated, MAX_DEPRECATED_LENGTH) : ''
    const incompatible = checkVersionCompatibility(entry.meta, options.dshVersion)
    return {
      version: entry.version,
      ...(entry.publishedAt !== undefined ? { publishedAt: entry.publishedAt } : {}),
      tags: (tagsByVersion.get(entry.version) ?? []).slice(0, MAX_TAGS),
      prerelease: isPrereleaseVersion(entry.version),
      ...(rawDeprecated !== '' ? { deprecated: rawDeprecated } : {}),
      bundle,
      relation,
      ...(incompatible !== undefined ? { incompatible } : {}),
    }
  })

  return { versions: selected, totalVersions: entries.length }
}

function classifySpecAsNonNpm(spec: string | undefined, packageName: string): string | undefined {
  if (typeof spec !== 'string') return 'This plugin is not installed from an npm registry.'
  const trimmed = spec.trim()
  if (trimmed === '') return 'This plugin is not installed from an npm registry.'
  if (
    trimmed.startsWith('git+')
    || trimmed.startsWith('github:')
    || /^https?:\/\//i.test(trimmed)
    || /^git:\/\//i.test(trimmed)
    || /^ssh:\/\//i.test(trimmed)
  ) {
    return `${packageName} is installed from Git or a remote URL rather than an npm registry.`
  }
  if (
    trimmed.startsWith('file:')
    || trimmed.startsWith('link:')
    || trimmed.startsWith('workspace:')
    || trimmed.startsWith('.')
    || trimmed.startsWith('/')
    || /^[A-Za-z]:[\\/]/.test(trimmed)
    || trimmed.startsWith('npm:')
  ) {
    return `${packageName} is installed from a local path or alias rather than an npm registry.`
  }
  return undefined
}

async function defaultFetchPackument(url: string, signal?: AbortSignal): Promise<PackumentFetchOutcome> {
  try {
    const response = await fetchFollowing(url, '', signal)
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined)
      return { ok: false, status: response.status, reason: `HTTP ${String(response.status)}` }
    }
    const packument = await readJson(response)
    return { ok: true, packument }
  } catch (error) {
    return { ok: false, reason: errorText(error) }
  }
}

/**
 * Inspect an installed third-party npm plugin in `profileDir` and return up to
 * the 5 most recently published versions from the Host's configured npm registries.
 */
export async function listRecentNpmVersionsOnHost(
  options: ListRecentNpmVersionsOptions,
): Promise<RecentNpmVersionsResult> {
  const { packageName, dshVersion, pluginManager, signal, limit = DEFAULT_NPM_VERSION_LIMIT } = options
  const profileDir = options.profileDir ?? (options.profile !== undefined ? resolveProfileDir(options.profile, options.home) : undefined)
  if (!PACKAGE_NAME_PATTERN.test(packageName) || /^[.-]/.test(packageName)) {
    return {
      status: 'refused',
      packageName,
      problem: 'not-downgradable',
      reason: 'Invalid npm package name.',
    }
  }

  const host = pluginManager?.()
  let installed = ''

  if (typeof host?.listBundles === 'function') {
    let bundles: readonly (Pick<BundleInfo, 'name' | 'official' | 'availability' | 'version' | 'installed' | 'source' | 'update' | 'readOnlyReason'> & { readonly updatable?: boolean })[]
    try {
      bundles = await host.listBundles()
    } catch (error) {
      return {
        status: 'refused',
        packageName,
        problem: 'unknown',
        reason: clipText(errorText(error), MAX_REASON_LENGTH),
      }
    }
    const bundle = bundles.find(item => item.name === packageName)
    if (!bundle || !bundle.installed || bundle.availability !== 'profile' || bundle.official || bundle.source === undefined) {
      return {
        status: 'refused',
        packageName,
        problem: 'not-downgradable',
        reason: `${packageName} is not a third-party package installed in this profile.`,
      }
    }
    if (bundle.readOnlyReason !== undefined) {
      return {
        status: 'refused',
        packageName,
        problem: 'not-downgradable',
        reason: `${packageName} is protected and cannot be modified here.`,
      }
    }
    if (bundle.update === 'git') {
      return {
        status: 'refused',
        packageName,
        problem: 'not-npm',
        reason: `${packageName} is installed from Git rather than an npm registry.`,
      }
    }
    if (bundle.update !== 'registry' && bundle.updatable !== true) {
      const nonNpmReason = classifySpecAsNonNpm(bundle.source, packageName)
      return {
        status: 'refused',
        packageName,
        problem: nonNpmReason !== undefined ? 'not-npm' : 'not-downgradable',
        reason: nonNpmReason ?? `${packageName} is not managed as an npm registry package.`,
      }
    }
    installed = bundle.version ?? ''
    if (!isValidSemver(installed) || installed.length > MAX_VERSION_LENGTH) {
      return {
        status: 'refused',
        packageName,
        problem: 'not-downgradable',
        reason: `${packageName} does not declare a valid semantic version.`,
      }
    }
  } else {
    if (profileDir === undefined) {
      return {
        status: 'refused',
        packageName,
        problem: 'not-downgradable',
        reason: 'Profile directory is unavailable.',
      }
    }
    try {
      const manifest = await readManifest(profileDir)
      if (desktopSeatBundles(manifest, profileDir).includes(packageName)) {
        return {
          status: 'refused',
          packageName,
          problem: 'not-downgradable',
          reason: `${packageName} is a built-in desktop seat and is not managed via npm.`,
        }
      }
      const dependencySpec = typeof manifest.dependencies?.[packageName] === 'string'
        ? manifest.dependencies[packageName]
        : undefined
      if (dependencySpec === undefined) {
        return {
          status: 'refused',
          packageName,
          problem: 'not-downgradable',
          reason: `${packageName} is not a third-party dependency of this profile.`,
        }
      }
      const nonNpmReason = classifySpecAsNonNpm(dependencySpec, packageName)
      if (nonNpmReason !== undefined) {
        return {
          status: 'refused',
          packageName,
          problem: 'not-npm',
          reason: nonNpmReason,
        }
      }
      const info = await readBundleInfo(profileDir, packageName, dependencySpec)
      installed = info.version
      if (!isValidSemver(installed) || installed.length > MAX_VERSION_LENGTH) {
        return {
          status: 'refused',
          packageName,
          problem: 'not-downgradable',
          reason: `${packageName} does not declare a valid semantic version.`,
        }
      }
    } catch (error) {
      return {
        status: 'refused',
        packageName,
        problem: 'not-downgradable',
        reason: clipText(errorText(error), MAX_REASON_LENGTH),
      }
    }
  }

  let hostRegistries: PluginRegistries | null = null
  if (typeof host?.registries === 'function') {
    try {
      hostRegistries = await host.registries()
    } catch {
      hostRegistries = null
    }
  }
  const registries = resolveRegistryCandidates(hostRegistries)
  const fetchPackument = options.fetchPackument ?? defaultFetchPackument
  const encodedPath = encodeNpmPackagePath(packageName)

  let notFoundCount = 0
  const failures: string[] = []
  for (const registry of registries) {
    if (signal?.aborted) {
      return {
        status: 'refused',
        packageName,
        problem: 'unknown',
        reason: 'Request aborted.',
      }
    }
    const url = `${registry}/${encodedPath}`
    const outcome = await fetchPackument(url, signal)
    if (!outcome.ok) {
      if (outcome.status === 404) notFoundCount += 1
      failures.push(`${registry}: ${outcome.reason}`)
      continue
    }
    try {
      const { versions, totalVersions } = selectRecentNpmVersions(outcome.packument, {
        installed,
        dshVersion,
        limit,
      })
      return {
        status: 'listed',
        packageName,
        installed,
        registry,
        versions,
        totalVersions,
      }
    } catch (error) {
      failures.push(`${registry}: ${errorText(error)}`)
    }
  }

  const allNotFound = notFoundCount > 0 && notFoundCount === registries.length
  return {
    status: 'refused',
    packageName,
    problem: allNotFound ? 'not-found' : failures.length > 0 ? 'network' : 'unknown',
    reason: clipText(
      failures.length > 0 ? failures.join('; ') : `Could not read npm versions for ${packageName}.`,
      MAX_REASON_LENGTH,
    ),
  }
}
