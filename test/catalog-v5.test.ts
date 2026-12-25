import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import {
  CN_MIRROR_CATALOG_BASE,
  createCatalogSource,
  DEFAULT_CATALOG_BASE,
  isOfficialCatalogBase,
  MIRROR_CATALOG_BASE,
  normalizeBuiltInCatalogBase,
} from '../src/catalog.ts'
import {
  assembleV5AsV4Envelope,
  decodeV5Entry,
  decodeV5Packages,
  isSafeRelativeFeedPath,
  isV5Manifest,
  isValidFeedVersion,
  pinFeedPackageUrl,
  resolveV5PackageRoot,
  v4FallbackUrlOf,
  validateV5ChunkDescriptors,
  type RawV5Manifest,
} from '../src/catalogV5.ts'
import { selectionMetaUrlOf } from '../src/selectionMeta.ts'

function sha256Of(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

function buildTar(files: Array<{ name: string; content: Buffer }>): Buffer {
  const blocks: Buffer[] = []
  for (const file of files) {
    const header = Buffer.alloc(512)
    header.write(file.name, 0, 100, 'utf8')
    header.write('0000644\0', 100, 8, 'ascii')
    header.write('0000000\0', 108, 8, 'ascii')
    header.write('0000000\0', 116, 8, 'ascii')
    header.write(`${file.content.length.toString(8).padStart(11, '0')}\0`, 124, 12, 'ascii')
    header.write('00000000000\0', 136, 12, 'ascii')
    header.write('        ', 148, 8, 'ascii')
    header[156] = 0x30
    header.write('ustar\0', 257, 6, 'ascii')
    header.write('00', 263, 2, 'ascii')
    let sum = 0
    for (let i = 0; i < 512; i += 1) sum += header[i]!
    header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii')
    blocks.push(header, file.content)
    const pad = (512 - (file.content.length % 512)) % 512
    if (pad > 0) blocks.push(Buffer.alloc(pad))
  }
  blocks.push(Buffer.alloc(1024))
  return Buffer.concat(blocks)
}

async function withHttpServer(
  handler: (req: IncomingMessage, res: ServerResponse) => void,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const server = createServer(handler)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('expected TCP server address')
  try {
    await run(`http://127.0.0.1:${String(address.port)}`)
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
  }
}

function sampleV5Fixtures(overrides: { feedVersion?: string; publishedAt?: string; sidecarKeyword?: string } = {}) {
  const feedVersion = overrides.feedVersion ?? '0.20261225.1'
  const publishedAt = overrides.publishedAt ?? '2026-12-25T10:00:00.000Z'
  const chunkDev = {
    schema_version: 5,
    id: 'developer-tools-0',
    category: 0,
    entries: [
      {
        n: 'Acme/Alpha-Plugin',
        d: 'alpha',
        s: 42,
        c: 0,
        p: '2026-12-24',
        a: '2026-12-20',
        l: 0,
        lic: 0,
        is: 'command',
        pkg: 1,
        dw: 120,
        dm: 30,
      },
    ],
  }
  const chunkUtil = {
    schema_version: 5,
    id: 'utilities-0',
    category: 1,
    entries: [
      {
        n: 'acme/beta-manual',
        d: 'Beta manual plugin for verification',
        s: 9,
        c: 1,
        p: '2026-12-23',
        l: 1,
        lic: 1,
        is: 'manual',
        pkg: { mi: 'Copy config.toml manually', r: ['Node 22+'], nt: 'Restart host' },
        ar: 1,
      },
    ],
  }
  const subscription = {
    format: 1,
    metadata: {
      categories: { 'developer-tools': { title: { zh: '开发工具', en: 'Developer Tools' } } },
    },
    plugins: [
      {
        name: 'acme-alpha',
        title: { zh: 'Alpha 插件', en: 'Alpha Plugin' },
        description: { zh: '订阅官方说明', en: 'Official subscription description' },
        repository: { url: 'https://github.com/Acme/Alpha-Plugin' },
        metadata: { category: 'developer-tools', keywords: ['alpha-sub'], sortKeys: { stars: 42, repositoryUpdated: 1798070400 } },
        versions: [
          {
            version: '1.0.0',
            publishTimestamp: 1798070400,
            source: { type: 'npm', package: 'acme-alpha' },
            engines: { dsh: '>=0.2.2-rc.1 <0.4.0' },
          },
        ],
      },
    ],
  }
  const chunkDevText = JSON.stringify(chunkDev)
  const chunkUtilText = JSON.stringify(chunkUtil)
  const subscriptionText = JSON.stringify(subscription)
  const manifest: RawV5Manifest = {
    schema_version: 5,
    feed_version: feedVersion,
    published_at: publishedAt,
    source_fetched_at: '2026-12-25T09:00:00.000Z',
    source_repo_count: 10,
    repository_count: 2,
    subscription_sha256: sha256Of(subscriptionText),
    subscription_updated_at: '2026-12-25T09:30:00.000Z',
    subscription_path: 'data/dsh-market-index.json',
    category_table: [
      ['developer-tools', '开发工具', 'Developer Tools'],
      ['utilities', '实用工具', 'Utilities'],
    ],
    language_table: ['TypeScript', 'Python'],
    license_table: ['MIT', 'Apache-2.0'],
    chunks: [
      { id: 'developer-tools-0', category: 0, path: 'data/catalog-v5/chunks/developer-tools-0.json', count: 1, sha256: sha256Of(chunkDevText) },
      { id: 'utilities-0', category: 1, path: 'data/catalog-v5/chunks/utilities-0.json', count: 1, sha256: sha256Of(chunkUtilText) },
    ],
  }
  const sidecar = {
    feed_version: feedVersion,
    published_at: publishedAt,
    source_fetched_at: '2026-12-25T09:00:00.000Z',
    meta: {
      'acme/beta-manual': {
        s: '用于验证的 Beta 手动安装插件中文摘要说明',
        k: ['beta', overrides.sidecarKeyword ?? '测试插件'],
      },
    },
  }
  return { manifest, chunkDev, chunkUtil, subscription, sidecar, chunkDevText, chunkUtilText, subscriptionText }
}

test('v5 URL helpers, path validation, version pinning, and built-in base normalization enforce boundaries', () => {
  assert.equal(isOfficialCatalogBase(DEFAULT_CATALOG_BASE), true)
  assert.equal(
    isOfficialCatalogBase('https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json'),
    true,
  )
  assert.equal(
    normalizeBuiltInCatalogBase('https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json'),
    DEFAULT_CATALOG_BASE,
  )
  assert.equal(
    normalizeBuiltInCatalogBase('https://unpkg.com/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json'),
    MIRROR_CATALOG_BASE,
  )
  assert.equal(
    normalizeBuiltInCatalogBase('https://registry.npmmirror.com/awesome-dsh-plugin-feed/latest/files/data/market-catalog-v4.json'),
    CN_MIRROR_CATALOG_BASE,
  )

  for (const badPath of ['../a.json', '/a.json', 'a//b.json', 'http://x/a', '%2e%2e/a', 'a?x=1', 'a#x', 'a/./b']) {
    assert.equal(isSafeRelativeFeedPath(badPath), false, `expected unsafe path rejected: ${badPath}`)
  }
  assert.equal(isSafeRelativeFeedPath('data/catalog-v5/chunks/utilities-0.json'), true)

  assert.equal(isValidFeedVersion('0.20261225.1'), true)
  assert.equal(isValidFeedVersion('1.2.3-rc.1'), true)
  assert.equal(isValidFeedVersion('../evil'), false)
  assert.equal(isValidFeedVersion('1.2.3..4'), false)

  assert.equal(
    pinFeedPackageUrl(DEFAULT_CATALOG_BASE, '1.0.0'),
    'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@1.0.0/data/catalog-v5/manifest.json',
  )
  assert.equal(pinFeedPackageUrl(DEFAULT_CATALOG_BASE, '../evil'), DEFAULT_CATALOG_BASE)
  assert.equal(
    resolveV5PackageRoot('https://private.example.test/feed/data/catalog-v5/manifest.json?token=abc#frag', '0.20261225.1'),
    'https://private.example.test/feed/?token=abc',
  )
  assert.throws(() => resolveV5PackageRoot('https://example.test/other.json', '0.20261225.1'))
  assert.equal(
    v4FallbackUrlOf(DEFAULT_CATALOG_BASE),
    'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json',
  )
  assert.equal(
    selectionMetaUrlOf(DEFAULT_CATALOG_BASE, '0.20261225.1'),
    'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@0.20261225.1/data/plugin-selection-meta.json',
  )
})

test('decodeV5Entry, decodeV5Packages, and validateV5ChunkDescriptors cover all package shapes and reject duplicates', () => {
  const { manifest, chunkDev, chunkUtil, subscription } = sampleV5Fixtures()
  assert.equal(isV5Manifest(manifest), true)
  const decodedDev = decodeV5Entry(chunkDev.entries[0]!, manifest)
  assert.equal(decodedDev.l, 'TypeScript')
  assert.equal(decodedDev.lic, 'MIT')
  assert.deepEqual(decodedDev.pkg, {
    mode: 'command',
    targets: [{ profile: 'web', install: 'https://github.com/acme/alpha-plugin' }],
  })

  // Omitted `is` still infers command/manual mode from `pkg`.
  const omittedIs = decodeV5Entry({ n: 'Acme/Omit', d: 'desc', s: 1, c: 0, pkg: 'acme-omit' }, manifest)
  assert.deepEqual(omittedIs.pkg, { mode: 'command', targets: [{ profile: 'web', install: 'acme-omit' }] })
  const omittedManual = decodeV5Entry({ n: 'Acme/Man', d: 'desc', s: 1, c: 0, pkg: { mi: 'Run setup', tk: ['setup'] } }, manifest)
  assert.deepEqual(omittedManual.pkg, { mode: 'manual', manual_instructions: 'Run setup', tasks: ['setup'] })
  const multiTarget = decodeV5Packages(
    { t: [{ i: 1, p: 'desktop', n: 'Desktop only', e: '>=0.3.0-rc.4' }, 'pkg-extra'], r: ['Node 22+'] },
    '',
    'Acme/Multi',
  )
  assert.deepEqual(multiTarget, {
    mode: 'command',
    targets: [
      { profile: 'desktop', install: 'https://github.com/acme/multi', note: 'Desktop only', dshEngine: '>=0.3.0-rc.4' },
      { profile: 'web', install: 'pkg-extra' },
    ],
    requirements: ['Node 22+'],
  })

  // Duplicate chunk paths or subscription collision are rejected.
  assert.throws(
    () => validateV5ChunkDescriptors({
      ...manifest,
      chunks: [manifest.chunks[0]!, { ...manifest.chunks[0]!, id: 'dup-id' }],
    }),
    /duplicate or conflicting path/,
  )
  assert.throws(
    () => validateV5ChunkDescriptors({
      ...manifest,
      chunks: [{ id: 'sub', category: 0, path: manifest.subscription_path, count: 1 }],
    }),
    /duplicate or conflicting path/,
  )

  const envelope = assembleV5AsV4Envelope(
    manifest,
    new Map([
      [manifest.chunks[0]!.path, chunkDev],
      [manifest.chunks[1]!.path, chunkUtil],
    ]),
    subscription,
  )
  assert.equal(envelope.schema_version, 4)
  assert.equal((envelope.entries as unknown[]).length, 2)

  assert.throws(
    () => assembleV5AsV4Envelope(
      manifest,
      new Map([[manifest.chunks[0]!.path, { ...chunkDev, entries: [] }], [manifest.chunks[1]!.path, chunkUtil]]),
      subscription,
    ),
    /count mismatch/,
  )
})

test('createCatalogSource loads sharded schema-5 catalog with version pinning, digest check, and query passthrough', async () => {
  const { manifest, chunkDevText, chunkUtilText, subscriptionText, sidecar } = sampleV5Fixtures()
  const requestedUrls: string[] = []
  const routes = new Map<string, string>([
    ['/npm/awesome-dsh-plugin-feed@latest/data/catalog-v5/manifest.json?token=ok', JSON.stringify(manifest)],
    ['/npm/awesome-dsh-plugin-feed@0.20261225.1/data/catalog-v5/chunks/developer-tools-0.json?token=ok', chunkDevText],
    ['/npm/awesome-dsh-plugin-feed@0.20261225.1/data/catalog-v5/chunks/utilities-0.json?token=ok', chunkUtilText],
    ['/npm/awesome-dsh-plugin-feed@0.20261225.1/data/dsh-market-index.json?token=ok', subscriptionText],
    ['/npm/awesome-dsh-plugin-feed@0.20261225.1/data/plugin-selection-meta.json?token=ok', JSON.stringify(sidecar)],
  ])
  await withHttpServer(
    (req, res) => {
      const path = req.url ?? '/'
      requestedUrls.push(path)
      const body = routes.get(path)
      if (body === undefined) {
        res.writeHead(404)
        res.end('not found')
        return
      }
      res.writeHead(200, { 'content-type': 'application/json', etag: '"v5-etag"' })
      res.end(body)
    },
    async (origin) => {
      const source = createCatalogSource({
        base: `${origin}/npm/awesome-dsh-plugin-feed@latest/data/catalog-v5/manifest.json?token=ok`,
        marketSize: 1000,
      })
      const result = await source.read(true)
      assert.equal(result.error, '')
      assert.ok(result.catalog !== null)
      assert.equal(result.catalog.feedVersion, '0.20261225.1')
      assert.equal(result.catalog.items.length, 2)
      const beta = result.catalog.items.find(item => item.fullName === 'acme/beta-manual')
      assert.ok(beta?.keywords?.includes('测试插件'))
      assert.ok(requestedUrls.includes('/npm/awesome-dsh-plugin-feed@0.20261225.1/data/dsh-market-index.json?token=ok'))
    },
  )
})

test('createCatalogSource rejects tampered schema-5 chunk digest', async () => {
  const { manifest, chunkDev, chunkUtilText, subscriptionText } = sampleV5Fixtures()
  const tamperedDev = JSON.stringify({ ...chunkDev, entries: [{ ...chunkDev.entries[0]!, d: 'tampered' }] })
  const routes = new Map<string, string>([
    ['/data/catalog-v5/manifest.json', JSON.stringify(manifest)],
    ['/data/catalog-v5/chunks/developer-tools-0.json', tamperedDev],
    ['/data/catalog-v5/chunks/utilities-0.json', chunkUtilText],
    ['/data/dsh-market-index.json', subscriptionText],
  ])
  await withHttpServer(
    (req, res) => {
      const body = routes.get(req.url ?? '')
      if (body === undefined) { res.writeHead(404); res.end(); return }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(body)
    },
    async (origin) => {
      const source = createCatalogSource({ base: `${origin}/data/catalog-v5/manifest.json`, marketSize: 1000 })
      const result = await source.read(true)
      assert.match(result.error, /digest mismatch/)
      assert.equal(result.catalog, null)
    },
  )
})

test('pinned sidecar accepts same-origin rollback to an older feed version without keeping stale newer sidecar', async () => {
  const v2 = sampleV5Fixtures({
    feedVersion: '0.20261225.2',
    publishedAt: '2026-12-25T12:00:00.000Z',
    sidecarKeyword: '新版关键词',
  })
  const v1 = sampleV5Fixtures({
    feedVersion: '0.20261225.1',
    publishedAt: '2026-12-25T10:00:00.000Z',
    sidecarKeyword: '回滚关键词',
  })
  let active = v2
  await withHttpServer(
    (req, res) => {
      const url = req.url ?? ''
      if (url === '/npm/awesome-dsh-plugin-feed@latest/data/catalog-v5/manifest.json') {
        res.writeHead(200, { 'content-type': 'application/json', etag: `"${active.manifest.feed_version}"` })
        res.end(JSON.stringify(active.manifest))
        return
      }
      for (const snap of [v2, v1]) {
        const prefix = `/npm/awesome-dsh-plugin-feed@${snap.manifest.feed_version}`
        if (url === `${prefix}/data/catalog-v5/chunks/developer-tools-0.json`) { res.writeHead(200); res.end(snap.chunkDevText); return }
        if (url === `${prefix}/data/catalog-v5/chunks/utilities-0.json`) { res.writeHead(200); res.end(snap.chunkUtilText); return }
        if (url === `${prefix}/data/dsh-market-index.json`) { res.writeHead(200); res.end(snap.subscriptionText); return }
        if (url === `${prefix}/data/plugin-selection-meta.json`) { res.writeHead(200); res.end(JSON.stringify(snap.sidecar)); return }
      }
      res.writeHead(404)
      res.end()
    },
    async (origin) => {
      const source = createCatalogSource({
        base: `${origin}/npm/awesome-dsh-plugin-feed@latest/data/catalog-v5/manifest.json`,
        marketSize: 1000,
      })
      const r2 = await source.read(true)
      assert.equal(r2.catalog?.feedVersion, '0.20261225.2')
      assert.ok(r2.catalog?.items.find(i => i.fullName === 'acme/beta-manual')?.keywords?.includes('新版关键词'))

      active = v1
      const r1 = await source.read(true)
      assert.equal(r1.error, '')
      assert.equal(r1.catalog?.feedVersion, '0.20261225.1')
      const beta1 = r1.catalog?.items.find(i => i.fullName === 'acme/beta-manual')
      assert.ok(beta1?.keywords?.includes('回滚关键词'))
      assert.ok(!beta1?.keywords?.includes('新版关键词'))
    },
  )
})

test('createCatalogSource falls back to sibling market-catalog-v4.json on 404 without persisting v4 ETag', async () => {
  const { manifest, chunkDev, chunkUtil, subscription, chunkDevText, chunkUtilText, subscriptionText } = sampleV5Fixtures()
  const v4Fallback = assembleV5AsV4Envelope(
    manifest,
    new Map([
      [manifest.chunks[0]!.path, chunkDev],
      [manifest.chunks[1]!.path, chunkUtil],
    ]),
    subscription,
  )
  let serveV5 = false
  const etagsSeenOnV5: string[] = []
  await withHttpServer(
    (req, res) => {
      if (req.url === '/data/catalog-v5/manifest.json') {
        etagsSeenOnV5.push(String(req.headers['if-none-match'] ?? ''))
        if (!serveV5) { res.writeHead(404); res.end(); return }
        res.writeHead(200, { 'content-type': 'application/json', etag: '"v5-now"' })
        res.end(JSON.stringify(manifest))
        return
      }
      if (req.url === '/data/catalog-v5/chunks/developer-tools-0.json') { res.writeHead(200); res.end(chunkDevText); return }
      if (req.url === '/data/catalog-v5/chunks/utilities-0.json') { res.writeHead(200); res.end(chunkUtilText); return }
      if (req.url === '/data/dsh-market-index.json') { res.writeHead(200); res.end(subscriptionText); return }
      if (req.url === '/data/market-catalog-v4.json') {
        res.writeHead(200, { 'content-type': 'application/json', etag: '"v4-fallback"' })
        res.end(JSON.stringify(v4Fallback))
        return
      }
      res.writeHead(404)
      res.end()
    },
    async (origin) => {
      const writes: Array<{ marketEtag: string }> = []
      const source = createCatalogSource({
        base: `${origin}/data/catalog-v5/manifest.json`,
        marketSize: 1000,
        cache: {
          read: () => ({ catalog: null, marketEtag: '', activeBase: '' }),
          write: (next) => { writes.push({ marketEtag: next.marketEtag }) },
        },
      })
      const first = await source.read(true)
      assert.equal(first.error, '')
      assert.equal(writes[0]?.marketEtag, '')

      serveV5 = true
      const second = await source.read(true)
      assert.equal(second.error, '')
      assert.equal(etagsSeenOnV5[1], '')
      assert.equal(writes[1]?.marketEtag, '"v5-now"')
    },
  )
})

test('createCatalogSource extracts schema-5 from tarball and falls back to complete v4 inside damaged dual-track tarball', async () => {
  const { manifest, chunkDev, chunkUtil, subscription, sidecar, chunkDevText, chunkUtilText, subscriptionText } = sampleV5Fixtures()
  const v4Body = JSON.stringify(
    assembleV5AsV4Envelope(
      manifest,
      new Map([[manifest.chunks[0]!.path, chunkDev], [manifest.chunks[1]!.path, chunkUtil]]),
      subscription,
    ),
  )

  // Case 1: manifest appears before chunks & custom subscription path works via onPrimaryCaptured.
  const tgzGood = gzipSync(buildTar([
    { name: 'package/data/catalog-v5/manifest.json', content: Buffer.from(JSON.stringify(manifest)) },
    { name: 'package/data/catalog-v5/chunks/developer-tools-0.json', content: Buffer.from(chunkDevText) },
    { name: 'package/data/catalog-v5/chunks/utilities-0.json', content: Buffer.from(chunkUtilText) },
    { name: 'package/data/dsh-market-index.json', content: Buffer.from(subscriptionText) },
    { name: 'package/data/plugin-selection-meta.json', content: Buffer.from(JSON.stringify(sidecar)) },
  ]))

  // Case 2: v4 precedes manifest, and v5 is missing one chunk -> must degrade to v4 safely.
  const tgzDamagedV5 = gzipSync(buildTar([
    { name: 'package/data/market-catalog-v4.json', content: Buffer.from(v4Body) },
    { name: 'package/data/catalog-v5/manifest.json', content: Buffer.from(JSON.stringify(manifest)) },
    { name: 'package/data/dsh-market-index.json', content: Buffer.from(subscriptionText) },
  ]))

  let currentTgz = tgzGood
  let currentVer = '0.20261225.1'
  await withHttpServer(
    (req, res) => {
      if (req.url === '/awesome-dsh-plugin-feed/latest') {
        const host = req.headers.host ?? '127.0.0.1'
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({
          version: currentVer,
          dist: { tarball: `http://${host}/feed.tgz`, integrity: `sha512-${currentVer}` },
        }))
        return
      }
      if (req.url === '/feed.tgz') {
        res.writeHead(200, { 'content-type': 'application/gzip' })
        res.end(currentTgz)
        return
      }
      res.writeHead(404)
      res.end()
    },
    async (origin) => {
      const source = createCatalogSource({ base: `${origin}/awesome-dsh-plugin-feed/latest`, marketSize: 1000 })
      const ok = await source.read(true)
      assert.equal(ok.error, '')
      assert.equal(ok.catalog?.items.length, 2)
      assert.ok(ok.catalog?.items.find(item => item.fullName === 'acme/beta-manual')?.keywords?.includes('测试插件'))

      currentVer = '0.20261225.2'
      currentTgz = tgzDamagedV5
      const degraded = await source.read(true)
      assert.equal(degraded.error, '')
      assert.equal(degraded.catalog?.items.length, 2)
    },
  )
})
