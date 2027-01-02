import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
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

interface HookViolation {
  file: string
  line: number
  fnName: string
  hook: string
  reason: 'after-return' | 'conditional' | 'after-return+conditional' | 'invalid-scope'
}

type FunctionBoundaryNode =
  | ts.FunctionDeclaration
  | ts.FunctionExpression
  | ts.ArrowFunction
  | ts.MethodDeclaration
  | ts.GetAccessorDeclaration
  | ts.SetAccessorDeclaration
  | ts.ConstructorDeclaration

function getReactHookName(call: ts.CallExpression): string | null {
  if (ts.isIdentifier(call.expression) && /^use[A-Z]/.test(call.expression.text)) {
    return call.expression.text
  }
  if (
    ts.isPropertyAccessExpression(call.expression)
    && ts.isIdentifier(call.expression.expression)
    && call.expression.expression.text === 'React'
    && /^use[A-Z]/.test(call.expression.name.text)
  ) {
    return `React.${call.expression.name.text}`
  }
  return null
}

function isFunctionBoundary(node: ts.Node): node is FunctionBoundaryNode {
  return ts.isFunctionDeclaration(node)
    || ts.isFunctionExpression(node)
    || ts.isArrowFunction(node)
    || ts.isMethodDeclaration(node)
    || ts.isGetAccessorDeclaration(node)
    || ts.isSetAccessorDeclaration(node)
    || ts.isConstructorDeclaration(node)
}

function isShortCircuitBinary(node: ts.Node): node is ts.BinaryExpression {
  return ts.isBinaryExpression(node) && (
    node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
    || node.operatorToken.kind === ts.SyntaxKind.BarBarToken
    || node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken
    || node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandEqualsToken
    || node.operatorToken.kind === ts.SyntaxKind.BarBarEqualsToken
    || node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionEqualsToken
  )
}

function isAlwaysConditionalNode(node: ts.Node): boolean {
  return ts.isWhileStatement(node)
    || ts.isDoStatement(node)
    || ts.isCatchClause(node)
}

function isReactWrapperCall(call: ts.CallExpression): boolean {
  if (ts.isIdentifier(call.expression)) {
    return call.expression.text === 'memo' || call.expression.text === 'forwardRef'
  }
  if (
    ts.isPropertyAccessExpression(call.expression)
    && ts.isIdentifier(call.expression.expression)
    && call.expression.expression.text === 'React'
  ) {
    return call.expression.name.text === 'memo' || call.expression.name.text === 'forwardRef'
  }
  return false
}

function isComponentOrHookName(name: string): boolean {
  return /^[A-Z]/.test(name) || /^use[A-Z]/.test(name)
}

function describeFunctionScope(fnNode: FunctionBoundaryNode): { fnName: string; allowsHooks: boolean } {
  if (
    ts.isMethodDeclaration(fnNode)
    || ts.isGetAccessorDeclaration(fnNode)
    || ts.isSetAccessorDeclaration(fnNode)
    || ts.isConstructorDeclaration(fnNode)
  ) {
    const fnName = fnNode.name && ts.isIdentifier(fnNode.name) ? fnNode.name.text : '(member)'
    return { fnName, allowsHooks: false }
  }

  if (fnNode.name && ts.isIdentifier(fnNode.name)) {
    const fnName = fnNode.name.text
    if (isComponentOrHookName(fnName)) return { fnName, allowsHooks: true }
  }

  let current: ts.Node = fnNode
  let wrappedByReactHelper = false
  while (ts.isParenthesizedExpression(current.parent) || (ts.isCallExpression(current.parent) && isReactWrapperCall(current.parent))) {
    if (ts.isCallExpression(current.parent)) wrappedByReactHelper = true
    current = current.parent
  }

  if (ts.isVariableDeclaration(current.parent) && ts.isIdentifier(current.parent.name)) {
    const fnName = current.parent.name.text
    return { fnName, allowsHooks: wrappedByReactHelper || isComponentOrHookName(fnName) }
  }

  if (ts.isPropertyAssignment(current.parent) && ts.isIdentifier(current.parent.name)) {
    const fnName = current.parent.name.text
    return { fnName, allowsHooks: wrappedByReactHelper || isComponentOrHookName(fnName) }
  }

  if (ts.isExportAssignment(current.parent)) {
    return { fnName: '(default export)', allowsHooks: true }
  }

  const fnName = fnNode.name && ts.isIdentifier(fnNode.name) ? fnNode.name.text : '(anonymous)'
  return { fnName, allowsHooks: wrappedByReactHelper }
}

function hasReactImport(sf: ts.SourceFile): boolean {
  for (const stmt of sf.statements) {
    if (
      ts.isImportDeclaration(stmt)
      && ts.isStringLiteral(stmt.moduleSpecifier)
      && (stmt.moduleSpecifier.text === 'react' || stmt.moduleSpecifier.text.startsWith('react/'))
    ) {
      return true
    }
  }
  return false
}

function containsDirectExit(node: ts.Node): boolean {
  if (isFunctionBoundary(node)) return false
  if (ts.isReturnStatement(node) || ts.isThrowStatement(node)) return true
  let found = false
  ts.forEachChild(node, (child) => {
    if (!found && containsDirectExit(child)) found = true
  })
  return found
}

function findHookViolationsInSource(file: string, source: string): HookViolation[] {
  const sf = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  if (!file.endsWith('.tsx') && !hasReactImport(sf)) return []

  const violations: HookViolation[] = []

  const recordIfHook = (
    call: ts.CallExpression,
    fnName: string,
    allowsHooks: boolean,
    inConditional: boolean,
    seenExit: boolean,
  ): void => {
    const hook = getReactHookName(call)
    if (hook === null) return
    if (!allowsHooks) {
      const { line } = sf.getLineAndCharacterOfPosition(call.getStart(sf))
      violations.push({ file, line: line + 1, fnName, hook, reason: 'invalid-scope' })
      return
    }
    if (!seenExit && !inConditional) return
    const { line } = sf.getLineAndCharacterOfPosition(call.getStart(sf))
    violations.push({
      file,
      line: line + 1,
      fnName,
      hook,
      reason: seenExit && inConditional
        ? 'after-return+conditional'
        : seenExit
          ? 'after-return'
          : 'conditional',
    })
  }

  const checkFunction = (fnNode: FunctionBoundaryNode): void => {
    if (!fnNode.body) return
    const { fnName, allowsHooks } = describeFunctionScope(fnNode)

    const walkBlock = (block: ts.Block, inConditional: boolean, initialSeenExit: boolean): void => {
      let exited = initialSeenExit
      for (const stmt of block.statements) {
        walk(stmt, inConditional, exited)
        if (containsDirectExit(stmt)) exited = true
      }
    }

    const walk = (node: ts.Node, inConditional: boolean, seenExit: boolean): void => {
      if (node !== fnNode && isFunctionBoundary(node)) return
      if (ts.isBlock(node)) {
        walkBlock(node, inConditional, seenExit)
        return
      }
      if (ts.isCallExpression(node)) {
        recordIfHook(node, fnName, allowsHooks, inConditional, seenExit)
        if (node.questionDotToken !== undefined) {
          walk(node.expression, inConditional, seenExit)
          for (const arg of node.arguments) walk(arg, true, seenExit)
          return
        }
      }
      if (ts.isElementAccessExpression(node) && node.questionDotToken !== undefined) {
        walk(node.expression, inConditional, seenExit)
        walk(node.argumentExpression, true, seenExit)
        return
      }
      if (ts.isTryStatement(node)) {
        walkBlock(node.tryBlock, inConditional, seenExit)
        if (node.catchClause) walk(node.catchClause, true, seenExit)
        if (node.finallyBlock) walkBlock(node.finallyBlock, inConditional, seenExit)
        return
      }
      if (ts.isParameter(node) || ts.isBindingElement(node)) {
        walk(node.name, inConditional, seenExit)
        if (node.initializer) walk(node.initializer, true, seenExit)
        return
      }

      const nextCond = inConditional || isAlwaysConditionalNode(node)
      ts.forEachChild(node, (child) => {
        if (isShortCircuitBinary(node)) {
          walk(child, child === node.left ? inConditional : true, seenExit)
          return
        }
        if (ts.isIfStatement(node)) {
          walk(child, child === node.expression ? inConditional : true, seenExit)
          return
        }
        if (ts.isConditionalExpression(node)) {
          walk(child, child === node.condition ? inConditional : true, seenExit)
          return
        }
        if (ts.isSwitchStatement(node) || ts.isForOfStatement(node) || ts.isForInStatement(node)) {
          walk(child, child === node.expression ? inConditional : true, seenExit)
          return
        }
        if (ts.isForStatement(node)) {
          walk(child, child === node.initializer ? inConditional : true, seenExit)
          return
        }
        walk(child, nextCond, seenExit)
      })
    }

    for (const param of fnNode.parameters) {
      walk(param, false, false)
    }
    if (ts.isBlock(fnNode.body)) {
      walkBlock(fnNode.body, false, false)
    } else {
      walk(fnNode.body, false, false)
    }
  }

  const visit = (node: ts.Node, inFunction: boolean): void => {
    if (isFunctionBoundary(node)) {
      checkFunction(node)
      ts.forEachChild(node, child => visit(child, true))
      return
    }
    if (!inFunction && ts.isCallExpression(node)) {
      recordIfHook(node, '(module)', false, false, false)
    }
    ts.forEachChild(node, child => visit(child, inFunction))
  }

  visit(sf, false)
  return violations
}

test('React components and hooks call hooks unconditionally before any early return', async () => {
  const afterReturn = findHookViolationsInSource(
    'sample.tsx',
    'function Sample({ ready }: { ready: boolean }) { if (!ready) return null; const fn = useCallback(() => {}, []); return fn }',
  )
  assert.deepEqual(afterReturn.map(v => [v.hook, v.reason]), [['useCallback', 'after-return']])

  const conciseArrow = findHookViolationsInSource(
    'sample.tsx',
    'const Sample = ({ ready }: { ready: boolean }) => ready ? useMemo(() => 1, []) : null',
  )
  assert.deepEqual(conciseArrow.map(v => [v.hook, v.reason]), [['useMemo', 'conditional']])

  const nestedBlocks = findHookViolationsInSource(
    'sample.tsx',
    'function Sample({ ready }: { ready: boolean }) { try { if (!ready) return null; useState(0) } catch {} { if (!ready) return null; useEffect(() => {}, []) } return null }',
  )
  assert.deepEqual(nestedBlocks.map(v => [v.hook, v.reason]), [
    ['useState', 'after-return'],
    ['useEffect', 'after-return'],
  ])

  const conditionalSyntax = findHookViolationsInSource(
    'sample.tsx',
    'function Sample({ fn, x = useMemo(() => 1, []) }: { fn?: (v: number) => void; x?: number }) { let a: unknown = true; a &&= useState(0); fn?.(useRef(0)); const { y = useId() } = { y: undefined }; return [x, y] }',
  )
  assert.deepEqual(conditionalSyntax.map(v => [v.hook, v.reason]), [
    ['useMemo', 'conditional'],
    ['useState', 'conditional'],
    ['useRef', 'conditional'],
    ['useId', 'conditional'],
  ])

  const invalidScopes = findHookViolationsInSource(
    'sample.tsx',
    'function Sample() { const onClick = () => { useState(0) }; return onClick }',
  )
  assert.deepEqual(invalidScopes.map(v => [v.hook, v.reason]), [['useState', 'invalid-scope']])

  const allowedPatterns = findHookViolationsInSource(
    'sample.tsx',
    [
      'const Sample = memo(function Sample() {',
      '  const helper = { get value() { return 1 } }',
      '  class Local { run() { return 2 } }',
      '  switch (useMode()) { default: break }',
      '  for (const item of useItems()) { void item }',
      '  for (const key in useMap()) { void key }',
      '  for (let i = useInitial(); i < 0; i += 1) { void i }',
      '  return [helper, Local, useCallback(() => {}, [])]',
      '})',
    ].join('\n'),
  )
  assert.deepEqual(allowedPatterns, [])

  const nonReactTs = findHookViolationsInSource(
    'plain.ts',
    'export function run(flag: boolean) { if (flag) return useCustomHelper(); return null }',
  )
  assert.deepEqual(nonReactTs, [])

  const files = await collectTsFiles(resolve(root, 'src'))
  const violations: HookViolation[] = []
  for (const file of files) {
    const rel = file.slice(root.length + 1).replace(/\\/g, '/')
    const content = await readFile(file, 'utf8')
    violations.push(...findHookViolationsInSource(rel, content))
  }
  assert.deepEqual(
    violations,
    [],
    `React hook order violations found:\n${violations.map(v => `${v.file}:${v.line} ${v.fnName} calls ${v.hook} (${v.reason})`).join('\n')}`,
  )
})
