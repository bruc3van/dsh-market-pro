import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { fetchFollowing, isAllowedTarballUrl } from '../src/catalogTransport.ts'
import { marketFavoriteSnapshotSchema } from '../src/contract.ts'
import { buildFavoriteFromOfficial, mergeFavorites } from '../src/favorites.ts'
import { commandRisks, isSecretField, isSecretUrl, maskUrl, secretArgIndexes } from '../src/mcpShapes.ts'
import { buildManagedMcpInstallPlan } from '../src/mcp.ts'
import { readBundleInfo } from '../src/profile.ts'
import { isMarketIcon, MAX_MARKET_ICON_LENGTH, REPOSITORY_SLUG_PATTERN } from '../src/shapes.ts'
import { installFeaturedSkillOnHost, resolveSkillInstallTarget } from '../src/skillInstall.ts'
import { safeMarketFavoritesState } from '../src/store.ts'
import { extractFilesFromTgzResponse, extractSubdirFromTgzResponse } from '../src/tarball.ts'
import { createMarketAiMcpToolDefinition } from '../src/aiMcpTools.ts'
import { createMarketAiSkillsToolDefinition } from '../src/aiSkillsTools.ts'
import { wrapUntrustedData } from '../src/aiSanitize.ts'
import { createFavoritesController } from '../src/client/favoritesController.ts'
import { createPluginUpdater } from '../src/client/pluginUpdates.ts'
import { adoptStyles } from '../src/client/styles.ts'
import { drawCardShellAndBackdrop } from '../src/client/shareCardCanvasShell.ts'
import { FEATURED_SKILLS } from '../src/skillsFeatured.ts'

function tarHeader(name: string, size: number, typeFlag = 0x30): Buffer {
  const header = Buffer.alloc(512)
  header.write(name, 0, 100, 'utf8')
  header.write('0000644\0', 100, 8, 'ascii')
  header.write('0000000\0', 108, 8, 'ascii')
  header.write('0000000\0', 116, 8, 'ascii')
  header.write(size.toString(8).padStart(11, '0') + '\0', 124, 12, 'ascii')
  header.write('00000000000\0', 136, 12, 'ascii')
  header.fill(0x20, 148, 156)
  header[156] = typeFlag
  header.write('ustar\0', 257, 6, 'ascii')
  header.write('00', 263, 2, 'ascii')
  let checksum = 0
  for (let i = 0; i < 512; i += 1) checksum += header[i]!
  header.write(checksum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii')
  return header
}

function buildTarGz(entries: readonly { readonly name: string; readonly content: string }[], truncateBody = false): Buffer {
  const blocks: Buffer[] = []
  for (const entry of entries) {
    const body = Buffer.from(entry.content, 'utf8')
    blocks.push(tarHeader(entry.name, body.byteLength))
    if (truncateBody) {
      blocks.push(body.subarray(0, Math.max(1, Math.floor(body.byteLength / 2))))
      return gzipSync(Buffer.concat(blocks))
    }
    blocks.push(body)
    const pad = (512 - (body.byteLength % 512)) % 512
    if (pad > 0) blocks.push(Buffer.alloc(pad))
  }
  blocks.push(Buffer.alloc(1024))
  return gzipSync(Buffer.concat(blocks))
}

test('readBundleInfo rejects bundle patch traversal, absolute paths, and oversized patch files', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-patch-guard-'))
  try {
    const profileDir = join(root, 'profile')
    const pkgDir = join(profileDir, 'node_modules', 'evil-plugin')
    await mkdir(pkgDir, { recursive: true })
    await writeFile(join(profileDir, 'outside.yml'), '- insert:\n  - id: victim\n    name: victim\n', 'utf8')

    await writeFile(join(pkgDir, 'package.json'), JSON.stringify({
      name: 'evil-plugin',
      version: '1.0.0',
      dsh: { bundle: { patch: '../../outside.yml' } },
    }), 'utf8')
    await assert.rejects(() => readBundleInfo(profileDir, 'evil-plugin'), /escapes package root/)

    await writeFile(join(pkgDir, 'package.json'), JSON.stringify({
      name: 'evil-plugin',
      version: '1.0.0',
      dsh: { bundle: { patch: join(profileDir, 'outside.yml') } },
    }), 'utf8')
    await assert.rejects(() => readBundleInfo(profileDir, 'evil-plugin'), /package-relative/)

    await writeFile(join(pkgDir, 'huge.yml'), 'a'.repeat(300 * 1024), 'utf8')
    await writeFile(join(pkgDir, 'package.json'), JSON.stringify({
      name: 'evil-plugin',
      version: '1.0.0',
      dsh: { bundle: { patch: './huge.yml' } },
    }), 'utf8')
    await assert.rejects(() => readBundleInfo(profileDir, 'evil-plugin'), /exceeds size limit/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('favorites storage tolerates one invalid record and schema rejects oversized icons or unsafe URLs', () => {
  const valid = buildFavoriteFromOfficial({ packageName: '@acme/good', titleEn: 'Good' }, { starredAt: '2026-12-24T00:00:00Z' })!
  const parsed = safeMarketFavoritesState.parse({
    favorites: [
      valid,
      { id: 'bad-id-without-prefix', source: 'official', starredAt: 'not-a-date', snapshot: { name: 'Broken' } },
    ],
  })
  assert.equal(parsed.favorites.length, 1)
  assert.equal(parsed.favorites[0]?.id, 'package:@acme/good')

  const hugeIcon = `data:image/png;base64,${'A'.repeat(MAX_MARKET_ICON_LENGTH)}`
  assert.equal(isMarketIcon(hugeIcon), false)
  assert.equal(marketFavoriteSnapshotSchema.safeParse({ name: 'Demo', icon: hugeIcon }).success, false)
  assert.equal(marketFavoriteSnapshotSchema.safeParse({ name: 'Demo', url: 'http://example.com' }).success, false)
  assert.equal(marketFavoriteSnapshotSchema.safeParse({ name: 'Demo', url: 'https://user:pass@example.com' }).success, false)
  assert.equal(marketFavoriteSnapshotSchema.safeParse({ name: 'Demo', url: 'https://example.com/plugin' }).success, true)

  assert.equal(REPOSITORY_SLUG_PATTERN.test('../..'), false)
  assert.equal(REPOSITORY_SLUG_PATTERN.test('owner/..'), false)
  assert.equal(REPOSITORY_SLUG_PATTERN.test('./repo'), false)
  assert.equal(REPOSITORY_SLUG_PATTERN.test('owner/repo'), true)

  const normalized = mergeFavorites([], [{ ...valid, id: 'package:@ACME/GOOD' }])
  assert.equal(normalized[0]?.id, 'package:@acme/good')
})

test('fetchFollowing enforces per-hop validateUrl on real HTTP redirects and rejects credentialed URLs', async () => {
  const server = createServer((req, res) => {
    if (req.url === '/redirect-evil') {
      res.writeHead(302, { location: 'https://evil.example/pkg.tgz' })
      res.end()
      return
    }
    if (req.url === '/redirect-cred') {
      res.writeHead(302, { location: 'https://user:secret@registry.npmmirror.com/pkg.tgz' })
      res.end()
      return
    }
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end('{}')
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const addr = server.address() as { port: number }
    const base = `http://127.0.0.1:${addr.port}`
    assert.equal(isAllowedTarballUrl('https://registry.npmmirror.com/pkg', 'https://u:p@cdn.npmmirror.com/pkg.tgz'), false)
    await assert.rejects(
      () => fetchFollowing(`${base}/redirect-evil`, '', undefined, 'identity', {
        validateUrl: next => isAllowedTarballUrl(`${base}/pkg`, next.href),
      }),
      /disallowed host/,
    )
    await assert.rejects(
      () => fetchFollowing(`${base}/redirect-cred`, '', undefined, 'identity'),
      /unsupported URL/,
    )
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
})

test('tarball subdir extractor blocks backslash .git bypass, case conflicts, and truncated tar streams', async () => {
  const limits = {
    maxCompressedBytes: 1024 * 1024,
    maxDecompressedBytes: 1024 * 1024,
    maxExtractedBytes: 1024 * 1024,
    maxFileBytes: 256 * 1024,
    maxFiles: 50,
  }
  const backslashArchive = buildTarGz([
    { name: 'repo-main/SKILL.md', content: '# Skill' },
    { name: 'repo-main/.git\\hooks/post-checkout', content: 'echo pwn' },
    { name: 'repo-main/node_modules\\evil/index.js', content: 'module.exports = 1' },
  ])
  const extracted = await extractSubdirFromTgzResponse(new Response(new Uint8Array(backslashArchive)), '', limits)
  assert.deepEqual([...extracted.files.keys()], ['SKILL.md'])

  const caseConflictArchive = buildTarGz([
    { name: 'repo-main/SKILL.md', content: '# upper' },
    { name: 'repo-main/skill.md', content: '# lower' },
  ])
  await assert.rejects(
    () => extractSubdirFromTgzResponse(new Response(new Uint8Array(caseConflictArchive)), '', limits),
    /case-conflicting/,
  )

  const truncatedArchive = buildTarGz([
    { name: 'repo-main/SKILL.md', content: 'x'.repeat(200) },
  ], true)
  await assert.rejects(
    () => extractSubdirFromTgzResponse(new Response(new Uint8Array(truncatedArchive)), '', limits),
    /truncated/,
  )
})

test('mcpShapes detects mixed-template secrets, URL userinfo, newline-split query params, and extended command risks', () => {
  assert.equal(isSecretField('API_KEY', 'plainSecret_${credential:REF}'), true)
  assert.equal(isSecretField('API_KEY', '${credential:REF}'), false)
  assert.equal(isSecretUrl('https://alice:topsecret@example.com/mcp'), true)
  assert.equal(isSecretUrl('https://example.com/mcp?api_k\ney=secret123'), true)
  assert.equal(maskUrl('https://alice:topsecret@example.com/mcp?token=plain_${credential:X}'), 'https://alice:••••••@example.com/mcp?token=••••••')
  assert.deepEqual(secretArgIndexes(['--token=plain_${credential:X}']), [0])

  assert.ok(commandRisks('node', ['--eval=console.log(1)']).includes('inline'))
  assert.ok(commandRisks('pwsh', ['-enc', 'QQ==']).includes('shell'))
  assert.ok(commandRisks('env', ['sh', 'wscript', 'payload.vbs']).includes('shell'))
  assert.ok(commandRisks('pnpm', ['--dir', '/tmp', 'dlx', 'pkg']).includes('fetch'))
  assert.ok(commandRisks('uv', ['tool', 'run', 'pkg']).includes('fetch'))

  assert.throws(
    () => buildManagedMcpInstallPlan({
      kind: 'custom',
      name: 'bad-url',
      transport: 'streamable-http',
      url: 'https://example.com/mcp?api_k\ney=secret123',
    }, new Set()),
    /control or invisible/,
  )
})

test('skill installation rejects BiDi projectDir and symlinked .dsh directories', async () => {
  const sample = FEATURED_SKILLS[0]!
  const bidi = resolveSkillInstallTarget(sample, 'project-dsh', '/tmp/project\u202e')
  assert.equal(bidi.ok, false)

  const root = await mkdtemp(join(tmpdir(), 'dsh-skill-sym-'))
  try {
    const projectDir = join(root, 'project')
    const outsideDir = join(root, 'outside')
    await mkdir(projectDir, { recursive: true })
    await mkdir(outsideDir, { recursive: true })
    let symlinkCreated = false
    try {
      await symlink(outsideDir, join(projectDir, '.dsh'), process.platform === 'win32' ? 'junction' : 'dir')
      symlinkCreated = true
    } catch {
      symlinkCreated = false
    }
    if (symlinkCreated) {
      const archive = buildTarGz([
        { name: `repo-main/${sample.path ? `${sample.path}/` : ''}SKILL.md`, content: '# Skill' },
      ])
      const result = await installFeaturedSkillOnHost(
        { id: sample.id, scope: 'project-dsh', projectDir },
        new AbortController().signal,
        {
          archiveUrls: () => ['https://codeload.github.com/test/archive.tar.gz'],
          fetchImpl: async () => new Response(new Uint8Array(archive), { status: 200 }),
        },
      )
      assert.equal(result.ok, false)
      assert.equal(result.code, 'write-failed')
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('favoritesController protects in-flight writes from stale load overwrites and supports reset', async () => {
  const favA = buildFavoriteFromOfficial({ packageName: '@acme/a', titleEn: 'A' }, { starredAt: '2026-12-24T00:00:00Z' })!
  let resolveList!: (value: { favorites: readonly typeof favA[]; durable: boolean }) => void
  let resolveUpsert!: (value: { favorites: readonly typeof favA[]; durable: boolean }) => void

  const controller = createFavoritesController({
    list: () => new Promise(resolve => { resolveList = resolve }),
    upsert: () => new Promise(resolve => { resolveUpsert = resolve }),
    remove: async () => ({ favorites: [], durable: true }),
  })

  const addPromise = controller.add([favA])
  await Promise.resolve()
  const loadPromise = controller.load(true)
  resolveUpsert({ favorites: [favA], durable: true })
  await addPromise
  resolveList({ favorites: [], durable: true })
  await loadPromise

  assert.deepEqual(controller.getSnapshot().favorites.map(item => item.id), ['package:@acme/a'])

  controller.reset()
  assert.equal(controller.getSnapshot().status, 'idle')
  assert.deepEqual(controller.getSnapshot().favorites, [])

  // In-flight write spanning reset() must neither block subsequent load(true) nor overwrite fresh state.
  const favB = buildFavoriteFromOfficial({ packageName: '@acme/b', titleEn: 'B' }, { starredAt: '2026-12-25T00:00:00Z' })!
  let rejectStaleUpsert!: (err: Error) => void
  let resolveFreshList!: (value: { favorites: readonly typeof favB[]; durable: boolean }) => void
  const resetController = createFavoritesController({
    list: () => new Promise(resolve => { resolveFreshList = resolve }),
    upsert: () => new Promise((_resolve, reject) => { rejectStaleUpsert = reject }),
    remove: async () => ({ favorites: [], durable: true }),
  })
  const staleAdd = resetController.add([favA])
  await Promise.resolve()
  resetController.reset()
  const freshLoad = resetController.load(true)
  resolveFreshList({ favorites: [favB], durable: true })
  await freshLoad
  assert.deepEqual(resetController.getSnapshot().favorites.map(item => item.id), ['package:@acme/b'])
  rejectStaleUpsert(new Error('disconnected'))
  const staleRes = await staleAdd
  assert.equal(staleRes.ok, false)
  assert.deepEqual(resetController.getSnapshot().favorites.map(item => item.id), ['package:@acme/b'])
})

test('extractFilesFromTgzResponse isolates optional sidecar truncation after primary extraction and AI tool schemas expose offset', async () => {
  const blocks: Buffer[] = []
  const primaryBody = Buffer.from('{"schema_version":4}', 'utf8')
  blocks.push(tarHeader('package/market-v4.json', primaryBody.byteLength))
  blocks.push(primaryBody)
  const primaryPad = (512 - (primaryBody.byteLength % 512)) % 512
  if (primaryPad > 0) blocks.push(Buffer.alloc(primaryPad))
  const sidecarBody = Buffer.from('{"meta":true}', 'utf8')
  blocks.push(tarHeader('package/selection-meta.json', sidecarBody.byteLength))
  blocks.push(sidecarBody.subarray(0, 4))
  const truncatedSidecarArchive = gzipSync(Buffer.concat(blocks))

  const extracted = await extractFilesFromTgzResponse(
    new Response(new Uint8Array(truncatedSidecarArchive)),
    ['package/market-v4.json'],
    ['package/selection-meta.json'],
    1024 * 1024,
  )
  assert.equal(extracted.primary.toString('utf8'), '{"schema_version":4}')
  assert.equal(extracted.optionalInterrupted, true)

  const mcpTool = createMarketAiMcpToolDefinition({
    profile: 'web',
    readSettings: () => ({ enabled: true, aiAssistantEnabled: true }),
    inspectMcp: () => ({ managerEntry: null, managerActive: false, settingsWritable: false, managed: [], unmanaged: [], tools: [], takenNames: [] }),
    findExistingFeaturedMcp: () => undefined,
    installMcp: async () => { throw new Error('unused') },
    setMcpEnabled: async () => { throw new Error('unused') },
    getApprover: () => undefined,
  }) as { parameters: { properties: Record<string, unknown> } }
  assert.ok('offset' in mcpTool.parameters.properties)

  const skillsTool = createMarketAiSkillsToolDefinition({
    profile: 'web',
    readSettings: () => ({ enabled: true, aiAssistantEnabled: true }),
    readInstalledSkills: async () => ({ available: false, complete: false, skills: [] }),
    getApprover: () => undefined,
  }) as { parameters: { properties: Record<string, unknown> } }
  assert.ok('offset' in skillsTool.parameters.properties)
})

test('pluginUpdater clearPackageState invalidates in-flight probe results for removed packages', async () => {
  let resolveVersions!: (value: unknown) => void
  const updater = createPluginUpdater(
    () => ({
      listBundles: async () => ({
        ok: true as const,
        value: [{
          name: 'demo', version: '1.0.0', installed: true, official: false, availability: 'profile' as const,
          source: '1.0.0', update: 'registry' as const, removable: true, enabled: true,
        }],
      }),
      listVersions: () => new Promise(resolve => { resolveVersions = resolve }) as never,
      updateBundle: async () => ({ ok: true as const, value: { changed: true, application: 'applied' as const } }),
      cancelInstall: async () => ({ ok: true as const, value: undefined }),
    }),
    () => undefined,
  )

  const probing = updater.probe()
  await new Promise(resolve => setTimeout(resolve, 10))
  updater.clearPackageState('demo')
  resolveVersions({
    ok: true,
    value: {
      status: 'listed',
      installed: '1.0.0',
      registry: 'https://registry.npmjs.org',
      versions: [{ version: '2.0.0', bundle: true, tags: ['latest'], prerelease: false }],
    },
  })
  await probing
  assert.equal(updater.getSnapshot().available.demo, undefined)
  updater.dispose()
})

test('adoptStyles refreshes existing style tag textContent on cross-version reload and wrapUntrustedData strips control chars', () => {
  assert.equal(wrapUntrustedData('untrusted_test', 'src', 'ok\u001b[31m\u0008\nbad').includes('\u001b'), false)

  const attrs = new Map<string, string>()
  const existingTag: Record<string | symbol, unknown> = {
    id: 'dsh-market-pro-style',
    textContent: '/* old version css */',
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    remove: () => {},
  }
  const prevDoc = (globalThis as { document?: unknown }).document
  ;(globalThis as { document?: unknown }).document = {
    getElementById: (id: string) => id === 'dsh-market-pro-style' ? existingTag : null,
    head: { appendChild: () => {} },
  }
  try {
    const dispose = adoptStyles()
    assert.notEqual(existingTag.textContent, '/* old version css */')
    assert.equal(attrs.get('data-plugin'), 'dsh-market-pro')
    dispose()
  } finally {
    if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document
    else (globalThis as { document?: unknown }).document = prevDoc
  }
})

test('drawCardShellAndBackdrop scales down oversized stack canvases within browser pixel limits', () => {
  const canvas = { width: 0, height: 0 } as unknown as HTMLCanvasElement
  let lastScale = 0
  const noop = () => {}
  const grad = { addColorStop: noop }
  const ctx = {
    setTransform: (sx: number) => { lastScale = sx },
    fillRect: noop,
    save: noop,
    restore: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arcTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    arc: noop,
    ellipse: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    createPattern: () => null,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetY: 0,
    globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D

  drawCardShellAndBackdrop(canvas, ctx, 'light', {
    mat: '#fff',
    cardBg: '#fff',
    cardRadius: 16,
    cardBorder: '#ccc',
    shadowColor: '#000',
    grainAlpha: 0,
    inkPrimary: '#000',
    inkSecondary: '#333',
    inkTertiary: '#666',
    inkCaption: '#999',
    accent: '#06f',
    accentSoft: '#def',
    divider: '#eee',
    chipBg: '#eee',
    chipText: '#000',
    chipBorder: '#ddd',
    tileBg: '#eee',
    tileBorder: '#ddd',
    tileText: '#000',
    rowAltBg: '#fafafa',
    rowBorder: '#eee',
    footerBg: '#f5f5f5',
    badgeBg: '#eef',
    badgeText: '#06f',
    promptBg: '#f5f5f5',
    promptBorder: '#ddd',
    promptText: '#333',
  } as never, {
    cardX: 32,
    cardY: 32,
    cardHeight: 19936,
    contentX: 62,
    headerY: 62,
    heroHeight: 160,
    totalHeight: 20000,
  })
  assert.ok(canvas.width * canvas.height <= 16_000_000, `canvas area ${canvas.width * canvas.height} should stay within limit`)
  assert.ok(canvas.height <= 12_000, `canvas height ${canvas.height} should stay within limit`)
  assert.ok(lastScale > 0 && lastScale < 2)
})
