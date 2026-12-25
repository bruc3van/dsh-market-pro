/**
 * Schema-5 sharded catalog decoding and bounded concurrent fetching.
 * Assembles `data/catalog-v5/manifest.json`, its category chunks, and sibling
 * `data/dsh-market-index.json` into the internal schema-4 shape so the
 * downstream hydration pipeline stays single-path.
 */
import { fetchFollowing, MAX_CATALOG_BYTES, readJson } from './catalogTransport.ts'

export interface RawV5ChunkMeta {
  readonly id: string
  readonly category: number
  readonly path: string
  readonly count: number
  readonly bytes?: number
  readonly sha256?: string
}

export interface RawV5Manifest {
  readonly schema_version: 5
  readonly feed_version?: string
  readonly published_at?: string
  readonly source_fetched_at?: string
  readonly source_repo_count?: number
  readonly repository_count?: number
  readonly subscription_sha256?: string
  readonly subscription_updated_at?: string
  readonly subscription_path: string
  readonly category_table: readonly unknown[]
  readonly language_table: readonly string[]
  readonly license_table: readonly string[]
  readonly featured?: unknown
  readonly ecosystem?: unknown
  readonly chunks: readonly RawV5ChunkMeta[]
}

const FEED_VERSION_PATTERN = /^0\.\d{8}\.(?:0|[1-9]\d{0,8})$/
const SAFE_FEED_PATH_PATTERN = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/
const V5_MANIFEST_SUFFIX = 'data/catalog-v5/manifest.json'
const V5_FETCH_CONCURRENCY = 4

export function isValidFeedVersion(value: unknown): value is string {
  return typeof value === 'string' && FEED_VERSION_PATTERN.test(value.trim())
}

export function isSafeRelativeFeedPath(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (!SAFE_FEED_PATH_PATTERN.test(value)) return false
  return !value.split('/').some(segment => segment === '.' || segment === '..')
}

export function isV5Manifest(body: unknown): body is RawV5Manifest {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return false
  const rec = body as Record<string, unknown>
  return (
    rec.schema_version === 5
    && typeof rec.subscription_path === 'string'
    && isSafeRelativeFeedPath(rec.subscription_path)
    && Array.isArray(rec.category_table)
    && Array.isArray(rec.language_table)
    && Array.isArray(rec.license_table)
    && Array.isArray(rec.chunks)
    && rec.chunks.length > 0
  )
}

/**
 * Pin `@latest` npm CDN URLs to `@<feedVersion>` so chunk and sidecar fetches
 * always come from the exact same immutable release as the manifest.
 */
export function pinFeedPackageUrl(url: string, feedVersion: unknown): string {
  if (!isValidFeedVersion(feedVersion)) return url
  const version = feedVersion.trim()
  try {
    const parsed = new URL(url)
    const token = '/awesome-dsh-plugin-feed@latest/'
    if (!parsed.pathname.includes(token)) return url
    parsed.pathname = parsed.pathname.replace(token, `/awesome-dsh-plugin-feed@${version}/`)
    return parsed.href
  } catch {
    return url
  }
}

export function resolveV5PackageRoot(manifestUrl: string, feedVersion: unknown): string {
  const pinned = pinFeedPackageUrl(manifestUrl, feedVersion)
  const parsed = new URL(pinned)
  if (!parsed.pathname.endsWith(`/${V5_MANIFEST_SUFFIX}`)) {
    throw new Error('schema-5 manifest URL must end with /data/catalog-v5/manifest.json')
  }
  parsed.pathname = parsed.pathname.slice(0, -V5_MANIFEST_SUFFIX.length)
  parsed.search = ''
  parsed.hash = ''
  return parsed.href
}

export function v4FallbackUrlOf(base: string): string | null {
  try {
    const parsed = new URL(base.trim())
    if (!parsed.pathname.endsWith(`/${V5_MANIFEST_SUFFIX}`)) return null
    parsed.pathname = `${parsed.pathname.slice(0, -V5_MANIFEST_SUFFIX.length)}data/market-catalog-v4.json`
    return parsed.href
  } catch {
    return null
  }
}

function decodeV5Install(encoded: unknown, repoFullName: string): unknown {
  return encoded === 1 ? `https://github.com/${repoFullName.toLowerCase()}` : encoded
}

export function decodeV5Packages(encoded: unknown, mode: string, repoFullName: string): unknown {
  if (encoded === undefined) return undefined
  if (typeof encoded === 'string' || encoded === 1) {
    return {
      mode: mode || 'command',
      targets: [{ profile: 'web', install: decodeV5Install(encoded, repoFullName) }],
    }
  }
  if (encoded === null || typeof encoded !== 'object' || Array.isArray(encoded)) return undefined
  const rec = encoded as Record<string, unknown>
  const resolvedMode = mode || (typeof rec.mi === 'string' ? 'manual' : 'command')
  const block: Record<string, unknown> = { mode: resolvedMode }
  if (resolvedMode === 'manual') {
    block.manual_instructions = rec.mi
  } else if (Array.isArray(rec.t)) {
    block.targets = rec.t.map((item) => {
      if (typeof item === 'string' || item === 1) {
        return { profile: 'web', install: decodeV5Install(item, repoFullName) }
      }
      if (item === null || typeof item !== 'object' || Array.isArray(item)) return item
      const targetRec = item as Record<string, unknown>
      const target: Record<string, unknown> = {
        profile: typeof targetRec.p === 'string' ? targetRec.p : 'web',
        install: decodeV5Install(targetRec.i, repoFullName),
      }
      if (typeof targetRec.n === 'string' && targetRec.n !== '') target.note = targetRec.n
      if (typeof targetRec.e === 'string' && targetRec.e !== '') target.dshEngine = targetRec.e
      return target
    })
  }
  if (Array.isArray(rec.r) && rec.r.length > 0) block.requirements = rec.r
  if (Array.isArray(rec.tk) && rec.tk.length > 0) block.tasks = rec.tk
  if (typeof rec.nt === 'string' && rec.nt !== '') block.note = rec.nt
  return block
}

export function decodeV5Entry(entry: Record<string, unknown>, manifest: RawV5Manifest): Record<string, unknown> {
  const mode = typeof entry.is === 'string' ? entry.is : 'none'
  const repoFullName = typeof entry.n === 'string' ? entry.n : ''
  const out: Record<string, unknown> = {
    n: entry.n,
    d: entry.d,
    s: entry.s,
    c: entry.c,
  }
  if (entry.p) out.p = entry.p
  if (entry.a) out.a = entry.a
  if (typeof entry.l === 'number' && Number.isInteger(entry.l)) {
    const lang = manifest.language_table[entry.l]
    if (typeof lang === 'string') out.l = lang
  }
  if (typeof entry.lic === 'number' && Number.isInteger(entry.lic)) {
    const lic = manifest.license_table[entry.lic]
    if (typeof lic === 'string') out.lic = lic
  }
  if (entry.b) out.b = entry.b
  if (mode !== 'none') out.is = mode
  if (entry.pkg !== undefined) out.pkg = decodeV5Packages(entry.pkg, mode, repoFullName)
  if (entry.tz) out.tz = entry.tz
  if (entry.te) out.te = entry.te
  if (entry.de) out.de = entry.de
  if (entry.ar) out.ar = entry.ar
  if (entry.di) out.di = entry.di
  if (entry.dw !== undefined) out.dw = entry.dw
  if (entry.dm !== undefined) out.dm = entry.dm
  return out
}

export function assembleV5AsV4Envelope(
  manifest: RawV5Manifest,
  chunksByPath: ReadonlyMap<string, unknown>,
  subscription: unknown,
): Record<string, unknown> {
  if (subscription === undefined || subscription === null || typeof subscription !== 'object') {
    throw new Error(`schema-5 subscription payload missing at ${manifest.subscription_path}`)
  }
  const entries: Record<string, unknown>[] = []
  for (const meta of manifest.chunks) {
    if (meta === null || typeof meta !== 'object' || !isSafeRelativeFeedPath(meta.path)) {
      throw new Error('schema-5 manifest contains an invalid chunk descriptor')
    }
    const rawChunk = chunksByPath.get(meta.path)
    if (rawChunk === null || typeof rawChunk !== 'object' || Array.isArray(rawChunk)) {
      throw new Error(`schema-5 chunk missing or malformed: ${meta.path}`)
    }
    const chunk = rawChunk as { schema_version?: unknown; id?: unknown; entries?: unknown }
    if (chunk.schema_version !== 5 || chunk.id !== meta.id || !Array.isArray(chunk.entries)) {
      throw new Error(`schema-5 chunk envelope mismatch: ${meta.path}`)
    }
    if (typeof meta.count === 'number' && chunk.entries.length !== meta.count) {
      throw new Error(`schema-5 chunk count mismatch for ${meta.path}: expected ${String(meta.count)}, got ${String(chunk.entries.length)}`)
    }
    for (const rawRow of chunk.entries) {
      if (rawRow !== null && typeof rawRow === 'object' && !Array.isArray(rawRow)) {
        entries.push(decodeV5Entry(rawRow as Record<string, unknown>, manifest))
      }
    }
  }
  if (entries.length === 0) {
    throw new Error('schema-5 catalog carried no entries')
  }
  return {
    schema_version: 4,
    ...(manifest.feed_version !== undefined ? { feed_version: manifest.feed_version } : {}),
    ...(manifest.published_at !== undefined ? { published_at: manifest.published_at } : {}),
    source_fetched_at: manifest.source_fetched_at,
    source_repo_count: manifest.source_repo_count,
    repository_count: manifest.repository_count ?? entries.length,
    subscription_sha256: manifest.subscription_sha256,
    subscription_updated_at: manifest.subscription_updated_at,
    category_table: manifest.category_table,
    entries,
    ...(manifest.featured !== undefined ? { featured: manifest.featured } : {}),
    ...(manifest.ecosystem !== undefined ? { ecosystem: manifest.ecosystem } : {}),
    subscription,
  }
}

export async function fetchV5Bundle(
  manifestUrl: string,
  manifest: RawV5Manifest,
  abortSignal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const rootUrl = resolveV5PackageRoot(manifestUrl, manifest.feed_version)
  const paths: string[] = [manifest.subscription_path]
  for (const meta of manifest.chunks) {
    if (meta === null || typeof meta !== 'object' || !isSafeRelativeFeedPath(meta.path)) {
      throw new Error('schema-5 manifest contains an invalid chunk path')
    }
    paths.push(meta.path)
  }

  const bundleController = new AbortController()
  const signal = abortSignal === undefined
    ? bundleController.signal
    : AbortSignal.any([bundleController.signal, abortSignal])

  const fetched = new Map<string, unknown>()
  let cursor = 0
  let firstError: unknown

  const worker = async (): Promise<void> => {
    for (;;) {
      if (firstError !== undefined || signal.aborted) return
      const index = cursor
      cursor += 1
      if (index >= paths.length) return
      const relPath = paths[index]!
      try {
        const targetUrl = new URL(relPath, rootUrl).href
        const response = await fetchFollowing(targetUrl, '', signal)
        if (!response.ok) {
          void response.body?.cancel().catch(() => undefined)
          throw new Error(`schema-5 asset HTTP ${String(response.status)} (${relPath})`)
        }
        const json = await readJson(response, MAX_CATALOG_BYTES, signal)
        fetched.set(relPath, json)
      } catch (error) {
        if (firstError === undefined) {
          firstError = error
          bundleController.abort(error)
        }
        return
      }
    }
  }

  const workerCount = Math.min(V5_FETCH_CONCURRENCY, paths.length)
  await Promise.all(Array.from({ length: workerCount }, () => worker()))
  if (firstError !== undefined) throw firstError
  if (abortSignal?.aborted) throw abortSignal.reason ?? new Error('This operation was aborted')

  const subscription = fetched.get(manifest.subscription_path)
  return assembleV5AsV4Envelope(manifest, fetched, subscription)
}
