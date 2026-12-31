/**
 * Host-side direct installer for curated Agent Skills.
 *
 * Only installs allowlisted entries from {@link FEATURED_SKILLS} by streaming
 * the verified GitHub repository tarball, extracting strictly regular files
 * under the skill's verified subpath (rejecting symlinks and traversal),
 * checking that a root `SKILL.md` is present, and atomically committing into
 * the chosen DSH target directory:
 * - `user-dsh`: `~/.dsh/skills/<name>` (default)
 * - `user-agents`: `~/.agents/skills/<name>` (shared across `.agents` tools)
 * - `project-dsh`: `<projectDir>/.dsh/skills/<name>` (project-scoped)
 */
import { randomBytes } from 'node:crypto'
import { chmod, cp, lstat, mkdir, mkdtemp, readdir, readFile, readlink, realpath, rename, rm, rmdir, stat, symlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { hasUnsafeTextChars } from './aiSanitize.ts'
import type {
  DeleteInstalledSkillRequest,
  DeleteInstalledSkillResult,
  FeaturedSkillInstallScope,
  InstallFeaturedSkillRequest,
  InstallFeaturedSkillResult,
} from './contract.ts'
import {
  findFeaturedSkillByExactId, findFeaturedSkillById, findFeaturedSkillBySource, isDeletableSkillPath,
  type FeaturedSkill,
} from './skillsFeatured.ts'
import { extractSubdirFromTgzResponse, type SubdirExtractLimits } from './tarball.ts'

/** Strict directory-name pattern for installed skill folders (single path segment). */
export const SAFE_SKILL_DIR_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/
/** Provenance marker written inside curated skills installed by `dsh-market-pro`. */
export const SKILL_PROVENANCE_FILE = '.dsh-market-pro.json'

const MAX_PROVENANCE_BYTES = 16 * 1024
const MAX_SKILL_LOCK_BYTES = 1024 * 1024

/** One entry parsed from `~/.agents/.skill-lock.json` (written by `npx skills`). */
export interface AgentsSkillLockEntry {
  readonly source: string
  readonly skillPath?: string
}

/** Read `~/.agents/.skill-lock.json` once per listing to verify `npx skills`-installed provenance. */
export async function readAgentsSkillLock(home: string = homedir()): Promise<ReadonlyMap<string, AgentsSkillLockEntry>> {
  const lockPath = join(agentsHome(home), '.skill-lock.json')
  try {
    const info = await stat(lockPath)
    if (!info.isFile() || info.size > MAX_SKILL_LOCK_BYTES) return new Map()
    const raw = await readFile(lockPath, 'utf8')
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return new Map()
    const skills = (parsed as { skills?: unknown }).skills
    if (skills === null || typeof skills !== 'object' || Array.isArray(skills)) return new Map()
    const out = new Map<string, AgentsSkillLockEntry>()
    for (const [key, value] of Object.entries(skills as Record<string, unknown>)) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) continue
      const source = (value as { source?: unknown }).source
      const skillPath = (value as { skillPath?: unknown }).skillPath
      if (typeof source !== 'string' || source.trim() === '') continue
      out.set(key.trim().toLowerCase(), {
        source: source.trim(),
        ...(typeof skillPath === 'string' && skillPath.trim() !== '' ? { skillPath: skillPath.trim() } : {}),
      })
    }
    return out
  } catch {
    return new Map()
  }
}

function isInsideDir(root: string, target: string): boolean {
  const rel = relative(resolve(root), resolve(target))
  return rel !== '' && rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\') && !isAbsolute(rel)
}

const skillTargetLocks = new Map<string, Promise<void>>()

async function withSkillTargetLock<T>(targetPath: string, task: () => Promise<T>): Promise<T> {
  const key = process.platform === 'win32' ? resolve(targetPath).toLowerCase() : resolve(targetPath)
  const previous = skillTargetLocks.get(key) ?? Promise.resolve()
  const run = previous.then(task, task)
  const settled = run.then(() => undefined, () => undefined)
  skillTargetLocks.set(key, settled)
  try {
    return await run
  } finally {
    if (skillTargetLocks.get(key) === settled) skillTargetLocks.delete(key)
  }
}

async function assertNoSymlinkDirs(paths: readonly string[]): Promise<void> {
  for (const dirPath of paths) {
    try {
      const info = await lstat(dirPath)
      if (info.isSymbolicLink() || !info.isDirectory()) {
        throw new Error(`refusing to install through non-directory or symlink path: ${dirPath}`)
      }
    } catch (error) {
      if (errorCodeOf(error) === 'ENOENT') continue
      throw error
    }
  }
}

export function isInsideAgentsUserSkills(skillDir: string, home: string = homedir()): boolean {
  const agentsSkillsRoot = join(agentsHome(home), 'skills')
  const normalizedTarget = resolve(skillDir)
  const rel = relative(agentsSkillsRoot, normalizedTarget)
  if (rel === '' || rel === '..' || rel.startsWith('../') || rel.startsWith('..\\') || isAbsolute(rel)) return false
  return !rel.includes('/') && !rel.includes('\\')
}

/**
 * Resolve the verified curated `featuredId` (`owner/repo/skillId`) for an
 * installed skill directory on disk, or `undefined` when no provenance matches.
 */
export async function readInstalledSkillFeaturedId(
  skillDir: string,
  skillName: string,
  options: {
    readonly source?: string
    readonly home?: string
    readonly agentsLock?: ReadonlyMap<string, AgentsSkillLockEntry>
  } = {},
): Promise<string | undefined> {
  const trimmedName = skillName.trim()
  if (skillDir.trim() === '' || trimmedName === '') return undefined
  const markerPath = join(skillDir, SKILL_PROVENANCE_FILE)
  try {
    const info = await stat(markerPath)
    if (info.isFile() && info.size <= MAX_PROVENANCE_BYTES) {
      const parsed: unknown = JSON.parse(await readFile(markerPath, 'utf8'))
      if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const featuredId = (parsed as { featuredId?: unknown }).featuredId
        if (typeof featuredId === 'string') {
          const item = findFeaturedSkillByExactId(featuredId)
          if (item !== undefined
            && (item.name.toLowerCase() === trimmedName.toLowerCase()
              || item.skillId.toLowerCase() === trimmedName.toLowerCase())) {
            return item.id
          }
        }
      }
    }
  } catch {
    // Missing or unreadable marker; fall through to `.skill-lock.json` for `.agents/skills` only.
  }

  const home = options.home ?? homedir()
  if (options.source === 'user-agents' || isInsideAgentsUserSkills(skillDir, home)) {
    const lock = options.agentsLock ?? await readAgentsSkillLock(home)
    const entry = lock.get(basename(skillDir).trim().toLowerCase()) ?? lock.get(trimmedName.toLowerCase())
    if (entry !== undefined) {
      const matched = findFeaturedSkillBySource(entry.source, trimmedName, entry.skillPath)
      if (matched !== undefined) return matched.id
    }
  }
  return undefined
}

const DEFAULT_HEADER_TIMEOUT_MS = 10_000
const DEFAULT_IDLE_TIMEOUT_MS = 15_000
const DEFAULT_TOTAL_TIMEOUT_MS = 180_000
const DEFAULT_HEDGE_DELAY_MS = 2_500
const DEFAULT_BODY_HEDGE_DELAY_MS = 8_000
const JSDELIVR_DATA_API_BASE = 'https://data.jsdelivr.com/v1/packages/gh'
const JSDELIVR_FILE_HOSTS = [
  'fastly.jsdelivr.net',
  'gcore.jsdelivr.net',
  'testingcf.jsdelivr.net',
  'cdn.jsdelivr.net',
] as const
const JSDELIVR_CONCURRENCY = 6
const MAX_JSDELIVR_MANIFEST_BYTES = 4 * 1024 * 1024
const GITHUB_API_BASE = 'https://api.github.com'
const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com'
const GITHUB_RAW_CONCURRENCY = 6
const MAX_GITHUB_TREE_BYTES = 4 * 1024 * 1024
const DEFAULT_EXTRACT_LIMITS: SubdirExtractLimits = {
  maxCompressedBytes: 256 * 1024 * 1024,
  maxDecompressedBytes: 512 * 1024 * 1024,
  maxExtractedBytes: 64 * 1024 * 1024,
  maxFileBytes: 8 * 1024 * 1024,
  maxFiles: 2_000,
}

interface RequestTimeouts {
  readonly headerTimeoutMs: number
  readonly idleTimeoutMs: number
  readonly totalTimeoutMs: number
}

function resolveRequestTimeouts(timeoutMs?: number): RequestTimeouts {
  if (timeoutMs !== undefined) {
    return {
      headerTimeoutMs: timeoutMs,
      idleTimeoutMs: timeoutMs,
      totalTimeoutMs: Math.max(timeoutMs * 4, timeoutMs),
    }
  }
  return {
    headerTimeoutMs: DEFAULT_HEADER_TIMEOUT_MS,
    idleTimeoutMs: DEFAULT_IDLE_TIMEOUT_MS,
    totalTimeoutMs: DEFAULT_TOTAL_TIMEOUT_MS,
  }
}

function createRequestDeadline(parentSignal: AbortSignal, timeouts: RequestTimeouts): {
  readonly signal: AbortSignal
  markProgress(): void
  dispose(): void
} {
  const controller = new AbortController()
  const onParentAbort = (): void => { controller.abort(parentSignal.reason) }
  if (parentSignal.aborted) {
    controller.abort(parentSignal.reason)
  } else {
    parentSignal.addEventListener('abort', onParentAbort, { once: true })
  }
  let stageTimer: ReturnType<typeof setTimeout> | undefined
  const totalTimer = setTimeout(() => {
    controller.abort(new Error('download timed out'))
  }, timeouts.totalTimeoutMs)
  const resetStageTimer = (ms: number): void => {
    if (stageTimer !== undefined) clearTimeout(stageTimer)
    if (controller.signal.aborted) return
    stageTimer = setTimeout(() => {
      controller.abort(new Error('download timed out'))
    }, ms)
  }
  resetStageTimer(timeouts.headerTimeoutMs)
  return {
    signal: controller.signal,
    markProgress() {
      resetStageTimer(timeouts.idleTimeoutMs)
    },
    dispose() {
      if (stageTimer !== undefined) clearTimeout(stageTimer)
      clearTimeout(totalTimer)
      parentSignal.removeEventListener('abort', onParentAbort)
    },
  }
}

const SCRIPT_PATH_PATTERN = /(^|\/)scripts?\//i
const SCRIPT_EXT_PATTERN = /\.(?:sh|bash|zsh|ps1|bat|cmd|py|js|mjs|cjs|ts)$/i

/** Build the ordered GitHub archive tarball URLs for one verified `owner/repo`. */
export function skillArchiveUrls(source: string, commit: string): readonly string[] {
  return [
    `https://codeload.github.com/${source}/tar.gz/${commit}`,
    `https://api.github.com/repos/${source}/tarball/${commit}`,
  ]
}

export type SkillTargetResolution =
  | { readonly ok: true; readonly rootDir: string; readonly targetPath: string; readonly projectDir?: string }
  | { readonly ok: false; readonly code: 'invalid-project-dir' | 'invalid-skill'; readonly error: string }

/** Resolve and validate the target directory for one curated skill + scope. */
export function resolveSkillInstallTarget(
  item: FeaturedSkill,
  scope: FeaturedSkillInstallScope,
  projectDir: string | undefined,
  home: string = homedir(),
  dshHome?: string,
): SkillTargetResolution {
  if (!SAFE_SKILL_DIR_NAME.test(item.name)) {
    return { ok: false, code: 'invalid-skill', error: `invalid skill directory name "${item.name}"` }
  }
  let rootDir: string
  let normalizedProjectDir: string | undefined
  if (scope === 'user-dsh') {
    const cleanDshHome = dshHome?.trim() ?? ''
    rootDir = cleanDshHome !== '' ? join(resolve(cleanDshHome), 'skills') : join(home, '.dsh', 'skills')
  } else if (scope === 'user-agents') {
    rootDir = join(agentsHome(home), 'skills')
  } else {
    const trimmed = projectDir?.trim() ?? ''
    if (trimmed === '' || trimmed.length > 4096 || hasUnsafeTextChars(trimmed) || !isAbsolute(trimmed)) {
      return { ok: false, code: 'invalid-project-dir', error: 'project directory must be a valid absolute path' }
    }
    normalizedProjectDir = resolve(trimmed)
    rootDir = join(normalizedProjectDir, '.dsh', 'skills')
  }
  const targetPath = join(rootDir, item.name)
  const rel = relative(rootDir, targetPath)
  if (rel !== item.name || rel.includes('/') || rel.includes('\\') || rel === '..') {
    return { ok: false, code: 'invalid-skill', error: 'resolved skill target escaped the skills root' }
  }
  return {
    ok: true,
    rootDir,
    targetPath,
    ...(normalizedProjectDir === undefined ? {} : { projectDir: normalizedProjectDir }),
  }
}

const DEFAULT_FS_RETRY_DELAYS_MS = [100, 200, 400, 600, 800, 1000] as const

function isTransientLockError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null | undefined)?.code
  return code === 'EPERM' || code === 'EBUSY' || code === 'EACCES'
}

function isRenameFallbackError(error: unknown): boolean {
  return isTransientLockError(error) || errorCodeOf(error) === 'EXDEV'
}

function errorCodeOf(error: unknown): string {
  const code = (error as { code?: unknown } | null | undefined)?.code
  return typeof code === 'string' ? code : ''
}

function fsRetryDelays(retryDelayMs?: number): readonly number[] {
  if (retryDelayMs === undefined) return DEFAULT_FS_RETRY_DELAYS_MS
  return DEFAULT_FS_RETRY_DELAYS_MS.map((_, i) => retryDelayMs * (i + 1))
}

function agentsHome(home: string): string {
  const configured = process.env.DSH_AGENTS_HOME?.trim()
  if (!configured) return resolve(home, '.agents')
  if (configured === '~') return resolve(home)
  if (/^~[\\/]/.test(configured)) return resolve(home, configured.slice(2))
  return resolve(configured)
}

export function customSkillRoots(dshHome?: string): readonly string[] {
  const roots = dshHome?.trim() ? [join(resolve(dshHome.trim()), 'skills')] : []
  if (process.env.DSH_AGENTS_HOME?.trim()) roots.push(join(agentsHome(homedir()), 'skills'))
  return roots
}

function abortErrorOf(signal: AbortSignal): Error {
  return signal.reason instanceof Error ? signal.reason : new Error('installation cancelled')
}

async function delayWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw abortErrorOf(signal)
  await new Promise<void>((resolveDelay, rejectDelay) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolveDelay()
    }, ms)
    const onAbort = (): void => {
      clearTimeout(timer)
      rejectDelay(abortErrorOf(signal!))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

async function makeWritableRecursive(target: string): Promise<void> {
  try {
    const info = await lstat(target)
    if (info.isSymbolicLink()) return
    await chmod(target, info.isDirectory() ? (info.mode | 0o700) : (info.mode | 0o200)).catch(() => undefined)
    if (!info.isDirectory()) return
    const entries = await readdir(target)
    for (const entry of entries) {
      await makeWritableRecursive(join(target, entry))
    }
  } catch {
    // Best-effort permission relaxation before cleanup or overwrite.
  }
}

async function renameWithRetry(
  from: string,
  to: string,
  options: { readonly retryDelayMs?: number; readonly renameFn?: typeof rename; readonly signal?: AbortSignal } = {},
): Promise<void> {
  const fn = options.renameFn ?? rename
  const delays = fsRetryDelays(options.retryDelayMs)
  let lastError: unknown
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    if (options.signal?.aborted) throw abortErrorOf(options.signal)
    try {
      await fn(from, to)
      return
    } catch (error) {
      lastError = error
      if (options.signal?.aborted) throw abortErrorOf(options.signal)
      if (!isTransientLockError(error) || attempt === delays.length) throw error
      if (attempt === 0) await makeWritableRecursive(from)
      await delayWithSignal(delays[attempt]!, options.signal)
    }
  }
  throw lastError
}

async function rmWithRetry(
  target: string,
  options: { readonly recursive?: boolean; readonly force?: boolean; readonly retryDelayMs?: number; readonly signal?: AbortSignal } = {},
): Promise<void> {
  const delays = fsRetryDelays(options.retryDelayMs)
  let lastError: unknown
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    if (options.signal?.aborted) throw abortErrorOf(options.signal)
    try {
      await rm(target, { recursive: options.recursive ?? false, force: options.force ?? false })
      return
    } catch (error) {
      lastError = error
      if (options.signal?.aborted) throw abortErrorOf(options.signal)
      if (!isTransientLockError(error) || attempt === delays.length) throw error
      if (attempt === 0) await makeWritableRecursive(target)
      await delayWithSignal(delays[attempt]!, options.signal)
    }
  }
  throw lastError
}

async function writeSkillTreeFiles(
  destDir: string,
  files: ReadonlyMap<string, Buffer>,
  executeBits: ReadonlyMap<string, number> | undefined,
  provenance: string,
  signal: AbortSignal,
): Promise<void> {
  for (const [relPath, content] of files) {
    signal.throwIfAborted()
    const destFile = resolve(destDir, relPath)
    if (!isInsideDir(destDir, destFile)) {
      throw new Error(`unsafe extracted file path "${relPath}"`)
    }
    await mkdir(dirname(destFile), { recursive: true })
    await writeFile(destFile, content, { mode: 0o666 | (executeBits?.get(relPath) ?? 0) })
  }
  signal.throwIfAborted()
  await writeFile(join(destDir, SKILL_PROVENANCE_FILE), provenance, 'utf8')
}

async function moveEntryWithExdevFallback(
  from: string,
  to: string,
  options: {
    readonly retryDelayMs?: number
    readonly renameFn?: typeof rename
    readonly signal?: AbortSignal
    readonly onBackupCopied?: () => void
  },
): Promise<void> {
  try {
    await renameWithRetry(from, to, options)
  } catch (error) {
    if (options.signal?.aborted || errorCodeOf(error) !== 'EXDEV') throw error
    try {
      await cp(from, to, { recursive: true, verbatimSymlinks: true, force: false, errorOnExist: true })
    } catch (copyError) {
      await rmWithRetry(to, { recursive: true, force: true, retryDelayMs: options.retryDelayMs }).catch(() => undefined)
      throw copyError
    }
    if (options.signal?.aborted) {
      await rmWithRetry(to, { recursive: true, force: true, retryDelayMs: options.retryDelayMs }).catch(() => undefined)
      throw abortErrorOf(options.signal)
    }
    options.onBackupCopied?.()
    await rmWithRetry(from, {
      recursive: true,
      force: true,
      retryDelayMs: options.retryDelayMs,
      signal: options.signal,
    })
  }
}

export async function copyStageIntoTarget(
  targetPath: string,
  files: ReadonlyMap<string, Buffer>,
  executeBits: ReadonlyMap<string, number> | undefined,
  provenance: string,
  options: {
    readonly overwrite: boolean
    readonly stagingRoot: string
    readonly onBackupRetained?: (path: string) => void
    readonly renameImpl?: typeof rename
    readonly retryDelayMs?: number
    readonly signal: AbortSignal
  },
): Promise<void> {
  const { signal, retryDelayMs } = options
  signal.throwIfAborted()
  const existing = await lstat(targetPath).catch(error => {
    if (errorCodeOf(error) !== 'ENOENT') throw error
    return undefined
  })
  if (existing && !options.overwrite) {
    throw Object.assign(new Error(`skill directory already exists at ${targetPath}`), { code: 'EEXIST' })
  }

  // Windows may lock the directory itself while allowing its children to move.
  const isSymlink = existing?.isSymbolicLink() === true
  const keepRoot = !isSymlink && existing?.isDirectory() === true
  const renameOptions = { retryDelayMs, renameFn: options.renameImpl }
  const copyOptions = { verbatimSymlinks: true, force: false, errorOnExist: true }
  const backup = existing && !isSymlink ? await mkdtemp(join(options.stagingRoot, '.dsh-skill-bak-')) : undefined
  const moved: string[] = []
  let partialExdevEntry: string | undefined
  let replacedFile = false
  let savedSymlink: { readonly target: string; readonly isDir: boolean } | undefined
  let replacedSymlink = false
  let writing = false
  try {
    if (backup && keepRoot) {
      if ((existing.mode & 0o700) !== 0o700) await chmod(targetPath, existing.mode | 0o700)
      for (const name of await readdir(targetPath)) {
        await moveEntryWithExdevFallback(join(targetPath, name), join(backup, name), {
          ...renameOptions,
          signal,
          onBackupCopied: () => { partialExdevEntry = name },
        })
        partialExdevEntry = undefined
        moved.push(name)
      }
    } else if (backup) {
      await cp(targetPath, join(backup, 'original'), copyOptions)
      await rmWithRetry(targetPath, { retryDelayMs })
      replacedFile = true
    } else if (isSymlink) {
      const linkTarget = await readlink(targetPath)
      const isDir = process.platform === 'win32'
        ? await stat(targetPath).then(info => info.isDirectory(), () => false)
        : false
      savedSymlink = { target: linkTarget, isDir }
      await rmWithRetry(targetPath, { retryDelayMs })
      replacedSymlink = true
    }
    if (!keepRoot) await mkdir(targetPath)
    writing = true
    await writeSkillTreeFiles(targetPath, files, executeBits, provenance, signal)
  } catch (error) {
    if (writing) {
      const partial = keepRoot ? await readdir(targetPath).catch(error => {
        console.warn('[dsh-market-pro] could not list partial skill files', targetPath, error)
        return []
      }) : ['']
      for (const name of partial) {
        const path = join(targetPath, name)
        await rmWithRetry(path, { recursive: true, force: true, retryDelayMs }).catch(error => {
          console.warn('[dsh-market-pro] could not remove partial skill entry', path, error)
        })
      }
    }
    if (replacedSymlink && savedSymlink) {
      try {
        await symlink(
          savedSymlink.target,
          targetPath,
          process.platform === 'win32' && savedSymlink.isDir ? 'junction' : undefined,
        )
      } catch (rollbackError) {
        console.warn('[dsh-market-pro] could not restore skill symlink', targetPath, savedSymlink.target, rollbackError)
      }
    }
    if (backup) {
      let incomplete = false
      if (partialExdevEntry !== undefined) {
        const partialTarget = join(targetPath, partialExdevEntry)
        const partialBackup = join(backup, partialExdevEntry)
        try {
          await rmWithRetry(partialTarget, { recursive: true, force: true, retryDelayMs })
          await moveEntryWithExdevFallback(partialBackup, partialTarget, renameOptions)
        } catch {
          incomplete = true
        }
      }
      for (const name of moved) {
        await moveEntryWithExdevFallback(join(backup, name), join(targetPath, name), renameOptions).catch(() => { incomplete = true })
      }
      if (replacedFile) {
        const original = join(backup, 'original')
        try {
          await cp(original, targetPath, copyOptions)
          await rm(original).catch(() => undefined)
        } catch {
          incomplete = true
        }
      }
      // An incomplete rollback must leave the original files available for manual recovery.
      if (!incomplete) {
        try {
          await rmdir(backup)
        } catch (rmdirError) {
          if (errorCodeOf(rmdirError) !== 'ENOENT') incomplete = true
        }
      }
      if (incomplete) options.onBackupRetained?.(backup)
    }
    throw error
  }
  if (backup) await rmWithRetry(backup, { recursive: true, force: true, retryDelayMs }).catch(() => undefined)
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if ((error as { code?: unknown } | null | undefined)?.code === 'ENOENT') return false
    throw error
  }
}

export interface InstallFeaturedSkillOptions {
  readonly home?: string
  readonly dshHome?: string
  readonly fetchImpl?: typeof fetch
  readonly archiveUrls?: (source: string, commit: string) => readonly string[]
  readonly timeoutMs?: number
  readonly hedgeDelayMs?: number
  readonly limits?: SubdirExtractLimits
  /** Enable jsDelivr GitHub CDN failover when direct GitHub tarball URLs fail (default true). */
  readonly jsDelivrFallback?: boolean
  readonly jsDelivrDataApiBase?: string
  readonly jsDelivrFileHosts?: readonly string[]
  readonly preferJsDelivr?: boolean
  readonly githubRawFallback?: boolean
  readonly skipKnownOver50mbJsDelivr?: boolean
  readonly githubApiBase?: string
  readonly githubRawBase?: string
  readonly retryDelayMs?: number
  readonly renameImpl?: typeof rename
}

async function readResponseWithLimit(
  response: Response,
  maxBytes: number,
  signal?: AbortSignal,
  onProgress?: () => void,
): Promise<Buffer> {
  if (signal?.aborted) {
    void response.body?.cancel().catch(() => undefined)
    throw signal.reason instanceof Error ? signal.reason : new Error('download aborted')
  }
  if (response.body === null) return Buffer.alloc(0)
  const reader = response.body.getReader()
  const onAbort = (): void => {
    void reader.cancel(signal?.reason).catch(() => undefined)
  }
  signal?.addEventListener('abort', onAbort, { once: true })
  const chunks: Buffer[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (signal?.aborted) {
        throw signal.reason instanceof Error ? signal.reason : new Error('download aborted')
      }
      if (done) break
      if (value === undefined || value.byteLength === 0) continue
      onProgress?.()
      total += value.byteLength
      if (total > maxBytes) {
        throw Object.assign(
          new Error(`downloaded file exceeded ${maxBytes} bytes limit`),
          { code: 'ERR_SKILL_SIZE_LIMIT' },
        )
      }
      chunks.push(Buffer.from(value))
    }
    return Buffer.concat(chunks, total)
  } finally {
    signal?.removeEventListener('abort', onAbort)
    void reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

async function readResponseSnippet(
  response: Response,
  maxBytes: number,
  signal?: AbortSignal,
  onProgress?: () => void,
): Promise<Buffer> {
  if (signal?.aborted) {
    void response.body?.cancel().catch(() => undefined)
    throw signal.reason instanceof Error ? signal.reason : new Error('download aborted')
  }
  if (response.body === null) return Buffer.alloc(0)
  const reader = response.body.getReader()
  const onAbort = (): void => {
    void reader.cancel(signal?.reason).catch(() => undefined)
  }
  signal?.addEventListener('abort', onAbort, { once: true })
  const chunks: Buffer[] = []
  let total = 0
  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read()
      if (signal?.aborted) {
        throw signal.reason instanceof Error ? signal.reason : new Error('download aborted')
      }
      if (done) break
      if (value === undefined || value.byteLength === 0) continue
      onProgress?.()
      const remaining = maxBytes - total
      const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value
      chunks.push(Buffer.from(slice))
      total += slice.byteLength
    }
    return Buffer.concat(chunks, total)
  } finally {
    signal?.removeEventListener('abort', onAbort)
    void reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

function isSizeLimitError(error: unknown, message: string): boolean {
  return errorCodeOf(error) === 'ERR_SKILL_SIZE_LIMIT' || message.includes('bytes limit')
}

function isGitHubRateLimit403(status: number, rateLimitRemaining: string | null, errorBody: string): boolean {
  if (status !== 403) return false
  if (rateLimitRemaining === '0') return true
  const lower = errorBody.toLowerCase()
  return lower.includes('rate limit') || lower.includes('abuse detection')
}

function normalizeSkillSubpath(raw: string): string | null {
  const trimmed = raw.trim()
  if (trimmed === '') return ''
  if (/[\u0000-\u001f]/.test(trimmed)) return null
  const normalized = trimmed.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  if (normalized === '') return ''
  const segments = normalized.split('/')
  if (segments.some(seg => seg === '' || seg === '.' || seg === '..' || seg.includes(':'))) return null
  return normalized
}

function safeRelativeFromFlatEntry(entryName: string, subdirPrefix: string): string | null {
  if (!entryName.startsWith('/') || /[\u0000-\u001f\\]/.test(entryName)) return null
  const trimmed = entryName.slice(1)
  if (trimmed === '' || trimmed.endsWith('/')) return null
  const segments = trimmed.split('/')
  if (segments.some(seg => seg === '' || seg === '.' || seg === '..' || seg.includes(':'))) return null
  if (segments.some(seg => seg === '.git' || seg === 'node_modules')) return null
  if (subdirPrefix === '') return trimmed
  const prefix = `${subdirPrefix}/`
  if (!trimmed.startsWith(prefix)) return null
  const rel = trimmed.slice(prefix.length)
  return rel === '' ? null : rel
}

function createSkillPathValidator(): (relPath: string) => 'ok' | 'duplicate' | { readonly error: string } {
  const lowerFiles = new Map<string, string>()
  const directoryPrefixes = new Set<string>()
  return (relPath: string) => {
    const lower = relPath.toLowerCase()
    const existingCasePath = lowerFiles.get(lower)
    if (existingCasePath !== undefined) {
      if (existingCasePath === relPath) return 'duplicate'
      return { error: `skill archive contains case-conflicting paths: "${existingCasePath}" and "${relPath}"` }
    }
    if (directoryPrefixes.has(lower)) {
      return { error: `skill archive contains conflicting file and directory path: "${relPath}"` }
    }
    const parts = lower.split('/')
    for (let i = 1; i < parts.length; i += 1) {
      const ancestor = parts.slice(0, i).join('/')
      if (lowerFiles.has(ancestor)) {
        return { error: `skill archive contains conflicting file and directory path: "${relPath}"` }
      }
      directoryPrefixes.add(ancestor)
    }
    lowerFiles.set(lower, relPath)
    return 'ok'
  }
}

function encodePathSegments(path: string): string {
  return path.split('/').map(segment => encodeURIComponent(segment)).join('/')
}

/** Preserve root cause messages & machine codes (e.g. Node `fetch` `error.cause.code`) across retries. */
function describeErrorWithCode(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  const codes: string[] = []
  const notes: string[] = []
  let cursor: unknown = error
  for (let depth = 0; depth < 3 && cursor !== null && typeof cursor === 'object'; depth += 1) {
    const code = (cursor as { code?: unknown }).code
    if (typeof code === 'string' && code.trim() !== '') {
      const cleanCode = code.trim()
      if (!message.includes(cleanCode) && !codes.includes(cleanCode)) {
        codes.push(cleanCode)
      }
    }
    if (depth > 0 && cursor instanceof Error && cursor.message.trim() !== '') {
      const note = cursor.message.trim()
      if (!message.includes(note) && !notes.includes(note)) {
        notes.push(note)
      }
    }
    cursor = (cursor as { cause?: unknown }).cause
  }
  const suffixParts = [...codes, ...notes]
  if (suffixParts.length === 0) return message
  return `${message} (${suffixParts.join('; ')})`
}

async function fetchBufferWithLimit(
  fetchImpl: typeof fetch,
  url: string,
  headers: Record<string, string>,
  signal: AbortSignal,
  timeouts: RequestTimeouts,
  maxBytes: number,
): Promise<
  | { readonly ok: true; readonly buffer: Buffer }
  | { readonly ok: false; readonly status: number; readonly errorBody: string; readonly rateLimitRemaining: string | null }
> {
  const deadline = createRequestDeadline(signal, timeouts)
  try {
    const response = await fetchSkillFollowing(fetchImpl, url, headers, deadline.signal)
    if (!response.ok) {
      const rateLimitRemaining = response.headers.get('x-ratelimit-remaining')
      let errorBody = ''
      if (response.status === 403 && response.body !== null) {
        try {
          const buf = await readResponseSnippet(response, 2048, deadline.signal, () => deadline.markProgress())
          errorBody = buf.toString('utf8')
        } catch (error) {
          if (signal.aborted) throw error
          void response.body?.cancel().catch(() => undefined)
        }
      } else {
        void response.body?.cancel().catch(() => undefined)
      }
      return { ok: false, status: response.status, errorBody, rateLimitRemaining }
    }
    deadline.markProgress()
    const buffer = await readResponseWithLimit(response, maxBytes, deadline.signal, () => deadline.markProgress())
    return { ok: true, buffer }
  } finally {
    deadline.dispose()
  }
}

/**
 * China-friendly fallback using jsDelivr's official GitHub package file tree
 * (`data.jsdelivr.com`) and Fastly/GCore/TestingCF/CDN edges when
 * `codeload.github.com` and `api.github.com` fail or stall.
 */
const SESSION_SOURCE_PREFERENCE_TTL_MS = 30 * 60 * 1_000
const SKILL_MAX_REDIRECTS = 5
const KNOWN_JSDELIVR_OVER_50MB_REPOS: ReadonlySet<string> = new Set([
  'heygen-com/hyperframes',
  'pbakaus/impeccable',
  'stablyai/orca',
  'github/awesome-copilot',
  'shadcn-ui/ui',
  'tt-a1i/archify',
  'nutlope/hallmark',
  'vercel/turborepo',
  'vercel/ai',
  'vercel/next.js',
  'software-mansion/argent',
  'mcp-use/mcp-use',
])
const sessionJsDelivrOver50mb = new Map<string, number>()
let sessionPreferredJsDelivrHost = ''
let sessionPreferredJsDelivrAt = 0
let sessionPreferredSourceKind: 'archive' | 'jsdelivr' | '' = ''
let sessionPreferredSourceAt = 0

function hasFreshSessionOver50mb(key: string): boolean {
  const recordedAt = sessionJsDelivrOver50mb.get(key)
  if (recordedAt === undefined) return false
  if (Date.now() - recordedAt >= SESSION_SOURCE_PREFERENCE_TTL_MS) {
    sessionJsDelivrOver50mb.delete(key)
    return false
  }
  return true
}

function hostnameOf(url: string, fallback: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return fallback
  }
}

function isGitHubArchiveHost(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase()
    return host === 'codeload.github.com' || host === 'api.github.com'
  } catch {
    return false
  }
}

function isAllowedSkillRedirectHost(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  return lower === 'codeload.github.com'
    || lower === 'api.github.com'
    || lower === 'github.com'
    || lower === 'data.jsdelivr.com'
    || lower.endsWith('.githubusercontent.com')
    || lower.endsWith('.jsdelivr.net')
}

function waitWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve()
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    timer.unref?.()
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

async function fetchSkillFollowing(
  fetchImpl: typeof fetch,
  url: string,
  headers: Readonly<Record<string, string>>,
  signal: AbortSignal,
): Promise<Response> {
  const initial = new URL(url)
  if ((initial.protocol !== 'https:' && initial.protocol !== 'http:') || initial.username !== '' || initial.password !== '') {
    throw new Error(`skill download requested an unsupported URL (${initial.protocol})`)
  }
  const restrictRedirects = isAllowedSkillRedirectHost(initial.hostname)
  let current = initial.href
  for (let hop = 0; ; hop += 1) {
    const currentUrl = new URL(current)
    const response = await fetchImpl(current, {
      headers,
      redirect: 'manual',
      signal,
    })
    if (![301, 302, 303, 307, 308].includes(response.status)) return response
    const location = response.headers.get('location')
    if (location === null || location === '') {
      void response.body?.cancel().catch(() => undefined)
      throw new Error(`skill download HTTP ${String(response.status)} without a location`)
    }
    if (hop + 1 > SKILL_MAX_REDIRECTS) {
      void response.body?.cancel().catch(() => undefined)
      throw new Error('skill download redirected too many times')
    }
    let next: URL
    try {
      next = new URL(location, current)
    } catch {
      void response.body?.cancel().catch(() => undefined)
      throw new Error('skill download redirected to an invalid URL')
    }
    if (
      (next.protocol !== 'https:' && !(next.protocol === 'http:' && currentUrl.protocol === 'http:'))
      || next.username !== ''
      || next.password !== ''
    ) {
      void response.body?.cancel().catch(() => undefined)
      throw new Error(`skill download redirected to an unsupported URL (${next.protocol})`)
    }
    if (restrictRedirects && (!isAllowedSkillRedirectHost(next.hostname) || next.port !== '')) {
      void response.body?.cancel().catch(() => undefined)
      throw new Error(`skill download redirected to a disallowed host (${next.hostname})`)
    }
    void response.body?.cancel().catch(() => undefined)
    current = next.href
  }
}

export async function fetchSkillSubdirFromJsDelivr(
  source: string,
  ref: string,
  subdir: string,
  signal: AbortSignal,
  options: {
    readonly fetchImpl?: typeof fetch
    readonly timeoutMs?: number
    readonly limits?: SubdirExtractLimits
    readonly dataApiBase?: string
    readonly fileHosts?: readonly string[]
    readonly onHeaders?: () => void
  } = {},
): Promise<{ readonly ok: true; readonly files: ReadonlyMap<string, Buffer>; readonly executeBits?: ReadonlyMap<string, number> } | { readonly ok: false; readonly error: string }> {
  const fetchImpl = options.fetchImpl ?? fetch
  const timeouts = resolveRequestTimeouts(options.timeoutMs)
  const limits = options.limits ?? DEFAULT_EXTRACT_LIMITS
  const dataApiBase = (options.dataApiBase ?? JSDELIVR_DATA_API_BASE).replace(/\/+$/, '')
  const fileHosts = options.fileHosts ?? JSDELIVR_FILE_HOSTS
  const normalizedSubdir = normalizeSkillSubpath(subdir)
  if (normalizedSubdir === null) return { ok: false, error: `unsafe skill subpath: ${subdir}` }
  if (signal.aborted) return { ok: false, error: 'installation cancelled' }
  const manifestUrl = `${dataApiBase}/${source}@${ref}?structure=flat`
  let manifestJson: unknown
  try {
    const manifestFetch = await fetchBufferWithLimit(
      fetchImpl,
      manifestUrl,
      { 'user-agent': 'dsh-market-pro', accept: 'application/json' },
      signal,
      timeouts,
      MAX_JSDELIVR_MANIFEST_BYTES,
    )
    if (!manifestFetch.ok) {
      const lowerBody = manifestFetch.errorBody.toLowerCase()
      if (manifestFetch.status === 403 && (lowerBody.includes('50 mb') || lowerBody.includes('size exceeded'))) {
        return { ok: false, error: `HTTP 403 from jsDelivr (${ref}): jsDelivr 50MB limit` }
      }
      return { ok: false, error: `HTTP ${String(manifestFetch.status)} from jsDelivr (${ref})` }
    }
    options.onHeaders?.()
    manifestJson = JSON.parse(manifestFetch.buffer.toString('utf8'))
  } catch (error) {
    if (signal.aborted) return { ok: false, error: 'installation cancelled' }
    return { ok: false, error: describeErrorWithCode(error) }
  }

  const rawFiles = manifestJson !== null && typeof manifestJson === 'object'
    ? (manifestJson as { files?: unknown }).files
    : undefined
  if (!Array.isArray(rawFiles)) {
    return { ok: false, error: `invalid jsDelivr manifest for ${source}@${ref}` }
  }

  const candidates: { readonly repoPath: string; readonly relPath: string }[] = []
  const validatePath = createSkillPathValidator()
  let declaredBytes = 0
  for (const entry of rawFiles) {
    if (entry === null || typeof entry !== 'object') continue
    const name = (entry as { name?: unknown }).name
    if (typeof name !== 'string') continue
    const relPath = safeRelativeFromFlatEntry(name, normalizedSubdir)
    if (relPath === null) continue
    const pathStatus = validatePath(relPath)
    if (pathStatus === 'duplicate') continue
    if (pathStatus !== 'ok') return { ok: false, error: pathStatus.error }
    const size = (entry as { size?: unknown }).size
    if (typeof size === 'number' && Number.isFinite(size) && size > 0) {
      if (size > limits.maxFileBytes) {
        return { ok: false, error: `skill file "${relPath}" exceeds ${limits.maxFileBytes} bytes limit` }
      }
      declaredBytes += size
      if (declaredBytes > limits.maxExtractedBytes) {
        return { ok: false, error: `extracted skill files exceed ${limits.maxExtractedBytes} bytes limit` }
      }
    }
    candidates.push({ repoPath: name.slice(1), relPath })
    if (candidates.length > limits.maxFiles) {
      return { ok: false, error: `skill directory exceeds maximum ${limits.maxFiles} files limit` }
    }
  }

  const hasRootSkillDoc = candidates.some(c => !c.relPath.includes('/') && c.relPath.toLowerCase() === 'skill.md')
  if (candidates.length === 0 || !hasRootSkillDoc) {
    return { ok: false, error: `jsDelivr mirror (${ref}) did not contain SKILL.md under "${normalizedSubdir || '/'}"` }
  }

  const downloaded = new Map<string, Buffer>()
  const executeBits = new Map<string, number>()
  const batchController = new AbortController()
  const batchSignal = AbortSignal.any([signal, batchController.signal])
  let totalBytes = 0
  let cursor = 0
  const useSessionHostPref = options.fileHosts === undefined && options.fetchImpl === undefined
  const rememberedHostIdx = useSessionHostPref
    && sessionPreferredJsDelivrHost !== ''
    && Date.now() - sessionPreferredJsDelivrAt < SESSION_SOURCE_PREFERENCE_TTL_MS
    ? fileHosts.indexOf(sessionPreferredJsDelivrHost)
    : -1
  let preferredHostIndex = rememberedHostIdx >= 0 ? rememberedHostIdx : 0
  let workerError: string | undefined

  const failBatch = (reason: string): void => {
    if (workerError === undefined) workerError = reason
    batchController.abort()
  }

  const batchTimer = setTimeout(() => {
    failBatch('download timed out')
  }, timeouts.totalTimeoutMs)
  batchTimer.unref?.()

  const downloadOne = async (candidate: { readonly repoPath: string; readonly relPath: string }): Promise<void> => {
    let encoded: string
    try {
      encoded = encodePathSegments(candidate.repoPath)
    } catch (error) {
      failBatch(describeErrorWithCode(error))
      return
    }
    let fileErr = `failed to download ${candidate.relPath}`
    for (let round = 0; round < 2; round += 1) {
      const order = [
        ...fileHosts.slice(preferredHostIndex),
        ...fileHosts.slice(0, preferredHostIndex),
      ]
      let sawFastRetryable = false
      for (let i = 0; i < order.length; i += 1) {
        if (batchSignal.aborted || workerError !== undefined) return
        const host = order[i]!
        const fileUrl = `https://${host}/gh/${source}@${ref}/${encoded}`
        try {
          const fileFetch = await fetchBufferWithLimit(
            fetchImpl,
            fileUrl,
            { 'user-agent': 'dsh-market-pro' },
            batchSignal,
            timeouts,
            limits.maxFileBytes,
          )
          if (!fileFetch.ok) {
            fileErr = `HTTP ${String(fileFetch.status)} from ${host}`
            if (useSessionHostPref && sessionPreferredJsDelivrHost === host) {
              sessionPreferredJsDelivrHost = ''
              sessionPreferredJsDelivrAt = 0
            }
            if (fileFetch.status === 429) {
              const hostIdx = fileHosts.indexOf(host)
              if (hostIdx >= 0 && preferredHostIndex === hostIdx) {
                preferredHostIndex = (hostIdx + 1) % fileHosts.length
              }
            }
            if (fileFetch.status === 429 || fileFetch.status >= 500) {
              sawFastRetryable = true
              if (i + 1 < order.length) {
                const delay = Math.min(150 + Math.floor(Math.random() * 150), Math.max(10, Math.floor(timeouts.headerTimeoutMs / 4)))
                await waitWithAbort(delay, batchSignal)
              }
            }
            continue
          }
          const buf = fileFetch.buffer
          totalBytes += buf.byteLength
          if (totalBytes > limits.maxExtractedBytes) {
            failBatch(`extracted skill files exceed ${limits.maxExtractedBytes} bytes limit`)
            return
          }
          downloaded.set(candidate.relPath, buf)
          if (
            /\.(?:sh|bash|zsh|py|rb|pl)$/i.test(candidate.relPath)
            || (buf.byteLength >= 2 && buf[0] === 0x23 && buf[1] === 0x21)
          ) {
            executeBits.set(candidate.relPath, 0o111)
          }
          preferredHostIndex = fileHosts.indexOf(host)
          if (useSessionHostPref && preferredHostIndex >= 0) {
            sessionPreferredJsDelivrHost = host
            sessionPreferredJsDelivrAt = Date.now()
          }
          return
        } catch (error) {
          if (batchSignal.aborted) return
          if (useSessionHostPref && sessionPreferredJsDelivrHost === host) {
            sessionPreferredJsDelivrHost = ''
            sessionPreferredJsDelivrAt = 0
          }
          fileErr = describeErrorWithCode(error)
          if (isSizeLimitError(error, fileErr)) {
            failBatch(fileErr)
            return
          }
          if (!fileErr.toLowerCase().includes('timed out')) {
            sawFastRetryable = true
          }
        }
      }
      if (round === 0 && sawFastRetryable && !batchSignal.aborted && workerError === undefined) {
        const backoff = Math.min(300 + Math.floor(Math.random() * 400), Math.max(15, Math.floor(timeouts.headerTimeoutMs / 3)))
        await waitWithAbort(backoff, batchSignal)
        continue
      }
      break
    }
    failBatch(fileErr)
  }

  try {
    const workers = Array.from({ length: Math.min(JSDELIVR_CONCURRENCY, candidates.length) }, async () => {
      while (cursor < candidates.length && workerError === undefined && !batchSignal.aborted) {
        const next = candidates[cursor]!
        cursor += 1
        await downloadOne(next)
      }
    })
    await Promise.all(workers)
  } catch (error) {
    if (!signal.aborted) failBatch(describeErrorWithCode(error))
  } finally {
    clearTimeout(batchTimer)
  }

  if (signal.aborted) return { ok: false, error: 'installation cancelled' }
  if (workerError !== undefined) return { ok: false, error: workerError }
  return { ok: true, files: downloaded, ...(executeBits.size > 0 ? { executeBits } : {}) }
}

function safeRelativeFromGitTreePath(entryPath: string): string | null {
  if (entryPath === '' || entryPath.startsWith('/') || entryPath.endsWith('/') || /[\u0000-\u001f\\]/.test(entryPath)) {
    return null
  }
  const segments = entryPath.split('/')
  if (segments.some(seg => seg === '' || seg === '.' || seg === '..' || seg.includes(':'))) return null
  if (segments.some(seg => seg === '.git' || seg === 'node_modules')) return null
  return entryPath
}

export async function fetchSkillSubdirFromGitHubRaw(
  source: string,
  commit: string,
  subdir: string,
  signal: AbortSignal,
  options: {
    readonly fetchImpl?: typeof fetch
    readonly timeoutMs?: number
    readonly limits?: SubdirExtractLimits
    readonly githubApiBase?: string
    readonly githubRawBase?: string
    readonly onHeaders?: () => void
  } = {},
): Promise<{ readonly ok: true; readonly files: ReadonlyMap<string, Buffer>; readonly executeBits?: ReadonlyMap<string, number> } | { readonly ok: false; readonly error: string }> {
  const fetchImpl = options.fetchImpl ?? fetch
  const timeouts = resolveRequestTimeouts(options.timeoutMs)
  const limits = options.limits ?? DEFAULT_EXTRACT_LIMITS
  const githubApiBase = (options.githubApiBase ?? GITHUB_API_BASE).replace(/\/+$/, '')
  const githubRawBase = (options.githubRawBase ?? GITHUB_RAW_BASE).replace(/\/+$/, '')
  const normalizedSubdir = normalizeSkillSubpath(subdir)
  if (normalizedSubdir === null) return { ok: false, error: `unsafe skill subpath: ${subdir}` }
  if (signal.aborted) return { ok: false, error: 'installation cancelled' }

  const treeSpec = normalizedSubdir === '' ? commit : `${commit}:${normalizedSubdir}`
  const treeUrl = `${githubApiBase}/repos/${source}/git/trees/${encodeURIComponent(treeSpec)}?recursive=1`
  const treeHost = hostnameOf(treeUrl, 'api.github.com')
  let treeJson: unknown
  try {
    const treeFetch = await fetchBufferWithLimit(
      fetchImpl,
      treeUrl,
      { 'user-agent': 'dsh-market-pro', accept: 'application/vnd.github+json' },
      signal,
      timeouts,
      MAX_GITHUB_TREE_BYTES,
    )
    if (!treeFetch.ok) {
      if (isGitHubRateLimit403(treeFetch.status, treeFetch.rateLimitRemaining, treeFetch.errorBody)) {
        return { ok: false, error: `HTTP 403 from ${treeHost} (rate limit)` }
      }
      return { ok: false, error: `HTTP ${String(treeFetch.status)} from ${treeHost}` }
    }
    options.onHeaders?.()
    treeJson = JSON.parse(treeFetch.buffer.toString('utf8'))
  } catch (error) {
    if (signal.aborted) return { ok: false, error: 'installation cancelled' }
    return { ok: false, error: describeErrorWithCode(error) }
  }

  if (treeJson === null || typeof treeJson !== 'object' || Array.isArray(treeJson)) {
    return { ok: false, error: `invalid github tree response for ${source}@${commit}` }
  }
  const truncated = (treeJson as { truncated?: unknown }).truncated
  if (truncated === true) {
    return { ok: false, error: `github subdir tree for ${source}@${commit} was truncated` }
  }
  const rawEntries = (treeJson as { tree?: unknown }).tree
  if (!Array.isArray(rawEntries)) {
    return { ok: false, error: `invalid github tree response for ${source}@${commit}` }
  }

  const candidates: { readonly repoPath: string; readonly relPath: string; readonly executable: boolean }[] = []
  const validatePath = createSkillPathValidator()
  let declaredBytes = 0
  for (const entry of rawEntries) {
    if (entry === null || typeof entry !== 'object') continue
    const type = (entry as { type?: unknown }).type
    const mode = (entry as { mode?: unknown }).mode
    if (type !== 'blob' || (mode !== '100644' && mode !== '100755')) continue
    const rawPath = (entry as { path?: unknown }).path
    if (typeof rawPath !== 'string') continue
    const relPath = safeRelativeFromGitTreePath(rawPath)
    if (relPath === null) continue
    const pathStatus = validatePath(relPath)
    if (pathStatus === 'duplicate') continue
    if (pathStatus !== 'ok') return { ok: false, error: pathStatus.error }
    const size = (entry as { size?: unknown }).size
    if (typeof size === 'number' && Number.isFinite(size) && size > 0) {
      if (size > limits.maxFileBytes) {
        return { ok: false, error: `skill file "${relPath}" exceeds ${limits.maxFileBytes} bytes limit` }
      }
      declaredBytes += size
      if (declaredBytes > limits.maxExtractedBytes) {
        return { ok: false, error: `extracted skill files exceed ${limits.maxExtractedBytes} bytes limit` }
      }
    }
    candidates.push({
      repoPath: normalizedSubdir === '' ? relPath : `${normalizedSubdir}/${relPath}`,
      relPath,
      executable: mode === '100755',
    })
    if (candidates.length > limits.maxFiles) {
      return { ok: false, error: `skill directory exceeds maximum ${limits.maxFiles} files limit` }
    }
  }

  const hasRootSkillDoc = candidates.some(c => !c.relPath.includes('/') && c.relPath.toLowerCase() === 'skill.md')
  if (candidates.length === 0 || !hasRootSkillDoc) {
    return { ok: false, error: `github tree (${commit}) did not contain SKILL.md under "${normalizedSubdir || '/'}"` }
  }

  const downloaded = new Map<string, Buffer>()
  const executeBits = new Map<string, number>()
  const batchController = new AbortController()
  const batchSignal = AbortSignal.any([signal, batchController.signal])
  let totalBytes = 0
  let cursor = 0
  let workerError: string | undefined

  const failBatch = (reason: string): void => {
    if (workerError === undefined) workerError = reason
    batchController.abort()
  }

  const batchTimer = setTimeout(() => {
    failBatch('download timed out')
  }, timeouts.totalTimeoutMs)
  batchTimer.unref?.()

  const downloadOne = async (candidate: { readonly repoPath: string; readonly relPath: string; readonly executable: boolean }): Promise<void> => {
    let encoded: string
    try {
      encoded = encodePathSegments(candidate.repoPath)
    } catch (error) {
      failBatch(describeErrorWithCode(error))
      return
    }
    const fileUrl = `${githubRawBase}/${source}/${commit}/${encoded}`
    const rawHost = hostnameOf(fileUrl, 'raw.githubusercontent.com')
    let fileErr = `failed to download ${candidate.relPath}`
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (batchSignal.aborted || workerError !== undefined) return
      try {
        const fileFetch = await fetchBufferWithLimit(
          fetchImpl,
          fileUrl,
          { 'user-agent': 'dsh-market-pro' },
          batchSignal,
          timeouts,
          limits.maxFileBytes,
        )
        if (!fileFetch.ok) {
          if (isGitHubRateLimit403(fileFetch.status, fileFetch.rateLimitRemaining, fileFetch.errorBody)) {
            fileErr = `HTTP 403 from ${rawHost} (rate limit)`
            break
          }
          fileErr = `HTTP ${String(fileFetch.status)} from ${rawHost}`
          const retryable = fileFetch.status === 429 || fileFetch.status >= 500
          if (attempt === 0 && retryable) {
            const backoff = Math.min(300 + Math.floor(Math.random() * 300), Math.max(15, Math.floor(timeouts.headerTimeoutMs / 3)))
            await waitWithAbort(backoff, batchSignal)
            continue
          }
          break
        }
        const buf = fileFetch.buffer
        totalBytes += buf.byteLength
        if (totalBytes > limits.maxExtractedBytes) {
          failBatch(`extracted skill files exceed ${limits.maxExtractedBytes} bytes limit`)
          return
        }
        downloaded.set(candidate.relPath, buf)
        if (candidate.executable) executeBits.set(candidate.relPath, 0o111)
        return
      } catch (error) {
        if (batchSignal.aborted) return
        fileErr = describeErrorWithCode(error)
        if (isSizeLimitError(error, fileErr)) {
          failBatch(fileErr)
          return
        }
        if (attempt === 0 && !fileErr.toLowerCase().includes('timed out')) {
          const backoff = Math.min(300 + Math.floor(Math.random() * 300), Math.max(15, Math.floor(timeouts.headerTimeoutMs / 3)))
          await waitWithAbort(backoff, batchSignal)
          continue
        }
      }
    }
    failBatch(fileErr)
  }

  try {
    const workers = Array.from({ length: Math.min(GITHUB_RAW_CONCURRENCY, candidates.length) }, async () => {
      while (cursor < candidates.length && workerError === undefined && !batchSignal.aborted) {
        const next = candidates[cursor]!
        cursor += 1
        await downloadOne(next)
      }
    })
    await Promise.all(workers)
  } catch (error) {
    if (!signal.aborted) failBatch(describeErrorWithCode(error))
  } finally {
    clearTimeout(batchTimer)
  }

  if (signal.aborted) return { ok: false, error: 'installation cancelled' }
  if (workerError !== undefined) return { ok: false, error: workerError }
  return { ok: true, files: downloaded, ...(executeBits.size > 0 ? { executeBits } : {}) }
}

function failResult(
  id: string,
  name: string,
  scope: FeaturedSkillInstallScope,
  targetPath: string,
  code: NonNullable<InstallFeaturedSkillResult['code']>,
  error: string,
): InstallFeaturedSkillResult {
  return { ok: false, id, name, scope, targetPath, fileCount: 0, hasScripts: false, code, error }
}

/**
 * Download and atomically install one allowlisted curated Agent Skill on the Host.
 */
export async function installFeaturedSkillOnHost(
  request: InstallFeaturedSkillRequest,
  signal: AbortSignal,
  options: InstallFeaturedSkillOptions = {},
): Promise<InstallFeaturedSkillResult> {
  const item = findFeaturedSkillById(request.id)
  if (item === undefined) {
    return failResult(request.id, '', request.scope, '', 'not-found', `featured skill "${request.id}" was not found`)
  }
  if (signal.aborted) {
    return failResult(item.id, item.name, request.scope, '', 'cancelled', 'installation cancelled')
  }

  const resolved = resolveSkillInstallTarget(item, request.scope, request.projectDir, options.home, options.dshHome)
  if (!resolved.ok) {
    return failResult(item.id, item.name, request.scope, '', resolved.code, resolved.error)
  }
  const { rootDir, targetPath, projectDir } = resolved

  if (projectDir !== undefined) {
    try {
      const info = await lstat(projectDir)
      if (info.isSymbolicLink() || !info.isDirectory()) {
        return failResult(item.id, item.name, request.scope, targetPath, 'invalid-project-dir', 'selected project path is not a real directory')
      }
    } catch {
      return failResult(item.id, item.name, request.scope, targetPath, 'invalid-project-dir', 'selected project directory does not exist')
    }
  }

  try {
    if (await pathExists(targetPath) && request.overwrite !== true) {
      return failResult(item.id, item.name, request.scope, targetPath, 'already-exists', `skill directory already exists at ${targetPath}`)
    }
  } catch (error) {
    return failResult(
      item.id,
      item.name,
      request.scope,
      targetPath,
      'write-failed',
      describeErrorWithCode(error),
    )
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const urls = (options.archiveUrls ?? skillArchiveUrls)(item.source, item.commit)
  const timeouts = resolveRequestTimeouts(options.timeoutMs)
  const limits = options.limits ?? DEFAULT_EXTRACT_LIMITS
  const hedgeDelayMs = options.hedgeDelayMs ?? (
    options.timeoutMs !== undefined
      ? Math.min(DEFAULT_HEDGE_DELAY_MS, Math.max(50, Math.floor(options.timeoutMs / 2)))
      : DEFAULT_HEDGE_DELAY_MS
  )
  const bodyHedgeDelayMs = options.timeoutMs !== undefined
    ? Math.min(DEFAULT_BODY_HEDGE_DELAY_MS, Math.max(hedgeDelayMs, options.timeoutMs))
    : DEFAULT_BODY_HEDGE_DELAY_MS

  type SourceCandidate =
    | { readonly kind: 'archive'; readonly url: string }
    | { readonly kind: 'jsdelivr' }
    | { readonly kind: 'github-raw' }
  type SourceOutcome =
    | { readonly ok: true; readonly files: ReadonlyMap<string, Buffer>; readonly executeBits?: ReadonlyMap<string, number> }
    | { readonly ok: false; readonly error: string }

  const useSessionSourcePref = options.archiveUrls === undefined && options.fetchImpl === undefined
  const githubRawEnabled = options.githubRawFallback ?? (options.archiveUrls === undefined)
  const repoCommitKey = `${item.source.toLowerCase()}@${item.commit}`
  const allowOver50mbSkip = options.skipKnownOver50mbJsDelivr ?? useSessionSourcePref
  const skipJsDelivrOver50mb = allowOver50mbSkip
    && (KNOWN_JSDELIVR_OVER_50MB_REPOS.has(item.source.toLowerCase()) || hasFreshSessionOver50mb(repoCommitKey))
  const allowJsDelivr = options.jsDelivrFallback !== false && !skipJsDelivrOver50mb
  const hasFreshSessionSourcePref = useSessionSourcePref
    && sessionPreferredSourceKind !== ''
    && Date.now() - sessionPreferredSourceAt < SESSION_SOURCE_PREFERENCE_TTL_MS
  const preferJsDelivr = allowJsDelivr && (
    hasFreshSessionSourcePref
      ? sessionPreferredSourceKind === 'jsdelivr'
      : options.preferJsDelivr === true
  )
  const archiveCandidates: SourceCandidate[] = urls.map(url => ({ kind: 'archive' as const, url }))
  const githubRawCandidate: SourceCandidate[] = githubRawEnabled ? [{ kind: 'github-raw' as const }] : []
  const candidates: SourceCandidate[] = skipJsDelivrOver50mb
    ? [...githubRawCandidate, ...archiveCandidates]
    : preferJsDelivr
      ? [{ kind: 'jsdelivr' as const }, ...archiveCandidates, ...githubRawCandidate]
      : [...archiveCandidates, ...(allowJsDelivr ? [{ kind: 'jsdelivr' as const }] : []), ...githubRawCandidate]

  const fetchArchiveCandidate = async (
    url: string,
    raceSignal: AbortSignal,
    onHeaders: () => void,
  ): Promise<SourceOutcome> => {
    const deadline = createRequestDeadline(raceSignal, timeouts)
    try {
      const response = await fetchSkillFollowing(
        fetchImpl,
        url,
        {
          'user-agent': 'dsh-market-pro',
          accept: 'application/gzip, application/octet-stream, */*',
        },
        deadline.signal,
      )
      if (!response.ok) {
        const host = hostnameOf(url, 'github.com')
        if (response.status === 403) {
          const remaining = response.headers.get('x-ratelimit-remaining')
          if (remaining === '0') {
            void response.body?.cancel().catch(() => undefined)
            return { ok: false, error: `HTTP 403 from ${host} (rate limit)` }
          }
          let errorBody = ''
          if (response.body !== null) {
            try {
              const buf = await readResponseSnippet(response, 2048, deadline.signal, () => deadline.markProgress())
              errorBody = buf.toString('utf8')
            } catch (error) {
              if (raceSignal.aborted) throw error
              void response.body?.cancel().catch(() => undefined)
            }
          }
          if (isGitHubRateLimit403(403, remaining, errorBody)) {
            return { ok: false, error: `HTTP 403 from ${host} (rate limit)` }
          }
          return { ok: false, error: `HTTP 403 from ${host}` }
        }
        void response.body?.cancel().catch(() => undefined)
        return { ok: false, error: `HTTP ${String(response.status)} from ${host}` }
      }
      deadline.markProgress()
      onHeaders()
      const extracted = await extractSubdirFromTgzResponse(response, item.path, limits, {
        signal: deadline.signal,
        onProgress: () => deadline.markProgress(),
        earlyExitOnSubdirEnd: item.path !== '' && isGitHubArchiveHost(url),
      })
      return { ok: true, files: extracted.files, executeBits: extracted.executeBits }
    } catch (error) {
      if (raceSignal.aborted) return { ok: false, error: 'installation cancelled' }
      return { ok: false, error: describeErrorWithCode(error) }
    } finally {
      deadline.dispose()
    }
  }

  const raceResult = await new Promise<
    | { readonly ok: true; readonly files: ReadonlyMap<string, Buffer>; readonly executeBits?: ReadonlyMap<string, number> }
    | { readonly ok: false; readonly cancelled: true }
    | { readonly ok: false; readonly cancelled: false; readonly error: string }
  >((resolveRace) => {
    if (candidates.length === 0) {
      resolveRace({ ok: false, cancelled: false, error: 'could not download skill archive' })
      return
    }
    const raceController = new AbortController()
    const combinedSignal = AbortSignal.any([raceController.signal, signal])
    const errors: Array<string | undefined> = Array.from({ length: candidates.length }, () => undefined)
    let nextIndex = 0
    let active = 0
    let settled = false
    let hedgeTimer: ReturnType<typeof setTimeout> | undefined

    const clearHedge = (): void => {
      if (hedgeTimer !== undefined) {
        clearTimeout(hedgeTimer)
        hedgeTimer = undefined
      }
    }

    const settle = (value:
      | { readonly ok: true; readonly files: ReadonlyMap<string, Buffer>; readonly executeBits?: ReadonlyMap<string, number> }
      | { readonly ok: false; readonly cancelled: true }
      | { readonly ok: false; readonly cancelled: false; readonly error: string },
    ): void => {
      if (settled) return
      settled = true
      clearHedge()
      signal.removeEventListener('abort', onExternalAbort)
      raceController.abort()
      resolveRace(value)
    }

    const onExternalAbort = (): void => {
      settle({ ok: false, cancelled: true })
    }
    if (signal.aborted) {
      settle({ ok: false, cancelled: true })
      return
    }
    signal.addEventListener('abort', onExternalAbort, { once: true })

    const scheduleHedge = (delayMs: number): void => {
      clearHedge()
      if (settled || nextIndex >= candidates.length) return
      hedgeTimer = setTimeout(() => {
        hedgeTimer = undefined
        if (!settled) launchNext()
      }, delayMs)
    }

    const finishIfExhausted = (): void => {
      if (settled || active > 0 || nextIndex < candidates.length) return
      const archiveErrors: string[] = []
      let jsDelivrError = ''
      let githubRawError = ''
      for (let i = 0; i < candidates.length; i += 1) {
        const msg = (errors[i] ?? '').trim()
        if (msg === '') continue
        const kind = candidates[i]!.kind
        if (kind === 'jsdelivr') {
          jsDelivrError = msg
        } else if (kind === 'github-raw') {
          githubRawError = msg
        } else if (!archiveErrors.includes(msg)) {
          archiveErrors.push(msg)
        }
      }
      const baseError = archiveErrors.length > 0 ? archiveErrors.join('; ') : 'could not download skill archive'
      const withJsDelivr = jsDelivrError !== '' ? `${baseError}; jsDelivr fallback: ${jsDelivrError}` : baseError
      const combined = githubRawError !== '' ? `${withJsDelivr}; GitHub raw fallback: ${githubRawError}` : withJsDelivr
      settle({ ok: false, cancelled: false, error: combined })
    }

    const launchNext = (): void => {
      if (settled || nextIndex >= candidates.length) return
      const idx = nextIndex
      const candidate = candidates[idx]!
      nextIndex += 1
      active += 1
      let extended = false
      scheduleHedge(hedgeDelayMs)

      const onHeaders = (): void => {
        if (!settled && !extended && idx === nextIndex - 1 && nextIndex < candidates.length) {
          extended = true
          scheduleHedge(bodyHedgeDelayMs)
        }
      }

      const promise: Promise<SourceOutcome> = candidate.kind === 'archive'
        ? fetchArchiveCandidate(candidate.url, combinedSignal, onHeaders)
        : candidate.kind === 'jsdelivr'
          ? fetchSkillSubdirFromJsDelivr(item.source, item.commit, item.path, combinedSignal, {
            fetchImpl,
            ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
            limits,
            ...(options.jsDelivrDataApiBase !== undefined ? { dataApiBase: options.jsDelivrDataApiBase } : {}),
            ...(options.jsDelivrFileHosts !== undefined ? { fileHosts: options.jsDelivrFileHosts } : {}),
            onHeaders,
          })
          : fetchSkillSubdirFromGitHubRaw(item.source, item.commit, item.path, combinedSignal, {
            fetchImpl,
            ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
            limits,
            ...(options.githubApiBase !== undefined ? { githubApiBase: options.githubApiBase } : {}),
            ...(options.githubRawBase !== undefined ? { githubRawBase: options.githubRawBase } : {}),
            onHeaders,
          })

      const onOutcome = (outcome: SourceOutcome): void => {
        if (settled) return
        if (signal.aborted) {
          settle({ ok: false, cancelled: true })
          return
        }
        if (outcome.ok) {
          if (useSessionSourcePref && (candidate.kind === 'archive' || candidate.kind === 'jsdelivr')) {
            sessionPreferredSourceKind = candidate.kind
            sessionPreferredSourceAt = Date.now()
          }
          settle({ ok: true, files: outcome.files, executeBits: outcome.executeBits })
          return
        }
        if (candidate.kind === 'jsdelivr' && useSessionSourcePref && outcome.error.includes('jsDelivr 50MB limit')) {
          if (sessionJsDelivrOver50mb.size >= 128) sessionJsDelivrOver50mb.clear()
          sessionJsDelivrOver50mb.set(repoCommitKey, Date.now())
        }
        active -= 1
        errors[idx] = outcome.error
        if ((active === 0 || idx === nextIndex - 1) && nextIndex < candidates.length) {
          clearHedge()
          launchNext()
          return
        }
        finishIfExhausted()
      }

      void promise.then(onOutcome, (error) => {
        onOutcome({ ok: false, error: describeErrorWithCode(error) })
      })
    }

    launchNext()
  })

  if (!raceResult.ok) {
    if (raceResult.cancelled) {
      return failResult(item.id, item.name, request.scope, targetPath, 'cancelled', 'installation cancelled')
    }
    return failResult(item.id, item.name, request.scope, targetPath, 'download-failed', raceResult.error)
  }

  const files = raceResult.files
  const executeBits = raceResult.executeBits

  const hasSkillDoc = [...files.keys()].some(rel => !rel.includes('/') && rel.toLowerCase() === 'skill.md')
  if (files.size === 0 || !hasSkillDoc) {
    return failResult(
      item.id,
      item.name,
      request.scope,
      targetPath,
      'invalid-skill',
      'downloaded repository subpath did not contain a root SKILL.md',
    )
  }

  const hasScripts = [...files.keys()].some(rel => SCRIPT_PATH_PATTERN.test(rel) || SCRIPT_EXT_PATTERN.test(rel))

  // Stage outside `skills/` (same parent volume) so directory scanners never lock the staging folder.
  const stagingRoot = join(dirname(rootDir), '.dsh-skill-tmp')
  const stageDir = join(stagingRoot, `.dsh-skill-stage-${randomBytes(6).toString('hex')}`)
  let backupDir: string | undefined
  let retainedBackup: string | undefined
  let committed = false
  let movedToBackup = false
  let restoredFromBackup = false
  let writeStage: 'mkdir' | 'write' | 'rename' | 'copy' = 'mkdir'
  const wrapFsError = (stage: 'mkdir' | 'write' | 'rename' | 'copy', error: unknown): string => {
    const label = stage === 'mkdir'
      ? 'skill mkdir failed'
      : stage === 'write'
        ? 'skill write failed'
        : stage === 'rename'
          ? 'skill rename failed'
          : 'skill copy fallback failed'
    return `${label}: ${describeErrorWithCode(error)}`
  }
  return await withSkillTargetLock(targetPath, async () => {
  try {
    writeStage = 'mkdir'
    const dirsToCheck = [
      ...(projectDir !== undefined ? [projectDir, join(projectDir, '.dsh')] : [dirname(rootDir)]),
      rootDir,
      stagingRoot,
    ]
    await assertNoSymlinkDirs(dirsToCheck)
    await mkdir(rootDir, { recursive: true })
    await assertNoSymlinkDirs([rootDir, stagingRoot])
    if (projectDir !== undefined) {
      const realProject = await realpath(projectDir)
      const realRoot = await realpath(rootDir)
      if (!isInsideDir(realProject, realRoot)) {
        throw new Error('skills root escapes the selected project directory')
      }
    }
    await mkdir(stageDir, { recursive: true })
    writeStage = 'write'
    const provenance = `${JSON.stringify({
      schemaVersion: 1,
      featuredId: item.id,
      source: item.source,
      path: item.path,
      commit: item.commit,
    }, null, 2)}\n`
    await writeSkillTreeFiles(stageDir, files, executeBits, provenance, signal)
    if (signal.aborted) {
      return failResult(item.id, item.name, request.scope, targetPath, 'cancelled', 'installation cancelled')
    }

    const existsNow = await pathExists(targetPath)
    if (existsNow && request.overwrite !== true) {
      return failResult(item.id, item.name, request.scope, targetPath, 'already-exists', `skill directory already exists at ${targetPath}`)
    }
    writeStage = 'rename'
    if (existsNow) {
      const currentBackupDir = join(stagingRoot, `.dsh-skill-bak-${randomBytes(6).toString('hex')}`)
      backupDir = currentBackupDir
      try {
        await renameWithRetry(targetPath, currentBackupDir, {
          retryDelayMs: options.retryDelayMs,
          renameFn: options.renameImpl,
          signal,
        })
        movedToBackup = true
        await renameWithRetry(stageDir, targetPath, {
          retryDelayMs: options.retryDelayMs,
          renameFn: options.renameImpl,
          signal,
        })
        await rmWithRetry(currentBackupDir, { recursive: true, force: true, retryDelayMs: options.retryDelayMs }).catch(() => undefined)
        backupDir = undefined
      } catch (swapError) {
        if (movedToBackup) {
          try {
            await renameWithRetry(currentBackupDir, targetPath, {
              retryDelayMs: options.retryDelayMs,
              renameFn: options.renameImpl,
            })
            restoredFromBackup = true
            backupDir = undefined
          } catch {
            // Keep backupDir intact so cleanup does not discard unrecovered backup data on failure.
          }
        }
        if (signal.aborted || !isRenameFallbackError(swapError)) throw swapError
        writeStage = 'copy'
        await copyStageIntoTarget(targetPath, files, executeBits, provenance, {
          overwrite: true,
          stagingRoot,
          onBackupRetained: path => { retainedBackup = path },
          renameImpl: options.renameImpl,
          retryDelayMs: options.retryDelayMs,
          signal,
        })
      }
    } else {
      try {
        await renameWithRetry(stageDir, targetPath, {
          retryDelayMs: options.retryDelayMs,
          renameFn: options.renameImpl,
          signal,
        })
      } catch (moveError) {
        if (signal.aborted || !isRenameFallbackError(moveError)) throw moveError
        writeStage = 'copy'
        await copyStageIntoTarget(targetPath, files, executeBits, provenance, {
          overwrite: request.overwrite === true,
          stagingRoot,
          onBackupRetained: path => { retainedBackup = path },
          renameImpl: options.renameImpl,
          retryDelayMs: options.retryDelayMs,
          signal,
        })
      }
    }

    committed = true
    return {
      ok: true,
      id: item.id,
      name: item.name,
      scope: request.scope,
      targetPath,
      fileCount: files.size,
      hasScripts,
      error: '',
    }
  } catch (error) {
    const backupPath = retainedBackup ?? (movedToBackup ? backupDir : undefined)
    if (backupPath) {
      console.warn('[dsh-market-pro] incomplete skill rollback', { targetPath, backupPath })
      const failure = failResult(item.id, item.name, request.scope, targetPath,
        signal.aborted ? 'cancelled' : 'write-failed', wrapFsError(writeStage, error))
      return { ...failure, backupPath }
    }
    if (signal.aborted) {
      return failResult(item.id, item.name, request.scope, targetPath, 'cancelled', 'installation cancelled')
    }
    const code = errorCodeOf(error)
    if ((code === 'EEXIST' || code === 'ENOTEMPTY') && request.overwrite !== true) {
      return failResult(item.id, item.name, request.scope, targetPath, 'already-exists', `skill directory already exists at ${targetPath}`)
    }
    return failResult(
      item.id,
      item.name,
      request.scope,
      targetPath,
      'write-failed',
      wrapFsError(writeStage, error),
    )
  } finally {
    // Cleanup must run even after caller cancellation; bound retries with an
    // independent deadline rather than passing the already-aborted `signal`.
    const cleanupSignal = AbortSignal.timeout(5_000)
    await rmWithRetry(stageDir, { recursive: true, force: true, retryDelayMs: options.retryDelayMs, signal: cleanupSignal }).catch((cleanupError) => {
      console.warn('[dsh-market-pro] skill stage cleanup failed:', stageDir, describeErrorWithCode(cleanupError))
    })
    if (backupDir !== undefined && (committed || !movedToBackup || restoredFromBackup)) {
      await rmWithRetry(backupDir, { recursive: true, force: true, retryDelayMs: options.retryDelayMs, signal: cleanupSignal }).catch((cleanupError) => {
        console.warn('[dsh-market-pro] skill backup cleanup failed:', backupDir, describeErrorWithCode(cleanupError))
      })
    }
    await rmdir(stagingRoot).catch(() => undefined)
  }
  })
}

function findSkillsRootDir(targetPath: string, extraSkillRoots: readonly string[] = []): string | null {
  for (const extraRoot of extraSkillRoots) {
    const rel = relative(extraRoot, targetPath)
    if (rel !== '' && rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\') && !isAbsolute(rel)) {
      return extraRoot
    }
  }
  let cursor = dirname(targetPath)
  while (true) {
    const parent = dirname(cursor)
    if (parent === cursor) return null
    const dirName = basename(cursor).toLowerCase()
    const parentName = basename(parent).toLowerCase()
    if (dirName === 'skills' && (parentName === '.dsh' || parentName === '.agents')) {
      return cursor
    }
    cursor = parent
  }
}

export interface DeleteInstalledSkillOptions {
  readonly dshHome?: string
}

/**
 * Safely delete one locally installed Agent Skill directory from disk.
 *
 * Refuses anything outside a recognized `.dsh/skills/`, `.agents/skills/`, or
 * configured `<dshHome>/skills/` directory (including symlinked skills roots or
 * symlinked intermediate parent directories), refuses `node_modules` / `.asar` /
 * bundled paths, removes direct symlinks without following them, and verifies
 * real directories contain a root `SKILL.md` before deleting.
 */
export async function deleteInstalledSkillOnHost(
  request: DeleteInstalledSkillRequest,
  options: DeleteInstalledSkillOptions = {},
): Promise<DeleteInstalledSkillResult> {
  const name = request.name.trim()
  const rawPath = request.sourcePath.trim()
  const extraRoots = customSkillRoots(options.dshHome)
  if (name === '' || !isDeletableSkillPath(rawPath, extraRoots)) {
    return {
      ok: false,
      name,
      targetPath: rawPath,
      code: 'not-deletable',
      error: 'skill path is not a deletable user or project skill directory',
    }
  }
  const targetPath = resolve(rawPath)
  const skillsRoot = findSkillsRootDir(targetPath, extraRoots)
  if (!isDeletableSkillPath(targetPath, extraRoots) || skillsRoot === null) {
    return {
      ok: false,
      name,
      targetPath,
      code: 'not-deletable',
      error: 'resolved skill path is not a deletable user or project skill directory',
    }
  }
  return await withSkillTargetLock(targetPath, async () => {
  try {
    const rootInfo = await lstat(skillsRoot)
    if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
      return {
        ok: false,
        name,
        targetPath,
        code: 'not-deletable',
        error: 'skills root directory is not a real directory and cannot be modified safely',
      }
    }
    const realSkillsRoot = await realpath(skillsRoot)
    const realParent = await realpath(dirname(targetPath))
    const relParent = relative(realSkillsRoot, realParent)
    const escapesRoot = relParent === '..'
      || relParent.startsWith('../')
      || relParent.startsWith('..\\')
      || isAbsolute(relParent)
    const realTarget = join(realParent, basename(targetPath))
    const rootFromExtra = extraRoots.includes(skillsRoot)
    const realCheckRoots = rootFromExtra ? [...extraRoots, realSkillsRoot] : (extraRoots.length > 0 ? extraRoots : undefined)
    if (escapesRoot || !isDeletableSkillPath(realTarget, realCheckRoots)) {
      return {
        ok: false,
        name,
        targetPath,
        code: 'not-deletable',
        error: 'skill parent directory resolves outside the skills root and will not be deleted',
      }
    }
    const info = await lstat(realTarget)
    if (info.isSymbolicLink()) {
      await rm(realTarget, { force: false })
      return { ok: true, name, targetPath, error: '' }
    }
    if (!info.isDirectory()) {
      return {
        ok: false,
        name,
        targetPath,
        code: 'not-deletable',
        error: 'skill target path is not a directory',
      }
    }
    const entries = await readdir(realTarget, { withFileTypes: true })
    const hasSkillDoc = entries.some(entry => entry.name.toLowerCase() === 'skill.md' && entry.isFile())
    if (!hasSkillDoc) {
      return {
        ok: false,
        name,
        targetPath,
        code: 'not-deletable',
        error: 'target directory does not contain SKILL.md and will not be deleted',
      }
    }
    await rmWithRetry(realTarget, { recursive: true, force: false })
    return { ok: true, name, targetPath, error: '' }
  } catch (error) {
    const code = (error as { code?: unknown } | null | undefined)?.code
    if (code === 'ENOENT') {
      return {
        ok: false,
        name,
        targetPath,
        code: 'not-found',
        error: `skill directory does not exist at ${targetPath}`,
      }
    }
    return {
      ok: false,
      name,
      targetPath,
      code: 'delete-failed',
      error: error instanceof Error ? error.message : String(error),
    }
  }
  })
}
