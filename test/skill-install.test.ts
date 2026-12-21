import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chmod, lstat, mkdtemp, mkdir, readFile, readdir, realpath, rename, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { findFeaturedSkillById, isDeletableSkillPath } from '../src/skillsFeatured.ts'
import { extractSubdirFromTgzResponse } from '../src/tarball.ts'
import {
  SKILL_PROVENANCE_FILE, copyStageIntoTarget, deleteInstalledSkillOnHost, fetchSkillSubdirFromJsDelivr, installFeaturedSkillOnHost,
  readInstalledSkillFeaturedId, resolveSkillInstallTarget,
} from '../src/skillInstall.ts'

function tarEntry(path: string, content: Buffer | string, typeFlag = '0', mode = 0o644): Buffer {
  const data = typeof content === 'string' ? Buffer.from(content, 'utf8') : content
  const header = Buffer.alloc(512, 0)
  header.write(path, 0, Math.min(Buffer.byteLength(path), 100), 'utf8')
  header.write(mode.toString(8).padStart(7, '0') + '\0', 100, 8, 'ascii')
  header.write('0000000\0', 108, 8, 'ascii')
  header.write('0000000\0', 116, 8, 'ascii')
  header.write(`${data.byteLength.toString(8).padStart(11, '0')}\0`, 124, 12, 'ascii')
  header.write('00000000000\0', 136, 12, 'ascii')
  header.fill(0x20, 148, 156)
  header.write(typeFlag, 156, 1, 'ascii')
  header.write('ustar\0', 257, 6, 'ascii')
  header.write('00', 263, 2, 'ascii')
  let checksum = 0
  for (let i = 0; i < 512; i += 1) checksum += header[i]!
  header.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii')

  const padLen = (512 - (data.byteLength % 512)) % 512
  return Buffer.concat([header, data, Buffer.alloc(padLen, 0)])
}

function makeTgz(entries: readonly { path: string; content: string; typeFlag?: string; mode?: number }[]): Buffer {
  const parts = entries.map(entry => tarEntry(entry.path, entry.content, entry.typeFlag, entry.mode))
  parts.push(Buffer.alloc(1024, 0))
  return gzipSync(Buffer.concat(parts))
}

function tgzResponse(buffer: Buffer): Response {
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: { 'content-type': 'application/gzip', 'content-length': String(buffer.byteLength) },
  })
}

test('resolveSkillInstallTarget resolves user-dsh, user-agents, and project-dsh and rejects invalid project paths', () => {
  const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
  const fakeHome = join(tmpdir(), 'dsh-skill-home-test')
  const fakeProject = join(tmpdir(), 'dsh-skill-proj-test')

  const userDsh = resolveSkillInstallTarget(item, 'user-dsh', undefined, fakeHome)
  assert.equal(userDsh.ok, true)
  if (userDsh.ok) assert.equal(userDsh.targetPath, join(fakeHome, '.dsh', 'skills', 'find-skills'))

  const userAgents = resolveSkillInstallTarget(item, 'user-agents', undefined, fakeHome)
  assert.equal(userAgents.ok, true)
  if (userAgents.ok) assert.equal(userAgents.targetPath, join(fakeHome, '.agents', 'skills', 'find-skills'))

  const projectDsh = resolveSkillInstallTarget(item, 'project-dsh', fakeProject, fakeHome)
  assert.equal(projectDsh.ok, true)
  if (projectDsh.ok) assert.equal(projectDsh.targetPath, join(fakeProject, '.dsh', 'skills', 'find-skills'))

  const emptyProj = resolveSkillInstallTarget(item, 'project-dsh', '', fakeHome)
  assert.equal(emptyProj.ok, false)
  if (!emptyProj.ok) assert.equal(emptyProj.code, 'invalid-project-dir')

  const relativeProj = resolveSkillInstallTarget(item, 'project-dsh', 'relative/path', fakeHome)
  assert.equal(relativeProj.ok, false)
  if (!relativeProj.ok) assert.equal(relativeProj.code, 'invalid-project-dir')
})

test('installFeaturedSkillOnHost extracts verified subpath into .dsh, .agents, and project dirs, blocks symlinks/traversal, and guards overwrite', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-install-'))
  const home = join(sandbox, 'home')
  const project = join(sandbox, 'my-project')
  await mkdir(home, { recursive: true })
  await mkdir(project, { recursive: true })

  const archiveV1 = makeTgz([
    { path: 'skills-main/skills/find-skills/SKILL.md', content: '# find-skills v1\n' },
    { path: 'skills-main/skills/find-skills/references/guide.md', content: 'guide v1' },
    { path: 'skills-main/skills/find-skills/scripts/helper.sh', content: 'echo hi', mode: 0o4755 },
    { path: 'skills-main/skills/find-skills/evil-link', content: '', typeFlag: '2' },
    { path: 'skills-main/skills/find-skills/../escape.txt', content: 'nope' },
    { path: 'skills-main/skills/other-skill/SKILL.md', content: '# other' },
  ])
  const archiveV2 = makeTgz([
    { path: 'skills-main/skills/find-skills/SKILL.md', content: '# find-skills v2\n' },
  ])

  let currentArchive = archiveV1
  let attempts = 0
  let failPrimaryOnce = true
  const fakeFetch: typeof fetch = async () => {
    attempts += 1
    if (failPrimaryOnce) {
      failPrimaryOnce = false
      return new Response('server error', { status: 502 })
    }
    return tgzResponse(currentArchive)
  }

  try {
    // 1. Default user-dsh install with primary->fallback mirror recovery
    const first = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'user-dsh' },
      new AbortController().signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(first.ok, true)
    assert.equal(first.targetPath, join(home, '.dsh', 'skills', 'find-skills'))
    assert.equal(first.fileCount, 3)
    if (process.platform !== 'win32') {
      const script = await stat(join(first.targetPath, 'scripts/helper.sh'))
      assert.equal(script.mode & 0o7111, 0o111 & ~process.umask())
      assert.equal((await stat(join(first.targetPath, 'SKILL.md'))).mode & 0o111, 0)
    }
    assert.equal(first.hasScripts, true)
    assert.equal(attempts, 2, 'should fall back to secondary archive URL on HTTP 502')
    assert.equal(await readFile(join(first.targetPath, 'SKILL.md'), 'utf8'), '# find-skills v1\n')
    assert.equal(await readFile(join(first.targetPath, 'references', 'guide.md'), 'utf8'), 'guide v1')
    // Symlink, traversal, and sibling skills must NOT be written.
    const rootEntries = await readdir(join(home, '.dsh', 'skills'))
    assert.deepEqual(rootEntries, ['find-skills'])

    // 2. Second install without overwrite fails safely with already-exists
    const conflict = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'user-dsh' },
      new AbortController().signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(conflict.ok, false)
    assert.equal(conflict.code, 'already-exists')
    assert.equal(await readFile(join(first.targetPath, 'SKILL.md'), 'utf8'), '# find-skills v1\n')

    // 3. Explicit overwrite atomically replaces the directory and leaves no staging/backup leftovers
    currentArchive = archiveV2
    const replaced = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'user-dsh', overwrite: true },
      new AbortController().signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(replaced.ok, true)
    assert.equal(replaced.fileCount, 1)
    assert.equal(replaced.hasScripts, false)
    assert.equal(await readFile(join(replaced.targetPath, 'SKILL.md'), 'utf8'), '# find-skills v2\n')
    assert.deepEqual(await readdir(join(home, '.dsh', 'skills')), ['find-skills'])

    // 4. Shared user-agents install
    const agents = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'user-agents' },
      new AbortController().signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(agents.ok, true)
    assert.equal(agents.targetPath, join(home, '.agents', 'skills', 'find-skills'))
    assert.equal(await readFile(join(agents.targetPath, 'SKILL.md'), 'utf8'), '# find-skills v2\n')

    // 5. Project-level install into existing project directory
    const proj = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'project-dsh', projectDir: project },
      new AbortController().signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(proj.ok, true)
    assert.equal(proj.targetPath, join(project, '.dsh', 'skills', 'find-skills'))
    assert.equal(await readFile(join(proj.targetPath, 'SKILL.md'), 'utf8'), '# find-skills v2\n')

    // 6. Non-existent project directory is rejected cleanly
    const badProj = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'project-dsh', projectDir: join(sandbox, 'does-not-exist') },
      new AbortController().signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(badProj.ok, false)
    assert.equal(badProj.code, 'invalid-project-dir')

    // 7. Unknown skill id is rejected before any network fetch
    const beforeCalls = attempts
    const unknown = await installFeaturedSkillOnHost(
      { id: 'evil/repo/not-in-allowlist', scope: 'user-dsh' },
      new AbortController().signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(unknown.ok, false)
    assert.equal(unknown.code, 'not-found')
    assert.equal(attempts, beforeCalls)

    // 8. Archive without root SKILL.md is rejected as invalid-skill and writes nothing
    const noDocArchive = makeTgz([
      { path: 'skills-main/skills/find-skills/README.md', content: 'not a skill' },
    ])
    const noDoc = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'user-dsh', overwrite: true },
      new AbortController().signal,
      { home, fetchImpl: async () => tgzResponse(noDocArchive) },
    )
    assert.equal(noDoc.ok, false)
    assert.equal(noDoc.code, 'invalid-skill')
    assert.equal(await readFile(join(replaced.targetPath, 'SKILL.md'), 'utf8'), '# find-skills v2\n')

    // 9. Pre-aborted signal returns cancelled without network access
    const aborted = new AbortController()
    aborted.abort()
    const cancelled = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'user-dsh' },
      aborted.signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(cancelled.ok, false)
    assert.equal(cancelled.code, 'cancelled')
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('deleteInstalledSkillOnHost deletes verified user/project skill dirs and refuses unsafe paths', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-delete-'))
  try {
    const validSkill = join(sandbox, '.dsh', 'skills', 'demo-skill')
    await mkdir(validSkill, { recursive: true })
    await writeFile(join(validSkill, 'SKILL.md'), '# demo\n', 'utf8')

    const agentsSkill = join(sandbox, '.agents', 'skills', 'shared-skill')
    await mkdir(agentsSkill, { recursive: true })
    await writeFile(join(agentsSkill, 'SKILL.md'), '# shared\n', 'utf8')

    const nonSkillDir = join(sandbox, '.dsh', 'skills', 'not-a-skill')
    await mkdir(nonSkillDir, { recursive: true })
    await writeFile(join(nonSkillDir, 'README.md'), 'keep me\n', 'utf8')

    const outsideDir = join(sandbox, 'outside')
    await mkdir(outsideDir, { recursive: true })
    await writeFile(join(outsideDir, 'SKILL.md'), '# outside\n', 'utf8')

    assert.equal(isDeletableSkillPath(validSkill), true)
    assert.equal(isDeletableSkillPath(agentsSkill), true)
    assert.equal(isDeletableSkillPath(join(sandbox, '.dsh', 'skills')), false)
    assert.equal(isDeletableSkillPath(outsideDir), false)
    assert.equal(isDeletableSkillPath(join(sandbox, 'node_modules', '.dsh', 'skills', 'bundled')), false)

    // Refuses non-skill dir (no SKILL.md)
    const noDoc = await deleteInstalledSkillOnHost({ name: 'not-a-skill', sourcePath: nonSkillDir })
    assert.equal(noDoc.ok, false)
    assert.equal(noDoc.code, 'not-deletable')
    assert.equal(await readFile(join(nonSkillDir, 'README.md'), 'utf8'), 'keep me\n')

    // Refuses outside dir
    const outside = await deleteInstalledSkillOnHost({ name: 'outside', sourcePath: outsideDir })
    assert.equal(outside.ok, false)
    assert.equal(outside.code, 'not-deletable')

    // Deletes verified .dsh/skills and .agents/skills dirs cleanly
    const del1 = await deleteInstalledSkillOnHost({ name: 'demo-skill', sourcePath: validSkill })
    assert.equal(del1.ok, true)
    const del2 = await deleteInstalledSkillOnHost({ name: 'shared-skill', sourcePath: agentsSkill })
    assert.equal(del2.ok, true)
    assert.deepEqual(await readdir(join(sandbox, '.dsh', 'skills')), ['not-a-skill'])
    assert.deepEqual(await readdir(join(sandbox, '.agents', 'skills')), [])

    // Deleting again returns not-found
    const missing = await deleteInstalledSkillOnHost({ name: 'demo-skill', sourcePath: validSkill })
    assert.equal(missing.ok, false)
    assert.equal(missing.code, 'not-found')
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('installFeaturedSkillOnHost fails over to jsDelivr at the same commit (fastly -> cdn) when GitHub is unreachable', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-jsdelivr-'))
  const home = join(sandbox, 'home')
  try {
    await mkdir(home, { recursive: true })
    const seenUrls: string[] = []
    const failedHosts = new Set<string>()
    const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!

    const fakeFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      seenUrls.push(url)
      if (url.includes('codeload.github.com') || url.includes('api.github.com')) {
        throw new Error('connect ETIMEDOUT github')
      }
      if (url.includes('data.jsdelivr.com') && url.includes(`@${item.commit}?structure=flat`)) {
        return new Response(JSON.stringify({
          type: 'gh',
          name: 'vercel-labs/skills',
          version: item.commit,
          files: [
            { name: '/README.md', size: 10 },
            { name: '/skills/other/SKILL.md', size: 10 },
            { name: '/skills/find-skills/../evil.txt', size: 10 },
            { name: '/skills/find-skills/SKILL.md', size: 20 },
            { name: '/skills/find-skills/scripts/helper.mjs', size: 22 },
          ],
        }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      const parsedHost = new URL(url).hostname
      if (
        (parsedHost === 'fastly.jsdelivr.net' || parsedHost === 'gcore.jsdelivr.net' || parsedHost === 'testingcf.jsdelivr.net')
        && !failedHosts.has(parsedHost)
      ) {
        failedHosts.add(parsedHost)
        return new Response('bad gateway', { status: 502 })
      }
      if (url.endsWith('/skills/find-skills/SKILL.md')) {
        return new Response('# find-skills via jsDelivr\n', { status: 200 })
      }
      if (url.endsWith('/skills/find-skills/scripts/helper.mjs')) {
        return new Response('export const ok = true\n', { status: 200 })
      }
      return new Response('unexpected', { status: 404 })
    }

    const res = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'user-dsh' },
      new AbortController().signal,
      { home, fetchImpl: fakeFetch },
    )
    assert.equal(res.ok, true, res.error)
    assert.equal(res.fileCount, 2)
    assert.equal(res.hasScripts, true)
    assert.equal(await readFile(join(res.targetPath, 'SKILL.md'), 'utf8'), '# find-skills via jsDelivr\n')
    assert.equal(await readFile(join(res.targetPath, 'scripts', 'helper.mjs'), 'utf8'), 'export const ok = true\n')
    assert.deepEqual((await readdir(res.targetPath)).sort(), [SKILL_PROVENANCE_FILE, 'SKILL.md', 'scripts'])
    assert.deepEqual(seenUrls.slice(0, 2), [
      `https://codeload.github.com/${item.source}/tar.gz/${item.commit}`,
      `https://api.github.com/repos/${item.source}/tarball/${item.commit}`,
    ])
    assert.ok(seenUrls.some(u => u.includes('data.jsdelivr.com') && u.includes(`@${item.commit}?structure=flat`)))
    assert.ok(seenUrls.some(u => u.startsWith(`https://fastly.jsdelivr.net/gh/${item.source}@${item.commit}/`)))
    assert.ok(seenUrls.some(u => u.startsWith(`https://gcore.jsdelivr.net/gh/${item.source}@${item.commit}/`)))
    assert.ok(seenUrls.some(u => u.startsWith(`https://testingcf.jsdelivr.net/gh/${item.source}@${item.commit}/`)))
    assert.ok(seenUrls.some(u => u.startsWith(`https://cdn.jsdelivr.net/gh/${item.source}@${item.commit}/`)))

    // Size limit enforcement on jsDelivr fallback
    const oversized = await installFeaturedSkillOnHost(
      { id: 'vercel-labs/skills/find-skills', scope: 'user-agents' },
      new AbortController().signal,
      {
        home,
        fetchImpl: fakeFetch,
        limits: {
          maxCompressedBytes: 1024,
          maxDecompressedBytes: 1024,
          maxExtractedBytes: 1024,
          maxFileBytes: 10,
          maxFiles: 10,
        },
      },
    )
    assert.equal(oversized.ok, false)
    assert.equal(oversized.code, 'download-failed')
    assert.match(oversized.error, /jsDelivr fallback:.*bytes limit/)
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('fetchSkillSubdirFromJsDelivr enforces timeout and AbortSignal while streaming response bodies', async () => {
  const hangingResponse = () => new Response(new ReadableStream({
    start() {
      // Intentionally never enqueue or close: simulates a stalled connection after HTTP 200 headers.
    },
  }), { status: 200, headers: { 'content-type': 'application/json' } })

  // 1. Timeout aborts stalled manifest body read instead of hanging forever
  const start = Date.now()
  const timedOut = await fetchSkillSubdirFromJsDelivr(
    'vercel-labs/skills',
    findFeaturedSkillById('vercel-labs/skills/find-skills')!.commit,
    'skills/find-skills',
    new AbortController().signal,
    { fetchImpl: async () => hangingResponse(), timeoutMs: 60 },
  )
  assert.equal(timedOut.ok, false)
  assert.match(timedOut.error, /timed out/)
  assert.ok(Date.now() - start < 3_000, 'body timeout should abort promptly')

  // 2. External AbortSignal cancels stalled file body read promptly
  const abortController = new AbortController()
  const abortFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.includes('data.jsdelivr.com')) {
      return new Response(JSON.stringify({
        files: [{ name: '/skills/find-skills/SKILL.md', size: 100 }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    setTimeout(() => abortController.abort(), 40)
    return hangingResponse()
  }
  const cancelled = await fetchSkillSubdirFromJsDelivr(
    'vercel-labs/skills',
    findFeaturedSkillById('vercel-labs/skills/find-skills')!.commit,
    'skills/find-skills',
    abortController.signal,
    { fetchImpl: abortFetch, timeoutMs: 10_000 },
  )
  assert.equal(cancelled.ok, false)
  assert.match(cancelled.error, /cancelled/)
})

test('fetchSkillSubdirFromJsDelivr rejects colon path segments and skips .git and node_modules at repo root', async () => {
  const seenFiles: string[] = []
  const fakeFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.includes('data.jsdelivr.com')) {
      return new Response(JSON.stringify({
        files: [
          { name: '/SKILL.md', size: 16 },
          { name: '/.git/config', size: 12 },
          { name: '/node_modules/pkg/index.js', size: 12 },
          { name: '/bad:stream.txt', size: 12 },
          { name: '/docs/guide.md', size: 10 },
        ],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    seenFiles.push(url)
    return new Response('content', { status: 200 })
  }

  const res = await fetchSkillSubdirFromJsDelivr(
    'example/root-skill',
    'a'.repeat(40),
    '',
    new AbortController().signal,
    { fetchImpl: fakeFetch },
  )
  assert.equal(res.ok, true)
  if (res.ok) {
    assert.deepEqual([...res.files.keys()].sort(), ['SKILL.md', 'docs/guide.md'])
  }
  assert.equal(seenFiles.some(u => u.includes('.git') || u.includes('node_modules') || u.includes('bad%3Astream')), false)
})

test('deleteInstalledSkillOnHost rejects symlinked skills roots and symlinked intermediate parent dirs', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-del-symlink-'))
  try {
    const outsideRoot = join(sandbox, 'outside')
    const outsideSkill = join(outsideRoot, 'victim-skill')
    await mkdir(outsideSkill, { recursive: true })
    await writeFile(join(outsideSkill, 'SKILL.md'), '# do not delete', 'utf8')

    // Case 1: intermediate parent directory under .dsh/skills is a symlink/junction pointing outside
    const realSkillsRoot = join(sandbox, 'home1', '.dsh', 'skills')
    await mkdir(realSkillsRoot, { recursive: true })
    const parentLink = join(realSkillsRoot, 'escape-parent')
    await symlink(outsideRoot, parentLink, process.platform === 'win32' ? 'junction' : 'dir')

    const nestedEscape = await deleteInstalledSkillOnHost({
      name: 'victim-skill',
      sourcePath: join(parentLink, 'victim-skill'),
    })
    assert.equal(nestedEscape.ok, false)
    assert.equal(nestedEscape.code, 'not-deletable')
    assert.equal(await readFile(join(outsideSkill, 'SKILL.md'), 'utf8'), '# do not delete')

    // Case 2: .dsh/skills itself is a symlink/junction pointing outside
    const home2Dsh = join(sandbox, 'home2', '.dsh')
    await mkdir(home2Dsh, { recursive: true })
    const symlinkedRoot = join(home2Dsh, 'skills')
    await symlink(outsideRoot, symlinkedRoot, process.platform === 'win32' ? 'junction' : 'dir')

    const rootEscape = await deleteInstalledSkillOnHost({
      name: 'victim-skill',
      sourcePath: join(symlinkedRoot, 'victim-skill'),
    })
    assert.equal(rootEscape.ok, false)
    assert.equal(rootEscape.code, 'not-deletable')
    assert.equal(await readFile(join(outsideSkill, 'SKILL.md'), 'utf8'), '# do not delete')

    // Case 3: direct symlink inside a real .dsh/skills root unlinks ONLY the symlink, keeping target intact
    const directLink = join(realSkillsRoot, 'linked-skill')
    await symlink(outsideSkill, directLink, process.platform === 'win32' ? 'junction' : 'dir')
    const directDel = await deleteInstalledSkillOnHost({
      name: 'linked-skill',
      sourcePath: directLink,
    })
    assert.equal(directDel.ok, true, directDel.error)
    assert.equal(await readFile(join(outsideSkill, 'SKILL.md'), 'utf8'), '# do not delete')
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('curated skill installs record provenance that clears on delete/manual replacement and respects .skill-lock.json', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-provenance-'))
  try {
    const home = join(sandbox, 'home')
    const item = findFeaturedSkillById('mattpocock/skills/code-review')!
    assert.ok(item)

    const archive = makeTgz([
      { path: `skills-main/${item.path}/SKILL.md`, content: '---\nname: code-review\n---\n# Matt Pocock review' },
    ])
    const installed = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh' },
      new AbortController().signal,
      {
        home,
        fetchImpl: async () => new Response(new Uint8Array(archive), { status: 200 }),
      },
    )
    assert.equal(installed.ok, true, installed.error)
    assert.equal(installed.fileCount, 1)

    const marker = JSON.parse(await readFile(join(installed.targetPath, SKILL_PROVENANCE_FILE), 'utf8')) as {
      featuredId: string
      source: string
      path: string
      commit: string
    }
    assert.equal(marker.featuredId, item.id)
    assert.equal(marker.source, item.source)
    assert.equal(marker.commit, item.commit)
    assert.equal(await readInstalledSkillFeaturedId(installed.targetPath, 'code-review', { home }), item.id)

    // Deleting the curated skill and manually copying a different local `code-review` clears provenance.
    const removed = await deleteInstalledSkillOnHost({ name: 'code-review', sourcePath: installed.targetPath })
    assert.equal(removed.ok, true, removed.error)
    await mkdir(installed.targetPath, { recursive: true })
    await writeFile(join(installed.targetPath, 'SKILL.md'), '---\nname: code-review\n---\n# Custom local review', 'utf8')
    assert.equal(await readInstalledSkillFeaturedId(installed.targetPath, 'code-review', { home }), undefined)

    // For ~/.agents/skills/*, verified `.skill-lock.json` provenance matches curated skills,
    // while unrelated repos or mismatched skills do not.
    const agentsDir = join(home, '.agents')
    const agentsSkillDir = join(agentsDir, 'skills', 'frontend-design')
    await mkdir(agentsSkillDir, { recursive: true })
    await writeFile(join(agentsSkillDir, 'SKILL.md'), '---\nname: frontend-design\n---', 'utf8')
    await writeFile(join(agentsDir, '.skill-lock.json'), JSON.stringify({
      version: 3,
      skills: {
        'frontend-design': {
          source: 'anthropics/skills',
          skillPath: 'skills/frontend-design/SKILL.md',
        },
        'code-review': {
          source: 'someone-else/custom-skills',
          skillPath: 'skills/code-review/SKILL.md',
        },
      },
    }), 'utf8')
    assert.equal(
      await readInstalledSkillFeaturedId(agentsSkillDir, 'frontend-design', { source: 'user-agents', home }),
      'anthropics/skills/frontend-design',
    )
    const otherAgentsSkillDir = join(agentsDir, 'skills', 'code-review')
    await mkdir(otherAgentsSkillDir, { recursive: true })
    assert.equal(
      await readInstalledSkillFeaturedId(otherAgentsSkillDir, 'code-review', { source: 'user-agents', home }),
      undefined,
    )
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('installFeaturedSkillOnHost preserves fetch error.cause codes and multi-source failure reasons', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-error-codes-'))
  try {
    const home = join(sandbox, 'home')
    const item = findFeaturedSkillById('mattpocock/skills/code-review')!
    assert.ok(item)

    const causeTimeout = new TypeError('fetch failed', {
      cause: Object.assign(new Error('Connect Timeout Error'), { code: 'UND_ERR_CONNECT_TIMEOUT' }),
    })
    const tlsErr = new TypeError('fetch failed', {
      cause: Object.assign(new Error('self-signed certificate in certificate chain'), { code: 'SELF_SIGNED_CERT_IN_CHAIN' }),
    })

    let callCount = 0
    const res = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh' },
      new AbortController().signal,
      {
        home,
        jsDelivrFallback: true,
        fetchImpl: async (input) => {
          const url = String(input)
          if (url.includes('data.jsdelivr.com')) {
            return new Response('rate limited', { status: 429 })
          }
          callCount += 1
          throw callCount === 1 ? causeTimeout : tlsErr
        },
      },
    )

    assert.equal(res.ok, false)
    assert.equal(res.code, 'download-failed')
    assert.match(res.error, /UND_ERR_CONNECT_TIMEOUT/)
    assert.match(res.error, /SELF_SIGNED_CERT_IN_CHAIN/)
    assert.match(res.error, /jsDelivr fallback: HTTP 429/)
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('extractSubdirFromTgzResponse masks special permission bits, skips non-executable modes, and clears executeBits on overwrite', async () => {
  const archive = makeTgz([
    { path: 'skills-main/skills/find-skills/SKILL.md', content: '# doc\n', mode: 0o644 },
    { path: 'skills-main/skills/find-skills/scripts/suid.sh', content: 'echo suid\n', mode: 0o4755 },
    { path: 'skills-main/skills/find-skills/scripts/owner-only.sh', content: 'echo owner\n', mode: 0o700 },
    { path: 'skills-main/skills/find-skills/scripts/downgraded.sh', content: 'v1\n', mode: 0o755 },
    { path: 'skills-main/skills/find-skills/scripts/downgraded.sh', content: 'v2\n', mode: 0o644 },
  ])
  const extracted = await extractSubdirFromTgzResponse(
    tgzResponse(archive),
    'skills/find-skills',
    {
      maxCompressedBytes: 1024 * 1024,
      maxDecompressedBytes: 1024 * 1024,
      maxExtractedBytes: 1024 * 1024,
      maxFileBytes: 64 * 1024,
      maxFiles: 16,
    },
  )

  assert.equal(extracted.executeBits.has('SKILL.md'), false)
  assert.equal(extracted.executeBits.get('scripts/suid.sh'), 0o111)
  assert.equal(extracted.executeBits.get('scripts/owner-only.sh'), 0o100)
  assert.equal(extracted.executeBits.has('scripts/downgraded.sh'), false)
  assert.equal(extracted.files.get('scripts/downgraded.sh')?.toString('utf8'), 'v2\n')
})

test('resolveSkillInstallTarget uses dshHome/skills for user-dsh when provided and keeps staging outside skills root, supports custom deletion, and cleans empty temp root', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-dshhome-'))
  try {
    const home = join(sandbox, 'user-home')
    const isolatedDshHome = join(sandbox, 'desktop', 'dsh')
    const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
    const target = resolveSkillInstallTarget(item, 'user-dsh', undefined, home, isolatedDshHome)
    assert.equal(target.ok, true)
    if (target.ok) assert.equal(target.targetPath, join(isolatedDshHome, 'skills', 'find-skills'))

    const archive = makeTgz([
      { path: 'skills-main/skills/find-skills/SKILL.md', content: '# isolated\n' },
    ])
    const installed = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh' },
      new AbortController().signal,
      { home, dshHome: isolatedDshHome, fetchImpl: async () => tgzResponse(archive) },
    )
    assert.equal(installed.ok, true, installed.error)
    assert.equal(installed.targetPath, join(isolatedDshHome, 'skills', 'find-skills'))
    assert.deepEqual(await readdir(join(isolatedDshHome, 'skills')), ['find-skills'])
    assert.equal(await readFile(join(installed.targetPath, 'SKILL.md'), 'utf8'), '# isolated\n')
    const dshHomeEntries = await readdir(isolatedDshHome)
    assert.equal(dshHomeEntries.includes('.dsh-skill-tmp'), false)

    const customRoot = join(isolatedDshHome, 'skills')
    assert.equal(isDeletableSkillPath(installed.targetPath), false)
    assert.equal(isDeletableSkillPath(installed.targetPath, [customRoot]), true)
    assert.equal(isDeletableSkillPath(customRoot, [customRoot]), false)
    assert.equal(isDeletableSkillPath(join(sandbox, 'outside', 'find-skills'), [customRoot]), false)

    const deniedWithoutDshHome = await deleteInstalledSkillOnHost({
      name: 'find-skills',
      sourcePath: installed.targetPath,
    })
    assert.equal(deniedWithoutDshHome.ok, false)
    assert.equal(deniedWithoutDshHome.code, 'not-deletable')

    const deleted = await deleteInstalledSkillOnHost(
      { name: 'find-skills', sourcePath: installed.targetPath },
      { dshHome: isolatedDshHome },
    )
    assert.equal(deleted.ok, true, deleted.error)
    assert.deepEqual(await readdir(customRoot), [])
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('installFeaturedSkillOnHost recovers from transient EPERM rename locks, falls back to copy on persistent rename EPERM, and overwrites read-only files', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-eperm-'))
  try {
    const home = join(sandbox, 'home')
    const dshHome = join(sandbox, 'dsh')
    const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
    const archiveV1 = makeTgz([
      { path: 'skills-main/skills/find-skills/SKILL.md', content: '# v1\n' },
      { path: 'skills-main/skills/find-skills/old.txt', content: 'obsolete\n' },
    ])
    const archiveV2 = makeTgz([
      { path: 'skills-main/skills/find-skills/SKILL.md', content: '# v2\n' },
    ])

    let transientFailures = 0
    const transientRename: typeof rename = async (from, to) => {
      if (transientFailures < 2) {
        transientFailures += 1
        throw Object.assign(new Error('EPERM: operation not permitted, rename'), { code: 'EPERM' })
      }
      await rename(from, to)
    }

    const first = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh' },
      new AbortController().signal,
      { home, dshHome, retryDelayMs: 5, renameImpl: transientRename, fetchImpl: async () => tgzResponse(archiveV1) },
    )
    assert.equal(first.ok, true, first.error)
    assert.equal(transientFailures, 2)
    assert.equal(await readFile(join(first.targetPath, 'SKILL.md'), 'utf8'), '# v1\n')

    if (process.platform !== 'win32') {
      await chmod(join(first.targetPath, 'SKILL.md'), 0o444)
      await chmod(join(first.targetPath, 'old.txt'), 0o444)
    }
    const lockedRootRename: typeof rename = async (from, to) => {
      if (from !== first.targetPath) return rename(from, to)
      throw Object.assign(new Error('EPERM: operation not permitted, rename'), { code: 'EPERM' })
    }
    const replaced = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh', overwrite: true },
      new AbortController().signal,
      { home, dshHome, retryDelayMs: 2, renameImpl: lockedRootRename, fetchImpl: async () => tgzResponse(archiveV2) },
    )
    assert.equal(replaced.ok, true, replaced.error)
    assert.equal(await readFile(join(replaced.targetPath, 'SKILL.md'), 'utf8'), '# v2\n')
    const entriesAfter = await readdir(replaced.targetPath)
    assert.equal(entriesAfter.includes('old.txt'), false)
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('copy fallback respects overwrite:false on concurrent EPERM, avoids symlink traversal, cleans backup after fallback, and aborts rename retries on signal', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-fallback-guards-'))
  try {
    const home = join(sandbox, 'home')
    const dshHome = join(sandbox, 'dsh')
    const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
    const archive = makeTgz([
      { path: 'skills-main/skills/find-skills/SKILL.md', content: '# safe\n' },
    ])
    const skillsRoot = join(dshHome, 'skills')
    const targetPath = join(skillsRoot, 'find-skills')
    await mkdir(targetPath, { recursive: true })
    await writeFile(join(targetPath, 'SKILL.md'), '# existing\n', 'utf8')

    // Case 1: rename EPERM when target is created concurrently after existsNow === false with overwrite: false
    let existsCalls = 0
    const concurrentRaceRename: typeof rename = async () => {
      existsCalls += 1
      await mkdir(targetPath, { recursive: true })
      await writeFile(join(targetPath, 'SKILL.md'), '# race-winner\n', 'utf8')
      throw Object.assign(new Error('EPERM: operation not permitted, rename'), { code: 'EPERM' })
    }
    await rm(targetPath, { recursive: true, force: true })
    const raceResult = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh', overwrite: false },
      new AbortController().signal,
      {
        home,
        dshHome,
        retryDelayMs: 2,
        renameImpl: concurrentRaceRename,
        fetchImpl: async () => tgzResponse(archive),
      },
    )
    assert.equal(raceResult.ok, false)
    assert.equal(raceResult.code, 'already-exists')
    assert.ok(existsCalls >= 1)
    assert.equal(await readFile(join(targetPath, 'SKILL.md'), 'utf8'), '# race-winner\n')

    // Case 2: symlink target during overwrite + persistent rename EPERM must not touch external files
    const externalDir = join(sandbox, 'external-secret')
    await mkdir(externalDir, { recursive: true })
    await writeFile(join(externalDir, 'keep.txt'), 'do-not-delete\n', 'utf8')
    await rm(targetPath, { recursive: true, force: true })
    await symlink(externalDir, targetPath, process.platform === 'win32' ? 'junction' : 'dir')

    const alwaysEpermRename: typeof rename = async () => {
      throw Object.assign(new Error('EPERM: operation not permitted, rename'), { code: 'EPERM' })
    }
    const symlinkOverwrite = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh', overwrite: true },
      new AbortController().signal,
      { home, dshHome, retryDelayMs: 2, renameImpl: alwaysEpermRename, fetchImpl: async () => tgzResponse(archive) },
    )
    assert.equal(symlinkOverwrite.ok, true, symlinkOverwrite.error)
    assert.equal(await readFile(join(externalDir, 'keep.txt'), 'utf8'), 'do-not-delete\n')
    assert.equal(await readFile(join(targetPath, 'SKILL.md'), 'utf8'), '# safe\n')
    const replacedStat = await lstat(targetPath)
    assert.equal(replacedStat.isSymbolicLink(), false)
    assert.equal(replacedStat.isDirectory(), true)
    assert.equal((await readdir(externalDir)).includes('SKILL.md'), false)

    // Case 3: move-to-backup succeeds, second rename + restore both fail, copy fallback succeeds and cleans backup
    let phase = 0
    const partialFailRename: typeof rename = async (from, to) => {
      phase += 1
      if (phase === 1) {
        await rename(from, to)
        return
      }
      throw Object.assign(new Error('EPERM: operation not permitted, rename'), { code: 'EPERM' })
    }
    const recoveredFromBackupFail = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh', overwrite: true },
      new AbortController().signal,
      { home, dshHome, retryDelayMs: 2, renameImpl: partialFailRename, fetchImpl: async () => tgzResponse(archive) },
    )
    assert.equal(recoveredFromBackupFail.ok, true, recoveredFromBackupFail.error)
    assert.equal((await readdir(dshHome)).includes('.dsh-skill-tmp'), false)

    // Case 4: AbortSignal cancels renameWithRetry sleep immediately
    const controller = new AbortController()
    const slowAbortRename: typeof rename = async () => {
      setTimeout(() => controller.abort(new Error('user aborted')), 15)
      throw Object.assign(new Error('EPERM: operation not permitted, rename'), { code: 'EPERM' })
    }
    const aborted = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh', overwrite: true },
      controller.signal,
      { home, dshHome, retryDelayMs: 200, renameImpl: slowAbortRename, fetchImpl: async () => tgzResponse(archive) },
    )
    assert.equal(aborted.ok, false)
    assert.equal(aborted.code, 'cancelled')
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('copy fallback rolls back files, directories and provenance after a write fails', async t => {
  const root = await mkdtemp(join(tmpdir(), 'skill-rollback-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const target = join(root, 'skill')
  await mkdir(join(target, 'scripts'), { recursive: true })
  await writeFile(join(target, 'SKILL.md'), 'old')
  await writeFile(join(target, 'scripts', 'run'), 'original')
  await writeFile(join(target, SKILL_PROVENANCE_FILE), 'previous')
  const files = new Map([
    ['SKILL.md', Buffer.from('new')],
    ['new.txt', Buffer.from('partial')],
    ['new.txt/child', Buffer.from('conflict')],
  ])
  await assert.rejects(copyStageIntoTarget(target, files, undefined, 'next', {
    overwrite: true, stagingRoot: root, signal: new AbortController().signal,
  }), { code: /^(EEXIST|ENOTDIR|EPERM)$/ })
  assert.equal(await readFile(join(target, 'SKILL.md'), 'utf8'), 'old')
  assert.equal(await readFile(join(target, 'scripts', 'run'), 'utf8'), 'original')
  assert.equal(await readFile(join(target, SKILL_PROVENANCE_FILE), 'utf8'), 'previous')
  assert.deepEqual((await readdir(target)).sort(), [SKILL_PROVENANCE_FILE, 'SKILL.md', 'scripts'].sort())
  assert.deepEqual(await readdir(root), ['skill'])
})

test('copy fallback handles read-only roots and restores files and symlinks without following them', async t => {
  const root = await mkdtemp(join(tmpdir(), 'skill-restore-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const target = join(root, 'skill')
  const external = join(root, 'external')
  const options = { overwrite: true, stagingRoot: root, signal: new AbortController().signal }
  const files = new Map([['SKILL.md', Buffer.from('new')]])
  await mkdir(target, { mode: 0o555 })
  await copyStageIntoTarget(target, files, undefined, 'next', options)
  assert.equal(await readFile(join(target, 'SKILL.md'), 'utf8'), 'new')
  await rm(target, { recursive: true })
  await writeFile(target, 'original')
  files.set('SKILL.md/conflict', Buffer.from('invalid'))
  await assert.rejects(copyStageIntoTarget(target, files, undefined, 'next', options))
  assert.equal(await readFile(target, 'utf8'), 'original')
  await rm(target)
  await mkdir(external)
  await writeFile(join(external, 'SKILL.md'), 'untouched')
  await symlink(external, target, process.platform === 'win32' ? 'junction' : 'dir')
  await assert.rejects(
    copyStageIntoTarget(target, files, undefined, 'next', options),
    (error: unknown) => {
      const code = (error as { code?: unknown } | null | undefined)?.code
      return error instanceof Error && (code === 'EEXIST' || code === 'ENOTDIR')
    },
  )
  assert.equal((await lstat(target)).isSymbolicLink(), true)
  assert.equal(await realpath(target), await realpath(external))
  assert.equal(await readFile(join(external, 'SKILL.md'), 'utf8'), 'untouched')
  assert.deepEqual((await readdir(root)).sort(), ['external', 'skill'])
})

test('a blocked restore preserves the original abort and continues restoring other files', async t => {
  const root = await mkdtemp(join(tmpdir(), 'skill-partial-restore-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const target = join(root, 'skill')
  await mkdir(target)
  for (const name of ['a', 'b', 'c']) await writeFile(join(target, name), name)
  const controller = new AbortController()
  const moved: string[] = []
  let retained: string | undefined
  const aborted = new Error('cancel during backup')
  await assert.rejects(copyStageIntoTarget(target, new Map(), undefined, 'next', {
    overwrite: true, stagingRoot: root, signal: controller.signal, retryDelayMs: 1,
    onBackupRetained: path => { retained = path },
    renameImpl: async (from, to) => {
      if (dirname(String(to)) === target) return rename(from, to)
      await rename(from, to)
      moved.push(basename(String(from)))
      if (moved.length === 2) {
        await mkdir(join(target, moved[0]!))
        controller.abort(aborted)
      }
    },
  }), error => error === aborted)
  const backup = (await readdir(root)).find(name => name.startsWith('.dsh-skill-bak-'))
  assert.ok(backup)
  assert.equal(retained, join(root, backup))
  assert.deepEqual(await readdir(join(root, backup)), [moved[0]])
  assert.equal(await readFile(join(target, moved[1]!), 'utf8'), moved[1])
})

test('user-agents installation uses the configured DSH agents home', () => {
  const before = process.env.DSH_AGENTS_HOME
  try {
    process.env.DSH_AGENTS_HOME = join(tmpdir(), 'custom-agents')
    const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
    const resolved = resolveSkillInstallTarget(item, 'user-agents', undefined)
    assert.ok(resolved.ok)
    assert.equal(resolved.targetPath, join(process.env.DSH_AGENTS_HOME, 'skills', item.name))
  } finally {
    if (before === undefined) delete process.env.DSH_AGENTS_HOME
    else process.env.DSH_AGENTS_HOME = before
  }
})

test('tilde agents home is shared by target resolution, lock lookup and deletion', async t => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'market-agents-')))
  const key = process.platform === 'win32' ? 'USERPROFILE' : 'HOME'
  const env = { [key]: process.env[key], DSH_AGENTS_HOME: process.env.DSH_AGENTS_HOME }
  t.after(async () => {
    for (const [name, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
    await rm(home, { recursive: true, force: true })
  })
  process.env[key] = home
  assert.equal(homedir(), home)
  const item = findFeaturedSkillById('anthropics/skills/frontend-design')!
  const root = join(home, 'review-agents')
  const dir = join(root, 'skills', item.name)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'SKILL.md'), '# frontend-design')
  await writeFile(join(root, '.skill-lock.json'), JSON.stringify({
    skills: { 'frontend-design': { source: 'anthropics/skills', skillPath: 'skills/frontend-design/SKILL.md' } },
  }))
  for (const prefix of ['~/', '~\\']) {
    process.env.DSH_AGENTS_HOME = prefix + 'review-agents'
    const target = resolveSkillInstallTarget(item, 'user-agents', undefined)
    assert.ok(target.ok)
    assert.equal(target.targetPath, dir)
    assert.equal(await readInstalledSkillFeaturedId(dir, item.name), item.id)
  }
  assert.equal((await deleteInstalledSkillOnHost({ name: item.name, sourcePath: dir })).ok, true)
  assert.deepEqual(await readdir(join(root, 'skills')), [])
  process.env.DSH_AGENTS_HOME = '~'
  assert.equal(resolveSkillInstallTarget(item, 'user-agents', undefined).targetPath, join(home, 'skills', item.name))
  process.env.DSH_AGENTS_HOME = '  ~/review-agents  '
  const trimmedTarget = resolveSkillInstallTarget(item, 'user-agents', undefined)
  assert.ok(trimmedTarget.ok)
  assert.equal(trimmedTarget.targetPath, dir)

  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'SKILL.md'), '# frontend-design')
  const { Context } = await import('@deepseek-ai/cordis')
  const { readSkills } = await import('../src/skills.ts')
  const ctx = new Context()
  ctx.provide('agents', {
    get: () => ({ session: { header: { cwd: home } } }),
  })
  ctx.provide('skills', {
    snapshot: async () => ({
      complete: true,
      skills: [{
        name: item.name,
        description: 'Frontend design skill',
        provider: 'filesystem',
        source: 'custom',
        resourceBase: { kind: 'directory', path: dir },
        invocation: { modelInvocable: true, userInvocable: true },
      }],
    }),
  })
  const listed = await readSkills(ctx, 'session-1', new AbortController().signal)
  assert.equal(listed.error, '')
  assert.equal(listed.skills[0]?.featuredId, item.id)
})

test('installFeaturedSkillOnHost allows skills with >200 files under default limits', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-many-files-'))
  const home = join(sandbox, 'home')
  try {
    await mkdir(home, { recursive: true })
    const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
    const entries = [
      { path: 'skills-main/skills/find-skills/SKILL.md', content: '# many-files\n' },
      ...Array.from({ length: 249 }, (_, i) => ({
        path: `skills-main/skills/find-skills/assets/file-${String(i).padStart(3, '0')}.txt`,
        content: `item-${String(i)}`,
      })),
    ]
    const archive = makeTgz(entries)
    const res = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh' },
      new AbortController().signal,
      { home, fetchImpl: async () => tgzResponse(archive) },
    )
    assert.equal(res.ok, true, res.error)
    assert.equal(res.fileCount, 250)
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})

test('installFeaturedSkillOnHost resets idle timeout on streaming progress and hedges stalled primaries to jsDelivr', async () => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-hedge-'))
  const home = join(sandbox, 'home')
  try {
    await mkdir(home, { recursive: true })
    const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!

    // 1. Streaming progress keeps a slow archive download alive past a single idle timeoutMs.
    const archive = makeTgz([
      { path: 'skills-main/skills/find-skills/SKILL.md', content: '# streamed\n' },
      { path: 'skills-main/skills/find-skills/references/pad.txt', content: 'x'.repeat(2048) },
    ])
    const slowStreamFetch: typeof fetch = async () => {
      const part1 = archive.subarray(0, Math.floor(archive.byteLength / 3))
      const part2 = archive.subarray(Math.floor(archive.byteLength / 3), Math.floor((archive.byteLength * 2) / 3))
      const part3 = archive.subarray(Math.floor((archive.byteLength * 2) / 3))
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(part1)
          setTimeout(() => controller.enqueue(part2), 90)
          setTimeout(() => {
            controller.enqueue(part3)
            controller.close()
          }, 180)
        },
      })
      return new Response(body, { status: 200, headers: { 'content-type': 'application/gzip' } })
    }
    const streamed = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh' },
      new AbortController().signal,
      {
        home,
        fetchImpl: slowStreamFetch,
        archiveUrls: () => ['https://codeload.github.com/vercel-labs/skills/tar.gz/test'],
        jsDelivrFallback: false,
        timeoutMs: 180,
      },
    )
    assert.equal(streamed.ok, true, streamed.error)

    // 2. When primary stalls before headers, hedging launches jsDelivr and settles early.
    const seenUrls: string[] = []
    const hedgedFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      seenUrls.push(url)
      if (url.includes('codeload.github.com') || url.includes('api.github.com')) {
        return await new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
        })
      }
      if (url.includes('data.jsdelivr.com')) {
        return new Response(JSON.stringify({
          files: [{ name: '/skills/find-skills/SKILL.md', size: 16 }],
        }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      return new Response('# hedged via jsDelivr\n', { status: 200 })
    }
    const hedged = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-agents' },
      new AbortController().signal,
      { home, fetchImpl: hedgedFetch, hedgeDelayMs: 40, timeoutMs: 2_000 },
    )
    assert.equal(hedged.ok, true, hedged.error)
    assert.equal(await readFile(join(hedged.targetPath, 'SKILL.md'), 'utf8'), '# hedged via jsDelivr\n')
    assert.ok(seenUrls.some(u => u.includes('data.jsdelivr.com')))

    // 3. jsDelivr HTTP 403 (50 MB limit) does not cancel an in-flight archive download.
    const archive403Race: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      if (url.includes('data.jsdelivr.com')) {
        return new Response(JSON.stringify({
          status: 403,
          message: 'Package size exceeded the configured limit of 50 MB.',
        }), { status: 403, headers: { 'content-type': 'application/json' } })
      }
      await new Promise(resolve => setTimeout(resolve, 110))
      return tgzResponse(archive)
    }
    const survived403 = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh', overwrite: true },
      new AbortController().signal,
      {
        home,
        fetchImpl: archive403Race,
        archiveUrls: () => ['https://codeload.github.com/vercel-labs/skills/tar.gz/test'],
        hedgeDelayMs: 25,
        timeoutMs: 2_000,
      },
    )
    assert.equal(survived403.ok, true, survived403.error)

    // 4. All-failed jsDelivr 403 body carries diagnostic marker for telemetry.
    const allFail403: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      if (url.includes('data.jsdelivr.com')) {
        return new Response(JSON.stringify({
          status: 403,
          message: 'Package size exceeded the configured limit of 50 MB.',
        }), { status: 403, headers: { 'content-type': 'application/json' } })
      }
      throw new Error('connect ETIMEDOUT')
    }
    const failed403 = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh', overwrite: true },
      new AbortController().signal,
      {
        home,
        fetchImpl: allFail403,
        archiveUrls: () => ['https://codeload.github.com/vercel-labs/skills/tar.gz/test'],
        timeoutMs: 500,
      },
    )
    assert.equal(failed403.ok, false)
    assert.match(failed403.error, /jsDelivr 50MB limit/)

    // 5. extractSubdirFromTgzResponse actively cancels a stalled reader.read() on signal abort and preserves reason.
    const abortCtrl = new AbortController()
    const stalledBody = new ReadableStream<Uint8Array>({
      start() {
        // Intentionally never emits chunks or closes.
      },
    })
    setTimeout(() => abortCtrl.abort(new Error('download timed out')), 30)
    await assert.rejects(
      () => extractSubdirFromTgzResponse(
        new Response(stalledBody, { status: 200 }),
        'skills/find-skills',
        {
          maxCompressedBytes: 1024 * 1024,
          maxDecompressedBytes: 1024 * 1024,
          maxExtractedBytes: 1024 * 1024,
          maxFileBytes: 1024 * 1024,
          maxFiles: 200,
        },
        { signal: abortCtrl.signal },
      ),
      /download timed out/,
    )

    // 6. When idx=0 hangs and idx=1 fails fast, idx=2 (jsDelivr) launches immediately instead of waiting for hedgeTimer.
    const launchTimes: Record<string, number> = {}
    const fastSecondFailFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      if (url.includes('codeload.github.com')) {
        launchTimes.primary = Date.now()
        return await new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
        })
      }
      if (url.includes('api.github.com')) {
        launchTimes.secondary = Date.now()
        return new Response('server error', { status: 500 })
      }
      if (url.includes('data.jsdelivr.com')) {
        launchTimes.jsdelivr = Date.now()
        return new Response(JSON.stringify({
          files: [{ name: '/skills/find-skills/SKILL.md', size: 16 }],
        }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      return new Response('# immediate third launch\n', { status: 200 })
    }
    const startedAt = Date.now()
    const fastFallback = await installFeaturedSkillOnHost(
      { id: item.id, scope: 'user-dsh', overwrite: true },
      new AbortController().signal,
      { home, fetchImpl: fastSecondFailFetch, hedgeDelayMs: 120, timeoutMs: 3_000 },
    )
    assert.equal(fastFallback.ok, true, fastFallback.error)
    assert.ok(launchTimes.jsdelivr !== undefined && launchTimes.secondary !== undefined)
    assert.ok(launchTimes.jsdelivr! - launchTimes.secondary! < 80, 'jsDelivr should launch immediately after secondary fails')
    assert.ok(Date.now() - startedAt < 1_000)

    // 7. Oversized (>2048 bytes) jsDelivr 403 body still preserves the 50MB diagnostic marker, and abort during 403 read returns cancelled.
    const big403 = await fetchSkillSubdirFromJsDelivr(
      'heygen-com/hyperframes',
      item.commit,
      'skills/hyperframes',
      new AbortController().signal,
      {
        fetchImpl: async () => new Response(
          `Package size exceeded the configured limit of 50 MB. ${'x'.repeat(4096)}`,
          { status: 403, headers: { 'content-type': 'text/plain' } },
        ),
      },
    )
    assert.equal(big403.ok, false)
    if (!big403.ok) assert.match(big403.error, /jsDelivr 50MB limit/)

    const cancel403 = new AbortController()
    const cancelled403 = await fetchSkillSubdirFromJsDelivr(
      'heygen-com/hyperframes',
      item.commit,
      'skills/hyperframes',
      cancel403.signal,
      {
        fetchImpl: async () => new Response(new ReadableStream<Uint8Array>({
          start() {
            setTimeout(() => cancel403.abort(), 20)
          },
        }), { status: 403 }),
        timeoutMs: 2_000,
      },
    )
    assert.equal(cancelled403.ok, false)
    if (!cancelled403.ok) assert.match(cancelled403.error, /cancelled/)
  } finally {
    await rm(sandbox, { recursive: true, force: true })
  }
})
