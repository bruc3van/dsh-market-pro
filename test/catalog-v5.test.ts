import assert from 'node:assert/strict'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { createCatalogSource, DEFAULT_CATALOG_BASE, isOfficialCatalogBase } from '../src/catalog.ts'
import {
  assembleV5AsV4Envelope,
  decodeV5Entry,
  isV5Manifest,
  pinFeedPackageUrl,
  resolveV5PackageRoot,
  v4FallbackUrlOf,
  type RawV5Manifest,
} from '../src/catalogV5.ts'
import { selectionMetaUrlOf } from '../src/selectionMeta.ts'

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

function sampleV5Fixtures() {
  const manifest: RawV5Manifest = {
    schema_version: 5,
    feed_version: '0.20261225.1',
    published_at: '2026-12-25T10:00:00.000Z',
    source_fetched_at: '2026-12-25T09:00:00.000Z',
    source_repo_count: 10,
    repository_count: 2,
    subscription_sha256: 'a'.repeat(64),
    subscription_updated_at: '2026-12-25T09:30:00.000Z',
    subscription_path: 'data/dsh-market-index.json',
    category_table: [
      ['developer-tools', '开发工具', 'Developer Tools'],
      ['utilities', '实用工具', 'Utilities'],
    ],
    language_table: ['TypeScript', 'Python'],
    license_table: ['MIT', 'Apache-2.0'],
    chunks: [
      { id: 'developer-tools-0', category: 0, path: 'data/catalog-v5/chunks/developer-tools-0.json', count: 1 },
      { id: 'utilities-0', category: 1, path: 'data/catalog-v5/chunks/utilities-0.json', count: 1 },
    ],
  }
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
  const sidecar = {
    feed_version: '0.20261225.1',
    published_at: '2026-12-25T10:00:00.000Z',
    source_fetched_at: '2026-12-25T09:00:00.000Z',
    meta: {
      'acme/beta-manual': {
        s: '用于验证的 Beta 手动安装插件中文摘要说明',
        k: ['beta', '测试插件'],
      },
    },
  }
  return { manifest, chunkDev, chunkUtil, subscription, sidecar }
}

test('v5 URL helpers pin @latest to manifest feed_version and preserve legacy official checks', () => {
  assert.equal(isOfficialCatalogBase(DEFAULT_CATALOG_BASE), true)
  assert.equal(
    isOfficialCatalogBase('https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json'),
    true,
  )
  assert.equal(
    pinFeedPackageUrl(DEFAULT_CATALOG_BASE, '0.20261225.1'),
    'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@0.20261225.1/data/catalog-v5/manifest.json',
  )
  assert.equal(
    resolveV5PackageRoot(DEFAULT_CATALOG_BASE, '0.20261225.1'),
    'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@0.20261225.1/',
  )
  assert.equal(
    v4FallbackUrlOf(DEFAULT_CATALOG_BASE),
    'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@latest/data/market-catalog-v4.json',
  )
  assert.equal(
    selectionMetaUrlOf(DEFAULT_CATALOG_BASE, '0.20261225.1'),
    'https://cdn.jsdelivr.net/npm/awesome-dsh-plugin-feed@0.20261225.1/data/plugin-selection-meta.json',
  )
})

test('decodeV5Entry and assembleV5AsV4Envelope decode compact packages and reject count mismatches', () => {
  const { manifest, chunkDev, chunkUtil, subscription } = sampleV5Fixtures()
  assert.equal(isV5Manifest(manifest), true)
  const decodedDev = decodeV5Entry(chunkDev.entries[0]!, manifest)
  assert.equal(decodedDev.l, 'TypeScript')
  assert.equal(decodedDev.lic, 'MIT')
  assert.deepEqual(decodedDev.pkg, {
    mode: 'command',
    targets: [{ profile: 'web', install: 'https://github.com/acme/alpha-plugin' }],
  })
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

test('createCatalogSource loads sharded schema-5 catalog with version pinning and sidecar hydration over live HTTP', async () => {
  const { manifest, chunkDev, chunkUtil, subscription, sidecar } = sampleV5Fixtures()
  const requestedUrls: string[] = []
  const routes = new Map<string, unknown>([
    ['/npm/awesome-dsh-plugin-feed@latest/data/catalog-v5/manifest.json', manifest],
    ['/npm/awesome-dsh-plugin-feed@0.20261225.1/data/catalog-v5/chunks/developer-tools-0.json', chunkDev],
    ['/npm/awesome-dsh-plugin-feed@0.20261225.1/data/catalog-v5/chunks/utilities-0.json', chunkUtil],
    ['/npm/awesome-dsh-plugin-feed@0.20261225.1/data/dsh-market-index.json', subscription],
    ['/npm/awesome-dsh-plugin-feed@0.20261225.1/data/plugin-selection-meta.json', sidecar],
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
      res.end(JSON.stringify(body))
    },
    async (origin) => {
      const source = createCatalogSource({
        base: `${origin}/npm/awesome-dsh-plugin-feed@latest/data/catalog-v5/manifest.json`,
        marketSize: 1000,
      })
      const result = await source.read(true)
      assert.equal(result.error, '')
      assert.ok(result.catalog !== null)
      assert.equal(result.catalog.feedVersion, '0.20261225.1')
      assert.equal(result.catalog.items.length, 2)
      const alpha = result.catalog.items.find(item => item.fullName === 'Acme/Alpha-Plugin')
      assert.ok(alpha !== undefined)
      assert.equal(alpha.language, 'TypeScript')
      assert.equal(alpha.license, 'MIT')
      assert.equal(alpha.installInfo?.mode, 'command')
      assert.equal(alpha.installInfo?.targets[0]?.install, 'https://github.com/acme/alpha-plugin')
      assert.equal(alpha.npmWeeklyDownloads, 120)
      assert.equal(alpha.npmWeeklyDownloadsMirror, 30)

      const beta = result.catalog.items.find(item => item.fullName === 'acme/beta-manual')
      assert.ok(beta !== undefined)
      assert.equal(beta.archived, true)
      assert.equal(beta.installInfo?.mode, 'manual')
      assert.ok(beta.keywords?.includes('测试插件'))

      assert.ok(requestedUrls.includes('/npm/awesome-dsh-plugin-feed@0.20261225.1/data/dsh-market-index.json'))
      assert.ok(requestedUrls.includes('/npm/awesome-dsh-plugin-feed@0.20261225.1/data/plugin-selection-meta.json'))
    },
  )
})

test('createCatalogSource falls back to sibling market-catalog-v4.json when v5 manifest returns 404', async () => {
  const { manifest, chunkDev, chunkUtil, subscription } = sampleV5Fixtures()
  const v4Fallback = assembleV5AsV4Envelope(
    manifest,
    new Map([
      [manifest.chunks[0]!.path, chunkDev],
      [manifest.chunks[1]!.path, chunkUtil],
    ]),
    subscription,
  )
  await withHttpServer(
    (req, res) => {
      if (req.url === '/data/market-catalog-v4.json') {
        res.writeHead(200, { 'content-type': 'application/json', etag: '"v4-fallback"' })
        res.end(JSON.stringify(v4Fallback))
        return
      }
      res.writeHead(404)
      res.end('not found')
    },
    async (origin) => {
      const source = createCatalogSource({
        base: `${origin}/data/catalog-v5/manifest.json`,
        marketSize: 1000,
      })
      const result = await source.read(true)
      assert.equal(result.error, '')
      assert.equal(result.catalog?.items.length, 2)
    },
  )
})

test('createCatalogSource extracts schema-5 sharded catalog and sidecar from npmmirror tarball', async () => {
  const { manifest, chunkDev, chunkUtil, subscription, sidecar } = sampleV5Fixtures()
  const tgz = gzipSync(buildTar([
    { name: 'package/data/catalog-v5/chunks/developer-tools-0.json', content: Buffer.from(JSON.stringify(chunkDev)) },
    { name: 'package/data/catalog-v5/chunks/utilities-0.json', content: Buffer.from(JSON.stringify(chunkUtil)) },
    { name: 'package/data/catalog-v5/manifest.json', content: Buffer.from(JSON.stringify(manifest)) },
    { name: 'package/data/dsh-market-index.json', content: Buffer.from(JSON.stringify(subscription)) },
    { name: 'package/data/plugin-selection-meta.json', content: Buffer.from(JSON.stringify(sidecar)) },
  ]))
  await withHttpServer(
    (req, res) => {
      if (req.url === '/awesome-dsh-plugin-feed/latest') {
        const host = req.headers.host ?? '127.0.0.1'
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({
          version: '0.20261225.1',
          dist: { tarball: `http://${host}/feed.tgz`, integrity: 'sha512-test' },
        }))
        return
      }
      if (req.url === '/feed.tgz') {
        res.writeHead(200, { 'content-type': 'application/gzip' })
        res.end(tgz)
        return
      }
      res.writeHead(404)
      res.end('not found')
    },
    async (origin) => {
      const source = createCatalogSource({
        base: `${origin}/awesome-dsh-plugin-feed/latest`,
        marketSize: 1000,
      })
      const result = await source.read(true)
      assert.equal(result.error, '')
      assert.equal(result.catalog?.items.length, 2)
      const beta = result.catalog?.items.find(item => item.fullName === 'acme/beta-manual')
      assert.ok(beta?.keywords?.includes('测试插件'))
    },
  )
})
