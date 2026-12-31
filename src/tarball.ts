/**
 * Streaming `.tgz` (gzip + USTAR/PAX tar) single-file extractor.
 *
 * Used for the China-reachable npmmirror tarball fallback: npm packages bundle
 * multiple files (e.g. both compact v4 and legacy v3 catalogs), so streaming
 * through gunzip lets us stop and cancel the HTTP download the moment the
 * target file finishes — skipping the remaining ~60% of the archive.
 */
import { createGunzip } from 'node:zlib'
import { MAX_CATALOG_BYTES, STREAM_IDLE_TIMEOUT_MS, STREAM_TOTAL_TIMEOUT_MS } from './catalogTransport.ts'

const TAR_BLOCK = 512

function readAscii(block: Uint8Array, start: number, end: number): string {
  let limit = end
  for (let i = start; i < end; i += 1) {
    if (block[i] === 0) {
      limit = i
      break
    }
  }
  return Buffer.from(block.subarray(start, limit)).toString('utf8')
}

function parseOctal(block: Uint8Array, start: number, end: number): number {
  const raw = readAscii(block, start, end).trim()
  if (raw === '') return 0
  if (!/^[0-7]+$/.test(raw)) throw new Error('invalid tar entry size')
  const parsed = Number.parseInt(raw, 8)
  if (!Number.isFinite(parsed) || parsed < 0) throw new Error('invalid tar entry size')
  return parsed
}

function normalizeTarPath(raw: string): string {
  return raw.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '').replace(/^\/+/, '')
}

const MAX_TAR_METADATA_BYTES = 65_536

function parsePaxPath(data: Buffer): string | undefined {
  let pos = 0
  while (pos < data.length) {
    const space = data.indexOf(0x20 /* ' ' */, pos)
    if (space < 0) break
    const len = Number.parseInt(data.subarray(pos, space).toString('ascii'), 10)
    const headerLen = space - pos + 1
    if (!Number.isFinite(len) || len <= headerLen || pos + len > data.length) break
    let end = pos + len
    if (data[end - 1] === 0x0a /* '\n' */) end -= 1
    const record = data.subarray(space + 1, end).toString('utf8')
    if (record.startsWith('path=')) return record.slice(5)
    pos += len
  }
  return undefined
}

export interface ExtractedTgzFiles {
  readonly primary: Buffer
  readonly primaryPath?: string
  readonly fallback?: { readonly path: string; readonly bytes: Buffer }
  readonly optional: ReadonlyMap<string, Buffer>
  readonly optionalInterrupted: boolean
}

/**
 * Extract the highest-priority matching file from a gzipped tar response
 * stream, optionally capturing sidecar files in the same single pass. When
 * the primary target (`targetPaths[0]`) and all requested `optionalPaths`
 * finish, the underlying HTTP stream is cancelled immediately so the remaining
 * archive is never downloaded. Missing optional paths do not fail extraction.
 * @param response - HTTP 200 response whose body is a `.tgz` stream.
 * @param targetPaths - Normalized primary paths in descending preference order.
 * @param optionalPaths - Normalized optional sidecar paths to capture if present.
 * @param maxBytes - Upper bound for both compressed download and decompressed output.
 * @param abortSignal - Caller abort signal; post-primary errors never swallow an external abort.
 * @returns The extracted primary bytes, matched optional files, and whether optional scanning aborted early.
 */
export interface ExtractTgzOptions {
  readonly optionalPrefixes?: readonly string[]
  readonly maxOptionalFiles?: number
  readonly maxOptionalBytes?: number
  /**
   * Invoked when a primary target finishes extraction; may register additional
   * exact optional paths discovered dynamically (e.g. manifest.subscription_path).
   */
  readonly onPrimaryCaptured?: (primaryPath: string, primaryBytes: Buffer, addOptionalPath: (path: string) => void) => void
  /**
   * Whether the currently captured primary file is already self-sufficient so
   * post-primary stream errors may degrade gracefully instead of failing extraction.
   */
  readonly isPrimaryReady?: (primaryPath: string, primaryBytes: Buffer, optional: ReadonlyMap<string, Buffer>) => boolean
  /**
   * Whether all desired primary and optional files have been captured so the
   * underlying HTTP stream can be cancelled immediately.
   */
  readonly isComplete?: (primaryPath: string, primaryBytes: Buffer, optional: ReadonlyMap<string, Buffer>) => boolean
}

export async function extractFilesFromTgzResponse(
  response: Response,
  targetPaths: readonly string[],
  optionalPaths: readonly string[],
  maxBytes: number,
  abortSignal?: AbortSignal,
  options: ExtractTgzOptions = {},
): Promise<ExtractedTgzFiles> {
  const tooLarge = `catalog exceeds the ${String(Math.round(maxBytes / (1024 * 1024)))} MiB size limit`
  if (Number(response.headers.get('content-length')) > maxBytes) {
    void response.body?.cancel().catch(() => undefined)
    throw new Error(tooLarge)
  }
  if (response.body === null) throw new Error('catalog tarball response is empty')

  const normalizedTargets = targetPaths.map(normalizeTarPath)
  const targetRank = new Map<string, number>()
  for (let i = 0; i < normalizedTargets.length; i += 1) {
    const path = normalizedTargets[i]!
    if (!targetRank.has(path)) targetRank.set(path, i)
  }
  const optionalSet = new Set<string>()
  for (const rawPath of optionalPaths) {
    const normalized = normalizeTarPath(rawPath)
    if (normalized !== '' && !targetRank.has(normalized)) optionalSet.add(normalized)
  }
  const normalizedPrefixes = (options.optionalPrefixes ?? [])
    .map(normalizeTarPath)
    .filter(prefix => prefix !== '')
  const maxOptionalFiles = options.maxOptionalFiles ?? 256
  const maxOptionalBytes = options.maxOptionalBytes ?? MAX_CATALOG_BYTES
  let optionalBytes = 0
  const matchesOptional = (path: string): boolean => {
    if (optionalSet.has(path)) return true
    for (const prefix of normalizedPrefixes) {
      if (path.startsWith(prefix)) return true
    }
    return false
  }
  const addDynamicOptional = (rawPath: string): void => {
    const normalized = normalizeTarPath(rawPath)
    if (normalized !== '' && !targetRank.has(normalized)) optionalSet.add(normalized)
  }
  const reader = response.body.getReader()
  const gunzip = createGunzip()

  let compressedBytes = 0
  let decompressedBytes = 0
  let pending: Buffer = Buffer.alloc(0)
  let phase: 'header' | 'body' | 'padding' = 'header'
  let remainingBody = 0
  let remainingPad = 0
  let captureKind: 'none' | 'target' | 'optional' | 'longname' | 'pax' = 'none'
  let captureRank = Number.POSITIVE_INFINITY
  let captureTargetPath = ''
  let captureOptionalPath = ''
  let capturedChunks: Buffer[] = []
  let nextLongName: string | undefined
  let nextPaxPath: string | undefined
  let found: Buffer | undefined
  let foundPath = ''
  let foundRank = Number.POSITIVE_INFINITY
  let fallback: { readonly path: string; readonly bytes: Buffer } | undefined
  let fallbackRank = Number.POSITIVE_INFINITY
  const optionalFound = new Map<string, Buffer>()
  let optionalInterrupted = false
  let doneParsing = false
  let streamError: unknown

  const resetCapture = (): void => {
    captureKind = 'none'
    captureRank = Number.POSITIVE_INFINITY
    captureTargetPath = ''
    captureOptionalPath = ''
    capturedChunks = []
  }

  const isTargetReady = (path: string, bytes: Buffer, rank: number): boolean => {
    if (options.isPrimaryReady !== undefined) {
      return options.isPrimaryReady(path, bytes, optionalFound)
    }
    return rank === 0
  }

  const hasFinalPrimary = (): boolean => {
    if (found !== undefined && isTargetReady(foundPath, found, foundRank)) return true
    if (fallback !== undefined && isTargetReady(fallback.path, fallback.bytes, fallbackRank)) return true
    return false
  }
  const canSwallowPostPrimaryError = (): boolean => hasFinalPrimary() && !abortSignal?.aborted
  const interruptOptional = (): void => {
    optionalInterrupted = true
    doneParsing = true
  }

  const checkDone = (): void => {
    if (found === undefined) return
    if (options.isComplete !== undefined) {
      if (options.isComplete(foundPath, found, optionalFound)) {
        doneParsing = true
      }
      return
    }
    if (normalizedPrefixes.length === 0 && hasFinalPrimary() && optionalFound.size === optionalSet.size) {
      doneParsing = true
    }
  }

  const commitTarget = (bytes: Buffer): void => {
    if (captureRank < foundRank) {
      if (found !== undefined && foundRank < fallbackRank) {
        fallback = { path: foundPath, bytes: found }
        fallbackRank = foundRank
      }
      found = bytes
      foundPath = captureTargetPath
      foundRank = captureRank
      options.onPrimaryCaptured?.(foundPath, found, addDynamicOptional)
    } else if (captureRank < fallbackRank) {
      fallback = { path: captureTargetPath, bytes }
      fallbackRank = captureRank
    }
    checkDone()
  }

  const commitOptional = (bytes: Buffer): void => {
    if (captureOptionalPath !== '' && !optionalFound.has(captureOptionalPath)) {
      if (optionalFound.size >= maxOptionalFiles || optionalBytes + bytes.byteLength > maxOptionalBytes) {
        optionalInterrupted = true
        return
      }
      optionalBytes += bytes.byteLength
      optionalFound.set(captureOptionalPath, bytes)
    }
    checkDone()
  }

  const processDecompressed = (chunk: Buffer): void => {
    if (doneParsing) return
    decompressedBytes += chunk.byteLength
    if (decompressedBytes > maxBytes) {
      throw new Error(tooLarge)
    }
    pending = pending.length === 0 ? chunk : Buffer.concat([pending, chunk])

    while (!doneParsing) {
      if (phase === 'header') {
        if (pending.length < TAR_BLOCK) break
        const header = pending.subarray(0, TAR_BLOCK)
        pending = pending.subarray(TAR_BLOCK)
        if (header.every(byte => byte === 0)) {
          doneParsing = true
          break
        }
        const name = readAscii(header, 0, 100)
        const prefix = readAscii(header, 345, 500)
        const headerPath = prefix !== '' ? `${prefix}/${name}` : name
        const size = parseOctal(header, 124, 136)
        if (size > maxBytes) throw new Error(tooLarge)
        const typeFlag = header[156]
        const resolvedPath = normalizeTarPath(nextPaxPath ?? nextLongName ?? headerPath)
        nextPaxPath = undefined
        nextLongName = undefined

        const isRegularFile = typeFlag === 0 || typeFlag === 0x30 /* '0' */
        const isLongName = typeFlag === 0x4c /* 'L' */
        const isPax = typeFlag === 0x78 /* 'x' */
        resetCapture()
        const rank = isRegularFile ? targetRank.get(resolvedPath) : undefined
        if (rank !== undefined && (rank < foundRank || rank < fallbackRank)) {
          captureKind = 'target'
          captureRank = rank
          captureTargetPath = resolvedPath
        } else if (isRegularFile && matchesOptional(resolvedPath) && !optionalFound.has(resolvedPath)) {
          if (optionalFound.size >= maxOptionalFiles || optionalBytes + size > maxOptionalBytes) {
            optionalInterrupted = true
          } else {
            captureKind = 'optional'
            captureOptionalPath = resolvedPath
          }
        } else if (isLongName) {
          if (size > MAX_TAR_METADATA_BYTES) throw new Error('tar longname entry is too large')
          captureKind = 'longname'
        } else if (isPax) {
          if (size > MAX_TAR_METADATA_BYTES) throw new Error('tar pax entry is too large')
          captureKind = 'pax'
        }

        remainingBody = size
        remainingPad = (TAR_BLOCK - (size % TAR_BLOCK)) % TAR_BLOCK
        if (remainingBody > 0) {
          phase = 'body'
        } else {
          if (captureKind === 'target') {
            commitTarget(Buffer.alloc(0))
            resetCapture()
            if (doneParsing) break
          } else if (captureKind === 'optional') {
            commitOptional(Buffer.alloc(0))
            resetCapture()
            if (doneParsing) break
          }
          phase = remainingPad > 0 ? 'padding' : 'header'
        }
      } else if (phase === 'body') {
        if (pending.length === 0) break
        const take = Math.min(pending.length, remainingBody)
        if (captureKind !== 'none') {
          capturedChunks.push(Buffer.from(pending.subarray(0, take)))
        }
        pending = pending.subarray(take)
        remainingBody -= take
        if (remainingBody === 0) {
          if (captureKind === 'target') {
            commitTarget(capturedChunks.length === 1 ? capturedChunks[0]! : Buffer.concat(capturedChunks))
            resetCapture()
            if (doneParsing) break
          } else if (captureKind === 'optional') {
            commitOptional(capturedChunks.length === 1 ? capturedChunks[0]! : Buffer.concat(capturedChunks))
            resetCapture()
            if (doneParsing) break
          } else if (captureKind === 'longname') {
            const raw = Buffer.concat(capturedChunks).toString('utf8').replace(/\0.*$/, '')
            nextLongName = raw
          } else if (captureKind === 'pax') {
            nextPaxPath = parsePaxPath(Buffer.concat(capturedChunks))
          }
          resetCapture()
          phase = remainingPad > 0 ? 'padding' : 'header'
        }
      } else {
        if (pending.length === 0) break
        const skip = Math.min(pending.length, remainingPad)
        pending = pending.subarray(skip)
        remainingPad -= skip
        if (remainingPad === 0) phase = 'header'
      }
    }
  }

  let finished = false
  let resolveDone!: () => void
  let rejectDone!: (error: unknown) => void
  const gunzipDone = new Promise<void>((resolve, reject) => {
    resolveDone = resolve
    rejectDone = reject
  })
  gunzipDone.catch(() => undefined)

  gunzip.on('data', (chunk: Buffer) => {
    if (finished) return
    try {
      processDecompressed(chunk)
      if (doneParsing && !finished) {
        finished = true
        resolveDone()
        gunzip.destroy()
      }
    } catch (error) {
      if (!finished) {
        finished = true
        if (canSwallowPostPrimaryError()) {
          interruptOptional()
          resolveDone()
        } else {
          streamError = error
          rejectDone(error)
        }
        gunzip.destroy()
      }
    }
  })
  gunzip.on('error', (error) => {
    if (!finished) {
      finished = true
      if (canSwallowPostPrimaryError()) {
        interruptOptional()
        resolveDone()
      } else {
        streamError = error
        rejectDone(error)
      }
    }
  })
  gunzip.on('end', () => {
    if (!finished) {
      finished = true
      if (!doneParsing && (phase === 'body' || remainingBody > 0 || (phase === 'header' && pending.length > 0))) {
        if (canSwallowPostPrimaryError()) {
          interruptOptional()
          resolveDone()
          return
        }
        const truncated = new Error('catalog tarball tar stream was truncated')
        streamError = truncated
        rejectDone(truncated)
        return
      }
      resolveDone()
    }
  })

  const onAbort = (): void => {
    const reason = abortSignal?.reason ?? new DOMException('The operation was aborted', 'AbortError')
    if (streamError === undefined) streamError = reason
    void reader.cancel(reason).catch(() => undefined)
  }
  if (abortSignal?.aborted) {
    onAbort()
  } else {
    abortSignal?.addEventListener('abort', onAbort, { once: true })
  }
  const totalTimer = setTimeout(() => {
    const err = new Error('catalog tarball stream timed out')
    if (canSwallowPostPrimaryError()) {
      interruptOptional()
    } else if (streamError === undefined) {
      streamError = err
    }
    void reader.cancel(err).catch(() => undefined)
  }, STREAM_TOTAL_TIMEOUT_MS)
  totalTimer.unref?.()
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  const resetIdleTimer = (): void => {
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      const err = new Error('catalog tarball stream stalled')
      if (canSwallowPostPrimaryError()) {
        interruptOptional()
      } else if (streamError === undefined) {
        streamError = err
      }
      void reader.cancel(err).catch(() => undefined)
    }, STREAM_IDLE_TIMEOUT_MS)
    idleTimer.unref?.()
  }

  try {
    resetIdleTimer()
    for (;;) {
      if (doneParsing || streamError !== undefined) break
      let readResult: ReadableStreamReadResult<Uint8Array>
      try {
        readResult = await reader.read()
      } catch (error) {
        if (canSwallowPostPrimaryError()) {
          interruptOptional()
          break
        }
        throw error
      }
      const { done, value } = readResult
      if (done) break
      resetIdleTimer()
      compressedBytes += value.byteLength
      if (compressedBytes > maxBytes) {
        if (canSwallowPostPrimaryError()) {
          interruptOptional()
          break
        }
        throw new Error(tooLarge)
      }
      await new Promise<void>((resolve, reject) => {
        if (doneParsing || streamError !== undefined) {
          resolve()
          return
        }
        const onErr = (err: unknown): void => {
          cleanup()
          if (doneParsing || streamError !== undefined) {
            resolve()
          } else if (canSwallowPostPrimaryError()) {
            interruptOptional()
            resolve()
          } else {
            reject(err)
          }
        }
        const onClose = (): void => { cleanup(); resolve() }
        const cleanup = (): void => {
          gunzip.off('error', onErr)
          gunzip.off('close', onClose)
        }
        gunzip.once('error', onErr)
        gunzip.once('close', onClose)
        gunzip.write(value, (err) => {
          cleanup()
          if (err && !doneParsing && streamError === undefined) {
            if (canSwallowPostPrimaryError()) {
              interruptOptional()
              resolve()
            } else {
              reject(err)
            }
          } else {
            resolve()
          }
        })
      })
      if (doneParsing || streamError !== undefined) break
    }
    if (!doneParsing && streamError === undefined) {
      gunzip.end()
      await gunzipDone
    }
    if (streamError !== undefined && !canSwallowPostPrimaryError()) throw streamError
  } finally {
    abortSignal?.removeEventListener('abort', onAbort)
    clearTimeout(totalTimer)
    if (idleTimer !== undefined) clearTimeout(idleTimer)
    gunzip.destroy()
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }

  if (found === undefined) {
    throw new Error(`catalog tarball did not contain ${targetPaths.join(' or ')}`)
  }
  return {
    primary: found,
    primaryPath: foundPath,
    ...(fallback !== undefined ? { fallback } : {}),
    optional: optionalFound,
    optionalInterrupted,
  }
}

/**
 * Extract the highest-priority matching file from a gzipped tar response
 * stream. When the primary target (`targetPaths[0]`) finishes, the underlying
 * HTTP stream is cancelled immediately so the remaining archive is never
 * downloaded. If a lower-priority fallback path appears earlier in the tar
 * stream, it is retained while scanning continues for the primary target.
 * @param response - HTTP 200 response whose body is a `.tgz` stream.
 * @param targetPaths - Normalized paths in descending preference order.
 * @param maxBytes - Upper bound for both compressed download and decompressed output.
 * @returns The extracted file bytes.
 */
export async function extractFileFromTgzResponse(
  response: Response,
  targetPaths: readonly string[],
  maxBytes: number,
): Promise<Buffer> {
  const { primary } = await extractFilesFromTgzResponse(response, targetPaths, [], maxBytes)
  return primary
}

export interface SubdirExtractLimits {
  readonly maxCompressedBytes: number
  readonly maxDecompressedBytes: number
  readonly maxExtractedBytes: number
  readonly maxFileBytes: number
  readonly maxFiles: number
}

export interface ExtractedSubdir {
  readonly executeBits: ReadonlyMap<string, number>
  readonly files: ReadonlyMap<string, Buffer>
  readonly totalBytes: number
}

function normalizeRelativeSkillPath(raw: string): string | null {
  const cleaned = raw.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/+$/, '')
  if (cleaned === '') return null
  const segments = cleaned.split('/')
  for (const seg of segments) {
    if (seg === '' || seg === '.' || seg === '..' || seg.includes(':') || /[\u0000-\u001f]/.test(seg)) {
      return null
    }
  }
  return segments.join('/')
}

/**
 * Stream a GitHub repository `.tar.gz` archive (which always nests repository
 * files under a single `<repo>-<ref>/` root prefix) and extract only regular
 * files under `subdir` (or the repository root when `subdir === ''`).
 *
 * Symlinks, hardlinks, special files, and path-traversal entries are ignored
 * or rejected, and memory is bounded strictly to the extracted skill files.
 */
export interface ExtractSubdirOptions {
  readonly signal?: AbortSignal
  readonly onProgress?: () => void
  /** Stop streaming once a depth-first archive (e.g. GitHub git archive) exits `subdir`. */
  readonly earlyExitOnSubdirEnd?: boolean
}

export async function extractSubdirFromTgzResponse(
  response: Response,
  subdir: string,
  limits: SubdirExtractLimits,
  options?: ExtractSubdirOptions,
): Promise<ExtractedSubdir> {
  const contentLength = Number(response.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > limits.maxCompressedBytes) {
    void response.body?.cancel().catch(() => undefined)
    throw new Error('skill archive exceeds the compressed size limit')
  }
  if (response.body === null) throw new Error('skill archive response is empty')

  if (options?.signal?.aborted) {
    void response.body.cancel().catch(() => undefined)
    throw options.signal.reason instanceof Error ? options.signal.reason : new Error('download aborted')
  }

  const normalizedSubdir = subdir.trim() === '' ? '' : normalizeRelativeSkillPath(subdir.trim())
  if (subdir.trim() !== '' && normalizedSubdir === null) {
    void response.body?.cancel().catch(() => undefined)
    throw new Error(`unsafe skill subpath: ${subdir}`)
  }
  const prefix = normalizedSubdir === '' ? '' : `${normalizedSubdir}/`

  const reader = response.body.getReader()
  const onAbort = (): void => {
    void reader.cancel(options?.signal?.reason).catch(() => undefined)
  }
  options?.signal?.addEventListener('abort', onAbort, { once: true })
  const gunzip = createGunzip()
  const files = new Map<string, Buffer>()
  const lowerFiles = new Map<string, string>()
  const directoryPrefixes = new Set<string>()
  const executeBits = new Map<string, number>()
  let fileExecuteBits = 0

  let compressedBytes = 0
  let decompressedBytes = 0
  let extractedBytes = 0
  let pending: Buffer = Buffer.alloc(0)
  let phase: 'header' | 'body' | 'padding' = 'header'
  let remainingBody = 0
  let remainingPad = 0
  let captureKind: 'none' | 'file' | 'longname' | 'pax' = 'none'
  let capturePath = ''
  let capturedChunks: Buffer[] = []
  let nextLongName: string | undefined
  let nextPaxPath: string | undefined
  let seenPrefix = false
  let doneParsing = false
  let streamError: unknown

  const resetCapture = (): void => {
    captureKind = 'none'
    capturePath = ''
    capturedChunks = []
  }

  const commitFile = (relPath: string, bytes: Buffer): void => {
    const lower = relPath.toLowerCase()
    const existingCasePath = lowerFiles.get(lower)
    if (existingCasePath !== undefined && existingCasePath !== relPath) {
      throw new Error(`skill archive contains case-conflicting paths: "${existingCasePath}" and "${relPath}"`)
    }
    if (directoryPrefixes.has(lower)) {
      throw new Error(`skill archive contains conflicting file and directory path: "${relPath}"`)
    }
    const parts = lower.split('/')
    for (let i = 1; i < parts.length; i += 1) {
      const ancestor = parts.slice(0, i).join('/')
      if (lowerFiles.has(ancestor)) {
        throw new Error(`skill archive contains conflicting file and directory path: "${relPath}"`)
      }
      directoryPrefixes.add(ancestor)
    }
    const previous = files.get(relPath)
    if (previous === undefined && files.size >= limits.maxFiles) {
      throw new Error(`skill exceeds the ${String(limits.maxFiles)}-file limit`)
    }
    const nextTotal = extractedBytes - (previous?.byteLength ?? 0) + bytes.byteLength
    if (nextTotal > limits.maxExtractedBytes) {
      throw new Error('extracted skill exceeds the size limit')
    }
    extractedBytes = nextTotal
    files.set(relPath, bytes)
    lowerFiles.set(lower, relPath)
    if (fileExecuteBits) executeBits.set(relPath, fileExecuteBits)
    else executeBits.delete(relPath)
  }

  const processDecompressed = (chunk: Buffer): void => {
    if (doneParsing) return
    decompressedBytes += chunk.byteLength
    if (decompressedBytes > limits.maxDecompressedBytes) {
      throw new Error('skill archive exceeds the decompressed size limit')
    }
    pending = pending.length === 0 ? chunk : Buffer.concat([pending, chunk])

    while (!doneParsing) {
      if (phase === 'header') {
        if (pending.length < TAR_BLOCK) break
        const header = pending.subarray(0, TAR_BLOCK)
        pending = pending.subarray(TAR_BLOCK)
        if (header.every(byte => byte === 0)) {
          doneParsing = true
          break
        }
        const name = readAscii(header, 0, 100)
        const prefixField = readAscii(header, 345, 500)
        const headerPath = prefixField !== '' ? `${prefixField}/${name}` : name
        const size = parseOctal(header, 124, 136)
        const typeFlag = header[156]
        const isRegularFile = typeFlag === 0 || typeFlag === 0x30 /* '0' */
        const isLongName = typeFlag === 0x4c /* 'L' */
        const isLongLink = typeFlag === 0x4b /* 'K' */
        const isPax = typeFlag === 0x78 /* 'x' */
        const isGlobalPax = typeFlag === 0x67 /* 'g' */
        const isMetadata = isLongName || isLongLink || isPax || isGlobalPax
        const resolvedPath = isMetadata
          ? ''
          : normalizeTarPath(nextPaxPath ?? nextLongName ?? headerPath)
        if (!isMetadata) {
          nextPaxPath = undefined
          nextLongName = undefined
        }
        resetCapture()

        if (options?.earlyExitOnSubdirEnd === true && prefix !== '' && !isMetadata) {
          const slash = resolvedPath.indexOf('/')
          if (slash > 0) {
            const repoRel = resolvedPath.slice(slash + 1)
            const inSubdir = repoRel.startsWith(prefix) || repoRel === normalizedSubdir
            if (inSubdir) {
              seenPrefix = true
            } else if (seenPrefix) {
              doneParsing = true
              break
            }
          }
        }

        if (isLongName) {
          if (size > MAX_TAR_METADATA_BYTES) throw new Error('tar longname entry is too large')
          captureKind = 'longname'
        } else if (isPax) {
          if (size > MAX_TAR_METADATA_BYTES) throw new Error('tar pax entry is too large')
          captureKind = 'pax'
        } else if (isRegularFile) {
          const slash = resolvedPath.indexOf('/')
          if (slash > 0) {
            const repoRel = resolvedPath.slice(slash + 1)
            const repoSegments = repoRel.split('/')
            const hasIgnoredSegment = repoSegments.some(seg => seg === '.git' || seg === 'node_modules')
            let candidate: string | null = null
            if (!hasIgnoredSegment) {
              if (prefix !== '') {
                if (repoRel.startsWith(prefix)) {
                  candidate = normalizeRelativeSkillPath(repoRel.slice(prefix.length))
                }
              } else if (repoRel !== '') {
                candidate = normalizeRelativeSkillPath(repoRel)
              }
            }
            if (candidate !== null) {
              if (size > limits.maxFileBytes) {
                throw new Error(`skill file "${candidate}" exceeds the single-file size limit`)
              }
              captureKind = 'file'
              capturePath = candidate
              fileExecuteBits = parseOctal(header, 100, 108) & 0o111
            }
          }
        }

        remainingBody = size
        remainingPad = (TAR_BLOCK - (size % TAR_BLOCK)) % TAR_BLOCK
        if (remainingBody > 0) {
          phase = 'body'
        } else {
          if (captureKind === 'file') {
            commitFile(capturePath, Buffer.alloc(0))
            resetCapture()
          }
          phase = remainingPad > 0 ? 'padding' : 'header'
        }
      } else if (phase === 'body') {
        if (pending.length === 0) break
        const take = Math.min(pending.length, remainingBody)
        if (captureKind !== 'none') {
          capturedChunks.push(Buffer.from(pending.subarray(0, take)))
        }
        pending = pending.subarray(take)
        remainingBody -= take
        if (remainingBody === 0) {
          if (captureKind === 'file') {
            commitFile(capturePath, capturedChunks.length === 1 ? capturedChunks[0]! : Buffer.concat(capturedChunks))
          } else if (captureKind === 'longname') {
            nextLongName = Buffer.concat(capturedChunks).toString('utf8').replace(/\0.*$/, '')
          } else if (captureKind === 'pax') {
            nextPaxPath = parsePaxPath(Buffer.concat(capturedChunks))
          }
          resetCapture()
          phase = remainingPad > 0 ? 'padding' : 'header'
        }
      } else {
        if (pending.length === 0) break
        const skip = Math.min(pending.length, remainingPad)
        pending = pending.subarray(skip)
        remainingPad -= skip
        if (remainingPad === 0) phase = 'header'
      }
    }
  }

  let finished = false
  let resolveDone!: () => void
  let rejectDone!: (error: unknown) => void
  const gunzipDone = new Promise<void>((resolve, reject) => {
    resolveDone = resolve
    rejectDone = reject
  })
  gunzipDone.catch(() => undefined)

  gunzip.on('data', (chunk: Buffer) => {
    if (finished) return
    try {
      processDecompressed(chunk)
      if (doneParsing && !finished) {
        finished = true
        resolveDone()
        gunzip.destroy()
      }
    } catch (error) {
      if (!finished) {
        finished = true
        streamError = error
        rejectDone(error)
        gunzip.destroy()
      }
    }
  })
  gunzip.on('error', (error) => {
    if (!finished) {
      finished = true
      streamError = error
      rejectDone(error)
    }
  })
  gunzip.on('end', () => {
    if (!finished) {
      finished = true
      if (!doneParsing && (phase === 'body' || remainingBody > 0 || (phase === 'header' && pending.length > 0))) {
        const truncated = new Error('skill archive tar stream was truncated')
        streamError = truncated
        rejectDone(truncated)
        return
      }
      resolveDone()
    }
  })

  try {
    for (;;) {
      if (options?.signal?.aborted) {
        throw options.signal.reason instanceof Error ? options.signal.reason : new Error('download aborted')
      }
      if (doneParsing || streamError !== undefined) break
      let readResult: ReadableStreamReadResult<Uint8Array>
      try {
        readResult = await reader.read()
      } catch (error) {
        if (options?.signal?.aborted) {
          throw options.signal.reason instanceof Error ? options.signal.reason : new Error('download aborted')
        }
        throw error
      }
      const { done, value } = readResult
      if (options?.signal?.aborted) {
        throw options.signal.reason instanceof Error ? options.signal.reason : new Error('download aborted')
      }
      if (done) break
      if (value.byteLength > 0) options?.onProgress?.()
      compressedBytes += value.byteLength
      if (compressedBytes > limits.maxCompressedBytes) {
        throw new Error('skill archive exceeds the compressed size limit')
      }
      await new Promise<void>((resolve, reject) => {
        if (doneParsing || streamError !== undefined) {
          resolve()
          return
        }
        const onErr = (err: unknown): void => {
          cleanup()
          if (doneParsing || streamError !== undefined) resolve()
          else reject(err)
        }
        const onClose = (): void => { cleanup(); resolve() }
        const cleanup = (): void => {
          gunzip.off('error', onErr)
          gunzip.off('close', onClose)
        }
        gunzip.once('error', onErr)
        gunzip.once('close', onClose)
        gunzip.write(value, (err) => {
          cleanup()
          if (err && !doneParsing && streamError === undefined) reject(err)
          else resolve()
        })
      })
      if (doneParsing || streamError !== undefined) break
    }
    if (!doneParsing && streamError === undefined) {
      gunzip.end()
      await gunzipDone
    }
    if (streamError !== undefined) throw streamError
  } finally {
    options?.signal?.removeEventListener('abort', onAbort)
    gunzip.destroy()
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }

  return { files, executeBits, totalBytes: extractedBytes }
}
