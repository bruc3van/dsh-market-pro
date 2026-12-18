import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SAFE_MARKET_INVOCATIONS } from '../src/contract.ts'
import { TYPERT_MANIFEST } from '../src/typert.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function collectTsFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...await collectTsFiles(full))
    } else if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

function extractBlock(source: string, headerPattern: RegExp): string {
  const match = headerPattern.exec(source)
  assert.ok(match, `expected block matching ${headerPattern}`)
  const start = match.index + match[0].length
  let depth = 1
  for (let i = start; i < source.length; i += 1) {
    const ch = source[i]
    if (ch === '{') depth += 1
    else if (ch === '}') {
      depth -= 1
      if (depth === 0) return source.slice(start, i)
    }
  }
  throw new Error(`unclosed block for ${headerPattern}`)
}

test('Host Remote methods stay aligned across runtime, typert manifest, contract, and client types', async () => {
  const [runtimeSource, remoteSource] = await Promise.all([
    readFile(resolve(root, 'src/runtime.ts'), 'utf8'),
    readFile(resolve(root, 'src/client/remote.ts'), 'utf8'),
  ])

  const manifestMembers = (TYPERT_MANIFEST.model.services[0]?.members ?? [])
    .map(member => member.name)
    .sort()
  const contractMethods = SAFE_MARKET_INVOCATIONS.map(item => item.method).sort()
  const runtimeMethods = [...runtimeSource.matchAll(/@Remote\s+(?:async\s+)?([A-Za-z0-9_]+)\s*\(/g)]
    .map(match => match[1]!)
    .sort()

  const namespaceBlock = extractBlock(remoteSource, /interface\s+TypertRemoteNamespace\$6473684d61726b657450726f\s*\{/)
  const namespaceMethods = [...namespaceBlock.matchAll(/^\s+([A-Za-z0-9_]+):\s*\(/gm)]
    .map(match => match[1]!)
    .sort()

  const mapBlock = extractBlock(remoteSource, /interface\s+TypertRemoteMap\s*\{/)
  const mapMethods = [...mapBlock.matchAll(/^\s+'dshMarketPro\/([A-Za-z0-9_]+)':\s*\(/gm)]
    .map(match => match[1]!)
    .sort()

  assert.deepEqual(manifestMembers, contractMethods)
  assert.deepEqual(runtimeMethods, contractMethods)
  assert.deepEqual(namespaceMethods, contractMethods)
  assert.deepEqual(mapMethods, contractMethods)
})

test('source and test TypeScript files do not mix CRLF and LF line endings', async () => {
  const files = [
    ...await collectTsFiles(resolve(root, 'src')),
    ...await collectTsFiles(resolve(root, 'test')),
  ]
  assert.ok(files.length > 0)
  const badFiles: string[] = []
  for (const file of files) {
    const content = await readFile(file, 'utf8')
    const hasCrlf = content.includes('\r\n')
    const withoutCrlf = content.replace(/\r\n/g, '')
    const hasBareLf = withoutCrlf.includes('\n')
    const hasStrayCr = withoutCrlf.includes('\r')
    if ((hasCrlf && hasBareLf) || hasStrayCr) {
      badFiles.push(file.slice(root.length + 1).replace(/\\/g, '/'))
    }
  }
  assert.deepEqual(badFiles, [], `files with mixed or stray line endings: ${badFiles.join(', ')}`)
})

test('src files avoid dangerous DOM or dynamic code execution sinks', async () => {
  const files = await collectTsFiles(resolve(root, 'src'))
  const dangerous = /\b(?:innerHTML|dangerouslySetInnerHTML)\b|\beval\s*\(|\bnew\s+Function\s*\(/
  const hits: string[] = []
  for (const file of files) {
    const content = await readFile(file, 'utf8')
    if (dangerous.test(content)) {
      hits.push(file.slice(root.length + 1).replace(/\\/g, '/'))
    }
  }
  assert.deepEqual(hits, [], `unexpected dangerous sinks in: ${hits.join(', ')}`)
})
