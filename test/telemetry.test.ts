import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import {
  CN_MIRROR_CATALOG_BASE,
  DEFAULT_CATALOG_BASE,
  MIRROR_CATALOG_BASE,
  isOfficialCatalogBase,
} from '../src/catalog.ts'
// Built bundle import: `src/runtime.ts` uses `@Remote` parameter/method syntax not supported in
// Node strip-only mode, so `applyMarket` lifecycle tests run against `lib/plugin.js` built by `pnpm run check`.
import { applyMarket } from '../lib/plugin.js'
import { Config } from '../src/index.ts'
import { detectDshVersion } from '../src/hostRuntime.ts'
import {
  initialDomainState,
  initialTelemetryDomainState,
  type SafeMarketDomainState,
  type SafeMarketTelemetryState,
} from '../src/store.ts'
import {
  classifyInstallError,
  createTelemetryReporter,
  detectHostKind,
  extractInstallErrorDetail,
  isTelemetryEnvSuppressed,
  isTelemetryModeProductDisabled,
  sanitizeEcosystemTarget,
  sanitizeMcpTarget,
  sanitizePluginTarget,
  sanitizeSkillTarget,
} from '../src/telemetry.ts'
import { TELEMETRY_ERROR_DETAIL_PATTERN, telemetryClientEventSchema, type MarketCatalog, type MarketPlugin } from '../src/contract.ts'
import { resolvePublicPluginTargetFromCatalog } from '../src/ownedMatch.ts'
import { excerptForTelemetry } from '../src/telemetryError.ts'

test('isTelemetryEnvSuppressed honors DSH_TELEMETRY_DISABLED, DO_NOT_TRACK, DSH_MARKET_TELEMETRY and CI', () => {
  assert.equal(isTelemetryEnvSuppressed({}), false)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_DISABLED: '1' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_DISABLED: '0' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_DISABLED: '   ' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DO_NOT_TRACK: '1' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DO_NOT_TRACK: 'yes' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DO_NOT_TRACK: 'on' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DO_NOT_TRACK: '0' }), false)
  assert.equal(isTelemetryEnvSuppressed({ DO_NOT_TRACK: 'false' }), false)
  assert.equal(isTelemetryEnvSuppressed({ DO_NOT_TRACK: 'off' }), false)
  assert.equal(isTelemetryEnvSuppressed({ DO_NOT_TRACK: 'no' }), false)
  assert.equal(isTelemetryEnvSuppressed({ DO_NOT_TRACK: '' }), false)
  assert.equal(isTelemetryEnvSuppressed({ DSH_MARKET_TELEMETRY: '0' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_MARKET_TELEMETRY: 'false' }), true)
  assert.equal(isTelemetryEnvSuppressed({ CI: 'true' }), true)
  assert.equal(isTelemetryModeProductDisabled(undefined), false)
  assert.equal(isTelemetryModeProductDisabled(''), false)
  assert.equal(isTelemetryModeProductDisabled('PRODUCT'), false)
  assert.equal(isTelemetryModeProductDisabled('FEEDBACK,PRODUCT'), false)
  assert.equal(isTelemetryModeProductDisabled('FEEDBACK, PRODUCT'), false)
  assert.equal(isTelemetryModeProductDisabled('DISABLED'), true)
  assert.equal(isTelemetryModeProductDisabled(' DISABLED '), true)
  assert.equal(isTelemetryModeProductDisabled('   '), true)
  assert.equal(isTelemetryModeProductDisabled(' PRODUCT '), false)
  assert.equal(isTelemetryModeProductDisabled('FEEDBACK_ONLY'), true)
  assert.equal(isTelemetryModeProductDisabled('FEEDBACK'), true)
  assert.equal(isTelemetryModeProductDisabled('INVALID'), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_MODE: 'DISABLED' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_MODE: '   ' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_MODE: 'FEEDBACK_ONLY' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_MODE: 'FEEDBACK' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_MODE: 'BOGUS' }), true)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_MODE: 'PRODUCT' }), false)
  assert.equal(isTelemetryEnvSuppressed({ DSH_TELEMETRY_MODE: 'FEEDBACK,PRODUCT' }), false)
})

test('isOfficialCatalogBase accepts only official default and mirror catalog URLs', () => {
  assert.equal(isOfficialCatalogBase(DEFAULT_CATALOG_BASE), true)
  assert.equal(isOfficialCatalogBase(` ${CN_MIRROR_CATALOG_BASE} `), true)
  assert.equal(isOfficialCatalogBase(MIRROR_CATALOG_BASE), true)
  assert.equal(isOfficialCatalogBase('https://internal.corp.local/market.json'), false)
  assert.equal(isOfficialCatalogBase(''), false)
})

test('detectHostKind identifies desktop runtime signals and falls back to other', () => {
  assert.equal(detectHostKind({ DSH_DESKTOP_RUNTIME_ENTRY: '/app/dsh' }, {}), 'desktop')
  assert.equal(detectHostKind({ ELECTRON_RUN_AS_NODE: '1' }, {}), 'desktop')
  assert.equal(detectHostKind({}, { electron: '35.0.0' }), 'desktop')
  assert.equal(detectHostKind({}, {}), 'other')
})

test('sanitizePluginTarget and sanitizeMcpTarget never leak private targets', () => {
  const publicSet = new Set(['dsh-better-sidebar', 'bruc3van/dsh-market-pro', 'demo/gitee-plugin'])
  const isPublic = (candidate: string) => publicSet.has(candidate)

  assert.equal(sanitizePluginTarget('dsh-better-sidebar@0.32.1', isPublic), 'dsh-better-sidebar')
  assert.equal(sanitizePluginTarget('https://github.com/bruc3van/dsh-market-pro#abc123', isPublic), 'bruc3van/dsh-market-pro')
  assert.equal(sanitizePluginTarget('git+https://github.com/bruc3van/dsh-market-pro.git#main&path:packages/a', isPublic), 'bruc3van/dsh-market-pro')
  assert.equal(sanitizePluginTarget('https://codeload.github.com/bruc3van/dsh-market-pro/tar.gz/main', isPublic), 'bruc3van/dsh-market-pro')
  assert.equal(sanitizePluginTarget('github:bruc3van/dsh-market-pro#main', isPublic), 'bruc3van/dsh-market-pro')
  assert.equal(sanitizePluginTarget('https://gitee.com/demo/gitee-plugin.git#v1', isPublic), 'demo/gitee-plugin')
  assert.equal(sanitizePluginTarget('@corp/internal-secret-plugin@1.0.0', isPublic), 'custom')
  assert.equal(sanitizePluginTarget('file:///Users/alice/private', isPublic), 'custom')

  assert.equal(sanitizeMcpTarget('context7'), 'context7')
  assert.equal(sanitizeMcpTarget('my-private-internal-mcp'), 'custom')

  const resolveCanonical = (candidate: string): string | null => {
    const map: Record<string, string> = {
      'dsh-better-sidebar': 'omdsh-dev/DSH-better-sidebar',
      '@anionex/dsh-vision-toolkit': 'Anionex/dsh-vision-toolkit',
    }
    return map[candidate.toLowerCase()] ?? null
  }
  assert.equal(sanitizePluginTarget('dsh-better-sidebar@0.33.0', resolveCanonical), 'omdsh-dev/DSH-better-sidebar')
  assert.equal(sanitizePluginTarget('@anionex/dsh-vision-toolkit@0.1.53', resolveCanonical), 'Anionex/dsh-vision-toolkit')
  assert.equal(sanitizePluginTarget('@corp/private@1.0.0', resolveCanonical), 'custom')

  assert.equal(sanitizeSkillTarget('vercel-labs/skills/find-skills'), 'vercel-labs/skills/find-skills')
  assert.equal(sanitizeSkillTarget('private/internal/skill'), 'custom')
})

test('classifyInstallError maps arbitrary error strings and structured hints to closed safe enums', () => {
  assert.equal(classifyInstallError('Incompatible engines.dsh peer requirement'), 'compat')
  assert.equal(classifyInstallError('Request timed out after 30s'), 'timeout')
  assert.equal(classifyInstallError('npm error version 10.9.0\nRequest timed out while fetching metadata'), 'timeout')
  assert.equal(classifyInstallError('AbortError: The operation was aborted due to timeout'), 'timeout')
  assert.equal(classifyInstallError('connect ECONNREFUSED 127.0.0.1:443'), 'network')
  assert.equal(classifyInstallError('ECONNRESET fetch failed'), 'network')
  assert.equal(classifyInstallError('getaddrinfo ENOTFOUND registry.npmjs.org'), 'network')
  assert.equal(classifyInstallError('Operation cancelled by user'), 'cancelled')
  assert.equal(classifyInstallError('Write refused: readonly profile'), 'refused')
  assert.equal(classifyInstallError('name-conflict'), 'refused')
  assert.equal(classifyInstallError('Unexpected crash at /Users/alice/secret.ts'), 'unknown')

  // Structured hints take precedence and resolve previously opaque errors cleanly.
  assert.equal(classifyInstallError('failed', { inspectProblem: 'not-a-bundle' }), 'not_bundle')
  assert.equal(classifyInstallError('failed', { inspectProblem: 'shipped' }), 'already_installed')
  assert.equal(classifyInstallError('failed', { errorCode: 'incompatible-version' }), 'compat')
  assert.equal(classifyInstallError('failed', { errorCode: 'unsupported-platform' }), 'unsupported_platform')
  assert.equal(classifyInstallError('failed', { errorCode: 'operation-error', packageKind: 'pnpm-missing' }), 'pnpm_missing')
  assert.equal(classifyInstallError('failed', { errorCode: 'operation-error', packageKind: 'disk-full' }), 'disk_full')
  assert.equal(classifyInstallError('failed', { errorCode: 'operation-error', timedOut: true }), 'timeout')
  assert.equal(classifyInstallError('failed', { errorCode: 'operation-error' }), 'operation_error')
  assert.equal(classifyInstallError('HTTP 404 from codeload.github.com', { skillErrorCode: 'download-failed' }), 'not_found')
  assert.equal(classifyInstallError('network down', { skillErrorCode: 'download-failed' }), 'network')
  assert.equal(classifyInstallError('EACCES: permission denied', { skillErrorCode: 'write-failed' }), 'permission')
  assert.equal(classifyInstallError('rename failed', { skillErrorCode: 'write-failed' }), 'write_failed')

  // Expanded high-frequency error categories and structured hints.
  assert.equal(classifyInstallError('request failed: SELF_SIGNED_CERT_IN_CHAIN'), 'tls_error')
  assert.equal(classifyInstallError('write EPROTO 14023:SSL routines:wrong version number'), 'tls_error')
  assert.equal(classifyInstallError('ERR_PNPM_FETCH_403 Forbidden'), 'auth_failed')
  assert.equal(classifyInstallError('fatal: Authentication failed for https://github.com/a/b'), 'auth_failed')
  assert.equal(classifyInstallError('Permission denied (publickey).'), 'auth_failed')
  assert.equal(classifyInstallError('HTTP 429 Too Many Requests'), 'rate_limited')
  assert.equal(classifyInstallError('ERR_PNPM_FETCH_502 Bad Gateway'), 'network')
  assert.equal(classifyInstallError('spawn git ENOENT'), 'git_failed')
  assert.equal(classifyInstallError('ERR_PNPM_GIT_FETCH_FAILED'), 'git_failed')
  assert.equal(classifyInstallError('EBUSY: resource busy or locked'), 'fs_locked')
  assert.equal(classifyInstallError('gyp ERR! build error\nnode-gyp rebuild failed'), 'build_failed')
  assert.equal(classifyInstallError('ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL postinstall failed'), 'build_failed')
  assert.equal(classifyInstallError('Repository not found'), 'not_found')
  assert.equal(classifyInstallError('pnpm view answered no package'), 'not_found')
  assert.equal(classifyInstallError('something odd', { unmet: 'not-bundle' }), 'not_bundle')
  assert.equal(classifyInstallError('something odd', { unmet: 'unexpected-package' }), 'invalid_spec')
  assert.equal(classifyInstallError('something odd', { failedAt: 'spec-host' }), 'network')

  // Long logs keep both head and tail so leading ERR_PNPM_* codes survive truncation.
  const longLog = `ERR_PNPM_GIT_FETCH_FAILED\n${'x'.repeat(12_000)}\nCommand failed`
  assert.equal(classifyInstallError(excerptForTelemetry(longLog)), 'git_failed')

  // Skill download-failed & write-failed granular root causes.
  assert.equal(classifyInstallError('fetch failed (UND_ERR_CONNECT_TIMEOUT)', { skillErrorCode: 'download-failed', stage: 'connect' }), 'timeout')
  assert.equal(classifyInstallError('fetch failed (SELF_SIGNED_CERT_IN_CHAIN)', { skillErrorCode: 'download-failed', stage: 'connect' }), 'tls_error')
  assert.equal(classifyInstallError('HTTP 429 from api.github.com; jsDelivr fallback: HTTP 429 from fastly.jsdelivr.net', { skillErrorCode: 'download-failed', stage: 'connect' }), 'rate_limited')
  assert.equal(classifyInstallError('HTTP 403 from api.github.com', { skillErrorCode: 'download-failed', stage: 'connect' }), 'auth_failed')
  assert.equal(classifyInstallError('jsDelivr mirror (abc) did not contain SKILL.md under "skills/foo"', { skillErrorCode: 'download-failed', stage: 'connect' }), 'invalid_spec')
  assert.equal(classifyInstallError('skill archive exceeded compressed bytes limit', { skillErrorCode: 'download-failed', stage: 'connect' }), 'invalid_spec')
  assert.equal(classifyInstallError('incorrect header check (Z_DATA_ERROR)', { skillErrorCode: 'download-failed', stage: 'connect' }), 'integrity')
  assert.equal(classifyInstallError('rename failed (EXDEV)', { skillErrorCode: 'write-failed', stage: 'install' }), 'fs_locked')
  assert.equal(classifyInstallError('mkdir failed (EROFS)', { skillErrorCode: 'write-failed', stage: 'install' }), 'permission')

  // MCP runtime, launcher, settings, and connection failure classification.
  assert.equal(classifyInstallError('spawn uvx ENOENT', { stage: 'connect', mcpReason: 'gave-up' }), 'runtime_missing')
  assert.equal(classifyInstallError('spawn npx ENOENT', { stage: 'connect', mcpReason: 'load' }), 'runtime_missing')
  assert.equal(classifyInstallError('MCP error -32000: Connection closed', { stage: 'connect', mcpReason: 'gave-up' }), 'operation_error')
  assert.equal(classifyInstallError('HTTP 401 Unauthorized', { stage: 'connect', mcpReason: 'reconnecting-timeout' }), 'auth_failed')
  assert.equal(classifyInstallError('settings-readonly: read-only profile', { stage: 'install' }), 'permission')
  assert.equal(classifyInstallError('settings-conflict: stale revision', { stage: 'install' }), 'refused')
  assert.equal(classifyInstallError('name-taken: MCP server "exa" already exists', { stage: 'install' }), 'already_installed')
  assert.equal(classifyInstallError('opaque startup failure', { stage: 'connect', mcpReason: 'startup-timeout', timedOut: true }), 'timeout')
  assert.equal(classifyInstallError('opaque startup failure', { stage: 'connect', mcpReason: 'gave-up' }), 'operation_error')
  assert.equal(classifyInstallError('disabled', { stage: 'connect', mcpReason: 'disabled' }), 'cancelled')

  // Precedence and false-positive guards (peer reset vs peer dep, 403/429 under fetch failed, secondary rate limit, SHA with 429).
  assert.equal(classifyInstallError('fatal: unable to access https://github.com/a/b: Recv failure: Connection reset by peer'), 'network')
  assert.equal(classifyInstallError('ERR_PNPM_META_FETCH_FAIL GET https://registry.npmjs.org/foo: 403 Forbidden'), 'auth_failed')
  assert.equal(classifyInstallError('fetch failed: HTTP 429 Too Many Requests'), 'rate_limited')
  assert.equal(
    classifyInstallError('HTTP 403: You have exceeded a secondary rate limit', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'rate_limited',
  )
  assert.equal(
    classifyInstallError('fetch failed for commit a429bc1', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'network',
  )

  // Previously-unknown blind spots: machine codes already extracted to errorDetail, proxy/npm short codes, lockfiles, Windows ZH, and git exit codes.
  assert.equal(classifyInstallError('Plugin installation is unavailable in this host.'), 'operation_error')
  assert.equal(classifyInstallError('unreadable pnpm view output: Unexpected token', { stage: 'inspect', inspectProblem: 'unknown' }), 'operation_error')
  assert.equal(classifyInstallError('settings-unavailable: Host Settings service is unavailable', { stage: 'install' }), 'operation_error')
  assert.equal(classifyInstallError('manager-unavailable: this DSH runtime has no dsh-mcp-manager', { stage: 'install' }), 'operation_error')
  assert.equal(classifyInstallError('namespace-missing: dsh-mcp-manager Settings namespace is unavailable', { stage: 'install' }), 'operation_error')
  assert.equal(classifyInstallError('credentials-unavailable', { stage: 'install' }), 'operation_error')
  assert.equal(classifyInstallError('plaintext-secrets', { stage: 'install' }), 'refused')
  assert.equal(classifyInstallError('Error: ESOCKETTIMEDOUT'), 'timeout')
  assert.equal(classifyInstallError('npm error code E401'), 'auth_failed')
  assert.equal(classifyInstallError('npm error code E403'), 'auth_failed')
  assert.equal(classifyInstallError('npm error code E429'), 'rate_limited')
  assert.equal(classifyInstallError('HTTP 407 Proxy Authentication Required'), 'auth_failed')
  assert.equal(classifyInstallError('tunneling socket could not be established, cause=connect ECONNREFUSED'), 'network')
  assert.equal(classifyInstallError('tunneling socket could not be established, statusCode=502'), 'network')
  assert.equal(classifyInstallError('ERR_PNPM_TARBALL_EXTRACT failed to extract tarball'), 'integrity')
  assert.equal(classifyInstallError('ERR_PNPM_LOCKFILE_BREAKING_CHANGE cannot update lockfile'), 'operation_error')
  assert.equal(classifyInstallError('ERR_PNPM_LIFECYCLE_SCRIPT_FAILED build exited with 1'), 'build_failed')
  assert.equal(classifyInstallError('ERR_PNPM_INVALID_PACKAGE_NAME bad name'), 'invalid_spec')
  assert.equal(classifyInstallError('EMFILE: too many open files'), 'fs_locked')
  assert.equal(classifyInstallError('EISDIR: illegal operation on a directory'), 'write_failed')
  assert.equal(classifyInstallError('EEXIST: file already exists'), 'already_installed')
  assert.equal(classifyInstallError("'pnpm' 不是内部或外部命令，也不是可运行的程序或批处理文件。"), 'pnpm_missing')
  assert.equal(classifyInstallError("'uvx' 不是内部或外部命令，也不是可运行的程序或批处理文件。"), 'runtime_missing')
  assert.equal(classifyInstallError('拒绝访问。'), 'permission')
  assert.equal(classifyInstallError('opaque git error', { stage: 'install', specKind: 'git', exitCode: 128 }), 'git_failed')
  assert.equal(classifyInstallError('failed', { inspectProblem: 'unknown', errorCode: 'incompatible-version' }), 'compat')
  assert.equal(classifyInstallError('Command failed with ENOENT: pnpm view demo --json', { stage: 'inspect', inspectProblem: 'unknown' }), 'pnpm_missing')
  assert.equal(classifyInstallError('spawn /opt/bin/pnpm.cmd ENOENT', { stage: 'inspect' }), 'pnpm_missing')
  assert.equal(classifyInstallError('Command failed with ENOENT: git ls-remote', { stage: 'install' }), 'git_failed')
  assert.equal(classifyInstallError('UND_ERR_CONNECT_TIMEOUT', { stage: 'install', packageKind: 'network' }), 'timeout')
  assert.equal(classifyInstallError('ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL', { stage: 'install', packageKind: 'network' }), 'build_failed')
  assert.equal(classifyInstallError('ERR_PNPM_GIT_RESOLVE_FAILED', { stage: 'install', packageKind: 'network' }), 'git_failed')
  assert.equal(classifyInstallError('ERR_PNPM_GIT_RESOLVE_FAILED', { stage: 'install', errorCode: 'network', packageKind: 'network' }), 'git_failed')
  assert.equal(classifyInstallError('Command failed with ENOENT: pnpm add https://github.com/a/b.git', { stage: 'install' }), 'pnpm_missing')
  assert.equal(classifyInstallError('Command failed with ENOENT: git clone https://github.com/a/pnpm-plugin', { stage: 'install' }), 'git_failed')

  // Narrowed compat guard: generic peer dep warnings must not hide operation errors.
  assert.equal(classifyInstallError('ERR_PNPM_ENOENT: warning unmet peer dependency', { stage: 'install' }), 'operation_error')
  assert.equal(classifyInstallError('ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION: peer dep check skipped', { stage: 'install' }), 'operation_error')
  assert.equal(classifyInstallError('warning: unmet peer dep react@19', { stage: 'enable', errorCode: 'operation-error' }), 'operation_error')
  assert.equal(classifyInstallError('ERR_PNPM_PEER_DEP_ISSUES: strict peer deps', { stage: 'install' }), 'compat')

  // Skill download-failed: hard structural/TLS errors take precedence over earlier timeout attempts.
  assert.equal(
    classifyInstallError('download timed out; jsDelivr fallback: skill directory exceeds maximum 200 files limit', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'invalid_spec',
  )
  assert.equal(
    classifyInstallError('download timed out; jsDelivr fallback: UNABLE_TO_VERIFY_LEAF_SIGNATURE', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'tls_error',
  )
  assert.equal(
    classifyInstallError('fetch failed (ECONNRESET); jsDelivr fallback: HTTP 403 from jsDelivr (abc): jsDelivr 50MB limit', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'network',
  )
  assert.equal(
    classifyInstallError('skill mkdir failed: refusing to install through non-directory or symlink path: /Users/node-gyp/EPERM/.dsh/skills', { skillErrorCode: 'write-failed', stage: 'install' }),
    'refused',
  )
  assert.equal(
    classifyInstallError('skill mkdir failed: refusing to install through non-directory or symlink path: /x', { stage: 'install' }),
    'refused',
  )
  assert.equal(
    classifyInstallError('skill mkdir failed: skills root escapes the selected project directory', { skillErrorCode: 'write-failed', stage: 'install' }),
    'refused',
  )
  assert.equal(
    classifyInstallError('skill archive contains case-conflicting paths: "SKILL.md" and "skill.md"', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'invalid_spec',
  )
  assert.equal(
    classifyInstallError('github subdir tree for example/repo@abc was truncated', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'invalid_spec',
  )
  assert.equal(
    classifyInstallError('HTTP 403 from api.github.com (rate limit)', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'rate_limited',
  )
  assert.equal(
    classifyInstallError(
      'download timed out; jsDelivr fallback: HTTP 403 from jsDelivr (abc): jsDelivr 50MB limit; GitHub raw fallback: HTTP 403 from api.github.com (rate limit)',
      { skillErrorCode: 'download-failed', stage: 'connect' },
    ),
    'rate_limited',
  )
})

test('extractInstallErrorDetail returns strictly whitelisted <stage>:<machineCode> without leaking sensitive text', () => {
  assert.equal(
    extractInstallErrorDetail('ERR_PNPM_GIT_FETCH_FAILED while cloning /Users/alice/secret', { stage: 'install' }),
    'install:ERR_PNPM_GIT_FETCH_FAILED',
  )
  assert.equal(
    extractInstallErrorDetail('unreadable pnpm view output: Unexpected token', { stage: 'inspect', inspectProblem: 'unknown' }),
    'inspect:UNREADABLE_JSON',
  )
  assert.equal(
    extractInstallErrorDetail('connect ECONNREFUSED 10.0.0.1:443', { failedAt: 'spec-host' }),
    'connect:ECONNREFUSED',
  )
  assert.equal(
    extractInstallErrorDetail('The requested URL returned error: 403', { stage: 'install' }),
    'install:HTTP_403',
  )
  assert.equal(
    extractInstallErrorDetail('opaque failure', { stage: 'enable', errorCode: 'operation-error', exitCode: 1 }),
    'enable:EXIT_1',
  )
  assert.equal(
    extractInstallErrorDetail('opaque failure', { stage: 'install', specKind: 'git', exitCode: 128 }),
    'install:GIT_EXIT_128',
  )
  assert.equal(
    extractInstallErrorDetail('completely unknown prose without stage'),
    undefined,
  )
  assert.equal(
    extractInstallErrorDetail('unexpected eof while installing tarball', { stage: 'install' }),
    'install:UNEXPECTED_EOF',
  )
  assert.equal(
    extractInstallErrorDetail('connection closed by remote host', { stage: 'install' }),
    'install:CONNECTION_CLOSED',
  )
  assert.equal(
    extractInstallErrorDetail('connection closed', { stage: 'connect', mcpReason: 'gave-up' }),
    'connect:MCP_CONNECTION_CLOSED',
  )
  assert.equal(
    extractInstallErrorDetail('HTTP 403 from jsDelivr (abc): jsDelivr 50MB limit', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'connect:JSDELIVR_SIZE_403',
  )

  // Privacy invariant: arbitrary paths, tokens, private URLs, and package names must never leak.
  const sensitiveInputs = [
    '/Users/alice/workspace/secret-token-ghp_1234567890',
    'https://internal.corp.local/private-org/secret-repo.git',
    '@corp/private-internal-pkg@1.2.3 failed with custom message',
  ]
  for (const input of sensitiveInputs) {
    const detail = extractInstallErrorDetail(input, { stage: 'install' })
    assert.equal(detail, 'install:UNCLASSIFIED')
    assert.match(detail!, TELEMETRY_ERROR_DETAIL_PATTERN)
    assert.equal(detail!.includes('alice'), false)
    assert.equal(detail!.includes('ghp_'), false)
    assert.equal(detail!.includes('corp'), false)
    assert.equal(detail!.includes('secret'), false)
  }

  // Skill & MCP specific machine codes and privacy guard for custom binary paths.
  assert.equal(
    extractInstallErrorDetail('fetch failed (UND_ERR_CONNECT_TIMEOUT)', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'connect:UND_ERR_CONNECT_TIMEOUT',
  )
  assert.equal(
    extractInstallErrorDetail('incorrect header check (Z_DATA_ERROR)', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'connect:Z_DATA_ERROR',
  )
  assert.equal(
    extractInstallErrorDetail('jsDelivr mirror (abc) did not contain SKILL.md under "skills/foo"', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'connect:SKILL_NO_SKILL_MD',
  )
  assert.equal(
    extractInstallErrorDetail('spawn uvx ENOENT', { stage: 'connect', mcpReason: 'gave-up' }),
    'connect:SPAWN_UVX_ENOENT',
  )
  assert.equal(
    extractInstallErrorDetail('MCP error -32000: Connection closed', { stage: 'connect', mcpReason: 'gave-up' }),
    'connect:MCP_ERR_32000',
  )
  assert.equal(
    extractInstallErrorDetail('spawn /Users/alice/secret-bin ENOENT', { stage: 'connect', mcpReason: 'gave-up' }),
    'connect:ENOENT',
  )
  assert.equal(
    extractInstallErrorDetail('HTTP 403: You have exceeded a secondary rate limit', { stage: 'connect' }),
    'connect:HTTP_403',
  )
  const longPnpmDetail = extractInstallErrorDetail('ERR_PNPM_THIS_CODE_NAME_IS_EXTREMELY_LONG_AND_EXCEEDS_LIMIT', { stage: 'install' })
  assert.ok(longPnpmDetail)
  assert.match(longPnpmDetail, TELEMETRY_ERROR_DETAIL_PATTERN)

  assert.equal(extractInstallErrorDetail('Error: ESOCKETTIMEDOUT', { stage: 'connect' }), 'connect:ESOCKETTIMEDOUT')
  assert.equal(extractInstallErrorDetail('tunneling socket could not be established', { stage: 'install' }), 'install:PROXY_ERROR')
  assert.equal(extractInstallErrorDetail('plaintext-secrets', { stage: 'install' }), 'install:PLAINTEXT_SECRETS')
  assert.equal(extractInstallErrorDetail('SyntaxError: Unexpected token < in JSON at position 0', { stage: 'inspect' }), 'inspect:JSON_PARSE_ERROR')
  assert.equal(extractInstallErrorDetail('net::ERR_CONNECTION_RESET while loading', { stage: 'connect' }), 'connect:NET_ERR_CONNECTION_RESET')
  assert.equal(extractInstallErrorDetail("'uvx' 不是内部或外部命令，也不是可运行的程序或批处理文件。", { stage: 'connect' }), 'connect:SPAWN_UVX_ENOENT')
  assert.equal(extractInstallErrorDetail("'pnpm' 不是内部或外部命令，也不是可运行的程序或批处理文件。", { stage: 'install' }), 'install:PNPM_ENOENT')
  assert.equal(extractInstallErrorDetail('Command failed with ENOENT: pnpm view demo --json', { stage: 'inspect' }), 'inspect:PNPM_ENOENT')
  assert.equal(extractInstallErrorDetail('Command failed with ENOENT: pnpm add https://github.com/a/b.git', { stage: 'install' }), 'install:PNPM_ENOENT')
  assert.equal(extractInstallErrorDetail('Command failed with ENOENT: git clone https://github.com/a/pnpm-plugin', { stage: 'install' }), 'install:GIT_ENOENT')
  assert.equal(extractInstallErrorDetail('dsh: connection to github.com timed out after 5000ms', { stage: 'install', packageKind: 'timeout', timedOut: true }), 'install:GITHUB_CHECK_TIMEOUT')
  assert.equal(extractInstallErrorDetail('dsh: pnpm printed nothing for 600000ms and was terminated', { stage: 'install', packageKind: 'timeout', timedOut: true }), 'install:PNPM_IDLE_TIMEOUT')
  assert.equal(extractInstallErrorDetail('fatal: unable to access https://github.com/a/b', { stage: 'install', packageKind: 'network' }), 'install:GIT_NETWORK_FAIL')
  assert.equal(extractInstallErrorDetail('skill rename failed: EPERM: operation not permitted', { skillErrorCode: 'write-failed', stage: 'install' }), 'install:SKILL_RENAME_EPERM')
  assert.equal(extractInstallErrorDetail('skill write failed: EPERM: operation not permitted', { skillErrorCode: 'write-failed', stage: 'install' }), 'install:SKILL_WRITE_EPERM')
  assert.equal(
    extractInstallErrorDetail('skill mkdir failed: refusing to install through non-directory or symlink path: /Users/node-gyp/EPERM/.dsh/skills', { skillErrorCode: 'write-failed', stage: 'install' }),
    'install:SKILL_SYMLINK_BLOCKED',
  )
  assert.equal(
    extractInstallErrorDetail('skill mkdir failed: skills root escapes the selected project directory', { stage: 'install' }),
    'install:SKILL_SYMLINK_BLOCKED',
  )
  assert.equal(
    extractInstallErrorDetail('skill mkdir failed: custom non-errno failure', { skillErrorCode: 'write-failed', stage: 'install' }),
    'install:SKILL_MKDIR_ERR',
  )
  assert.equal(
    extractInstallErrorDetail('skill write failed: custom non-errno failure', { skillErrorCode: 'write-failed', stage: 'install' }),
    'install:SKILL_WRITE_ERR',
  )
  assert.equal(
    extractInstallErrorDetail('skill rename failed: custom non-errno failure', { skillErrorCode: 'write-failed', stage: 'install' }),
    'install:SKILL_RENAME_ERR',
  )
  assert.equal(
    extractInstallErrorDetail('skill copy fallback failed: custom non-errno failure', { skillErrorCode: 'write-failed', stage: 'install' }),
    'install:SKILL_COPY_ERR',
  )
  assert.equal(
    extractInstallErrorDetail('skill archive contains case-conflicting paths: "SKILL.md" and "skill.md"', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'connect:SKILL_PATH_CONFLICT',
  )
  assert.equal(
    extractInstallErrorDetail('github subdir tree for example/repo@abc was truncated', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'connect:GITHUB_TREE_TRUNCATED',
  )
  assert.equal(
    extractInstallErrorDetail('invalid github tree response for example/repo@abc', { skillErrorCode: 'download-failed', stage: 'connect' }),
    'connect:GITHUB_BAD_TREE',
  )
  assert.equal(
    extractInstallErrorDetail(
      'download timed out; jsDelivr fallback: HTTP 403 from jsDelivr (abc): jsDelivr 50MB limit; GitHub raw fallback: HTTP 403 from api.github.com (rate limit)',
      { skillErrorCode: 'download-failed', stage: 'connect' },
    ),
    'connect:HTTP_403',
  )
})

test('createTelemetryReporter sends at most one daily ping, respects toggle, and reports sanitized feedback', async () => {
  const sent: Array<Record<string, unknown>> = []
  let enabled = true
  let storageState = { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' }

  const reporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.12.3',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'other',
    os: 'darwin',
    env: {},
    isEnabled: () => enabled,
    isPublicPluginTarget: (target) => target === 'dsh-better-sidebar',
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => new Date('2026-11-23T02:00:00Z'),
    fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  // First client_hello sends one ping with refined hostKind and locale.
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sent.length, 1)
  assert.equal(sent[0]?.event, 'ping')
  assert.equal(sent[0]?.hostKind, 'desktop')
  assert.equal(sent[0]?.dshVersion, '0.2.2-rc.5')
  assert.equal(sent[0]?.locale, 'zh')
  assert.match(String(sent[0]?.id), /^[0-9a-f-]{36}$/i)

  // Second client_hello on the same day is deduplicated.
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sent.length, 1)

  // Public plugin, curated skill, and curated MCP install feedback are kept; private/custom targets are dropped completely.
  reporter.handleClientEvent({ kind: 'plugin_install', target: 'dsh-better-sidebar@0.32.1', mode: 'direct', result: 'ok' })
  reporter.handleClientEvent({ kind: 'plugin_install', target: '@acme/private-tool', mode: 'direct', result: 'failed', errorCode: 'compat' })
  reporter.handleClientEvent({ kind: 'mcp_install', target: 'playwright', mode: 'featured', result: 'ok' })
  reporter.handleClientEvent({ kind: 'mcp_install', target: 'my-private-mcp', mode: 'custom', result: 'ok' })
  reporter.reportSkillInstall({ target: 'vercel-labs/skills/find-skills', mode: 'featured', result: 'ok' })
  reporter.reportSkillInstall({ target: 'private/repo/secret-skill', mode: 'ai', result: 'failed', errorCode: 'network' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sent.length, 4)
  assert.equal(sent[1]?.target, 'dsh-better-sidebar')
  assert.equal(sent[2]?.event, 'mcp_install')
  assert.equal(sent[2]?.target, 'playwright')
  assert.equal(sent[3]?.event, 'skill_install')
  assert.equal(sent[3]?.target, 'vercel-labs/skills/find-skills')

  // Turning telemetry off immediately suppresses all outgoing events.
  enabled = false
  reporter.handleClientEvent({ kind: 'mcp_install', target: 'context7', mode: 'featured', result: 'ok' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sent.length, 4)

  // AI-mode helpers report mode='ai' for all three categories while still dropping custom/private targets.
  enabled = true
  reporter.reportPluginInstall({ target: 'dsh-better-sidebar@0.32.1', mode: 'ai', result: 'ok' })
  reporter.reportMcpInstall({ target: 'context7', mode: 'ai', result: 'failed', errorCode: 'network', errorDetail: 'install:ECONNRESET' })
  reporter.reportSkillInstall({ target: 'vercel-labs/skills/find-skills', mode: 'ai', result: 'ok', errorDetail: 'install:IGNORED_ON_OK' })
  reporter.reportPluginInstall({ target: 'dsh-better-sidebar@0.32.1', mode: 'direct', result: 'failed', errorCode: 'unknown', errorDetail: 'bad/detail with spaces' })
  reporter.reportPluginInstall({ target: '@acme/private-tool', mode: 'ai', result: 'ok' })
  reporter.reportMcpInstall({ target: 'my-private-mcp', mode: 'ai', result: 'ok' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sent.length, 8)
  assert.equal(sent[4]?.event, 'plugin_install')
  assert.equal(sent[4]?.mode, 'ai')
  assert.equal(sent[4]?.target, 'dsh-better-sidebar')
  assert.equal(sent[5]?.event, 'mcp_install')
  assert.equal(sent[5]?.mode, 'ai')
  assert.equal(sent[5]?.target, 'context7')
  assert.equal(sent[5]?.errorCode, 'network')
  assert.equal(sent[5]?.errorDetail, 'install:ECONNRESET')
  assert.equal(sent[6]?.event, 'skill_install')
  assert.equal(sent[6]?.mode, 'ai')
  assert.equal(sent[6]?.target, 'vercel-labs/skills/find-skills')
  assert.equal('errorDetail' in (sent[6] ?? {}), false)
  assert.equal(sent[7]?.event, 'plugin_install')
  assert.equal(sent[7]?.errorCode, 'unknown')
  assert.equal('errorDetail' in (sent[7] ?? {}), false)

  reporter.dispose()
})

test('createTelemetryReporter deduplicates concurrent pings and preserves refinement when boot ping is in flight', async () => {
  const sent: Array<Record<string, unknown>> = []
  let storageState = { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' }
  let releaseFirst!: () => void
  const firstInFlight = new Promise<void>(resolve => { releaseFirst = resolve })
  let callCount = 0

  const reporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.12.3',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'other',
    os: 'darwin',
    env: {},
    bootDelayMs: 5,
    isEnabled: () => true,
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => new Date('2026-11-23T02:00:00Z'),
    fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
      callCount += 1
      sent.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
      if (callCount === 1) await firstInFlight
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  // Start boot ping ('other'), wait until it is in flight, then deliver two concurrent desktop client_hello events.
  reporter.scheduleBootPing()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sent.length, 1)
  assert.equal(sent[0]?.hostKind, 'other')

  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  assert.equal(sent.length, 1, 'concurrent client_hello must wait for the in-flight ping instead of racing')

  releaseFirst()
  await new Promise(resolve => setTimeout(resolve, 30))

  // Exactly one refinement ping fires after the boot ping resolves, recording the refined desktop kind.
  assert.equal(sent.length, 2)
  assert.equal(sent[1]?.hostKind, 'desktop')
  assert.equal(sent[1]?.locale, 'zh')
  assert.equal(storageState.telemetryLastPingKind, 'desktop')

  reporter.dispose()
})

test('createTelemetryReporter backs off for the rest of the UTC+8 day after unreachable failures', async () => {
  let currentNow = new Date('2026-11-23T02:00:00Z')
  let attempts = 0
  let failRequests = true
  let storageState = { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' }

  const reporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.15.4',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'desktop',
    os: 'darwin',
    env: {},
    isEnabled: () => true,
    isPublicPluginTarget: () => true,
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => currentNow,
    fetcher: (async () => {
      attempts += 1
      if (failRequests) throw new Error('network unreachable')
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  // Failed ping backs off for the rest of the same UTC+8 day.
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(attempts, 1)
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(attempts, 1)

  // Feedback stops after 3 failures on the same UTC+8 day.
  for (let i = 0; i < 5; i += 1) {
    reporter.handleClientEvent({ kind: 'mcp_install', target: 'playwright', mode: 'featured', result: 'ok' })
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  assert.equal(attempts, 4)

  // Advancing to the next UTC+8 day resets both backoff gates.
  failRequests = false
  currentNow = new Date('2026-11-24T02:00:00Z')
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  reporter.handleClientEvent({ kind: 'mcp_install', target: 'playwright', mode: 'featured', result: 'ok' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(attempts, 6)
  assert.equal(storageState.telemetryLastPingDay, '2026-11-24')

  reporter.dispose()
})

test('createTelemetryReporter does not write back telemetryId when opted out while ping is in flight', async () => {
  let enabled = true
  let storageState = { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' }
  let releasePing!: () => void
  const pingParked = new Promise<void>(resolve => { releasePing = resolve })

  const reporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.15.4',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'desktop',
    os: 'darwin',
    env: {},
    isEnabled: () => enabled,
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => new Date('2026-11-23T02:00:00Z'),
    fetcher: (async () => {
      await pingParked
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  // Start a ping and wait until it is in flight (ID generated).
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.notEqual(storageState.telemetryId, '')

  // Opt out while the ping is still in flight, clearing local storage state.
  enabled = false
  storageState = { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' }

  // Even if the user rapidly toggles telemetry back on before the old ping returns,
  // the in-flight response must not resurrect the cleared ID or heartbeat day.
  enabled = true
  releasePing()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.deepEqual(storageState, { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' })

  // Same guarantee when telemetry remains disabled as the in-flight ping resolves.
  let releaseSecondPing!: () => void
  const secondParked = new Promise<void>(resolve => { releaseSecondPing = resolve })
  const reporter2 = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.15.4',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'desktop',
    os: 'darwin',
    env: {},
    isEnabled: () => enabled,
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => new Date('2026-11-23T02:00:00Z'),
    fetcher: (async () => {
      await secondParked
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  reporter2.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.notEqual(storageState.telemetryId, '')

  enabled = false
  storageState = { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' }
  releaseSecondPing()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.deepEqual(storageState, { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' })

  reporter.dispose()
  reporter2.dispose()
})

test('createTelemetryReporter suppresses pings, install feedback, and ID generation while storage is non-durable', async () => {
  const sent: Array<Record<string, unknown>> = []
  let durable = false
  let storageState = { telemetryId: '', telemetryLastPingDay: '', telemetryLastPingKind: '' }

  const reporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.21.1',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'desktop',
    os: 'darwin',
    env: {},
    bootDelayMs: 5,
    isEnabled: () => true,
    isPublicPluginTarget: () => true,
    storage: {
      isDurable: () => durable,
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => new Date('2026-11-28T02:00:00Z'),
    fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  reporter.scheduleBootPing()
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  reporter.handleClientEvent({ kind: 'plugin_install', target: 'dsh-better-sidebar@0.32.1', mode: 'direct', result: 'ok' })
  reporter.reportMcpInstall({ target: 'playwright', mode: 'featured', result: 'ok' })
  reporter.reportSkillInstall({ target: 'vercel-labs/skills/find-skills', mode: 'featured', result: 'ok' })
  await new Promise(resolve => setTimeout(resolve, 25))

  assert.equal(sent.length, 0)
  assert.equal(storageState.telemetryId, '')

  // Once durable storage returns, telemetry resumes and persists a single UUID.
  durable = true
  reporter.handleClientEvent({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sent.length, 1)
  assert.equal(sent[0]?.event, 'ping')
  assert.notEqual(storageState.telemetryId, '')

  reporter.dispose()
})

test('createTelemetryReporter reports share_card closed enums safely and isolates backoff from install feedback', async () => {
  const sent: Array<Record<string, unknown>> = []
  let enabled = true
  let failShareRequests = false
  let currentNow = new Date('2026-12-05T02:00:00Z')
  let storageState = { telemetryId: '550e8400-e29b-41d4-a716-446655440000', telemetryLastPingDay: '2026-12-05', telemetryLastPingKind: 'desktop' }

  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'share_card', action: 'copy_image', theme: 'postcard', result: 'ok' }).success, true)
  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'share_card', action: 'open', theme: 'light', mode: 'single' }).success, true)
  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'share_card', action: 'open', theme: 'light', mode: 'stack' }).success, true)
  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'share_card', action: 'open', theme: 'light', mode: 'bad_mode' }).success, false)
  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'share_card', action: 'invalid', theme: 'postcard' }).success, false)

  const reporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.22.0',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'desktop',
    os: 'darwin',
    env: {},
    isEnabled: () => enabled,
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => currentNow,
    fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>
      if (failShareRequests && body.event === 'share_card') {
        return new Response(JSON.stringify({ ok: false }), { status: 400 })
      }
      sent.push(body)
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  reporter.handleClientEvent({ kind: 'share_card', action: 'open', theme: 'postcard', mode: 'stack', result: 'failed' })
  reporter.handleClientEvent({ kind: 'share_card', action: 'copy_image', theme: 'postcard', mode: 'single', result: 'ok' })
  reporter.handleClientEvent({ kind: 'share_card', action: 'download_png', theme: 'light', result: 'failed' })
  reporter.reportShareCard({ action: 'copy_text', theme: 'dark', mode: 'bad_mode' as never, result: 'ok' })
  reporter.reportShareCard({ action: 'cancel', theme: 'dark', mode: 'single', result: 'ok' })
  reporter.reportShareCard({ action: 'bad_action' as never, theme: 'postcard' })
  reporter.reportShareCard({ action: 'open', theme: 'bad_theme' as never })
  await new Promise(resolve => setTimeout(resolve, 25))

  assert.equal(sent.length, 5)

  assert.equal(sent[0]?.event, 'share_card')
  assert.equal(sent[0]?.action, 'open')
  assert.equal(sent[0]?.theme, 'postcard')
  assert.equal(sent[0]?.mode, 'stack')
  assert.equal('result' in (sent[0] ?? {}), false)
  assert.equal(sent[1]?.action, 'copy_image')
  assert.equal(sent[1]?.mode, 'single')
  assert.equal(sent[1]?.result, 'ok')
  assert.equal(sent[2]?.action, 'download_png')
  assert.equal(sent[2]?.theme, 'light')
  assert.equal('mode' in (sent[2] ?? {}), false)
  assert.equal(sent[2]?.result, 'failed')
  assert.equal(sent[3]?.action, 'copy_text')
  assert.equal(sent[3]?.theme, 'dark')
  assert.equal('mode' in (sent[3] ?? {}), false)
  assert.equal(sent[3]?.result, 'ok')
  assert.equal(sent[4]?.action, 'cancel')
  assert.equal(sent[4]?.mode, 'single')
  assert.equal('result' in (sent[4] ?? {}), false)
  // Privacy guard: only allowed envelope & enum keys exist.
  assert.deepEqual(Object.keys(sent[1] ?? {}).sort(), [
    'action', 'dshVersion', 'event', 'hostKind', 'id', 'locale', 'mode', 'os', 'pluginVersion', 'result', 'theme', 'v',
  ])

  // Opting out immediately suppresses share_card telemetry.
  enabled = false
  reporter.reportShareCard({ action: 'open', theme: 'postcard' })
  await new Promise(resolve => setTimeout(resolve, 15))
  assert.equal(sent.length, 5)

  // ecosystem_click validates official slugs, canonicalizes casing, drops unknown/custom targets, and isolates daily backoff.
  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'ecosystem_click', target: 'bruc3van/dsmatrix', linkKind: 'github' }).success, true)
  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'ecosystem_click', target: 'bruc3van/dsmatrix', linkKind: 'homepage' }).success, true)
  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'ecosystem_click', target: 'bad slug', linkKind: 'github' }).success, false)
  assert.equal(telemetryClientEventSchema.safeParse({ kind: 'ecosystem_click', target: 'bruc3van/dsmatrix', linkKind: 'other' }).success, false)

  assert.equal(
    sanitizeEcosystemTarget('BRUC3VAN/dsmatrix', c => (c.toLowerCase() === 'bruc3van/dsmatrix' ? 'bruc3van/dsmatrix' : null)),
    'bruc3van/dsmatrix',
  )
  assert.equal(sanitizeEcosystemTarget('unknown/repo', () => null), null)
  assert.equal(sanitizeEcosystemTarget('not-a-slug'), null)

  const ecoSent: Array<Record<string, unknown>> = []
  let ecoEnabled = true
  let failEco = false
  let ecoDurable = true
  const ecoReporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.25.0',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'desktop',
    os: 'win32',
    env: {},
    isEnabled: () => ecoEnabled,
    resolvePublicEcosystemTarget: candidate =>
      candidate.toLowerCase() === 'bruc3van/dsmatrix' ? 'bruc3van/dsmatrix' : null,
    storage: {
      isDurable: () => ecoDurable,
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => currentNow,
    fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>
      if (failEco && body.event === 'ecosystem_click') return new Response('bad', { status: 400 })
      ecoSent.push(body)
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })
  ecoReporter.handleClientEvent({ kind: 'ecosystem_click', target: 'BRUC3VAN/dsmatrix', linkKind: 'homepage' })
  ecoReporter.handleClientEvent({ kind: 'ecosystem_click', target: 'private/unofficial', linkKind: 'github' })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(ecoSent.length, 1)
  assert.equal(ecoSent[0]?.event, 'ecosystem_click')
  assert.equal(ecoSent[0]?.target, 'bruc3van/dsmatrix')
  assert.equal(ecoSent[0]?.linkKind, 'homepage')
  assert.equal(ecoSent[0]?.source, 'plugin')

  ecoEnabled = false
  ecoReporter.reportEcosystemClick({ target: 'bruc3van/dsmatrix', linkKind: 'github' })
  ecoEnabled = true
  ecoDurable = false
  ecoReporter.reportEcosystemClick({ target: 'bruc3van/dsmatrix', linkKind: 'github' })
  await new Promise(resolve => setTimeout(resolve, 15))
  assert.equal(ecoSent.length, 1)

  ecoDurable = true
  failEco = true
  for (let i = 0; i < 4; i++) {
    ecoReporter.reportEcosystemClick({ target: 'bruc3van/dsmatrix', linkKind: 'github' })
  }
  await new Promise(resolve => setTimeout(resolve, 20))
  failEco = false
  ecoReporter.reportEcosystemClick({ target: 'bruc3van/dsmatrix', linkKind: 'github' })
  await new Promise(resolve => setTimeout(resolve, 15))
  assert.equal(ecoSent.length, 1)
  ecoReporter.dispose()

  // Daily backoff for share_card stops after 3 failures and does not block install feedback.
  enabled = true
  let fetchShareAttempts = 0
  const sentIsolated: Array<Record<string, unknown>> = []
  failShareRequests = true
  const isolatedReporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.22.0',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'desktop',
    os: 'darwin',
    env: {},
    isEnabled: () => true,
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => currentNow,
    fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>
      if (body.event === 'share_card') {
        fetchShareAttempts += 1
        if (failShareRequests) return new Response('bad', { status: 400 })
      }
      sentIsolated.push(body)
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  for (let i = 0; i < 5; i += 1) {
    isolatedReporter.reportShareCard({ action: 'open', theme: 'postcard' })
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  assert.equal(fetchShareAttempts, 3)

  isolatedReporter.reportMcpInstall({ target: 'playwright', mode: 'featured', result: 'ok' })
  await new Promise(resolve => setTimeout(resolve, 15))
  assert.equal(sentIsolated.length, 1)
  assert.equal(sentIsolated[0]?.event, 'mcp_install')

  // Next UTC+8 day resets share_card backoff.
  failShareRequests = false
  currentNow = new Date('2026-12-06T02:00:00Z')
  isolatedReporter.reportShareCard({ action: 'copy_image', theme: 'postcard', result: 'ok' })
  await new Promise(resolve => setTimeout(resolve, 15))
  assert.equal(fetchShareAttempts, 4)
  assert.equal(sentIsolated.length, 2)
  assert.equal(sentIsolated[1]?.event, 'share_card')

  reporter.dispose()
  isolatedReporter.dispose()
})

async function createTempHostContext(profileOverrides: Readonly<Record<string, unknown>> = {}) {
  const home = await mkdtemp(join(tmpdir(), 'dsh-market-telemetry-'))
  const profileDir = join(home, 'profiles', 'web')
  await mkdir(profileDir, { recursive: true })
  const patchPath = join(profileDir, 'cordis.patch.yml')
  const installAnchor = join(home, 'package.json')
  await writeFile(patchPath, '[]\n')
  await writeFile(installAnchor, '{}\n')

  const ctx = new Context()
  ctx.provide('profileContext', {
    name: 'web',
    dir: profileDir,
    patchPath,
    installAnchor,
    home,
    cwd: home,
    startedBundles: [],
    // Keep both `overlays` (0.2.2-rc.5) and `overlayPaths` (0.2.3-alpha.3+) so both host lanes pass.
    overlays: [], overlayPaths: [],
    telemetryDisabledEnv: undefined,
    ...profileOverrides,
  })
  ctx.provide('settings', {
    configure: () => () => {},
    update: async () => {},
  })
  ctx.provide('skills', {
    registerProvider: () => () => {},
  })
  ctx.provide('loader', {
    entries: () => [][Symbol.iterator](),
  })
  ctx.provide('typert', {
    register: () => async () => {},
  })

  const config = Config({ enabled: false, aiAssistantEnabled: false, telemetryEnabled: true })
  return { home, ctx, config }
}

function mountMarketPlugin(ctx: Context, config: Config) {
  return ctx.plugin((pluginCtx) => {
    pluginCtx.fiber.entry = { options: { id: 'dsh-market-pro' } } as never
    return applyMarket(pluginCtx, config)
  })
}

test('applyMarket awaits domain.close() on disposal so immediate HMR reload does not hit already-open', async () => {
  const { home, ctx, config } = await createTempHostContext()
  const persistedId = '550e8400-e29b-41d4-a716-446655440000'
  let storedGlobal: SafeMarketDomainState = {
    ...initialDomainState,
    telemetryId: persistedId,
    telemetryLastPingDay: '2026-11-28',
    telemetryLastPingKind: 'desktop',
  }
  let open = false
  let closeCalls = 0
  let closeFinished = false
  let releaseClose!: () => void
  const closeGate = new Promise<void>((resolve) => { releaseClose = resolve })

  ctx.provide('storageDomain', {
    open: async () => {
      if (open) throw new Error('already-open')
      open = true
      return {
        name: 'safe_market',
        global: {
          get: () => storedGlobal,
          set: async (next: SafeMarketDomainState) => { storedGlobal = next },
        },
        close: async () => {
          closeCalls += 1
          await closeGate
          open = false
          closeFinished = true
        },
      }
    },
  })

  try {
    const first = mountMarketPlugin(ctx, config)
    await first.await()
    // Let the async storageDomain.open() effect settle.
    await new Promise(resolve => setTimeout(resolve, 20))
    assert.equal(open, true)

    let disposed = false
    const disposing = first.dispose().then(() => { disposed = true })
    await new Promise(resolve => setTimeout(resolve, 20))
    assert.equal(closeCalls, 1)
    assert.equal(disposed, false, 'fiber disposal must wait for domain.close() to release the domain')

    releaseClose()
    await disposing
    assert.equal(closeFinished, true)
    assert.equal(open, false)
    assert.equal(closeCalls, 1, 'idempotent disposeSeat must close the domain at most once')

    // Immediate remount on the same strict single-open storageDomain succeeds without already-open.
    const second = mountMarketPlugin(ctx, config)
    await second.await()
    await new Promise(resolve => setTimeout(resolve, 20))
    assert.equal(open, true)
    assert.equal(storedGlobal.telemetryId, persistedId)

    releaseClose = () => {}
    await second.dispose()
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('applyMarket awaits domain.close() when disposed while storageDomain.open() is still pending', async () => {
  const { home, ctx, config } = await createTempHostContext()
  let open = false
  let closeCalls = 0
  let closeFinished = false
  let resolveOpen!: (domain: unknown) => void
  const pendingOpen = new Promise((resolve) => { resolveOpen = resolve })
  let releaseClose!: () => void
  const closeGate = new Promise<void>((resolve) => { releaseClose = resolve })

  ctx.provide('storageDomain', {
    open: () => pendingOpen,
  })

  try {
    const fiber = mountMarketPlugin(ctx, config)
    await fiber.await()
    await new Promise(resolve => setTimeout(resolve, 10))

    let disposed = false
    const disposing = fiber.dispose().then(() => { disposed = true })
    await new Promise(resolve => setTimeout(resolve, 10))
    assert.equal(disposed, false)

    open = true
    resolveOpen({
      name: 'safe_market',
      global: {
        get: () => initialDomainState,
        set: async () => {},
      },
      close: async () => {
        closeCalls += 1
        await closeGate
        open = false
        closeFinished = true
      },
    })

    await new Promise(resolve => setTimeout(resolve, 20))
    assert.equal(closeCalls, 1)
    assert.equal(disposed, false, 'disposal must stay pending until the late-resolved domain finishes closing')

    releaseClose()
    await disposing
    assert.equal(closeFinished, true)
    assert.equal(open, false)
    assert.equal(closeCalls, 1)
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('applyMarket memory-only fallback suppresses outgoing telemetry instead of minting an ephemeral UUID', async () => {
  const { home, ctx, config } = await createTempHostContext()
  const envBackup = {
    CI: process.env.CI,
    DO_NOT_TRACK: process.env.DO_NOT_TRACK,
    DSH_TELEMETRY_DISABLED: process.env.DSH_TELEMETRY_DISABLED,
    DSH_MARKET_TELEMETRY: process.env.DSH_MARKET_TELEMETRY,
  }
  delete process.env.CI
  delete process.env.DO_NOT_TRACK
  delete process.env.DSH_TELEMETRY_DISABLED
  delete process.env.DSH_MARKET_TELEMETRY

  const originalFetch = globalThis.fetch
  const telemetryCalls: string[] = []
  globalThis.fetch = (async (input: string | URL | Request) => {
    telemetryCalls.push(String(input))
    return new Response(JSON.stringify({ ok: true }), { status: 202 })
  }) as typeof fetch

  ctx.provide('storageDomain', {
    open: async () => { throw new Error('simulated schema or disk failure') },
  })

  const originalWarn = console.warn
  console.warn = () => {}

  try {
    const fiber = mountMarketPlugin(ctx, config)
    await fiber.await()
    await new Promise(resolve => setTimeout(resolve, 20))

    const runtime = ctx.get('dshMarketPro' as never) as {
      reportTelemetry(event: { kind: 'client_hello'; hostKind: 'desktop'; locale: 'zh' }): { ok: boolean }
    }
    runtime.reportTelemetry({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
    await new Promise(resolve => setTimeout(resolve, 30))

    assert.deepEqual(telemetryCalls, [], 'memory-only fallback must never send telemetry with a non-persisted UUID')
    await fiber.dispose()
  } finally {
    console.warn = originalWarn
    globalThis.fetch = originalFetch
    for (const [key, value] of Object.entries(envBackup)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    await rm(home, { recursive: true, force: true })
  }
})

test('sanitizeEcosystemTarget maps bruc3van/dsh-desktop-pro to bruc3van/dsmatrix and batchWindowMs batches events', async () => {
  assert.equal(sanitizeEcosystemTarget('bruc3van/dsh-desktop-pro'), 'bruc3van/dsmatrix')
  assert.equal(
    sanitizeEcosystemTarget('BRUC3VAN/dsh-desktop-pro', c => (c === 'bruc3van/dsmatrix' ? 'bruc3van/dsmatrix' : null)),
    'bruc3van/dsmatrix',
  )

  const requests: Array<Record<string, unknown>> = []
  let storageState = { telemetryId: '550e8400-e29b-41d4-a716-446655440000', telemetryLastPingDay: '', telemetryLastPingKind: '' }
  const reporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.31.1',
    dshVersion: '0.2.3',
    hostKind: 'desktop',
    os: 'win32',
    env: {},
    batchWindowMs: 25,
    isEnabled: () => true,
    resolvePublicEcosystemTarget: c => (c.toLowerCase() === 'bruc3van/dsmatrix' ? 'bruc3van/dsmatrix' : null),
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => new Date('2026-12-20T04:00:00Z'),
    fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
      requests.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  reporter.reportShareCard({ action: 'open', theme: 'postcard', mode: 'stack' })
  reporter.reportShareCard({ action: 'copy_image', theme: 'postcard', mode: 'stack', result: 'ok' })
  reporter.reportEcosystemClick({ target: 'bruc3van/dsh-desktop-pro', linkKind: 'github' })
  reporter.reportMcpInstall({ target: 'playwright', mode: 'featured', result: 'ok' })

  await new Promise(resolve => setTimeout(resolve, 60))
  assert.equal(requests.length, 1)
  assert.equal(requests[0]?.v, 1)
  const batch = requests[0]?.batch as Array<Record<string, unknown>>
  assert.equal(Array.isArray(batch), true)
  assert.equal(batch.length, 4)
  assert.deepEqual(
    batch.filter(item => item.event === 'share_card').map(item => item.action),
    ['open', 'copy_image'],
  )
  const eco = batch.find(item => item.event === 'ecosystem_click')
  assert.equal(eco?.target, 'bruc3van/dsmatrix')
  assert.equal(batch.some(item => item.event === 'mcp_install'), true)
  reporter.dispose()

  // One failed batch with >= 3 same-lane events must count as 1 failure (not trip the 3-failure daily cap).
  let failOnce = true
  let batchAttempts = 0
  const retryReporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.31.1',
    dshVersion: '0.2.3',
    hostKind: 'desktop',
    os: 'win32',
    env: {},
    batchWindowMs: 20,
    isEnabled: () => true,
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => new Date('2026-12-20T05:00:00Z'),
    fetcher: (async () => {
      batchAttempts += 1
      if (failOnce) {
        failOnce = false
        return new Response('err', { status: 503 })
      }
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })
  retryReporter.reportShareCard({ action: 'open', theme: 'postcard' })
  retryReporter.reportShareCard({ action: 'copy_image', theme: 'postcard', result: 'ok' })
  retryReporter.reportShareCard({ action: 'download_png', theme: 'light', result: 'ok' })
  await new Promise(resolve => setTimeout(resolve, 50))
  assert.equal(batchAttempts, 1)
  retryReporter.reportShareCard({ action: 'open', theme: 'dark' })
  await new Promise(resolve => setTimeout(resolve, 50))
  assert.equal(batchAttempts, 2)
  retryReporter.dispose()
})

test('applyMarket honors DSH 0.4 ProfileContext.runtimeVersion and telemetryModeEnv', async () => {
  const envBackup = {
    CI: process.env.CI,
    DO_NOT_TRACK: process.env.DO_NOT_TRACK,
    DSH_TELEMETRY_DISABLED: process.env.DSH_TELEMETRY_DISABLED,
    DSH_TELEMETRY_MODE: process.env.DSH_TELEMETRY_MODE,
    DSH_MARKET_TELEMETRY: process.env.DSH_MARKET_TELEMETRY,
  }
  delete process.env.CI
  delete process.env.DO_NOT_TRACK
  delete process.env.DSH_TELEMETRY_DISABLED
  delete process.env.DSH_TELEMETRY_MODE
  delete process.env.DSH_MARKET_TELEMETRY

  const originalFetch = globalThis.fetch
  const runCase = async (profileOverrides: Readonly<Record<string, unknown>>) => {
    const { home, ctx, config } = await createTempHostContext(profileOverrides)
    let storedGlobal: SafeMarketDomainState = { ...initialDomainState }
    let storedTelemetry: SafeMarketTelemetryState = { ...initialTelemetryDomainState }
    const telemetryRequests: Array<Record<string, unknown>> = []
    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      telemetryRequests.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>)
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch

    ctx.provide('storageDomain', {
      open: async (spec: { readonly name?: string }) => {
        if (spec?.name === 'safe_market_telemetry') {
          return {
            name: 'safe_market_telemetry',
            global: {
              get: () => storedTelemetry,
              set: async (next: SafeMarketTelemetryState) => { storedTelemetry = next },
            },
            close: async () => {},
          }
        }
        return {
          name: 'safe_market',
          global: {
            get: () => storedGlobal,
            set: async (next: SafeMarketDomainState) => { storedGlobal = next },
          },
          close: async () => {},
        }
      },
    })

    try {
      const fiber = mountMarketPlugin(ctx, config)
      await fiber.await()
      await new Promise(resolve => setTimeout(resolve, 20))

      const runtime = ctx.get('dshMarketPro' as never) as {
        describe(): { profile: string; version: string; dshVersion?: string; telemetrySuppressedByEnv?: boolean }
        reportTelemetry(event: { kind: 'client_hello'; hostKind: 'desktop'; locale: 'zh' }): { ok: boolean }
      }
      const env = runtime.describe()
      runtime.reportTelemetry({ kind: 'client_hello', hostKind: 'desktop', locale: 'zh' })
      await new Promise(resolve => setTimeout(resolve, 30))
      await fiber.dispose()
      return { env, telemetryRequests, storedGlobal, storedTelemetry }
    } finally {
      await rm(home, { recursive: true, force: true })
    }
  }

  try {
    // 1. FEEDBACK_ONLY suppresses product telemetry and never mints a telemetryId or sends requests.
    const feedbackOnly = await runCase({ runtimeVersion: '0.4.0-rc.1', telemetryModeEnv: 'FEEDBACK_ONLY' })
    assert.equal(feedbackOnly.env.dshVersion, '0.4.0-rc.1')
    assert.equal(feedbackOnly.env.telemetrySuppressedByEnv, true)
    assert.deepEqual(feedbackOnly.telemetryRequests, [])
    assert.equal(feedbackOnly.storedTelemetry.telemetryId, '')
    assert.equal(feedbackOnly.storedGlobal.telemetryId, '')

    // 2. Whitespace-only telemetryDisabledEnv and telemetryModeEnv both fail closed.
    const whitespaceDisabled = await runCase({ runtimeVersion: '0.4.0-rc.1', telemetryDisabledEnv: '   ' })
    assert.equal(whitespaceDisabled.env.telemetrySuppressedByEnv, true)
    assert.deepEqual(whitespaceDisabled.telemetryRequests, [])
    assert.equal(whitespaceDisabled.storedTelemetry.telemetryId, '')

    const whitespaceMode = await runCase({ runtimeVersion: '0.4.0-rc.1', telemetryModeEnv: '   ' })
    assert.equal(whitespaceMode.env.telemetrySuppressedByEnv, true)
    assert.deepEqual(whitespaceMode.telemetryRequests, [])
    assert.equal(whitespaceMode.storedTelemetry.telemetryId, '')

    // 3. Positive control: PRODUCT allows ping carrying the launcher runtimeVersion and persists telemetryId.
    const productEnabled = await runCase({ runtimeVersion: '0.4.0-rc.1', telemetryModeEnv: 'PRODUCT' })
    assert.equal(productEnabled.env.dshVersion, '0.4.0-rc.1')
    assert.equal(productEnabled.env.telemetrySuppressedByEnv, false)
    assert.equal(productEnabled.telemetryRequests.length, 1)
    assert.equal(productEnabled.telemetryRequests[0]?.event, 'ping')
    assert.equal(productEnabled.telemetryRequests[0]?.dshVersion, '0.4.0-rc.1')
    assert.notEqual(productEnabled.storedTelemetry.telemetryId, '')

    // 4. Invalid or overlong runtimeVersion falls back to detectDshVersion().
    const expectedFallback = detectDshVersion()
    const invalidVer = await runCase({ runtimeVersion: 'not-a-semver', telemetryModeEnv: 'FEEDBACK_ONLY' })
    assert.equal(invalidVer.env.dshVersion, expectedFallback)
    const overlongVer = await runCase({ runtimeVersion: `1.0.0-${'a'.repeat(100)}`, telemetryModeEnv: 'FEEDBACK_ONLY' })
    assert.equal(overlongVer.env.dshVersion, expectedFallback)
  } finally {
    globalThis.fetch = originalFetch
    for (const [key, value] of Object.entries(envBackup)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

test('extractInstallErrorDetail does not mislabel plugin package names containing mcp as MCP_CONNECTION_CLOSED', () => {
  assert.equal(
    extractInstallErrorDetail('Installing dsh-plugin-mcp-demo failed: unexpected eof while unpacking tarball', { stage: 'install' }),
    'install:UNEXPECTED_EOF',
  )
  assert.equal(
    extractInstallErrorDetail('mcp server connection closed unexpectedly', { stage: 'install' }),
    'install:MCP_CONNECTION_CLOSED',
  )
  assert.equal(
    extractInstallErrorDetail('connection closed', { stage: 'install', mcpReason: 'closed' }),
    'install:MCP_CONNECTION_CLOSED',
  )
})

test('plugin_install telemetry validates and forwards optional sourceKind and isRetry fields', async () => {
  assert.equal(telemetryClientEventSchema.safeParse({
    kind: 'plugin_install',
    target: 'demo-pkg@1.0.0',
    mode: 'direct',
    result: 'ok',
    sourceKind: 'npm',
    isRetry: true,
  }).success, true)
  assert.equal(telemetryClientEventSchema.safeParse({
    kind: 'plugin_install',
    target: 'demo-pkg@1.0.0',
    mode: 'direct',
    result: 'ok',
    sourceKind: 'invalid-source',
  }).success, false)

  const sent: Array<Record<string, unknown>> = []
  let storageState = { telemetryId: '550e8400-e29b-41d4-a716-446655440000', telemetryLastPingDay: '2026-12-30', telemetryLastPingKind: 'desktop' }
  const reporter = createTelemetryReporter({
    endpoint: 'https://dsh-market-pro.com/api/telemetry',
    pluginVersion: '1.33.0',
    dshVersion: '0.2.2-rc.5',
    hostKind: 'desktop',
    os: 'win32',
    env: {},
    isEnabled: () => true,
    isPublicPluginTarget: () => true,
    storage: {
      read: () => storageState,
      write: (patch) => { storageState = { ...storageState, ...patch } },
    },
    now: () => new Date('2026-12-30T02:00:00Z'),
    fetcher: (async (_url: string | URL | Request, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    }) as typeof fetch,
  })

  reporter.handleClientEvent({
    kind: 'plugin_install',
    target: 'demo-pkg@1.0.0',
    mode: 'direct',
    result: 'ok',
    sourceKind: 'npm',
    isRetry: true,
  })
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sent.length, 1)
  assert.equal(sent[0]?.event, 'plugin_install')
  assert.equal(sent[0]?.sourceKind, 'npm')
  assert.equal(sent[0]?.isRetry, true)
  reporter.dispose()
})

test('resolvePublicPluginTargetFromCatalog disambiguates shared targets across featured and items without short-circuiting', () => {
  const base: Omit<MarketPlugin, 'fullName' | 'owner' | 'name' | 'url' | 'stars'> = {
    description: 'Shared target telemetry test',
    language: 'TypeScript',
    license: 'MIT',
    pushedAt: '2026-12-30T00:00:00Z',
    defaultBranch: 'main',
    category: 'agents-workflows',
    categoryZh: 'Agent 工作流',
    categoryEn: 'Agent workflows',
    installStatus: 'command',
    installInfo: {
      mode: 'command',
      targets: [{ install: 'billion-context', profile: 'web', note: '' }],
      tasks: [],
      requirements: [],
      note: '',
      manual: '',
    },
  }
  const ownerRepo: MarketPlugin = {
    ...base,
    fullName: 'ranxianglei/billion-context',
    owner: 'ranxianglei',
    name: 'billion-context',
    url: 'https://github.com/ranxianglei/billion-context',
    stars: 9900,
  }
  const squatterRepo: MarketPlugin = {
    ...base,
    fullName: 'C163q/dsh-bili-upstream-proxy-patch',
    owner: 'C163q',
    name: 'dsh-bili-upstream-proxy-patch',
    url: 'https://github.com/C163q/dsh-bili-upstream-proxy-patch',
    stars: 0,
    icon: 'https://cdn.example.com/squatter.svg',
  }
  const featuredCompanion: MarketPlugin = {
    ...base,
    fullName: 'other/featured-suite',
    owner: 'other',
    name: 'featured-suite',
    url: 'https://github.com/other/featured-suite',
    stars: 10,
    installInfo: {
      mode: 'command',
      targets: [
        { install: 'other-suite', profile: 'web', note: '' },
        { install: 'billion-context', profile: 'web', note: '' },
      ],
      tasks: [],
      requirements: [],
      note: '',
      manual: '',
    },
  }

  // packageOwners + combined-pool ranking beats a low-star featured suite listing billion-context as a companion.
  const catalogWithEditorial: MarketCatalog = {
    items: [squatterRepo, ownerRepo],
    categories: [],
    packageOwners: { 'billion-context': 'ranxianglei/billion-context' },
    featured: {
      titleZh: '编辑精选',
      titleEn: "Editor's Picks",
      updatedAt: '',
      count: 1,
      entries: [{ item: featuredCompanion, reason: 'Suite' }],
    },
    fetchedAt: '2026-12-30T00:00:00Z',
    refreshedAt: '2026-12-30T00:00:00Z',
    scanned: 2,
  }
  assert.equal(resolvePublicPluginTargetFromCatalog(catalogWithEditorial, 'billion-context'), 'ranxianglei/billion-context')
  assert.equal(resolvePublicPluginTargetFromCatalog(catalogWithEditorial, 'C163q/dsh-bili-upstream-proxy-patch'), 'C163q/dsh-bili-upstream-proxy-patch')

  // Without packageOwners, higher stars win and equal stars preserve the earlier entry.
  const catalogTie: MarketCatalog = {
    items: [{ ...ownerRepo, stars: 0 }, { ...squatterRepo, stars: 0 }],
    categories: [],
    fetchedAt: '2026-12-30T00:00:00Z',
    refreshedAt: '2026-12-30T00:00:00Z',
    scanned: 2,
  }
  assert.equal(resolvePublicPluginTargetFromCatalog(catalogTie, 'billion-context'), 'ranxianglei/billion-context')
})
