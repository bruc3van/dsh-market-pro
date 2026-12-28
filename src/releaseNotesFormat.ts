export type ReleaseNotesLocale = 'zh' | 'en'

export type ReleaseNoteInlineToken =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'strong'; readonly text: string }
  | { readonly kind: 'code'; readonly text: string; readonly strong?: true }

export interface ReleaseNoteListItem {
  readonly text: string
  readonly children: readonly string[]
}

export type ReleaseNoteBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'list'; readonly items: readonly ReleaseNoteListItem[] }
  | { readonly kind: 'code'; readonly text: string }
  | { readonly kind: 'quote'; readonly text: string }

export interface ReleaseNoteSection {
  readonly heading: string
  readonly level: number
  readonly blocks: readonly ReleaseNoteBlock[]
}

export interface ExtractedReleaseNotes {
  readonly sections: readonly ReleaseNoteSection[]
  readonly truncated: boolean
}

export interface ExtractReleaseNotesOptions {
  readonly locale: ReleaseNotesLocale
  readonly packageName?: string
  readonly version?: string
}

export interface PreviewReleaseNotesOptions extends ExtractReleaseNotesOptions {
  readonly maxChars?: number
  readonly maxItems?: number
  readonly maxParagraphs?: number
}

interface RawListItem {
  readonly lines: string[]
  readonly children: string[]
}

type RawBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'list'; readonly items: RawListItem[] }
  | { readonly kind: 'code'; readonly text: string }
  | { readonly kind: 'quote'; readonly text: string }
  | { readonly kind: 'table'; readonly headers: readonly string[]; readonly rows: readonly (readonly string[])[] }
  | { readonly kind: 'meta'; readonly text: string }

interface RawSection {
  heading: string
  readonly level: number
  readonly blocks: RawBlock[]
  readonly children: RawSection[]
}

type BoilerplateKind = 'install' | 'download' | 'contributors' | 'commits' | null
type DetectedLocale = 'zh-hans' | 'zh-hant' | 'en' | null

// Only strip recognized HTML tags so technical angle-bracket tokens like
// `remote:<namespace>`, `engines.dsh <0.5.0`, or `<key>` remain intact.
const STRIP_HTML_TAG_PATTERN = /<\/?(?:a|abbr|b|blockquote|br|code|dd|del|details|div|dl|dt|em|h[1-6]|hr|i|img|ins|kbd|li|mark|ol|p|picture|pre|s|section|small|source|span|strong|sub|summary|sup|table|tbody|td|tfoot|th|thead|tr|u|ul)(?=[\s/>])[^>]*>/gi
const BR_TAG_PATTERN = /<br\s*\/?>/gi
const HR_LINE_PATTERN = /^\s*(?:[-*_]\s*){3,}$/
const TABLE_SEP_PATTERN = /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/
const ATX_HEADING_PATTERN = /^(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/
const BOLD_LOCALE_HEADING_PATTERN = /^\*\*(zh-Hans|zh-Hant|zh-CN|zh-TW|zh|en|en-US|en-GB|English|中文|简体中文|繁體中文|繁体中文)\*\*\s*$/i
const LIST_ITEM_PATTERN = /^(\s*)(?:[-*+]|\d+[.)])\s+(.+)$/
const FENCE_PATTERN = /^\s*(`{3,}|~{3,})/
const ALERT_TAG_PATTERN = /^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i
const COMPARE_URL_PATTERN = /https?:\/\/github\.com\/[^\s)]+\/compare\/[^\s)]+/i
const FULL_CHANGELOG_LINE_PATTERN = /^\*{0,2}full\s+changelog\*{0,2}\s*:?\s*/i

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&middot;': '·',
  '&rarr;': '→',
  '&mdash;': '—',
  '&ndash;': '–',
}

const INSTALL_EXACT_TERMS = new Set([
  'install',
  'installation',
  'installing',
  'upgrade',
  'upgrading',
  'how to install',
  'how to update',
  'how to upgrade',
  'quick start',
  'quickstart',
  'getting started',
  'setup',
  'requirements',
  'prerequisites',
  '安装',
  '安装说明',
  '安装指南',
  '安装方式',
  '安装方法',
  '安装步骤',
  '升级指南',
  '升级方法',
  '升级步骤',
  '更新方式',
  '更新方法',
  '更新步骤',
  '如何安装',
  '如何更新',
  '如何升级',
  '快速开始',
  '前置要求',
  '环境要求',
  '安装与更新',
  '更新与安装',
  '安装和更新',
  '更新和安装',
  '安装与升级',
  '升级与安装',
])

const INSTALL_PART_TERMS = new Set([
  ...INSTALL_EXACT_TERMS,
  'update',
  'updating',
  '更新',
  '升级',
])

const DOWNLOAD_TERMS = new Set([
  'download',
  'downloads',
  'assets',
  'binaries',
  'artifacts',
  'checksum',
  'checksums',
  'sha256',
  'hashes',
  'packages',
  '下载',
  '安装包',
  '附件',
  '校验和',
  '文件校验',
])

const CONTRIBUTORS_TERMS = new Set([
  'contributors',
  'new contributors',
  'thanks',
  'acknowledgements',
  'acknowledgments',
  'sponsors',
  'credits',
  '贡献者',
  '新贡献者',
  '致谢',
  '贡献者与致谢',
  '鸣谢',
  '赞助',
])

const COMMITS_TERMS = new Set([
  'commits',
  'all commits',
  'commit log',
  'commit history',
  'git log',
  'raw commits',
  '提交记录',
  '提交列表',
])

const STANDARD_CATEGORY_HEADINGS = new Set([
  'added',
  'fixed',
  'fixes',
  'bug fixes',
  'bugfixes',
  'changed',
  'changes',
  'improved',
  'improvements',
  'features',
  'new features',
  'whats new',
  "what's new",
  'breaking',
  'breaking changes',
  'security',
  'deprecated',
  'removed',
  'performance',
  'refactor',
  'documentation',
  'docs',
  'other',
  '新功能',
  '新增',
  '修复',
  '问题修复',
  '优化',
  '改进',
  '变更',
  '破坏性变更',
  '安全',
  '文档',
  '其他修复',
  '质量',
])

const ZH_HANS_LABELS = new Set([
  'zh',
  'zh-cn',
  'zh-hans',
  '中文',
  '简体中文',
  '中文说明',
  '中文更新',
  '简体',
])

const ZH_HANT_LABELS = new Set([
  'zh-hant',
  'zh-tw',
  'zh-hk',
  '繁體中文',
  '繁体中文',
  '繁體',
])

const EN_LABELS = new Set([
  'en',
  'en-us',
  'en-gb',
  'english',
])

const PURE_LOCALE_LABELS = new Set([
  ...ZH_HANS_LABELS,
  ...ZH_HANT_LABELS,
  ...EN_LABELS,
])

function stripHtmlComments(input: string): string {
  let out = ''
  let cursor = 0
  for (;;) {
    const start = input.indexOf('<!--', cursor)
    if (start < 0) {
      out += input.slice(cursor)
      break
    }
    const end = input.indexOf('-->', start + 4)
    if (end < 0) {
      out += input.slice(cursor)
      break
    }
    out += input.slice(cursor, start)
    cursor = end + 3
  }
  return out
}

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp|middot|rarr|mdash|ndash);/gi, match => {
    return HTML_ENTITIES[match.toLowerCase()] ?? match
  })
}

const MAX_LINK_NESTING_DEPTH = 8

function computeBracketMatches(input: string, openChar: string, closeChar: string): Int32Array {
  const matches = new Int32Array(input.length)
  matches.fill(-1)
  const stack: number[] = []
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]
    if (ch === '\\') {
      i += 1
      continue
    }
    if (ch === openChar) {
      stack.push(i)
    } else if (ch === closeChar && stack.length > 0) {
      matches[stack.pop()!] = i
    }
  }
  return matches
}

function unwrapMarkdownLinksAndImages(input: string): string {
  const bracketMatch = computeBracketMatches(input, '[', ']')
  const parenMatch = computeBracketMatches(input, '(', ')')

  const unwrapRange = (start: number, end: number, depth: number): string => {
    if (depth >= MAX_LINK_NESTING_DEPTH) return input.slice(start, end)
    let out = ''
    let i = start
    while (i < end) {
      if (input[i] === '!' && i + 1 < end && input[i + 1] === '[') {
        const closeBracket = bracketMatch[i + 1]!
        if (closeBracket >= 0 && closeBracket < end && closeBracket + 1 < end && input[closeBracket + 1] === '(') {
          const closeParen = parenMatch[closeBracket + 1]!
          if (closeParen >= 0 && closeParen < end) {
            i = closeParen + 1
            continue
          }
        }
      }
      if (input[i] === '[') {
        const closeBracket = bracketMatch[i]!
        if (closeBracket >= 0 && closeBracket < end && closeBracket + 1 < end && input[closeBracket + 1] === '(') {
          const closeParen = parenMatch[closeBracket + 1]!
          if (closeParen >= 0 && closeParen < end) {
            out += unwrapRange(i + 1, closeBracket, depth + 1).trim()
            i = closeParen + 1
            continue
          }
        }
      }
      out += input[i]
      i += 1
    }
    return out
  }

  return unwrapRange(0, input.length, 0)
}

function findMatchingBackticks(text: string, openStart: number, limit = text.length): { readonly text: string; readonly end: number } | null {
  let openLen = 0
  while (openStart + openLen < limit && text[openStart + openLen] === '`') {
    openLen += 1
  }
  if (openLen === 0) return null
  let i = openStart + openLen
  while (i < limit) {
    if (text[i] === '`') {
      let runLen = 0
      while (i + runLen < limit && text[i + runLen] === '`') {
        runLen += 1
      }
      if (runLen === openLen) {
        let inner = text.slice(openStart + openLen, i)
        if (inner.length >= 2 && inner.startsWith(' ') && inner.endsWith(' ') && inner.trim() !== '') {
          inner = inner.slice(1, -1)
        }
        return { text: inner, end: i + runLen }
      }
      i += runLen
      continue
    }
    i += 1
  }
  return null
}

function wrapCodeSpan(codeText: string): string {
  let maxRun = 0
  let run = 0
  for (let i = 0; i < codeText.length; i += 1) {
    if (codeText[i] === '`') {
      run += 1
      if (run > maxRun) maxRun = run
    } else {
      run = 0
    }
  }
  const fence = '`'.repeat(maxRun + 1)
  const needsPad = codeText.startsWith('`')
    || codeText.endsWith('`')
    || (codeText.startsWith(' ') && codeText.endsWith(' ') && codeText.trim() !== '')
  return needsPad ? `${fence} ${codeText} ${fence}` : `${fence}${codeText}${fence}`
}

function pickUnusedSentinel(source: string, base: string): string {
  let candidate = base
  while (source.includes(candidate)) {
    candidate += base
  }
  return candidate
}

function cleanInlineOutsideCode(segment: string): string {
  let text = unwrapMarkdownLinksAndImages(segment)
  text = text.replace(BR_TAG_PATTERN, ' ')
  text = text.replace(STRIP_HTML_TAG_PATTERN, '')
  text = decodeHtmlEntities(text)
  text = text.replace(/~~([^~]+)~~/g, '$1')
  text = text.replace(/(^|[^A-Za-z0-9_])__([^_\n]+?)__(?![A-Za-z0-9_])/g, '$1**$2**')
  text = text.replace(/(^|[^*])\*([^*\s][^*\n]*?[^*\s]|[^*\s])\*(?!\*)/g, '$1$2')
  text = text.replace(/(^|[\s([{"'（【「])_([^_\s][^_\n]*?[^_\s]|[^_\s])_(?=[\s)\]}"'.,;:!?，。；：！？]|$)/g, '$1$2')
  text = text.replace(/\\([\\`*_{}[\]()#+\-.!|>])/g, '$1')
  return text
}

function cleanInlineMarkdown(raw: string): string {
  const openSentinel = pickUnusedSentinel(raw, '\uE000')
  const closeSentinel = pickUnusedSentinel(raw, '\uE001')
  const codeSpans: string[] = []
  let masked = ''
  let i = 0

  while (i < raw.length) {
    if (raw[i] === '`') {
      const matched = findMatchingBackticks(raw, i)
      if (matched !== null) {
        const normalizedCode = matched.text.replace(/\s+/g, ' ').trim()
        if (normalizedCode !== '') {
          const idx = codeSpans.length
          codeSpans.push(normalizedCode)
          masked += `${openSentinel}${String(idx)}${closeSentinel}`
        }
        i = matched.end
        continue
      }
      while (i < raw.length && raw[i] === '`') {
        masked += '`'
        i += 1
      }
      continue
    }
    masked += raw[i]
    i += 1
  }

  let cleaned = cleanInlineOutsideCode(masked)
  if (codeSpans.length > 0) {
    let restored = ''
    let cursor = 0
    for (;;) {
      const start = cleaned.indexOf(openSentinel, cursor)
      if (start < 0) {
        restored += cleaned.slice(cursor)
        break
      }
      const end = cleaned.indexOf(closeSentinel, start + openSentinel.length)
      if (end < 0) {
        restored += cleaned.slice(cursor)
        break
      }
      restored += cleaned.slice(cursor, start)
      const idx = Number(cleaned.slice(start + openSentinel.length, end))
      const span = Number.isInteger(idx) && idx >= 0 && idx < codeSpans.length ? codeSpans[idx]! : ''
      if (span !== '') restored += wrapCodeSpan(span)
      cursor = end + closeSentinel.length
    }
    cleaned = restored
  }
  return cleaned.replace(/[ \t]{2,}/g, ' ').trim()
}

function findClosingDoubleStar(text: string, start: number, limit: number): number {
  let i = start
  while (i < limit) {
    if (text[i] === '`') {
      const matched = findMatchingBackticks(text, i, limit)
      if (matched !== null) {
        i = matched.end
        continue
      }
      while (i < limit && text[i] === '`') i += 1
      continue
    }
    if (text[i] === '*' && i + 1 < limit && text[i + 1] === '*') {
      return i
    }
    i += 1
  }
  return -1
}

function tokenizeInlineRange(
  text: string,
  start: number,
  end: number,
  inStrong: boolean,
  out: ReleaseNoteInlineToken[],
): void {
  let buffer = ''
  let i = start
  const flushBuffer = () => {
    if (buffer === '') return
    out.push({ kind: inStrong ? 'strong' : 'text', text: buffer })
    buffer = ''
  }

  while (i < end) {
    if (text[i] === '`') {
      const matched = findMatchingBackticks(text, i, end)
      if (matched !== null) {
        flushBuffer()
        if (matched.text !== '') {
          out.push(inStrong ? { kind: 'code', text: matched.text, strong: true } : { kind: 'code', text: matched.text })
        }
        i = matched.end
        continue
      }
      while (i < end && text[i] === '`') {
        buffer += '`'
        i += 1
      }
      continue
    }
    if (!inStrong && text[i] === '*' && i + 1 < end && text[i + 1] === '*') {
      const closeIdx = findClosingDoubleStar(text, i + 2, end)
      if (closeIdx > i + 2) {
        flushBuffer()
        tokenizeInlineRange(text, i + 2, closeIdx, true, out)
        i = closeIdx + 2
        continue
      }
    }
    buffer += text[i]
    i += 1
  }
  flushBuffer()
}

export function tokenizeInline(text: string): readonly ReleaseNoteInlineToken[] {
  const tokens: ReleaseNoteInlineToken[] = []
  tokenizeInlineRange(text, 0, text.length, false, tokens)
  return tokens
}

export function plainInlineText(text: string): string {
  return tokenizeInline(text).map(token => token.text).join('')
}

function stripEmojiAndDecor(heading: string): string {
  return plainInlineText(heading)
    .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, ' ')
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[\s\-—–:|｜/·•]+|[\s\-—–:|｜/·•]+$/g, '')
    .trim()
}

function splitHeadingParts(normalized: string): readonly string[] {
  return normalized
    .split(/\s*(?:\/|\||｜|&|\band\b|与|和)\s*/i)
    .map(part => part.trim().toLowerCase())
    .filter(Boolean)
}

function classifyBoilerplate(heading: string): BoilerplateKind {
  const normalized = stripEmojiAndDecor(heading)
  if (normalized === '') return null
  const lower = normalized.toLowerCase()
  if (INSTALL_EXACT_TERMS.has(lower)) return 'install'
  if (DOWNLOAD_TERMS.has(lower)) return 'download'
  if (CONTRIBUTORS_TERMS.has(lower)) return 'contributors'
  if (COMMITS_TERMS.has(lower)) return 'commits'

  const parts = splitHeadingParts(normalized)
  if (parts.length === 0) return null
  if (parts.every(part => DOWNLOAD_TERMS.has(part))) return 'download'
  if (parts.every(part => CONTRIBUTORS_TERMS.has(part))) return 'contributors'
  if (parts.every(part => COMMITS_TERMS.has(part))) return 'commits'
  if (parts.every(part => INSTALL_PART_TERMS.has(part))) {
    const hasInstallAnchor = parts.some(part => INSTALL_EXACT_TERMS.has(part))
    if (hasInstallAnchor) return 'install'
  }
  return null
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isRedundantVersionHeading(heading: string, packageName?: string, version?: string): boolean {
  let rest = stripEmojiAndDecor(heading)
  if (rest === '') return true
  if (packageName) {
    const names = [packageName]
    const slashIdx = packageName.lastIndexOf('/')
    if (slashIdx >= 0 && slashIdx + 1 < packageName.length) {
      names.push(packageName.slice(slashIdx + 1))
    }
    for (const name of names) {
      rest = rest.replace(new RegExp(`(^|[\\s/·—–-])${escapeRegExp(name)}(?=$|[\\s/·—–-]|@|v?\\d)`, 'gi'), ' ')
    }
  }
  if (version) {
    const cleanVer = version.replace(/^v(?=\d)/i, '')
    rest = rest.replace(new RegExp(`\\bv?${escapeRegExp(cleanVer)}\\b`, 'gi'), ' ')
  }
  rest = rest.replace(/\bv?\d+\.\d+\.\d+(?:[-+][A-Za-z0-9._-]+)?\b/gi, ' ')
  rest = rest.replace(/\(?\b\d{4}-\d{2}-\d{2}\b\)?/g, ' ')
  rest = rest.replace(/[\s\-—–:|｜/·•@()[\]]+/g, '')
  return rest === ''
}

function detectHeadingLocale(heading: string): DetectedLocale {
  const normalized = stripEmojiAndDecor(heading)
  const lower = normalized.toLowerCase()
  if (ZH_HANS_LABELS.has(lower)) return 'zh-hans'
  if (ZH_HANT_LABELS.has(lower)) return 'zh-hant'
  if (EN_LABELS.has(lower)) return 'en'

  const leadingPart = normalized.split(/\s*(?:\||｜|\/|:|：|—|–)\s*/)[0]?.trim().toLowerCase() ?? ''
  if (ZH_HANS_LABELS.has(leadingPart)) return 'zh-hans'
  if (ZH_HANT_LABELS.has(leadingPart)) return 'zh-hant'
  if (EN_LABELS.has(leadingPart)) return 'en'
  return null
}

function stripLocaleHeadingPrefix(heading: string): string {
  const normalized = stripEmojiAndDecor(heading)
  if (PURE_LOCALE_LABELS.has(normalized.toLowerCase())) return ''
  const sepMatch = /^([^|｜/:：—–]+?)\s*(?:\||｜|\/|:|：|—|–)\s*(.+)$/.exec(normalized)
  if (sepMatch && PURE_LOCALE_LABELS.has(sepMatch[1]!.trim().toLowerCase())) {
    return sepMatch[2]!.trim()
  }
  return heading
}

function isMetaLine(rawLine: string, cleaned: string): boolean {
  const trimmed = rawLine.trim()
  const plain = plainInlineText(cleaned).trim()
  if (plain === '') return false
  if (FULL_CHANGELOG_LINE_PATTERN.test(plain)) return true
  if (/^https?:\/\/github\.com\/[^\s]+\/compare\/[^\s]+$/i.test(trimmed)) return true
  if (COMPARE_URL_PATTERN.test(trimmed)) {
    if (plain.length <= 120 && /\b(?:full\s+changelog|compare|commits?|changelog|npm\s+package)\b|\.\.\./i.test(plain)) {
      return true
    }
  }
  if (/^(?:npm\s+package|full\s+changelog)(?:\s*[·|]\s*(?:npm\s+package|full\s+changelog[^·|]*))*$/i.test(plain)) {
    return true
  }
  return false
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return trimmed.split('|').map(cell => cleanInlineMarkdown(cell))
}

function parseRawSections(rawMarkdown: string): RawSection[] {
  const normalized = stripHtmlComments(rawMarkdown.replace(/\r\n?/g, '\n'))
  const lines = normalized.split('\n')
  const roots: RawSection[] = [{ heading: '', level: 0, blocks: [], children: [] }]
  const headingStack: RawSection[] = []
  const detailsStack: { readonly prevCurrent: RawSection; readonly prevStackLen: number }[] = []
  let current = roots[0]!
  let inFence: string | null = null
  let codeLines: string[] = []
  let paragraphLines: string[] = []
  let quoteLines: string[] = []
  let activeList: { baseIndent: number; items: RawListItem[] } | null = null

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return
    const text = paragraphLines.join(' ').replace(/[ \t]{2,}/g, ' ').trim()
    paragraphLines = []
    if (text !== '') current.blocks.push({ kind: 'paragraph', text })
  }

  const flushQuote = () => {
    if (quoteLines.length === 0) return
    const text = quoteLines.join('\n').trim()
    quoteLines = []
    if (text !== '') current.blocks.push({ kind: 'quote', text })
  }

  const flushList = () => {
    if (activeList === null) return
    if (activeList.items.length > 0) {
      current.blocks.push({ kind: 'list', items: activeList.items })
    }
    activeList = null
  }

  const flushAll = () => {
    flushParagraph()
    flushQuote()
    flushList()
  }

  const startSection = (level: number, heading: string) => {
    flushAll()
    const node: RawSection = { heading, level, blocks: [], children: [] }
    // Keep headings inside an open `<details>` scoped to that details block.
    const floorLen = detailsStack.length > 0 ? detailsStack[detailsStack.length - 1]!.prevStackLen + 1 : 0
    while (headingStack.length > floorLen && headingStack[headingStack.length - 1]!.level >= level) {
      headingStack.pop()
    }
    if (headingStack.length === 0) {
      roots.push(node)
    } else {
      headingStack[headingStack.length - 1]!.children.push(node)
    }
    headingStack.push(node)
    current = node
  }

  const closeDetailsBlock = () => {
    flushAll()
    const entry = detailsStack.pop()
    if (entry !== undefined) {
      headingStack.length = entry.prevStackLen
      current = entry.prevCurrent
    }
  }

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i]!
    const trimmed = rawLine.trim()

    if (inFence !== null) {
      const closeMatch = FENCE_PATTERN.exec(rawLine)
      if (closeMatch && closeMatch[1]![0] === inFence[0] && closeMatch[1]!.length >= inFence.length && trimmed.slice(closeMatch[1]!.length).trim() === '') {
        const codeText = codeLines.join('\n').trim()
        if (codeText !== '') current.blocks.push({ kind: 'code', text: codeText })
        codeLines = []
        inFence = null
      } else {
        codeLines.push(rawLine)
      }
      continue
    }

    const fenceMatch = FENCE_PATTERN.exec(rawLine)
    if (fenceMatch) {
      flushAll()
      inFence = fenceMatch[1]!
      codeLines = []
      continue
    }

    if (/^<details\b[^>]*>/i.test(trimmed)) {
      flushAll()
      const afterOpen = trimmed.replace(/^<details\b[^>]*>/i, '')
      const inlineSummary = /<summary\b[^>]*>([\s\S]*?)<\/summary>/i.exec(afterOpen)
      const summaryTitle = inlineSummary ? cleanInlineMarkdown(inlineSummary[1]!) : ''
      const afterSummary = inlineSummary
        ? afterOpen.slice(inlineSummary.index + inlineSummary[0].length)
        : afterOpen
      const closeIdx = afterSummary.search(/<\/details>/i)
      const detailsNode: RawSection = {
        heading: summaryTitle,
        level: Math.min(6, Math.max(2, current.level + 1)),
        blocks: [],
        children: [],
      }
      current.children.push(detailsNode)

      if (closeIdx >= 0) {
        const inlineBody = cleanInlineMarkdown(afterSummary.slice(0, closeIdx))
        if (inlineBody !== '') detailsNode.blocks.push({ kind: 'paragraph', text: inlineBody })
        const trailingAfterClose = cleanInlineMarkdown(afterSummary.slice(closeIdx).replace(/^<\/details>/i, ''))
        if (trailingAfterClose !== '') current.blocks.push({ kind: 'paragraph', text: trailingAfterClose })
      } else {
        detailsStack.push({ prevCurrent: current, prevStackLen: headingStack.length })
        headingStack.push(detailsNode)
        current = detailsNode
        const inlineBody = cleanInlineMarkdown(afterSummary)
        if (inlineBody !== '') detailsNode.blocks.push({ kind: 'paragraph', text: inlineBody })
      }
      continue
    }

    if (/^<summary\b[^>]*>/i.test(trimmed)) {
      flushAll()
      const summaryMatch = /^<summary\b[^>]*>([\s\S]*?)<\/summary>/i.exec(trimmed)
      const title = cleanInlineMarkdown(summaryMatch ? summaryMatch[1]! : trimmed.replace(/^<summary\b[^>]*>/i, ''))
      const rest = summaryMatch ? trimmed.slice(summaryMatch[0].length) : ''
      if (detailsStack.length > 0 && current.heading === '') {
        current.heading = title
      } else if (title !== '') {
        startSection(Math.min(6, Math.max(2, current.level + 1)), title)
      }
      const closeIdx = rest.search(/<\/details>/i)
      if (closeIdx >= 0) {
        const inlineBody = cleanInlineMarkdown(rest.slice(0, closeIdx))
        if (inlineBody !== '') current.blocks.push({ kind: 'paragraph', text: inlineBody })
        closeDetailsBlock()
      } else {
        const inlineBody = cleanInlineMarkdown(rest)
        if (inlineBody !== '') current.blocks.push({ kind: 'paragraph', text: inlineBody })
      }
      continue
    }

    if (/^<\/details>/i.test(trimmed)) {
      const trailing = cleanInlineMarkdown(trimmed.replace(/^<\/details>/i, ''))
      closeDetailsBlock()
      if (trailing !== '') current.blocks.push({ kind: 'paragraph', text: trailing })
      continue
    }

    if (trimmed === '') {
      flushParagraph()
      flushQuote()
      flushList()
      continue
    }

    if (HR_LINE_PATTERN.test(trimmed) || /^<hr\s*\/?>$/i.test(trimmed)) {
      flushAll()
      continue
    }

    const atxMatch = ATX_HEADING_PATTERN.exec(trimmed)
    if (atxMatch) {
      const level = atxMatch[1]!.length
      const heading = cleanInlineMarkdown(atxMatch[2]!)
      startSection(level, heading)
      continue
    }

    const prevBlank = i === 0 || lines[i - 1]!.trim() === ''
    const boldLocaleMatch = prevBlank ? BOLD_LOCALE_HEADING_PATTERN.exec(trimmed) : null
    if (boldLocaleMatch) {
      startSection(2, boldLocaleMatch[1]!.trim())
      continue
    }

    if (rawLine.includes('|') && i + 1 < lines.length && TABLE_SEP_PATTERN.test(lines[i + 1]!)) {
      flushAll()
      const headers = parseTableRow(rawLine)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && lines[i]!.trim() !== '' && lines[i]!.includes('|')) {
        rows.push(parseTableRow(lines[i]!))
        i += 1
      }
      i -= 1
      current.blocks.push({ kind: 'table', headers, rows })
      continue
    }

    if (trimmed.startsWith('>')) {
      flushParagraph()
      flushList()
      const content = cleanInlineMarkdown(trimmed.replace(/^>\s?/, '').replace(ALERT_TAG_PATTERN, ''))
      if (content !== '') quoteLines.push(content)
      continue
    }

    const listMatch = LIST_ITEM_PATTERN.exec(rawLine)
    if (listMatch) {
      flushParagraph()
      flushQuote()
      const indent = listMatch[1]!.replace(/\t/g, '  ').length
      const itemText = cleanInlineMarkdown(listMatch[2]!)
      if (itemText === '') continue
      if (activeList === null) {
        activeList = { baseIndent: indent, items: [{ lines: [itemText], children: [] }] }
      } else if (indent >= activeList.baseIndent + 2 && activeList.items.length > 0) {
        activeList.items[activeList.items.length - 1]!.children.push(itemText)
      } else {
        activeList.baseIndent = Math.min(activeList.baseIndent, indent)
        activeList.items.push({ lines: [itemText], children: [] })
      }
      continue
    }

    if (activeList !== null && activeList.items.length > 0 && /^\s{2,}/.test(rawLine)) {
      const cleaned = cleanInlineMarkdown(trimmed)
      if (cleaned !== '') {
        activeList.items[activeList.items.length - 1]!.lines.push(cleaned)
      }
      continue
    }

    flushQuote()
    flushList()
    const cleaned = cleanInlineMarkdown(trimmed)
    if (cleaned === '') continue
    if (isMetaLine(rawLine, cleaned)) {
      flushParagraph()
      current.blocks.push({ kind: 'meta', text: cleaned })
      continue
    }
    paragraphLines.push(cleaned)
  }

  if (inFence !== null && codeLines.length > 0) {
    const codeText = codeLines.join('\n').trim()
    if (codeText !== '') current.blocks.push({ kind: 'code', text: codeText })
  }
  flushAll()
  return roots
}

function countScripts(text: string): { cjk: number; latin: number; total: number } {
  let cjk = 0
  let latin = 0
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    if ((code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3400 && code <= 0x4dbf)) {
      cjk += 1
    } else if ((code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) {
      latin += 1
    }
  }
  return { cjk, latin, total: cjk + latin }
}

function pickLocalizedItemText(lines: readonly string[], locale: ReleaseNotesLocale): string {
  if (lines.length === 2) {
    const first = countScripts(plainInlineText(lines[0]!))
    const second = countScripts(plainInlineText(lines[1]!))
    const firstIsZh = first.cjk >= 4 && first.cjk / Math.max(1, first.total) >= 0.25
    const secondIsEn = second.cjk === 0 && second.latin >= 12
    if (firstIsZh && secondIsEn) {
      return locale === 'zh' ? lines[0]! : lines[1]!
    }
    const firstIsEn = first.cjk === 0 && first.latin >= 12
    const secondIsZh = second.cjk >= 4 && second.cjk / Math.max(1, second.total) >= 0.25
    if (firstIsEn && secondIsZh) {
      return locale === 'zh' ? lines[1]! : lines[0]!
    }
  }
  return lines.join(' ')
}

function sectionPlainSample(node: RawSection): string {
  const parts: string[] = []
  if (node.heading !== '') parts.push(plainInlineText(node.heading))
  for (const block of node.blocks) {
    if (block.kind === 'paragraph' || block.kind === 'quote') parts.push(plainInlineText(block.text))
    else if (block.kind === 'list') {
      for (const item of block.items) {
        parts.push(plainInlineText(item.lines.join(' ')))
      }
    }
  }
  for (const child of node.children) parts.push(sectionPlainSample(child))
  return parts.join('\n')
}

function hasAnyContentBlocks(node: RawSection, includeMeta: boolean): boolean {
  for (const block of node.blocks) {
    if (block.kind === 'meta' && !includeMeta) continue
    if (block.kind === 'table') {
      if (tableToListItems(block.headers, block.rows).length > 0) return true
      continue
    }
    return true
  }
  return node.children.some(child => hasAnyContentBlocks(child, includeMeta))
}

function isChangelogCategoryHeading(heading: string): boolean {
  const normalized = stripEmojiAndDecor(heading).toLowerCase()
  if (normalized === '') return false
  if (STANDARD_CATEGORY_HEADINGS.has(normalized)) return true
  const parts = splitHeadingParts(normalized)
  return parts.length > 0 && parts.some(part => STANDARD_CATEGORY_HEADINGS.has(part))
}

function collectPromotedChangelogChildren(
  nodes: readonly RawSection[],
  options: ExtractReleaseNotesOptions,
): RawSection[] {
  const promoted: RawSection[] = []
  for (const child of nodes) {
    const childKind = classifyBoilerplate(child.heading)
    if (childKind === 'install' || childKind === 'download' || childKind === 'contributors') {
      promoted.push(...collectPromotedChangelogChildren(child.children, options))
      continue
    }
    if (isChangelogCategoryHeading(child.heading) || detectHeadingLocale(child.heading) !== null) {
      promoted.push(...filterTreeBoilerplate([child], options))
    } else {
      promoted.push(...collectPromotedChangelogChildren(child.children, options))
    }
  }
  return promoted
}

function filterTreeBoilerplate(
  nodes: readonly RawSection[],
  options: ExtractReleaseNotesOptions,
): RawSection[] {
  const out: RawSection[] = []
  for (const node of nodes) {
    const kind = classifyBoilerplate(node.heading)
    if (kind === 'install' || kind === 'download' || kind === 'contributors') {
      out.push(...collectPromotedChangelogChildren(node.children, options))
      continue
    }
    const filteredChildren = filterTreeBoilerplate(node.children, options)
    if (node.heading !== '' && isRedundantVersionHeading(node.heading, options.packageName, options.version)) {
      if (node.blocks.length > 0) {
        out.push({ heading: '', level: 0, blocks: node.blocks, children: [] })
      }
      out.push(...filteredChildren)
      continue
    }
    out.push({
      heading: node.heading,
      level: node.level,
      blocks: node.blocks,
      children: filteredChildren,
    })
  }
  return out
}

function dropCommitsIfRedundant(nodes: readonly RawSection[]): RawSection[] {
  const hasNonCommitContent = nodes.some(node => {
    if (classifyBoilerplate(node.heading) === 'commits') return false
    return hasAnyContentBlocks(node, false)
  })
  if (!hasNonCommitContent) return [...nodes]
  return nodes
    .filter(node => classifyBoilerplate(node.heading) !== 'commits')
    .map(node => ({
      ...node,
      children: dropCommitsIfRedundant(node.children),
    }))
}

function selectPreferredLocaleNodes(nodes: readonly RawSection[], locale: ReleaseNotesLocale): RawSection[] {
  const contentNodes = nodes.filter(node => hasAnyContentBlocks(node, false))
  const explicitTagged = contentNodes.map(node => ({ node, lang: detectHeadingLocale(node.heading) }))
  const hasZh = explicitTagged.some(entry => entry.lang === 'zh-hans' || entry.lang === 'zh-hant')
  const hasEn = explicitTagged.some(entry => entry.lang === 'en')

  if (hasZh && hasEn) {
    const targetLangs: readonly DetectedLocale[] = locale === 'zh'
      ? (explicitTagged.some(entry => entry.lang === 'zh-hans') ? ['zh-hans'] : ['zh-hant'])
      : ['en']
    return contentNodes
      .filter(node => {
        const lang = detectHeadingLocale(node.heading)
        return lang === null || targetLangs.includes(lang)
      })
      .map(node => {
        const lang = detectHeadingLocale(node.heading)
        if (lang === null) return node
        const stripped = stripLocaleHeadingPrefix(node.heading)
        const dropHeading = stripped === '' || (node.blocks.length === 0 && node.children.length > 0)
        return {
          ...node,
          heading: dropHeading ? '' : stripped,
        }
      })
  }

  const headedNodes = contentNodes.filter(node => node.heading !== '')
  if (headedNodes.length === 2) {
    const [first, second] = headedNodes as [RawSection, RawSection]
    const firstNorm = stripEmojiAndDecor(first.heading).toLowerCase()
    const secondNorm = stripEmojiAndDecor(second.heading).toLowerCase()
    const eitherCategory = STANDARD_CATEGORY_HEADINGS.has(firstNorm) || STANDARD_CATEGORY_HEADINGS.has(secondNorm)
    if (!eitherCategory && first.level === second.level) {
      const firstText = sectionPlainSample(first)
      const secondText = sectionPlainSample(second)
      const firstScripts = countScripts(firstText)
      const secondScripts = countScripts(secondText)
      const firstRatio = firstScripts.cjk / Math.max(1, firstScripts.total)
      const secondRatio = secondScripts.cjk / Math.max(1, secondScripts.total)
      const ratioBounds = Math.max(firstText.length, secondText.length) / Math.max(1, Math.min(firstText.length, secondText.length))
      const firstZhSecondEn = firstRatio >= 0.25 && secondRatio <= 0.02
      const firstEnSecondZh = firstRatio <= 0.02 && secondRatio >= 0.25
      if ((firstZhSecondEn || firstEnSecondZh) && ratioBounds <= 4.5) {
        const chosen = locale === 'zh'
          ? (firstZhSecondEn ? first : second)
          : (firstZhSecondEn ? second : first)
        return contentNodes.filter(node => node === chosen || node.heading === '')
      }
    }
  }

  return nodes.map(node => ({
    ...node,
    children: selectPreferredLocaleNodes(node.children, locale),
  }))
}

function tableToListItems(headers: readonly string[], rows: readonly (readonly string[])[]): ReleaseNoteListItem[] {
  const items: ReleaseNoteListItem[] = []
  for (const row of rows) {
    const pairs: string[] = []
    for (let c = 0; c < row.length; c += 1) {
      const cell = row[c]?.trim() ?? ''
      if (cell === '') continue
      const header = headers[c]?.trim() ?? ''
      pairs.push(header !== '' ? `${header}: ${cell}` : cell)
    }
    if (pairs.length > 0) {
      items.push({ text: pairs.join(' · '), children: [] })
    }
  }
  return items
}

function convertRawBlocks(
  rawBlocks: readonly RawBlock[],
  locale: ReleaseNotesLocale,
  includeMeta: boolean,
): ReleaseNoteBlock[] {
  const out: ReleaseNoteBlock[] = []
  for (const block of rawBlocks) {
    if (block.kind === 'meta') {
      if (includeMeta) out.push({ kind: 'paragraph', text: block.text })
      continue
    }
    if (block.kind === 'table') {
      const items = tableToListItems(block.headers, block.rows)
      if (items.length > 0) out.push({ kind: 'list', items })
      continue
    }
    if (block.kind === 'list') {
      const items: ReleaseNoteListItem[] = []
      for (const item of block.items) {
        const text = pickLocalizedItemText(item.lines, locale).trim()
        if (text === '') continue
        items.push({ text, children: item.children.filter(child => child.trim() !== '') })
      }
      if (items.length > 0) out.push({ kind: 'list', items })
      continue
    }
    out.push(block)
  }
  return out
}

function flattenSections(
  nodes: readonly RawSection[],
  locale: ReleaseNotesLocale,
  includeMeta: boolean,
): ReleaseNoteSection[] {
  const out: ReleaseNoteSection[] = []
  const visit = (node: RawSection) => {
    const blocks = convertRawBlocks(node.blocks, locale, includeMeta)
    if (blocks.length > 0) {
      out.push({ heading: node.heading, level: node.level, blocks })
    } else if (node.heading !== '' && node.children.length > 0) {
      const firstChildHasContent = node.children.some(child => hasAnyContentBlocks(child, includeMeta))
      if (firstChildHasContent && node.children.every(child => child.heading === '')) {
        const mergedBlocks = node.children.flatMap(child => convertRawBlocks(child.blocks, locale, includeMeta))
        if (mergedBlocks.length > 0) {
          out.push({ heading: node.heading, level: node.level, blocks: mergedBlocks })
          return
        }
      }
    }
    for (const child of node.children) visit(child)
  }
  for (const node of nodes) visit(node)
  return out
}

export function extractReleaseNotes(rawText: string, options: ExtractReleaseNotesOptions): ExtractedReleaseNotes {
  const trimmed = rawText.trim()
  if (trimmed === '') return { sections: [], truncated: false }

  const tree = parseRawSections(trimmed)
  const withoutBoilerplate = filterTreeBoilerplate(tree, options)
  const withoutCommits = dropCommitsIfRedundant(withoutBoilerplate)
  const localized = selectPreferredLocaleNodes(withoutCommits, options.locale)
  let sections = flattenSections(localized, options.locale, false)

  if (sections.length === 0) {
    const fallbackLocalized = selectPreferredLocaleNodes(tree, options.locale)
    sections = flattenSections(fallbackLocalized, options.locale, true)
  }

  return { sections, truncated: false }
}

function serializeInlineToken(token: ReleaseNoteInlineToken): string {
  if (token.kind === 'strong') return `**${token.text}**`
  if (token.kind === 'code') {
    const wrapped = wrapCodeSpan(token.text)
    return token.strong ? `**${wrapped}**` : wrapped
  }
  return token.text
}

function truncateAtBoundary(plain: string, maxChars: number): string {
  if (plain.length <= maxChars) return plain
  const limit = Math.max(12, maxChars)
  const slice = plain.slice(0, limit)
  const minKeep = Math.floor(limit * 0.55)

  for (let i = slice.length - 1; i >= minKeep; i -= 1) {
    const ch = slice[i]!
    if (ch === '。' || ch === '！' || ch === '？' || ch === '；' || ch === '.' || ch === '!' || ch === '?' || ch === ';') {
      return slice.slice(0, i + 1).trimEnd() + '…'
    }
  }
  for (let i = slice.length - 1; i >= minKeep; i -= 1) {
    const ch = slice[i]!
    if (ch === '，' || ch === '、' || ch === ',' || ch === ' ' || ch === '—' || ch === '·') {
      return slice.slice(0, i).trimEnd() + '…'
    }
  }
  return slice.trimEnd() + '…'
}

function truncateInlineText(text: string, maxChars: number): { readonly text: string; readonly truncated: boolean } {
  const plain = plainInlineText(text)
  if (plain.length <= maxChars) return { text, truncated: false }

  const tokens = tokenizeInline(text)
  let remaining = maxChars
  let out = ''
  let hasEllipsis = false
  for (const token of tokens) {
    if (remaining <= 0) {
      if (!hasEllipsis && out !== '') {
        out = out.trimEnd() + '…'
        hasEllipsis = true
      }
      break
    }
    if (token.text.length <= remaining) {
      out += serializeInlineToken(token)
      remaining -= token.text.length
      continue
    }
    const clipped = truncateAtBoundary(token.text, remaining)
    const body = clipped.endsWith('…') ? clipped.slice(0, -1) : clipped
    if (body !== '') {
      out += serializeInlineToken({ ...token, text: body }) + '…'
    } else if (out !== '') {
      out = out.trimEnd() + '…'
    }
    hasEllipsis = true
    remaining = 0
    break
  }
  let result = out.trim() || truncateAtBoundary(plain, maxChars)
  if (!result.endsWith('…')) result = result.trimEnd() + '…'
  return { text: result, truncated: true }
}

export function extractReleaseNotesPreview(
  rawText: string,
  options: PreviewReleaseNotesOptions,
): ExtractedReleaseNotes {
  const full = extractReleaseNotes(rawText, options)
  if (full.sections.length === 0) return full

  const maxChars = options.maxChars ?? 720
  const maxItems = options.maxItems ?? 8
  const maxParagraphs = options.maxParagraphs ?? 4

  const sections: ReleaseNoteSection[] = []
  let usedChars = 0
  let usedItems = 0
  let usedParagraphs = 0
  let truncated = false
  let stopPreview = false

  for (const section of full.sections) {
    if (stopPreview || usedChars >= maxChars || usedItems >= maxItems) {
      truncated = true
      break
    }
    const blocks: ReleaseNoteBlock[] = []
    const headingLen = section.heading === '' ? 0 : plainInlineText(section.heading).length

    for (const block of section.blocks) {
      if (stopPreview || usedChars >= maxChars || usedItems >= maxItems) {
        truncated = true
        stopPreview = true
        break
      }

      if (block.kind === 'list') {
        const items: ReleaseNoteListItem[] = []
        for (const item of block.items) {
          if (stopPreview || usedItems >= maxItems || usedChars >= maxChars) {
            truncated = true
            stopPreview = true
            break
          }
          const remaining = maxChars - usedChars
          if (remaining < 28 && (usedItems > 0 || usedParagraphs > 0)) {
            truncated = true
            stopPreview = true
            break
          }
          const clippedItem = truncateInlineText(item.text, Math.max(40, remaining))
          usedChars += plainInlineText(clippedItem.text).length
          usedItems += 1
          if (clippedItem.truncated) {
            truncated = true
            stopPreview = true
          }

          const children: string[] = []
          for (const child of item.children) {
            const childRemaining = maxChars - usedChars
            if (clippedItem.truncated || childRemaining < 120) {
              truncated = true
              break
            }
            const clippedChild = truncateInlineText(child, Math.min(220, childRemaining))
            children.push(clippedChild.text)
            usedChars += plainInlineText(clippedChild.text).length
            if (clippedChild.truncated) {
              truncated = true
              stopPreview = true
              break
            }
          }
          items.push({ text: clippedItem.text, children })
          if (stopPreview) break
        }
        if (items.length > 0) blocks.push({ kind: 'list', items })
        if (stopPreview) break
        continue
      }

      if (block.kind === 'paragraph' || block.kind === 'quote') {
        if (usedParagraphs >= maxParagraphs) {
          truncated = true
          stopPreview = true
          break
        }
        const remaining = maxChars - usedChars
        if (remaining < 36 && (usedItems > 0 || usedParagraphs > 0)) {
          truncated = true
          stopPreview = true
          break
        }
        const clipped = truncateInlineText(block.text, Math.max(48, remaining))
        blocks.push({ kind: block.kind, text: clipped.text })
        usedChars += plainInlineText(clipped.text).length
        usedParagraphs += 1
        if (clipped.truncated) {
          truncated = true
          stopPreview = true
          break
        }
        continue
      }

      if (block.kind === 'code') {
        if (usedParagraphs >= maxParagraphs) {
          truncated = true
          stopPreview = true
          break
        }
        const remaining = maxChars - usedChars
        if (remaining < 48 && (usedItems > 0 || usedParagraphs > 0)) {
          truncated = true
          stopPreview = true
          break
        }
        const codeText = block.text.length > remaining ? truncateAtBoundary(block.text, Math.max(48, remaining)) : block.text
        blocks.push({ kind: 'code', text: codeText })
        usedChars += codeText.length
        usedParagraphs += 1
        if (codeText !== block.text) {
          truncated = true
          stopPreview = true
          break
        }
      }
    }

    if (blocks.length > 0) {
      sections.push({ heading: section.heading, level: section.level, blocks })
      usedChars += headingLen
    }
    if (stopPreview) break
  }

  return { sections, truncated }
}

export function formatReleaseNotesPlainText(extracted: ExtractedReleaseNotes): string {
  const parts: string[] = []
  for (const section of extracted.sections) {
    const lines: string[] = []
    if (section.heading !== '') {
      lines.push(plainInlineText(section.heading))
    }
    for (const block of section.blocks) {
      if (block.kind === 'paragraph' || block.kind === 'quote') {
        lines.push(plainInlineText(block.text))
      } else if (block.kind === 'code') {
        lines.push(block.text)
      } else if (block.kind === 'list') {
        for (const item of block.items) {
          lines.push(`• ${plainInlineText(item.text)}`)
          for (const child of item.children) {
            lines.push(`  ◦ ${plainInlineText(child)}`)
          }
        }
      }
    }
    if (lines.length > 0) parts.push(lines.join('\n'))
  }
  return parts.join('\n\n')
}
