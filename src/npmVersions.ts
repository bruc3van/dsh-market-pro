/**
 * Host-side npm packument reader for listing the most recently published npm
 * versions of an installed plugin (used for version inspection and downgrade).
 */
import { registryPlan } from '@deepseek-ai/dsh-plugin-manager/registry'
import type { BundleInfo, PluginRegistries } from '@deepseek-ai/dsh-plugin-manager/types'
import { errorText, fetchFollowing, readJson } from './catalogTransport.ts'
import {
  boundDshEngineRange,
  classifyRequirementRecord,
  compareSemverStrings,
  isDshVersionRequirementKey,
  isValidSemver,
  satisfiesDshRange,
} from './compatibility.ts'
import type { RecentNpmVersion, RecentNpmVersionsResult } from './contract.ts'
import { PACKAGE_NAME_PATTERN } from './shapes.ts'
import { isPrereleaseVersion } from './updateCandidate.ts'

/** Default number of recent npm releases returned for downgrade selection. */
export const DEFAULT_NPM_VERSION_LIMIT = 5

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

export function resolveRegistryCandidates(registries: PluginRegistries | null): string[] {
  if (!registries) return []
  const primary = normalizeRegistryUrl(registries.registry ?? registries.resolved)
  if (!primary) return []
  const plan = registryPlan(undefined, {
    registry: registries.registry === null ? null : primary,
    resolved: normalizeRegistryUrl(registries.resolved),
    fallbackRegistries: registries.fallbackRegistries.map(normalizeRegistryUrl).filter(url => url !== null),
  })
  return plan.map(url => url === null ? primary : url.replace(/\/$/, ''))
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
  const rawFailed: Record<string, string> = {}
  const failedRequirements: Record<string, string> = {}
  const engines = meta.engines
  if (engines !== null && typeof engines === 'object' && !Array.isArray(engines)) {
    const dshRange = (engines as Record<string, unknown>).dsh
    if (typeof dshRange === 'string' && dshRange.trim() !== '' && !satisfiesDshRange(dshVersion, dshRange)) {
      const trimmed = dshRange.trim()
      rawFailed['engines.dsh'] = trimmed
      failedRequirements['engines.dsh'] = boundDshEngineRange(trimmed, 400) || trimmed.slice(0, 400)
    }
  }
  const peers = meta.peerDependencies
  if (peers !== null && typeof peers === 'object' && !Array.isArray(peers)) {
    for (const [key, value] of Object.entries(peers as Record<string, unknown>)) {
      if (!isDshVersionRequirementKey(key)) continue
      if (typeof value === 'string' && value.trim() !== '' && !satisfiesDshRange(dshVersion, value)) {
        const trimmed = value.trim()
        const safeKey = key.slice(0, 200)
        rawFailed[safeKey] = trimmed
        failedRequirements[safeKey] = boundDshEngineRange(trimmed, 400) || trimmed.slice(0, 400)
      }
    }
  }
  if (Object.keys(failedRequirements).length === 0) return undefined
  return {
    direction: classifyRequirementRecord(rawFailed, dshVersion),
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
 * Inspect an installed third-party npm plugin and return up to
 * the 5 most recently published versions from the Host's configured npm registries.
 */
export async function listRecentNpmVersionsOnHost(
  options: ListRecentNpmVersionsOptions,
): Promise<RecentNpmVersionsResult> {
  const { packageName, dshVersion, pluginManager, signal, limit = DEFAULT_NPM_VERSION_LIMIT } = options
  if (!PACKAGE_NAME_PATTERN.test(packageName) || /^[.-]/.test(packageName)) {
    return {
      status: 'refused',
      packageName,
      problem: 'not-downgradable',
      reason: 'Invalid npm package name.',
    }
  }

  const host = pluginManager?.()
  if (typeof host?.listBundles !== 'function') {
    return { status: 'refused', packageName, problem: 'unknown', reason: 'The host plugin manager is unavailable.' }
  }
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
  const installed = bundle.version ?? ''
  if (!isValidSemver(installed) || installed.length > MAX_VERSION_LENGTH) {
    return {
      status: 'refused',
      packageName,
      problem: 'not-downgradable',
      reason: `${packageName} does not declare a valid semantic version.`,
    }
  }

  let hostRegistries: PluginRegistries
  if (typeof host.registries !== 'function') {
    return { status: 'refused', packageName, problem: 'unknown', reason: 'Version history requires pluginManager.registries(). Please update DSH.' }
  }
  try {
    hostRegistries = await host.registries()
  } catch {
    return { status: 'refused', packageName, problem: 'unknown', reason: 'Could not read the host npm registry settings.' }
  }
  const registries = resolveRegistryCandidates(hostRegistries)
  if (registries.length === 0) {
    return { status: 'refused', packageName, problem: 'unknown', reason: 'The host npm registry is unavailable.' }
  }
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
