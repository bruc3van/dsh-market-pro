/**
 * The MCP shapes both halves agree on: the Host's own server-name and
 * credential-template grammar, and the heuristics that decide whether a
 * configured string looks like a secret someone pasted in the clear.
 *
 * Dependency-free on purpose: the Host scan masks static rows with these
 * before anything crosses the wire, and the browser runs the same rules over
 * the managed entries it already reads through Settings — one definition, so
 * the two never disagree about what "plaintext secret" means.
 * @module dsh-market-pro/mcpShapes
 */

/** `dsh-mcp-client`'s `serverName` (and the manager's `servers` key) grammar. */
export const SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/

/** One credential reference name, as `${credential:REF}` accepts it. */
export const CREDENTIAL_REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

/** The Host package names whose Loader rows are MCP servers or their manager. */
export const MCP_CLIENT_PACKAGE = '@deepseek-ai/dsh-mcp-client'
export const MCP_MANAGER_PACKAGE = '@deepseek-ai/dsh-mcp-manager'

const TOKEN = /\$\{credential:([A-Za-z_][A-Za-z0-9_]*)\}/g
const SUSPECT = /\$\{[^}]*\}/g
const TOKEN_EXACT = /^\$\{credential:[A-Za-z_][A-Za-z0-9_]*\}$/

/** The `${credential:REF}` names one string carries, in order. */
export function credentialRefsIn(value: string): string[] {
  return [...value.matchAll(TOKEN)].map(match => match[1]!)
}

/** Whether a string is exactly one well-formed `${credential:REF}` token (after trimming). */
export function isExactCredentialTemplate(value: string): boolean {
  return TOKEN_EXACT.test(value.trim())
}

/** The first `${…}` occurrence that is not a well-formed credential token, if any. */
export function malformedTemplate(value: string): string | undefined {
  return [...value.matchAll(SUSPECT)].map(match => match[0]).find(occurrence => !TOKEN_EXACT.test(occurrence))
}

/** The template that stands in for one stored credential. */
export function credentialTemplate(ref: string): string {
  return '${credential:' + ref + '}'
}

const SECRET_NAME = /KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL|AUTH|BEARER|COOKIE|SESSION/i
const SECRET_FLAG = /^--?[\w-]*(?:key|token|secret|password|passwd|auth|credential)[\w-]*$/i
const KNOWN_SECRET = [
  /^sk-[A-Za-z0-9_-]{16,}/,
  /^(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}/,
  /^xox[abprs]-[A-Za-z0-9-]{10,}/,
  /^ctx7sk-[A-Za-z0-9-]{8,}/,
  /^AKIA[0-9A-Z]{16}$/,
  /^AIza[0-9A-Za-z_-]{30,}$/,
  /^glpat-[A-Za-z0-9_-]{16,}/,
  /^(?:Bearer|Basic|token)\s+[^\s$]{12,}$/i,
  /^eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\./,
]
const SECRET_QUERY = /[?&][^=&#]*(?:key|token|secret|password|auth)[^=&#]*=([^&#]+)/gi
const URL_USERINFO = /^(https?:\/\/)([^/?#]+)@/i
const AUTH_SCHEME_PREFIX = /^(?:Bearer|Basic|token)\s+/i

function stripCredentialTokens(value: string): string {
  return value.replace(TOKEN, '').trim()
}

/**
 * Whether a value, read on its own, looks like a credential: a well-known
 * token prefix, or a long opaque run of letters and digits that is neither a
 * path, a URL nor a package specifier.
 */
export function looksSecretValue(value: string): boolean {
  const trimmed = value.trim()
  if (trimmed === '') return false
  const remainder = credentialRefsIn(trimmed).length > 0 ? stripCredentialTokens(trimmed) : trimmed
  if (remainder === '') return false
  if (KNOWN_SECRET.some(pattern => pattern.test(remainder))) return true
  return /^[A-Za-z0-9_\-.+=]{32,}$/.test(remainder) && /[0-9]/.test(remainder) && /[A-Za-z]/.test(remainder)
    && !/^[0-9a-f]{40}$/.test(remainder)
}

/** Whether a named field (an env variable or a header) holds a secret in the clear (including mixed templates). */
export function isSecretField(name: string, value: string): boolean {
  const trimmed = value.trim()
  if (trimmed === '') return false
  const candidate = credentialRefsIn(trimmed).length > 0
    ? stripCredentialTokens(trimmed.replace(AUTH_SCHEME_PREFIX, ''))
    : trimmed
  if (candidate === '') return false
  return SECRET_NAME.test(name) ? !/^(?:true|false|0|1|on|off|yes|no)$/i.test(candidate) : looksSecretValue(candidate)
}

/** Whether a URL carries a secret in its query string or userinfo (including mixed templates). */
export function isSecretUrl(url: string): boolean {
  const normalized = url.replace(/[\t\r\n]/g, '')
  if ([...normalized.matchAll(SECRET_QUERY)].some(match => stripCredentialTokens(match[1]!) !== '')) return true
  const userinfoMatch = URL_USERINFO.exec(normalized)
  if (userinfoMatch !== null) {
    const userinfo = userinfoMatch[2]!
    const colon = userinfo.indexOf(':')
    const secretPart = colon >= 0 ? userinfo.slice(colon + 1) : userinfo
    if (stripCredentialTokens(secretPart) !== '') return true
  }
  return false
}

/**
 * Which argument positions carry a secret: one that looks like a credential
 * on its own, the value after a `--api-key`-style flag, or the right side of
 * a `--token=…` form (including mixed plaintext + `${credential:REF}` values).
 */
export function secretArgIndexes(args: readonly string[]): number[] {
  const indexes: number[] = []
  args.forEach((arg, index) => {
    const eq = arg.indexOf('=')
    const inline = arg.startsWith('-') && eq > 0 && SECRET_FLAG.test(arg.slice(0, eq))
      && stripCredentialTokens(arg.slice(eq + 1)) !== ''
    const afterFlag = index > 0 && SECRET_FLAG.test(args[index - 1]!) && !arg.startsWith('-')
      && stripCredentialTokens(arg) !== ''
    if (inline || afterFlag || looksSecretValue(arg)) indexes.push(index)
  })
  return indexes
}

/** A legal credential reference name for one field of one server. */
export function suggestRef(server: string, field: string, taken: ReadonlySet<string> = new Set()): string {
  const clean = (text: string) => text.toUpperCase().replace(/[^A-Z0-9_]+/g, '_').replace(/^_+|_+$/g, '')
  let base = ['MCP', clean(server), clean(field) || 'TOKEN'].filter(part => part !== '').join('_')
  if (!CREDENTIAL_REF_PATTERN.test(base)) base = `MCP_${base}`
  let ref = base
  for (let index = 2; taken.has(ref); index += 1) ref = `${base}_${index}`
  return ref
}

/** What a masked value renders as. */
export const MASK = '••••••'

/** Mask one argument, keeping a `--flag=` prefix legible. */
export function maskArg(arg: string): string {
  const eq = arg.indexOf('=')
  return arg.startsWith('-') && eq > 0 ? `${arg.slice(0, eq + 1)}${MASK}` : MASK
}

/** Mask a URL's secret query values and userinfo credentials. */
export function maskUrl(url: string): string {
  const cleaned = url.replace(/[\t\r\n]/g, '')
  const maskedUserinfo = cleaned.replace(URL_USERINFO, (whole, scheme: string, userinfo: string) => {
    const colon = userinfo.indexOf(':')
    if (colon >= 0) {
      const user = userinfo.slice(0, colon)
      const pass = userinfo.slice(colon + 1)
      return stripCredentialTokens(pass) === '' ? whole : `${scheme}${user}:${MASK}@`
    }
    return stripCredentialTokens(userinfo) === '' ? whole : `${scheme}${MASK}@`
  })
  return maskedUserinfo.replace(/([?&][^=&#]*(?:key|token|secret|password|auth)[^=&#]*=)([^&#]+)/gi,
    (whole, prefix: string, value: string) => stripCredentialTokens(value) === '' ? whole : `${prefix}${MASK}`)
}
/** Whether the managed instance already has a startup or retry in progress. */
export function isMcpStarting(state: string | undefined): boolean {
  return state === 'connecting' || state === 'reconnecting'
}

/** Risk notes a stdio launch earns: package download, shell wrapper, or inline code on the command line. */
export type McpCommandRisk = 'fetch' | 'shell' | 'inline'

/** Per-interpreter flags that take code on the command line (`node -c` and `ruby -c` only check syntax). */
const INLINE_CODE_FLAGS: readonly (readonly [RegExp, RegExp])[] = [
  [/^(?:node|nodejs|bun|tsx)$/, /^(?:-e|-p|-pe|-r|--(?:eval|print|require|import)(?:=|$))/],
  [/^deno$/, /^eval$/],
  [/^(?:python[\d.]*|py)$/, /^(?:-[A-Za-z]*c|-m(?:=|$))/],
  [/^(?:perl|ruby)$/, /^-[A-Za-z0-9]*[eE]/],
  [/^php$/, /^-r/],
  [/^osascript$/, /^-e/],
]

const VALUED_PKG_MANAGER_OPTS = new Set(['-C', '--dir', '--prefix', '--cwd', '--config', '--registry', '--filter'])

/**
 * Which risk notes a command earns. One definition for the Host approval copy
 * and the browser's add-server form, so the two never disagree.
 */
export function commandRisks(command: string, args: readonly string[]): McpCommandRisk[] {
  const all = [command, ...args]
  const words = all.map(word => word.replace(/^.*[\\/]/, '').replace(/\.(?:exe|cmd|bat)$/i, '').toLowerCase())
  const risks: McpCommandRisk[] = []
  /** `tool` followed by `sub` as its subcommand: skip known valued flags before the subcommand. */
  const subcommand = (tool: string, ...subs: string[]): boolean => words.some((word, index) => {
    if (word !== tool) return false
    const rest = all.slice(index + 1)
    for (let i = 0; i < rest.length; i += 1) {
      const token = rest[i]!
      if (VALUED_PKG_MANAGER_OPTS.has(token)) {
        i += 1
        continue
      }
      if (token.startsWith('-')) continue
      return subs.includes(token.toLowerCase())
    }
    return false
  })
  const isUvToolRun = words.some((word, index) => {
    if (word !== 'uv') return false
    const nonFlags = words.slice(index + 1).filter(next => !next.startsWith('-'))
    return nonFlags[0] === 'tool' && nonFlags[1] === 'run'
  })
  if (words.some(word => ['npx', 'pnpx', 'bunx', 'uvx', 'pipx'].includes(word))
    || isUvToolRun
    || subcommand('pnpm', 'dlx') || subcommand('yarn', 'dlx') || subcommand('npm', 'exec', 'x') || subcommand('bun', 'x')) risks.push('fetch')
  const SHELL_BINARIES = new Set(['cmd', 'sh', 'bash', 'zsh', 'dash', 'fish', 'ksh', 'ash', 'powershell', 'pwsh', 'wscript', 'cscript', 'mshta'])
  const UNCONDITIONAL_SCRIPT_HOSTS = new Set(['wscript', 'cscript', 'mshta'])
  const shellHit = words.some((word, index) => {
    if (!SHELL_BINARIES.has(word)) return false
    if (UNCONDITIONAL_SCRIPT_HOSTS.has(word)) return true
    return all.slice(index + 1).some(arg => /^(?:\/[ck]|-[a-z]*c|-c(?:om(?:mand)?)?|-e(?:c|nc(?:odedcommand)?)?|-file)$/i.test(arg))
  })
  if (shellHit) risks.push('shell')
  if (INLINE_CODE_FLAGS.some(([interpreter, flag]) => words.some((word, index) =>
    interpreter.test(word) && all.slice(index + 1).some(arg => flag.test(arg))))) risks.push('inline')
  return risks
}
