import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { deriveMarket } from '../src/catalog.ts'
import { SAFE_MARKET_INVOCATIONS, type MarketInstalledPackage } from '../src/contract.ts'
import { createPluginReleaseNotesReader } from '../src/githubReleaseNotes.ts'

test('release notes use public catalog targets, retry tag formats, cache results and cancel HTTP requests', { timeout: 10_000 }, async t => {
  const requests: string[] = []
  const acceptHeaders: string[] = []
  let failOnce = true
  const slowStarted = Promise.withResolvers<void>()
  const slowClosed = Promise.withResolvers<void>()
  const notesUrl = 'https://github.com/owner/mono/releases/tag/child%402.0.0'
  const server = createServer((req, res) => {
    const path = decodeURIComponent(req.url ?? '')
    requests.push(path)
    acceptHeaders.push(String(req.headers.accept ?? ''))
    const tag = path.split('/releases/tags/')[1]
    if (tag === 'child@2.0.0') {
      return res.end(JSON.stringify({
        html_url: notesUrl,
        body_text: 'stripped fallback',
        body: '  ## What\'s New\r\n\r\n- release details (`remote:<namespace>`)\r\n',
      }))
    }
    if (tag === 'v2.1.0') return res.end(JSON.stringify({ body: null }))
    if (tag === 'v3.0.0') {
      if (failOnce) {
        failOnce = false
        return res.writeHead(503).end()
      }
      return res.end(JSON.stringify({ body_text: 'x'.repeat(33_000), html_url: 'https://github.com.example/release' }))
    }
    if (tag === 'v4.0.0') {
      res.once('close', () => slowClosed.resolve())
      slowStarted.resolve()
      return
    }
    if (tag === 'v5.0.0') return res.writeHead(403, { 'retry-after': '60' }).end()
    res.writeHead(404).end()
  })
  t.after(() => {
    server.closeAllConnections()
    server.close()
  })
  await new Promise<void>((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address !== null && typeof address === 'object')

  const packages: MarketInstalledPackage[] = [
    { packageName: '@scope/child', repository: 'Owner/Mono', repositoryDirectory: 'packages/child' },
    { packageName: 'catalog-only', repository: '' },
    { packageName: 'private', repository: 'private-org/private-plugin' },
  ].map(plugin => ({
    ...plugin, version: '1.0.0', description: '', self: false, inBox: false,
    unregistered: false, enabled: true, entries: [], error: '',
  }))
  const catalog = deriveMarket({
    schema_version: 3,
    entries: [
      { full_name: 'owner/mono', description: 'Monorepo plugin', category: 'dev' },
      { full_name: 'owner/catalog', description: 'Catalog plugin', category: 'dev' },
    ],
    subscription: {
      format: 1,
      plugins: [{
        name: 'catalog-only',
        repository: { url: 'https://github.com/owner/catalog' },
        versions: [{ version: '2.1.0', source: { type: 'npm' } }],
      }],
    },
  }, 1000)
  const controller = new AbortController()
  const lookup = createPluginReleaseNotesReader({
    listInstalled: async () => ({ packages, profile: 'test', error: '' }),
    publicCatalog: () => catalog,
    disposeSignal: controller.signal,
    apiBase: new URL(`http://127.0.0.1:${address.port}/`),
  })
  const descriptor = SAFE_MARKET_INVOCATIONS.find(method => method.method === 'getPluginReleaseNotes')
  assert.ok(descriptor)
  const resultSchema = descriptor.result.create()
  const read = async (packageName: string, version: string, signal = controller.signal) =>
    resultSchema.parse(await lookup({ packageName, version }, signal))

  assert.deepEqual(await read('private', '2.0.0'), { status: 'unavailable' })
  assert.deepEqual(await read('catalog-only', ''), { status: 'unavailable' })
  assert.deepEqual(requests, [])

  const scoped = {
    status: 'ready',
    text: "## What's New\n\n- release details (`remote:<namespace>`)",
    url: notesUrl,
  }
  assert.deepEqual(await read('@scope/child', '2.0.0'), scoped)
  assert.deepEqual(await read('@scope/child', '2.0.0'), scoped)
  assert.deepEqual(requests, [
    '/repos/owner/mono/releases/tags/@scope/child@2.0.0',
    '/repos/owner/mono/releases/tags/child@2.0.0',
  ])
  assert.ok(acceptHeaders.length > 0 && acceptHeaders.every(header => header === 'application/vnd.github+json'))
  assert.deepEqual(await read('@scope/child', '2.1.0'), {
    status: 'ready', text: '', url: 'https://github.com/owner/mono/releases/tag/v2.1.0',
  })
  assert.deepEqual(await read('catalog-only', '2.1.0'), {
    status: 'ready', text: '', url: 'https://github.com/owner/catalog/releases/tag/v2.1.0',
  })
  assert.deepEqual(await read('catalog-only', '2.2.0'), { status: 'missing' })
  const beforeMissingCache = requests.length
  assert.deepEqual(await read('catalog-only', '2.2.0'), { status: 'missing' })
  assert.equal(requests.length, beforeMissingCache)

  await assert.rejects(read('catalog-only', '3.0.0'), /GitHub returned 503/)
  assert.deepEqual(await read('catalog-only', '3.0.0'), {
    status: 'ready', text: 'x'.repeat(32_000), url: 'https://github.com/owner/catalog/releases/tag/v3.0.0',
  })

  const pending = new AbortController()
  const slow = read('catalog-only', '4.0.0', pending.signal)
  await slowStarted.promise
  pending.abort()
  await assert.rejects(slow, { name: 'AbortError' })
  await slowClosed.promise

  const rateLimited = await read('catalog-only', '5.0.0')
  assert.equal(rateLimited.status, 'rate-limited')
  const beforeRateLimit = requests.length
  assert.deepEqual(await read('@scope/child', '5.0.1'), rateLimited)
  assert.deepEqual(await read('@scope/child', '2.0.0'), scoped)
  assert.equal(requests.length, beforeRateLimit)
})
