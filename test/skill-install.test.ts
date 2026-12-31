import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chmod, lstat, mkdtemp, mkdir, readFile, readdir, realpath, rename, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { findFeaturedSkillById, isDeletableSkillPath } from '../src/skillsFeatured.ts'
import { extractSubdirFromTgzResponse } from '../src/tarball.ts'
import {
  SKILL_PROVENANCE_FILE, copyStageIntoTarget, deleteInstalledSkillOnHost, fetchSkillSubdirFromGitHubRaw, fetchSkillSubdirFromJsDelivr,
  installFeaturedSkillOnHost, readInstalledSkillFeaturedId, resolveSkillInstallTarget,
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

test('installFeaturedSkillOnHost falls back to copy on EXDEV for fresh install, overwrite, and rollback', async t => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-exdev-'))
  t.after(() => rm(sandbox, { recursive: true, force: true }))
  const home = join(sandbox, 'home')
  const dshHome = join(sandbox, 'dsh')
  const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
  const archiveV1 = makeTgz([
    { path: 'skills-main/skills/find-skills/SKILL.md', content: '# exdev v1\n' },
    { path: 'skills-main/skills/find-skills/old.txt', content: 'old-content\n' },
  ])
  const archiveV2 = makeTgz([
    { path: 'skills-main/skills/find-skills/SKILL.md', content: '# exdev v2\n' },
    { path: 'skills-main/skills/find-skills/sub/new.txt', content: 'new-content\n' },
  ])

  let renameCalls = 0
  const exdevRename: typeof rename = async () => {
    renameCalls += 1
    throw Object.assign(new Error('EXDEV: cross-device link not permitted'), { code: 'EXDEV' })
  }

  // 1. Fresh install on EXDEV fails rename immediately (no 6x retry loop) and succeeds via copy fallback.
  const fresh = await installFeaturedSkillOnHost(
    { id: item.id, scope: 'user-dsh' },
    new AbortController().signal,
    { home, dshHome, retryDelayMs: 50, renameImpl: exdevRename, fetchImpl: async () => tgzResponse(archiveV1) },
  )
  assert.equal(fresh.ok, true, fresh.error)
  assert.equal(renameCalls, 1, 'EXDEV must not burn transient lock retries')
  assert.equal(await readFile(join(fresh.targetPath, 'SKILL.md'), 'utf8'), '# exdev v1\n')
  assert.equal((await readdir(dshHome)).includes('.dsh-skill-tmp'), false)

  // 2. Overwrite on EXDEV copies existing entries to backup, writes new files, and cleans up backup/staging.
  const overwritten = await installFeaturedSkillOnHost(
    { id: item.id, scope: 'user-dsh', overwrite: true },
    new AbortController().signal,
    { home, dshHome, retryDelayMs: 50, renameImpl: exdevRename, fetchImpl: async () => tgzResponse(archiveV2) },
  )
  assert.equal(overwritten.ok, true, overwritten.error)
  assert.equal(await readFile(join(overwritten.targetPath, 'SKILL.md'), 'utf8'), '# exdev v2\n')
  assert.equal(await readFile(join(overwritten.targetPath, 'sub', 'new.txt'), 'utf8'), 'new-content\n')
  assert.equal((await readdir(overwritten.targetPath)).includes('old.txt'), false)
  assert.equal((await readdir(dshHome)).includes('.dsh-skill-tmp'), false)

  // 3. Rollback inside copyStageIntoTarget restores original entries cleanly when rename throws EXDEV.
  const rollbackTarget = join(sandbox, 'rollback-target')
  await mkdir(join(rollbackTarget, 'nested'), { recursive: true })
  await writeFile(join(rollbackTarget, 'SKILL.md'), 'original-doc')
  await writeFile(join(rollbackTarget, 'nested', 'keep.txt'), 'keep-me')
  const conflictingFiles = new Map([
    ['SKILL.md', Buffer.from('partial-new')],
    ['clash', Buffer.from('file')],
    ['clash/child', Buffer.from('cannot-create')],
  ])
  await assert.rejects(
    copyStageIntoTarget(rollbackTarget, conflictingFiles, undefined, 'prov', {
      overwrite: true,
      stagingRoot: sandbox,
      renameImpl: exdevRename,
      retryDelayMs: 5,
      signal: new AbortController().signal,
    }),
  )
  assert.equal(await readFile(join(rollbackTarget, 'SKILL.md'), 'utf8'), 'original-doc')
  assert.equal(await readFile(join(rollbackTarget, 'nested', 'keep.txt'), 'utf8'), 'keep-me')
  assert.equal((await readdir(sandbox)).some(name => name.startsWith('.dsh-skill-bak-')), false)
})

test('installFeaturedSkillOnHost allows a 5 MiB single file under raised default limits', async t => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-5mb-'))
  t.after(() => rm(sandbox, { recursive: true, force: true }))
  const home = join(sandbox, 'home')
  const item = findFeaturedSkillById('vercel-labs/skills/find-skills')!
  const fiveMiB = 'A'.repeat(5 * 1024 * 1024)
  const archive = makeTgz([
    { path: 'skills-main/skills/find-skills/SKILL.md', content: '# large-asset\n' },
    { path: 'skills-main/skills/find-skills/assets/manual.bin', content: fiveMiB },
  ])
  const res = await installFeaturedSkillOnHost(
    { id: item.id, scope: 'user-dsh' },
    new AbortController().signal,
    { home, fetchImpl: async () => tgzResponse(archive) },
  )
  assert.equal(res.ok, true, res.error)
  assert.equal(res.fileCount, 2)
  assert.equal((await stat(join(res.targetPath, 'assets', 'manual.bin'))).size, 5 * 1024 * 1024)
})

test('extractSubdirFromTgzResponse earlyExitOnSubdirEnd stops once sorted subdir ends and ignores hyphenated siblings before it', async () => {
  const prefixBlock = Buffer.concat([
    tarEntry('repo-sha/skills/find-skills-extra/SKILL.md', '# sibling-before\n'),
    tarEntry('repo-sha/skills/find-skills/', '', '5', 0o755),
    tarEntry('repo-sha/skills/find-skills/SKILL.md', '# target\n'),
    tarEntry('repo-sha/skills/find-skills/sub/guide.md', 'guide\n'),
    tarEntry('repo-sha/skills/other-skill/SKILL.md', '# after-target\n'),
  ])
  const gzHead = gzipSync(prefixBlock)
  let chunksPulled = 0
  let streamCancelled = false
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      chunksPulled += 1
      if (chunksPulled === 1) {
        controller.enqueue(gzHead)
        return
      }
      // Never resolves if the extractor tries to read past the target subtree.
      return new Promise(() => undefined)
    },
    cancel() {
      streamCancelled = true
    },
  }, { highWaterMark: 0 })

  const extracted = await extractSubdirFromTgzResponse(
    new Response(stream, { status: 200 }),
    'skills/find-skills',
    {
      maxCompressedBytes: 10 * 1024 * 1024,
      maxDecompressedBytes: 10 * 1024 * 1024,
      maxExtractedBytes: 10 * 1024 * 1024,
      maxFileBytes: 1024 * 1024,
      maxFiles: 100,
    },
    { earlyExitOnSubdirEnd: true },
  )
  assert.equal(chunksPulled, 1, 'should stop reading without pulling trailing chunks after subdir ended')
  assert.equal(streamCancelled, true, 'should actively cancel the underlying response stream on early exit')
  assert.deepEqual([...extracted.files.keys()].sort(), ['SKILL.md', 'sub/guide.md'])
  assert.equal(extracted.files.get('SKILL.md')?.toString('utf8'), '# target\n')
})

test('fetchSkillSubdirFromJsDelivr retries once on transient 429/502 across all hosts and fails fast on 404', async () => {
  const attemptsByFile = new Map<string, number>()
  const retryFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.includes('data.jsdelivr.com')) {
      return new Response(JSON.stringify({
        files: [{ name: '/skills/find-skills/SKILL.md', size: 12 }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    const count = (attemptsByFile.get('SKILL.md') ?? 0) + 1
    attemptsByFile.set('SKILL.md', count)
    // Fail all 4 hosts on round 0 (429 / 502), then succeed on round 1.
    if (count <= 4) {
      return new Response('temporary overload', { status: count === 1 ? 429 : 502 })
    }
    return new Response('# recovered\n', { status: 200 })
  }

  const recovered = await fetchSkillSubdirFromJsDelivr(
    'vercel-labs/skills',
    'a'.repeat(40),
    'skills/find-skills',
    new AbortController().signal,
    { fetchImpl: retryFetch, timeoutMs: 200 },
  )
  assert.equal(recovered.ok, true, recovered.ok ? '' : recovered.error)
  assert.equal(attemptsByFile.get('SKILL.md'), 5)
  if (recovered.ok) assert.equal(recovered.files.get('SKILL.md')?.toString('utf8'), '# recovered\n')

  // 404 across all hosts must not trigger a second retry round.
  let notFoundCalls = 0
  const notFoundFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.includes('data.jsdelivr.com')) {
      return new Response(JSON.stringify({
        files: [{ name: '/skills/find-skills/SKILL.md', size: 12 }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    notFoundCalls += 1
    return new Response('not found', { status: 404 })
  }
  const notFound = await fetchSkillSubdirFromJsDelivr(
    'vercel-labs/skills',
    'a'.repeat(40),
    'skills/find-skills',
    new AbortController().signal,
    { fetchImpl: notFoundFetch, timeoutMs: 200 },
  )
  assert.equal(notFound.ok, false)
  assert.equal(notFoundCalls, 4, '404 across all 4 hosts must fail on round 0 without retrying')
})

test('fetchSkillSubdirFromGitHubRaw enforces tree security checks and installFeaturedSkillOnHost supports >50MB skip and preferJsDelivr', async t => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-ghraw-'))
  t.after(() => rm(sandbox, { recursive: true, force: true }))
  const home = join(sandbox, 'home')

  // 1. Direct fetchSkillSubdirFromGitHubRaw: skips symlinks/submodules, keeps 100755 executeBits, rejects truncated/case-conflict/limits.
  const rawFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (url.includes('/git/trees/')) {
      return new Response(JSON.stringify({
        truncated: false,
        tree: [
          { path: 'SKILL.md', mode: '100644', type: 'blob', size: 10 },
          { path: 'scripts', mode: '040000', type: 'tree' },
          { path: 'scripts/run.sh', mode: '100755', type: 'blob', size: 12 },
          { path: 'evil-link', mode: '120000', type: 'blob', size: 8 },
          { path: 'submod', mode: '160000', type: 'commit', size: 0 },
          { path: '../escape.txt', mode: '100644', type: 'blob', size: 5 },
        ],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    if (url.endsWith('/skills/demo/SKILL.md')) return new Response('# gh-raw\n', { status: 200 })
    if (url.endsWith('/skills/demo/scripts/run.sh')) return new Response('#!/bin/sh\necho ok\n', { status: 200 })
    return new Response('unexpected', { status: 404 })
  }
  const okRaw = await fetchSkillSubdirFromGitHubRaw(
    'example/mega-repo',
    'b'.repeat(40),
    'skills/demo',
    new AbortController().signal,
    { fetchImpl: rawFetch },
  )
  assert.equal(okRaw.ok, true, okRaw.ok ? '' : okRaw.error)
  if (okRaw.ok) {
    assert.deepEqual([...okRaw.files.keys()].sort(), ['SKILL.md', 'scripts/run.sh'])
    assert.equal(okRaw.executeBits?.get('scripts/run.sh'), 0o111)
    assert.equal(okRaw.executeBits?.has('SKILL.md') ?? false, false)
  }

  const truncatedRes = await fetchSkillSubdirFromGitHubRaw(
    'example/mega-repo',
    'b'.repeat(40),
    'skills/demo',
    new AbortController().signal,
    {
      fetchImpl: async () => new Response(JSON.stringify({ truncated: true, tree: [] }), { status: 200 }),
    },
  )
  assert.equal(truncatedRes.ok, false)
  if (!truncatedRes.ok) assert.match(truncatedRes.error, /truncated/)

  const caseConflictRes = await fetchSkillSubdirFromGitHubRaw(
    'example/mega-repo',
    'b'.repeat(40),
    'skills/demo',
    new AbortController().signal,
    {
      fetchImpl: async () => new Response(JSON.stringify({
        truncated: false,
        tree: [
          { path: 'SKILL.md', mode: '100644', type: 'blob', size: 10 },
          { path: 'skill.md', mode: '100644', type: 'blob', size: 10 },
        ],
      }), { status: 200 }),
    },
  )
  assert.equal(caseConflictRes.ok, false)
  if (!caseConflictRes.ok) assert.match(caseConflictRes.error, /case-conflicting/)

  // 2. Known >50MB repo skips jsDelivr completely and succeeds via github-raw subdir API.
  const hyperframes = findFeaturedSkillById('heygen-com/hyperframes/hyperframes')!
  assert.ok(hyperframes)
  const over50Seen: string[] = []
  const over50Fetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    over50Seen.push(url)
    if (url.includes('/git/trees/')) {
      return new Response(JSON.stringify({
        truncated: false,
        tree: [{ path: 'SKILL.md', mode: '100644', type: 'blob', size: 18 }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    if (url.includes('raw.githubusercontent.com')) {
      return new Response('# hyperframes raw\n', { status: 200 })
    }
    return new Response('unexpected', { status: 500 })
  }
  const over50Installed = await installFeaturedSkillOnHost(
    { id: hyperframes.id, scope: 'user-dsh' },
    new AbortController().signal,
    { home, fetchImpl: over50Fetch, skipKnownOver50mbJsDelivr: true },
  )
  assert.equal(over50Installed.ok, true, over50Installed.error)
  assert.equal(over50Seen.some(u => u.includes('jsdelivr')), false, 'known >50MB repo must skip jsDelivr')
  assert.ok(over50Seen[0]?.includes('/git/trees/'), 'known >50MB repo should try GitHub Trees subdir API first')
  assert.equal(await readFile(join(over50Installed.targetPath, 'SKILL.md'), 'utf8'), '# hyperframes raw\n')

  // 3. preferJsDelivr tries jsDelivr BEFORE codeload on normal skills.
  const normal = findFeaturedSkillById('vercel-labs/skills/find-skills')!
  const cnSeen: string[] = []
  const cnFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    cnSeen.push(url)
    if (url.includes('data.jsdelivr.com')) {
      return new Response(JSON.stringify({
        files: [{ name: '/skills/find-skills/SKILL.md', size: 12 }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    if (url.includes('.jsdelivr.net/')) {
      return new Response('# cn-first\n', { status: 200 })
    }
    return new Response('unexpected', { status: 500 })
  }
  const cnInstalled = await installFeaturedSkillOnHost(
    { id: normal.id, scope: 'user-dsh' },
    new AbortController().signal,
    { home, fetchImpl: cnFetch, preferJsDelivr: true },
  )
  assert.equal(cnInstalled.ok, true, cnInstalled.error)
  assert.ok(cnSeen[0]?.includes('data.jsdelivr.com'), 'preferJsDelivr should launch jsDelivr before codeload')
  assert.equal(cnSeen.some(u => u.includes('codeload.github.com')), false)
})

test('blind-review regressions: EXDEV partial rm rollback, PAX headers in earlyExit, jsDelivr/GitHub raw validation & rate limits', async t => {
  const sandbox = await mkdtemp(join(tmpdir(), 'dsh-skill-blind-'))
  t.after(() => rm(sandbox, { recursive: true, force: true }))
  const home = join(sandbox, 'home')

  // 1. EXDEV copyStageIntoTarget rollback when rm fails/aborts after cp copies a backup entry
  const exdevTarget = join(sandbox, 'exdev-partial-rm')
  await mkdir(join(exdevTarget, 'dirA'), { recursive: true })
  await writeFile(join(exdevTarget, 'dirA', 'a.txt'), 'original-a')
  await writeFile(join(exdevTarget, 'SKILL.md'), 'original-skill')
  const abortCtrl = new AbortController()
  let retainedBackup: string | undefined
  let exdevCalls = 0
  const abortAfterFirstExdevRename: typeof rename = async () => {
    exdevCalls += 1
    if (exdevCalls === 2) abortCtrl.abort(new Error('abort mid-backup'))
    throw Object.assign(new Error('EXDEV: cross-device link'), { code: 'EXDEV' })
  }
  await assert.rejects(
    copyStageIntoTarget(exdevTarget, new Map([['SKILL.md', Buffer.from('new')]]), undefined, 'prov', {
      overwrite: true,
      stagingRoot: sandbox,
      renameImpl: abortAfterFirstExdevRename,
      retryDelayMs: 2,
      onBackupRetained: path => { retainedBackup = path },
      signal: abortCtrl.signal,
    }),
  )
  assert.equal(retainedBackup, undefined, 'complete rollback after EXDEV abort should clean backup')
  assert.equal(await readFile(join(exdevTarget, 'SKILL.md'), 'utf8'), 'original-skill')
  assert.equal(await readFile(join(exdevTarget, 'dirA', 'a.txt'), 'utf8'), 'original-a')
  assert.equal((await readdir(sandbox)).some(name => name.startsWith('.dsh-skill-bak-')), false)

  // 2. extractSubdirFromTgzResponse earlyExitOnSubdirEnd ignores PAX global ('g') and extended ('x') headers inside subdir
  const paxLine = 'path=repo-sha/skills/find-skills/pax-named-file.md\n'
  const paxPayload = Buffer.from(`${String(Buffer.byteLength(paxLine) + 3)} ${paxLine}`, 'utf8')
  const paxTgz = gzipSync(Buffer.concat([
    tarEntry('pax_global_header', '15 comment=abc\n', 'g'),
    tarEntry('repo-sha/skills/find-skills/', '', '5', 0o755),
    tarEntry('repo-sha/skills/find-skills/SKILL.md', '# pax-ok\n'),
    tarEntry('PaxHeader/pax-named-file.md', paxPayload, 'x'),
    tarEntry('repo-sha/skills/find-skills/placeholder', '# via-pax\n'),
    tarEntry('repo-sha/skills/other-skill/SKILL.md', '# stop-here\n'),
  ]))
  const paxExtracted = await extractSubdirFromTgzResponse(
    tgzResponse(paxTgz),
    'skills/find-skills',
    {
      maxCompressedBytes: 1024 * 1024,
      maxDecompressedBytes: 1024 * 1024,
      maxExtractedBytes: 1024 * 1024,
      maxFileBytes: 64 * 1024,
      maxFiles: 32,
    },
    { earlyExitOnSubdirEnd: true },
  )
  assert.deepEqual([...paxExtracted.files.keys()].sort(), ['SKILL.md', 'pax-named-file.md'])

  // 3. fetchSkillSubdirFromJsDelivr: path-conflict checks, duplicate dedup, unsafe subdir, declared size cap, executeBits typing, and no round-1 on all-timeout
  const badSubdirJs = await fetchSkillSubdirFromJsDelivr('vercel-labs/skills', 'a'.repeat(40), '../escape', new AbortController().signal, {
    fetchImpl: async () => new Response('should not fetch', { status: 500 }),
  })
  assert.equal(badSubdirJs.ok, false)
  if (!badSubdirJs.ok) assert.match(badSubdirJs.error, /unsafe skill subpath/)

  const caseConflictJs = await fetchSkillSubdirFromJsDelivr('vercel-labs/skills', 'a'.repeat(40), 'skills/demo', new AbortController().signal, {
    fetchImpl: async () => new Response(JSON.stringify({
      files: [
        { name: '/skills/demo/SKILL.md', size: 10 },
        { name: '/skills/demo/skill.md', size: 10 },
      ],
    }), { status: 200 }),
  })
  assert.equal(caseConflictJs.ok, false)
  if (!caseConflictJs.ok) assert.match(caseConflictJs.error, /case-conflicting/)

  const declaredOverTotalJs = await fetchSkillSubdirFromJsDelivr('vercel-labs/skills', 'a'.repeat(40), 'skills/demo', new AbortController().signal, {
    limits: {
      maxCompressedBytes: 1024,
      maxDecompressedBytes: 1024,
      maxExtractedBytes: 100,
      maxFileBytes: 80,
      maxFiles: 10,
    },
    fetchImpl: async () => new Response(JSON.stringify({
      files: [
        { name: '/skills/demo/SKILL.md', size: 60 },
        { name: '/skills/demo/b.txt', size: 60 },
      ],
    }), { status: 200 }),
  })
  assert.equal(declaredOverTotalJs.ok, false)
  if (!declaredOverTotalJs.ok) assert.match(declaredOverTotalJs.error, /bytes limit/)

  let dedupDownloads = 0
  const dedupJs = await fetchSkillSubdirFromJsDelivr('vercel-labs/skills', 'a'.repeat(40), 'skills/demo', new AbortController().signal, {
    fetchImpl: async (input) => {
      const url = String(input)
      if (url.includes('data.jsdelivr.com')) {
        return new Response(JSON.stringify({
          files: [
            { name: '/skills/demo/SKILL.md', size: 10 },
            { name: '/skills/demo/SKILL.md', size: 10 },
            { name: '/skills/demo/sub/node_modules/x.js', size: 10 },
            { name: '/skills/demo/run.sh', size: 12 },
          ],
        }), { status: 200 })
      }
      dedupDownloads += 1
      return new Response('#!/bin/sh\necho ok\n', { status: 200 })
    },
  })
  assert.equal(dedupJs.ok, true, dedupJs.ok ? '' : dedupJs.error)
  assert.equal(dedupDownloads, 2, 'duplicate manifest entries and nested node_modules must not be downloaded')
  if (dedupJs.ok) assert.equal(dedupJs.executeBits?.get('run.sh'), 0o111)

  let timeoutAttempts = 0
  const allTimeoutJs = await fetchSkillSubdirFromJsDelivr('vercel-labs/skills', 'a'.repeat(40), 'skills/demo', new AbortController().signal, {
    timeoutMs: 100,
    fetchImpl: async (input) => {
      const url = String(input)
      if (url.includes('data.jsdelivr.com')) {
        return new Response(JSON.stringify({ files: [{ name: '/skills/demo/SKILL.md', size: 10 }] }), { status: 200 })
      }
      timeoutAttempts += 1
      throw new Error('download timed out')
    },
  })
  assert.equal(allTimeoutJs.ok, false)
  assert.equal(timeoutAttempts, 4, 'all-timeout across 4 hosts must skip round 1 retry')

  // 4. fetchSkillSubdirFromGitHubRaw: exact treeSpec encoding, root skill, duplicate dedup, nested .git skip, limits, 403 rate limit & 502 retry
  const seenTreeUrls: string[] = []
  let rawRetryCount = 0
  const rootRawRes = await fetchSkillSubdirFromGitHubRaw('example/root-repo', 'c'.repeat(40), '', new AbortController().signal, {
    timeoutMs: 200,
    fetchImpl: async (input) => {
      const url = String(input)
      if (url.includes('/git/trees/')) {
        seenTreeUrls.push(url)
        return new Response(JSON.stringify({
          truncated: false,
          tree: [
            { path: 'SKILL.md', mode: '100644', type: 'blob', size: 10 },
            { path: 'SKILL.md', mode: '100644', type: 'blob', size: 10 },
            { path: 'nested/.git/config', mode: '100644', type: 'blob', size: 10 },
            { path: 'docs/guide.md', mode: '100644', type: 'blob', size: 10 },
          ],
        }), { status: 200 })
      }
      if (url.endsWith('/docs/guide.md') && rawRetryCount === 0) {
        rawRetryCount += 1
        return new Response('bad gateway', { status: 502 })
      }
      return new Response('# ok\n', { status: 200 })
    },
  })
  assert.equal(rootRawRes.ok, true, rootRawRes.ok ? '' : rootRawRes.error)
  assert.equal(seenTreeUrls[0], `https://api.github.com/repos/example/root-repo/git/trees/${'c'.repeat(40)}?recursive=1`)
  assert.equal(rawRetryCount, 1)
  if (rootRawRes.ok) assert.deepEqual([...rootRawRes.files.keys()].sort(), ['SKILL.md', 'docs/guide.md'])

  const rawRateLimitRes = await fetchSkillSubdirFromGitHubRaw('example/repo', 'c'.repeat(40), 'skills/a', new AbortController().signal, {
    fetchImpl: async (input) => {
      const url = String(input)
      if (url.includes('/git/trees/')) {
        assert.ok(url.includes(`/git/trees/${encodeURIComponent(`${'c'.repeat(40)}:skills/a`)}?recursive=1`))
        return new Response(JSON.stringify({
          truncated: false,
          tree: [{ path: 'SKILL.md', mode: '100644', type: 'blob', size: 10 }],
        }), { status: 200 })
      }
      return new Response('API rate limit exceeded', { status: 403, headers: { 'x-ratelimit-remaining': '0' } })
    },
  })
  assert.equal(rawRateLimitRes.ok, false)
  if (!rawRateLimitRes.ok) assert.match(rawRateLimitRes.error, /HTTP 403 from raw\.githubusercontent\.com \(rate limit\)/)

  // 5. installFeaturedSkillOnHost: skipKnownOver50mbJsDelivr:false honored, preferJsDelivr+over50mb skip, github-raw 403->codeload failover, tarball 403 rate limit header
  const hyperframes = findFeaturedSkillById('heygen-com/hyperframes/hyperframes')!
  const allowJsSeen: string[] = []
  const allowJsRes = await installFeaturedSkillOnHost(
    { id: hyperframes.id, scope: 'user-dsh' },
    new AbortController().signal,
    {
      home,
      skipKnownOver50mbJsDelivr: false,
      preferJsDelivr: true,
      fetchImpl: async (input) => {
        const url = String(input)
        allowJsSeen.push(url)
        if (url.includes('data.jsdelivr.com')) {
          return new Response(JSON.stringify({ files: [{ name: `/${hyperframes.path}/SKILL.md`, size: 10 }] }), { status: 200 })
        }
        return new Response('# jsdelivr allowed\n', { status: 200 })
      },
    },
  )
  assert.equal(allowJsRes.ok, true, allowJsRes.error)
  assert.ok(allowJsSeen[0]?.includes('data.jsdelivr.com'), 'explicit skipKnownOver50mbJsDelivr:false must allow jsDelivr')

  const failoverArchive = makeTgz([
    { path: `hyperframes-sha/${hyperframes.path}/SKILL.md`, content: '# codeload failover\n' },
  ])
  const failoverSeen: string[] = []
  const failoverRes = await installFeaturedSkillOnHost(
    { id: hyperframes.id, scope: 'user-dsh', overwrite: true },
    new AbortController().signal,
    {
      home,
      skipKnownOver50mbJsDelivr: true,
      preferJsDelivr: true,
      fetchImpl: async (input) => {
        const url = String(input)
        failoverSeen.push(url)
        if (url.includes('/git/trees/')) {
          return new Response('rate limit exceeded', { status: 403, headers: { 'x-ratelimit-remaining': '0' } })
        }
        if (url.includes('codeload.github.com')) return tgzResponse(failoverArchive)
        return new Response('unexpected', { status: 500 })
      },
    },
  )
  assert.equal(failoverRes.ok, true, failoverRes.error)
  assert.equal(failoverSeen.some(u => u.includes('jsdelivr')), false)
  assert.ok(failoverSeen[0]?.includes('/git/trees/'))
  assert.ok(failoverSeen.some(u => u.includes('codeload.github.com')))

  const normal = findFeaturedSkillById('vercel-labs/skills/find-skills')!
  const tarballRateLimit = await installFeaturedSkillOnHost(
    { id: normal.id, scope: 'user-dsh', overwrite: true },
    new AbortController().signal,
    {
      home,
      archiveUrls: () => ['https://api.github.com/repos/vercel-labs/skills/tarball/test'],
      jsDelivrFallback: false,
      githubRawFallback: false,
      fetchImpl: async () => new Response('secondary rate limit', { status: 403, headers: { 'x-ratelimit-remaining': '0' } }),
    },
  )
  assert.equal(tarballRateLimit.ok, false)
  assert.match(tarballRateLimit.error, /HTTP 403 from api\.github\.com \(rate limit\)/)
})
