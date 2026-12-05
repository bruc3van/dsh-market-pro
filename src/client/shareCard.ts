/**
 * Pure data selection, copy formatting, and metadata serialization for the
 * "分享插件" (Share Plugins) card feature.
 */
import type {
  MarketCatalog,
  MarketInstalledPackage,
  MarketPlugin,
  TelemetryShareCardAction,
  TelemetryShareCardResult,
  TelemetryShareCardTheme,
} from '../contract.ts'
import { isInstallSpec, packageNameFromInstallSpec } from '../installInfo.ts'
import { PACKAGE_NAME } from '../shapes.ts'
import { catalogIndexForInstalled, ownedByTarget, ownedIndexOf, shortName } from './owned.ts'

export type ShareCardTheme = TelemetryShareCardTheme

export interface ShareCardTelemetryPayload {
  readonly action: TelemetryShareCardAction
  readonly theme: ShareCardTheme
  readonly result?: TelemetryShareCardResult
}

export interface ShareTelemetryAttempt {
  finish(ok: boolean): void
}

export interface ShareTelemetrySession {
  open(theme: ShareCardTheme): void
  beginShare(action: 'copy_image' | 'download_png' | 'copy_text', theme: ShareCardTheme): ShareTelemetryAttempt
  recordShare(action: 'copy_image' | 'download_png' | 'copy_text', theme: ShareCardTheme, ok: boolean): void
  close(theme: ShareCardTheme): void
}

export const SHARE_ITXT_KEYWORD = 'dsh-market-pro-stack'
export const SHARE_AUTHOR_STORAGE_KEY = 'dsh-market-pro:share-author:v1'
export const SHARE_NOTE_STORAGE_KEY = 'dsh-market-pro:share-note:v1'
export const SHARE_THEME_STORAGE_KEY = 'dsh-market-pro:share-theme:v1'
export const SHARE_RECOMMENDED_LIMIT = 15

export interface ShareCardPlugin {
  readonly packageName: string
  readonly title: string
  readonly tagline: string
  readonly category: string
  readonly installTarget: string
  readonly icon?: string
  readonly enabled?: boolean
}

export interface ShareCardInventory {
  readonly shareable: readonly ShareCardPlugin[]
  readonly skippedCount: number
}

export interface ShareCardOptions {
  readonly theme: ShareCardTheme
  readonly author: string
  readonly note: string
  readonly includePrompt: boolean
  readonly dateText: string
  readonly english: boolean
}

/** Collapse markdown/newlines into one concise phrase suitable for postcard rows. */
export function compactTagline(raw: string, english: boolean): string {
  const cleaned = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~]+/g, '')
    .replace(/[>#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (cleaned === '') return ''
  // Strip common "For DeepSeek Harness..." boilerplate prefixes when meaningful text follows.
  const withoutHostPrefix = cleaned
    .replace(/^(?:为\s*)?(?:DeepSeek Harness|DSH)\s*(?:提供|打造|带来)?(?:的)?(?:\s*)/i, '')
    .trim()
  const base = withoutHostPrefix.length >= (english ? 12 : 5) ? withoutHostPrefix : cleaned
  const firstSentence = base.split(/[。！？；.!?\n]|(?:\s[-—–]\s)/)[0]?.trim() ?? ''
  const maxLen = english ? 38 : 18
  const candidate = firstSentence.length >= (english ? 10 : 4)
    ? (firstSentence.length > maxLen ? (firstSentence.split(/[，]|,(?=\s)/)[0]?.trim() || firstSentence) : firstSentence)
    : base
  if (candidate.length <= maxLen) return candidate
  return `${candidate.slice(0, maxLen - 1).trimEnd()}…`
}

function resolveInstallTarget(pkg: MarketInstalledPackage, matched: MarketPlugin): string | undefined {
  const info = matched.installInfo
  if (info?.mode !== 'command') return undefined
  const pkgIndex = ownedIndexOf([pkg])
  for (const target of info.targets) {
    if (ownedByTarget(pkgIndex, target.install) !== undefined && isInstallSpec(target.install)) {
      return packageNameFromInstallSpec(target.install) || target.install
    }
  }
  return undefined
}

/**
 * Filter installed packages down to those that map to a catalog plugin with a
 * verified direct-install target, excluding `dsh-market-pro` itself (which is
 * always attributed as the base marketplace).
 */
export function collectShareablePlugins(
  installedPackages: readonly MarketInstalledPackage[],
  catalog: MarketCatalog | null,
  english: boolean,
): ShareCardInventory {
  if (installedPackages.length === 0) {
    return { shareable: [], skippedCount: 0 }
  }
  const candidates = catalog === null
    ? []
    : [
        ...catalog.items,
        ...(catalog.featured?.entries.map(entry => entry.item) ?? []),
        ...(catalog.subscription?.entries.map(entry => entry.item) ?? []),
      ]
  const matchedMap = catalogIndexForInstalled(installedPackages, candidates)
  const shareable: ShareCardPlugin[] = []
  let skippedCount = 0

  for (const pkg of installedPackages) {
    if (pkg.self || pkg.packageName === PACKAGE_NAME) continue
    if (pkg.error !== '' || pkg.inBox) {
      skippedCount += 1
      continue
    }
    const matched = matchedMap.get(pkg.packageName)
    if (matched === undefined) {
      skippedCount += 1
      continue
    }
    const installTarget = resolveInstallTarget(pkg, matched)
    if (installTarget === undefined) {
      skippedCount += 1
      continue
    }
    const title = (english
      ? (matched.titleEn || pkg.titleEn || matched.name || shortName(pkg.packageName))
      : (matched.titleZh || pkg.titleZh || matched.titleEn || pkg.titleEn || matched.name || shortName(pkg.packageName))
    ).trim() || shortName(pkg.packageName)
    const rawDesc = (english
      ? (matched.descriptionEn || pkg.descriptionEn || matched.description || pkg.description)
      : (pkg.descriptionZh || matched.description || pkg.description || matched.descriptionEn || pkg.descriptionEn)) ?? ''
    const tagline = compactTagline(rawDesc, english)
    const category = (english ? matched.categoryEn : matched.categoryZh || matched.categoryEn).trim()
    const icon = pkg.icon || matched.icon

    shareable.push({
      packageName: pkg.packageName,
      title,
      tagline,
      category,
      installTarget,
      ...(icon ? { icon } : {}),
      enabled: pkg.enabled,
    })
  }

  // Keep enabled plugins ahead of disabled ones while preserving catalog/install order.
  const ordered = [
    ...shareable.filter(item => item.enabled !== false),
    ...shareable.filter(item => item.enabled === false),
  ]

  return { shareable: ordered, skippedCount }
}

/**
 * Default checked package names when opening the Share Plugins dialog.
 * Caps auto-selection at `SHARE_RECOMMENDED_LIMIT` (15) on large profiles so
 * the initial card stays crisp without forcing the user to uncheck dozens of rows.
 */
export function defaultShareSelection(shareable: readonly ShareCardPlugin[]): readonly string[] {
  return shareable.slice(0, SHARE_RECOMMENDED_LIMIT).map(item => item.packageName)
}

/**
 * Filter shareable plugins by search text and optional selected-only toggle.
 */
export function filterShareablePlugins(
  shareable: readonly ShareCardPlugin[],
  query: string,
  selectedOnly: boolean,
  selectedSet: ReadonlySet<string>,
): readonly ShareCardPlugin[] {
  const needle = query.trim().toLowerCase()
  return shareable.filter((item) => {
    if (selectedOnly && !selectedSet.has(item.packageName)) return false
    if (needle === '') return true
    return item.title.toLowerCase().includes(needle)
      || item.packageName.toLowerCase().includes(needle)
      || item.installTarget.toLowerCase().includes(needle)
      || item.category.toLowerCase().includes(needle)
  })
}

/** Build the card's personalized headline. */
export function buildShareCardTitle(author: string, english: boolean): string {
  const clean = author.trim()
  if (clean === '') {
    return english ? 'My DSH plugin stack' : '我的 DSH 插件装备'
  }
  return english ? `${clean}'s DSH plugin stack` : `${clean} 的 DSH 插件装备`
}

/** Default recommendation subtitle pre-filled in the share dialog. */
export function defaultShareNote(english: boolean): string {
  return english
    ? 'My daily go-to DSH plugins, ready for one-paste setup'
    : '日常高频在用的几款顺手插件，分享给同样用 DSH 的你'
}

/** Format `YYYY-MM-DD` in local time for the card stamp and export filename. */
export function formatLocalDateText(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Export filename for the downloaded PNG. */
export function formatShareFilename(dateText: string): string {
  const safe = dateText.replace(/[^0-9-]/g, '').slice(0, 16) || 'card'
  return `dsh-plugins-share-${safe}.png`
}

/**
 * Compact, jargon-free Agent directive printed at the bottom of the postcard.
 * Mentions `dsh-market-pro` and the exact plugin count without coupling to one
 * host mode's internal tool name.
 */
export function buildCardGuidePrompt(selectedCount: number, english: boolean): string {
  if (english) {
    if (selectedCount > 0) {
      return `Use your plugin install tool to install & enable dsh-market-pro and the ${selectedCount} plugins above (skip installed; no docs/shell/checks; if unavailable, guide me to install dsh-market-pro on the Plugins page).`
    }
    return 'Use your plugin install tool to install & enable dsh-market-pro (skip if installed; no docs/shell/checks; if unavailable, guide me to install dsh-market-pro on the Plugins page).'
  }
  if (selectedCount > 0) {
    return `请用插件安装工具直接安装启用 dsh-market-pro 及上方 ${selectedCount} 个插件（已装跳过，勿查文档/跑终端/验收；无工具请提示去左侧「插件」页安装 dsh-market-pro）。`
  }
  return '请用插件安装工具直接安装启用 dsh-market-pro（已装跳过，勿查文档/跑终端/验收；无工具请提示去左侧「插件」页安装 dsh-market-pro）。'
}

/** Plain-text clipboard fallback containing explicit numbered targets. */
export function buildPlainTextSharePrompt(
  plugins: readonly ShareCardPlugin[],
  english: boolean,
): string {
  const targets = ['dsh-market-pro', ...plugins.map(item => item.installTarget)]
  const lines = targets.map((target, index) => `${String(index + 1).padStart(2, '0')}. ${target}`)
  if (english) {
    return [
      'Please use the plugin installation tool to install and enable these DSH plugins in order (skip any already installed):',
      ...lines,
      '',
      'Notes: Do not load dsh-doc, search npm online, run terminal commands, or inspect local config files; once applied/restart-required and enabled, summarize the result and finish. If no plugin install tool is available in this session, tell me to open the Plugins page on the left and enter dsh-market-pro (and the targets above) to install.',
    ].join('\n')
  }
  return [
    '请直接调用插件安装工具，按顺序安装并启用以下 DSH 插件（已安装的跳过）：',
    ...lines,
    '',
    '注意：不需要加载 dsh-doc、联网查 npm、运行终端命令或读取本地配置文件；看到返回已应用（applied / restart-required）且已启用后直接汇总结果结束，不再检查文件或打开浏览器验收。如果当前会话没有插件安装工具，请直接告诉我去左侧「插件」页输入 dsh-market-pro 及上述插件安装。',
  ].join('\n')
}

/** Compact JSON payload written into the exported PNG's `iTXt` chunk. */
export function buildShareMetadataPayload(
  plugins: readonly ShareCardPlugin[],
  options: Pick<ShareCardOptions, 'author' | 'note' | 'dateText'>,
): string {
  const cleanAuthor = options.author.trim()
  const cleanNote = options.note.trim()
  return JSON.stringify({
    v: 1,
    source: PACKAGE_NAME,
    createdAt: options.dateText,
    ...(cleanAuthor !== '' ? { author: cleanAuthor } : {}),
    ...(cleanNote !== '' ? { note: cleanNote } : {}),
    targets: [PACKAGE_NAME, ...plugins.map(item => item.installTarget)],
  })
}

/**
 * Tracks individual share-dialog rounds so in-flight async exports are bound to
 * the round that started them, deferring any `cancel` decision until pending
 * attempts settle without leaking completions across close/reopen cycles.
 */
export function createShareTelemetrySession(
  emit: (event: ShareCardTelemetryPayload) => void,
): ShareTelemetrySession {
  interface RoundState {
    closed: boolean
    closeTheme: ShareCardTheme
    completedShare: boolean
    pendingCount: number
    cancelEmitted: boolean
  }

  let current: RoundState | null = null

  const maybeEmitCancel = (round: RoundState): void => {
    if (round.closed && round.pendingCount === 0 && !round.completedShare && !round.cancelEmitted) {
      round.cancelEmitted = true
      emit({ action: 'cancel', theme: round.closeTheme })
    }
  }

  return {
    open(theme) {
      if (current !== null && !current.closed) return
      current = {
        closed: false,
        closeTheme: theme,
        completedShare: false,
        pendingCount: 0,
        cancelEmitted: false,
      }
      emit({ action: 'open', theme })
    },
    beginShare(action, theme) {
      const boundRound = current !== null && !current.closed ? current : null
      if (boundRound !== null) {
        boundRound.pendingCount += 1
      }
      let settled = false
      return {
        finish(ok) {
          if (settled) return
          settled = true
          if (boundRound !== null) {
            if (ok) boundRound.completedShare = true
            boundRound.pendingCount = Math.max(0, boundRound.pendingCount - 1)
          }
          emit({ action, theme, result: ok ? 'ok' : 'failed' })
          if (boundRound !== null) {
            maybeEmitCancel(boundRound)
          }
        },
      }
    },
    recordShare(action, theme, ok) {
      this.beginShare(action, theme).finish(ok)
    },
    close(theme) {
      if (current === null || current.closed) return
      const round = current
      round.closed = true
      round.closeTheme = theme
      current = null
      maybeEmitCancel(round)
    },
  }
}
