import type { MarketCatalog, MarketInstalledResult, PluginReleaseNotesReader, PluginReleaseNotesResult } from './contract.ts'
import { parseGitHubInstallSpec, parseGitHubRepoSlug } from './installInfo.ts'
import { allCatalogPlugins, catalogIndexForInstalled, shortName, subscriptionOwnersOf } from './ownedMatch.ts'
import { isSafeVersion, PACKAGE_NAME, PACKAGE_NAME_PATTERN, REPOSITORY_SLUG_PATTERN } from './shapes.ts'

const SELF_REPOSITORY = 'bruc3van/dsh-market-pro'
const RATE_LIMIT_FALLBACK_MS = 60_000

type ReleaseTarget = { repository: string; directory: string; packageName: string; version: string }
type CacheableNotes = Extract<PluginReleaseNotesResult, { status: 'ready' | 'missing' }>

const MAX_RELEASE_BODY_BYTES = 2 * 1024 * 1024
const MAX_RATE_LIMIT_TEXT_BYTES = 64 * 1024

async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  if (response.body === null) return ''
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        void reader.cancel().catch(() => undefined)
        throw new Error(`GitHub release response exceeds ${String(maxBytes)} bytes`)
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = chunks.length === 1 ? chunks[0]! : Buffer.concat(chunks, total)
  return new TextDecoder().decode(bytes)
}

function safeGitHubReleaseHtmlUrl(raw: unknown, repository: string, encodedTag: string): string {
  const fallback = `https://github.com/${repository}/releases/tag/${encodedTag}`
  if (typeof raw !== 'string' || /[\u0000-\u001f\u007f-\u009f\s]/u.test(raw)) return fallback
  try {
    const parsed = new URL(raw)
    const expectedPrefix = `/${repository.toLowerCase()}/`
    if (
      parsed.origin === 'https://github.com'
      && !parsed.username
      && !parsed.password
      && parsed.pathname.toLowerCase().startsWith(expectedPrefix)
    ) {
      return parsed.href
    }
  } catch {
    return fallback
  }
  return fallback
}

type ReleaseTagPattern = 'pkg' | 'short' | 'v' | 'plain'

function orderedReleaseTags(
  target: ReleaseTarget,
  preferredPattern?: ReleaseTagPattern,
): readonly { readonly pattern: ReleaseTagPattern; readonly tag: string }[] {
  const { directory, packageName, version } = target
  const releaseVersion = version.replace(/^v(?=\d)/i, '')
  const candidates: { readonly pattern: ReleaseTagPattern; readonly tag: string }[] = [
    ...(directory === ''
      ? []
      : [
          { pattern: 'pkg' as const, tag: `${packageName}@${releaseVersion}` },
          { pattern: 'short' as const, tag: `${shortName(packageName)}@${releaseVersion}` },
        ]),
    { pattern: 'v' as const, tag: `v${releaseVersion}` },
    { pattern: 'plain' as const, tag: releaseVersion },
  ]
  if (preferredPattern !== undefined) {
    const idx = candidates.findIndex(item => item.pattern === preferredPattern)
    if (idx > 0) {
      const [hit] = candidates.splice(idx, 1)
      candidates.unshift(hit!)
    }
  }
  const seen = new Set<string>()
  return candidates.filter(entry => {
    if (seen.has(entry.tag)) return false
    seen.add(entry.tag)
    return true
  })
}

async function readPluginReleaseNotes(
  apiBase: URL,
  target: ReleaseTarget,
  signal: AbortSignal,
  preferredPatterns: Map<string, ReleaseTagPattern>,
): Promise<PluginReleaseNotesResult> {
  const { repository } = target
  const repoKey = `${repository}\0${target.directory}`
  const tags = orderedReleaseTags(target, preferredPatterns.get(repoKey))
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(8_000)])
  for (const { pattern, tag } of tags) {
    const encodedTag = encodeURIComponent(tag)
    const targetUrl = new URL(`repos/${repository}/releases/tags/${encodedTag}`, apiBase)
    const response = await fetch(targetUrl, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'dsh-market-pro',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      redirect: 'follow',
      signal: requestSignal,
    })
    if (response.status === 404) {
      await response.body?.cancel().catch(() => undefined)
      continue
    }
    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get('x-ratelimit-remaining')
      const retryAfter = Number(response.headers.get('retry-after'))
      const resetAt = Number(response.headers.get('x-ratelimit-reset')) * 1_000
      const now = Date.now()
      let bodyRateLimited = false
      if (response.status !== 429 && remaining !== '0' && !(retryAfter > 0)) {
        try {
          bodyRateLimited = /rate limit/i.test(await readBoundedText(response, MAX_RATE_LIMIT_TEXT_BYTES))
        } catch {
          bodyRateLimited = false
        }
      }
      const rateLimited = response.status === 429 || remaining === '0' || retryAfter > 0 || bodyRateLimited
      if (rateLimited) {
        await response.body?.cancel().catch(() => undefined)
        return {
          status: 'rate-limited',
          retryAt: Math.max(
            retryAfter > 0 ? now + retryAfter * 1_000 : 0,
            remaining === '0' && resetAt > now ? resetAt : 0,
            now + (retryAfter > 0 || (remaining === '0' && resetAt > now) ? 0 : RATE_LIMIT_FALLBACK_MS),
          ),
        }
      }
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined)
      throw new Error(`GitHub returned ${response.status}`)
    }
    const contentLength = Number(response.headers.get('content-length'))
    if (Number.isFinite(contentLength) && contentLength > MAX_RELEASE_BODY_BYTES) {
      await response.body?.cancel().catch(() => undefined)
      throw new Error(`GitHub release response exceeds ${String(MAX_RELEASE_BODY_BYTES)} bytes`)
    }
    const release = JSON.parse(await readBoundedText(response, MAX_RELEASE_BODY_BYTES)) as { body_text?: unknown; body?: unknown; html_url?: unknown }
    const rawText = [release.body, release.body_text].find(value => typeof value === 'string' && value.trim() !== '')
    const text = typeof rawText === 'string' ? rawText.replace(/\r\n?/g, '\n').trim().slice(0, 32_000) : ''
    const url = safeGitHubReleaseHtmlUrl(release.html_url, repository, encodedTag)
    preferredPatterns.set(repoKey, pattern)
    return { status: 'ready', text, url }
  }
  return { status: 'missing' }
}

function resolveReleaseTarget(
  packages: MarketInstalledResult['packages'],
  catalog: MarketCatalog | null,
  packageName: string,
): Omit<ReleaseTarget, 'version'> | undefined {
  const plugin = packages.find(item => item.packageName === packageName && item.error === '')
  if (plugin === undefined) return undefined
  const declared = plugin.repository.toLowerCase()
  const directory = plugin.repositoryDirectory ?? ''
  if (packageName === PACKAGE_NAME && (declared === '' || declared === SELF_REPOSITORY)) {
    return { packageName, repository: SELF_REPOSITORY, directory: '' }
  }

  const items = allCatalogPlugins(catalog)
  if (declared !== '') {
    const published = items.some(item => item.fullName.toLowerCase() === declared && parseGitHubRepoSlug(item.url).toLowerCase() === declared)
    return published ? { packageName, repository: declared, directory } : undefined
  }

  const matched = catalogIndexForInstalled(packages, items, { ownerRepoByPackage: subscriptionOwnersOf(catalog) }).get(packageName)
  const repository = matched === undefined ? '' : parseGitHubRepoSlug(matched.url).toLowerCase()
  if (matched === undefined || repository === '' || repository !== matched.fullName.toLowerCase()) return undefined
  const paths = new Set(matched.installInfo?.targets.flatMap(target => {
    const locator = parseGitHubInstallSpec(target.install)
    return locator?.repository.toLowerCase() === repository ? [locator.directory] : []
  }))
  return { packageName, repository, directory: directory || (paths.size === 1 ? [...paths][0]! : '') }
}

export function createPluginReleaseNotesReader(options: {
  listInstalled: () => Promise<MarketInstalledResult>
  publicCatalog: () => MarketCatalog | null
  disposeSignal: AbortSignal
  apiBase: URL
}): PluginReleaseNotesReader {
  const cached = new Map<string, CacheableNotes>()
  const preferredPatterns = new Map<string, ReleaseTagPattern>()
  const inFlight = new Map<string, {
    readonly promise: Promise<PluginReleaseNotesResult>
    readonly controller: AbortController
    waiters: number
  }>()
  let retryAt = 0
  return async ({ packageName, version }, callerSignal) => {
    if (!PACKAGE_NAME_PATTERN.test(packageName) || !isSafeVersion(version)) return { status: 'unavailable' }
    const signal = AbortSignal.any([callerSignal, options.disposeSignal])
    signal.throwIfAborted()
    const installed = await options.listInstalled()
    signal.throwIfAborted()
    const target = resolveReleaseTarget(installed.packages, options.publicCatalog(), packageName)
    if (target === undefined || !REPOSITORY_SLUG_PATTERN.test(target.repository)) return { status: 'unavailable' }

    const key = JSON.stringify([target.repository, target.directory, packageName, version])
    const previous = cached.get(key)
    if (previous !== undefined) return previous
    if (Date.now() < retryAt) return { status: 'rate-limited', retryAt }

    let entry = inFlight.get(key)
    if (entry === undefined || entry.controller.signal.aborted) {
      const controller = new AbortController()
      const sharedSignal = AbortSignal.any([controller.signal, options.disposeSignal])
      const promise = readPluginReleaseNotes(options.apiBase, { ...target, version }, sharedSignal, preferredPatterns)
        .then((notes) => {
          if (notes.status === 'rate-limited') retryAt = Math.max(notes.retryAt, retryAt)
          if (notes.status === 'ready' || notes.status === 'missing') {
            if (cached.size >= 128) cached.delete(cached.keys().next().value!)
            cached.set(key, notes)
          }
          return notes
        })
        .finally(() => {
          if (inFlight.get(key)?.promise === promise) inFlight.delete(key)
        })
      void promise.catch(() => undefined)
      entry = { promise, controller, waiters: 0 }
      inFlight.set(key, entry)
    }
    const activeEntry = entry
    activeEntry.waiters += 1
    try {
      return await new Promise<PluginReleaseNotesResult>((resolve, reject) => {
        let settled = false
        const onAbort = () => {
          if (settled) return
          settled = true
          activeEntry.waiters -= 1
          if (activeEntry.waiters <= 0) {
            if (inFlight.get(key) === activeEntry) inFlight.delete(key)
            activeEntry.controller.abort(signal.reason)
          }
          reject(signal.reason ?? new DOMException('The operation was aborted', 'AbortError'))
        }
        if (signal.aborted) {
          onAbort()
          return
        }
        signal.addEventListener('abort', onAbort, { once: true })
        activeEntry.promise.then(
          value => {
            if (settled) return
            settled = true
            signal.removeEventListener('abort', onAbort)
            activeEntry.waiters -= 1
            resolve(value)
          },
          error => {
            if (settled) return
            settled = true
            signal.removeEventListener('abort', onAbort)
            activeEntry.waiters -= 1
            reject(error)
          },
        )
      })
    } finally {
      signal.throwIfAborted()
    }
  }
}
