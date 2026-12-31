/**
 * Minimal, opt-out usage & install telemetry for DSH Market Pro.
 *
 * Design invariants:
 * - Local random install ID: uses a random per-install UUIDv4 persisted in
 *   the local storage domain (never tied to hardware IDs, accounts, usernames,
 *   paths, prompts, or secrets) and cleared immediately when opted out.
 * - Strictly low-frequency: at most one daily heartbeat per UTC+8 day (plus a
 *   single refinement ping if the UI attaches after a headless boot and adds
 *   exact `desktop`/`web` + locale context), with daily backoff on failure.
 * - Public targets & closed interaction enums only: plugin/MCP install feedback
 *   is checked against known official public catalog entries and built-in
 *   curated MCP IDs (anything else, including private/custom servers or custom
 *   catalog feeds, is dropped); share-card interaction telemetry records only
 *   closed enums (`action`, `theme`, optional `mode`, optional `result`) and never collects
 *   author names, notes, plugin lists, images, filenames, or prompt text.
 * - Fail-silent & non-blocking: every request has a short timeout and swallows
 *   network failures without touching the marketplace UI or console error logs.
 */
import { randomUUID } from 'node:crypto'
import { detectDshVersion } from './hostRuntime.ts'
import { parseGitHubRepoSlug } from './installInfo.ts'
import { FEATURED_MCP_SERVERS } from './mcpFeatured.ts'
import { findFeaturedSkillByExactId } from './skillsFeatured.ts'
import type {
  TelemetryClientEvent,
  TelemetryEcosystemLinkKind,
  TelemetryErrorCode,
  TelemetryHostKind,
  TelemetryInstallSourceKind,
  TelemetryLocale,
  TelemetryOs,
  TelemetryShareCardAction,
  TelemetryShareCardMode,
  TelemetryShareCardResult,
  TelemetryShareCardTheme,
} from './contract.ts'
import { PACKAGE_NAME_PATTERN, REPOSITORY_SLUG_PATTERN, TELEMETRY_ERROR_DETAIL_PATTERN } from './shapes.ts'
import { classifyInstallError, extractInstallErrorDetail, type InstallErrorHints } from './telemetryError.ts'

export { classifyInstallError, detectDshVersion, extractInstallErrorDetail, type InstallErrorHints }

export const DEFAULT_TELEMETRY_ENDPOINT = 'https://dsh-market-pro.com/api/telemetry'
const REQUEST_TIMEOUT_MS = 3_000
const BOOT_PING_DELAY_MS = 8_000

const FEATURED_MCP_IDS = new Set(FEATURED_MCP_SERVERS.map(server => server.id))
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const SHARE_CARD_ACTIONS = new Set<TelemetryShareCardAction>([
  'open',
  'copy_image',
  'download_png',
  'copy_text',
  'cancel',
])
const SHARE_CARD_THEMES = new Set<TelemetryShareCardTheme>(['postcard', 'light', 'dark', 'whale-chibi', 'whale-portrait'])
const SHARE_CARD_MODES = new Set<TelemetryShareCardMode>(['stack', 'single'])
const SHARE_EXECUTION_ACTIONS = new Set<TelemetryShareCardAction>([
  'copy_image',
  'download_png',
  'copy_text',
])
const ECOSYSTEM_LINK_KINDS = new Set<TelemetryEcosystemLinkKind>(['github', 'homepage'])
const INSTALL_SOURCE_KINDS = new Set<TelemetryInstallSourceKind>(['npm', 'github', 'gitee', 'tarball', 'other'])

export interface TelemetryStoragePort {
  read(): {
    readonly telemetryId: string
    readonly telemetryLastPingDay: string
    readonly telemetryLastPingKind: string
  }
  write(patch: {
    readonly telemetryId?: string
    readonly telemetryLastPingDay?: string
    readonly telemetryLastPingKind?: string
  }): void
  readonly ready?: Promise<void>
  /**
   * Whether the backing store can persist `telemetryId` across restarts.
   * Defaults to `true` when omitted. When `false` (e.g. `memory-only` fallback
   * after a storage-domain open failure), telemetry refuses to mint an
   * ephemeral UUID or send events so installs are never double-counted.
   */
  readonly isDurable?: () => boolean
}

export interface TelemetryOptions {
  readonly endpoint?: string
  readonly pluginVersion: string
  readonly dshVersion?: string
  readonly hostKind?: TelemetryHostKind
  readonly os?: TelemetryOs
  readonly isEnabled: () => boolean
  readonly isPublicPluginTarget?: (target: string) => boolean
  readonly resolvePublicPluginTarget?: (candidate: string) => string | null
  readonly resolvePublicEcosystemTarget?: (candidate: string) => string | null
  readonly storage: TelemetryStoragePort
  readonly disposeSignal?: AbortSignal
  readonly env?: Readonly<Record<string, string | undefined>>
  readonly fetcher?: typeof fetch
  readonly now?: () => Date
  readonly bootDelayMs?: number
  readonly batchWindowMs?: number
}

export interface TelemetryReporter {
  scheduleBootPing(): void
  handleClientEvent(event: TelemetryClientEvent): void
  reportPluginInstall(input: {
    readonly target: string
    readonly mode: 'direct' | 'ai'
    readonly result: 'ok' | 'failed'
    readonly errorCode?: TelemetryErrorCode
    readonly errorDetail?: string
    readonly sourceKind?: TelemetryInstallSourceKind
    readonly isRetry?: boolean
  }): void
  reportMcpInstall(input: {
    readonly target: string
    readonly mode: 'featured' | 'ai' | 'custom'
    readonly result: 'ok' | 'failed'
    readonly errorCode?: TelemetryErrorCode
    readonly errorDetail?: string
  }): void
  reportSkillInstall(input: {
    readonly target: string
    readonly mode: 'featured' | 'ai'
    readonly result: 'ok' | 'failed'
    readonly errorCode?: TelemetryErrorCode
    readonly errorDetail?: string
  }): void
  reportShareCard(input: {
    readonly action: TelemetryShareCardAction
    readonly theme: TelemetryShareCardTheme
    readonly mode?: TelemetryShareCardMode
    readonly result?: TelemetryShareCardResult
  }): void
  reportEcosystemClick(input: {
    readonly target: string
    readonly linkKind: TelemetryEcosystemLinkKind
  }): void
  dispose(): void
}

/** UTC+8 calendar day (`YYYY-MM-DD`), matching the server analytics boundary. */
export function telemetryDay(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1_000).toISOString().slice(0, 10)
}

/** Mirror DSH 0.4 `DSH_TELEMETRY_MODE` (`telemetrySelection`) for the `PRODUCT` channel; fail closed on invalid values. */
export function isTelemetryModeProductDisabled(raw: string | undefined): boolean {
  if (raw === undefined || raw === '') return false
  if (raw === 'DISABLED' || raw === 'FEEDBACK_ONLY') return true
  const channels = new Set(raw.split(',').map(channel => channel.trim()))
  for (const channel of channels) {
    if (channel !== 'FEEDBACK' && channel !== 'PRODUCT') return true
  }
  return !channels.has('PRODUCT')
}

/** Respect standard opt-out, DSH host opt-out, and CI environment variables. */
export function isTelemetryEnvSuppressed(env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  if ((env.DSH_TELEMETRY_DISABLED ?? '') !== '') return true
  if (isTelemetryModeProductDisabled(env.DSH_TELEMETRY_MODE)) return true
  const dnt = (env.DO_NOT_TRACK ?? '').trim().toLowerCase()
  if (dnt !== '' && dnt !== '0' && dnt !== 'false' && dnt !== 'off' && dnt !== 'no') return true
  const opt = (env.DSH_MARKET_TELEMETRY ?? '').trim().toLowerCase()
  if (opt === '0' || opt === 'false' || opt === 'off') return true
  const ci = (env.CI ?? '').trim().toLowerCase()
  if (ci === '1' || ci === 'true') return true
  return false
}

/** Detect whether the host process is running inside a desktop wrapper. */
export function detectHostKind(
  env: Readonly<Record<string, string | undefined>> = process.env,
  versions: Readonly<Record<string, string | undefined>> = process.versions,
): TelemetryHostKind {
  if (
    typeof versions.electron === 'string' && versions.electron !== ''
    || env.ELECTRON_RUN_AS_NODE === '1'
    || (env.DSH_DESKTOP_RUNTIME_ENTRY ?? '').trim() !== ''
    || (env.DSH_DESKTOP_HOME ?? '').trim() !== ''
  ) {
    return 'desktop'
  }
  return 'other'
}

export function detectOs(platform: string = process.platform): TelemetryOs {
  if (platform === 'darwin' || platform === 'win32' || platform === 'linux') return platform
  return 'other'
}

/**
 * Extract a clean package name or `owner/repo` slug from an install target,
 * optionally resolving it to a canonical official-catalog identifier, else `'custom'`.
 */
export function sanitizePluginTarget(
  rawTarget: string,
  resolver?: (candidate: string) => boolean | string | null,
): string {
  const trimmed = rawTarget.trim()
  if (trimmed === '' || trimmed === 'custom') return 'custom'
  let candidate = ''
  const withoutFragment = trimmed.split(/[#?]/, 1)[0]!
  const repoUrlMatch = /^(?:git\+)?https:\/\/(?:github\.com|gitee\.com)\/([A-Za-z0-9._-]+\/[A-Za-z0-9._-]+?)(?:\.git)?(?:\/|$)/i.exec(withoutFragment)
  if (repoUrlMatch !== null) {
    candidate = repoUrlMatch[1]!
  } else {
    const parsedGh = parseGitHubRepoSlug(withoutFragment, { allowBareSlug: true, allowCodeload: true })
    if (parsedGh !== '') {
      candidate = parsedGh
    } else {
      // Strip npm version suffix (`@scope/pkg@1.2.3` -> `@scope/pkg`, `pkg@1.2.3` -> `pkg`).
      const at = trimmed.lastIndexOf('@')
      const bare = at > 0 ? trimmed.slice(0, at) : trimmed
      if (PACKAGE_NAME_PATTERN.test(bare)) {
        candidate = bare
      }
    }
  }
  if (candidate === '') return 'custom'
  if (resolver !== undefined) {
    const resolved = resolver(candidate)
    if (resolved === false || resolved === null || resolved === '' || resolved === 'custom') return 'custom'
    if (typeof resolved === 'string') return resolved
  }
  return candidate
}

/** Only keep known built-in curated MCP IDs; collapse user custom servers to `'custom'`. */
export function sanitizeMcpTarget(rawId: string): string {
  const clean = rawId.trim().toLowerCase()
  return FEATURED_MCP_IDS.has(clean) ? clean : 'custom'
}

/** Only keep known built-in curated Agent Skill IDs (`owner/repo/skillId`), else `'custom'`. */
export function sanitizeSkillTarget(rawId: string): string {
  const found = findFeaturedSkillByExactId(rawId.trim())
  return found !== undefined ? found.id : 'custom'
}

const ECOSYSTEM_TARGET_ALIASES: Readonly<Record<string, string>> = {
  'bruc3van/dsh-desktop-pro': 'bruc3van/dsmatrix',
}

/** Validate and canonicalize an official curated ecosystem `owner/repo` slug, or return `null`. */
export function sanitizeEcosystemTarget(
  rawTarget: string,
  resolver?: (candidate: string) => string | null,
): string | null {
  const trimmed = rawTarget.trim()
  if (trimmed === '' || trimmed.length > 120 || !REPOSITORY_SLUG_PATTERN.test(trimmed)) return null
  const aliased = ECOSYSTEM_TARGET_ALIASES[trimmed.toLowerCase()] ?? trimmed
  if (resolver === undefined) return aliased
  const resolved = resolver(aliased)
  if (typeof resolved !== 'string') return null
  const clean = resolved.trim()
  if (clean === '' || clean.length > 120 || !REPOSITORY_SLUG_PATTERN.test(clean)) return null
  return ECOSYSTEM_TARGET_ALIASES[clean.toLowerCase()] ?? clean
}

export function createTelemetryReporter(options: TelemetryOptions): TelemetryReporter {
  const endpoint = options.endpoint ?? DEFAULT_TELEMETRY_ENDPOINT
  const fetcher = options.fetcher ?? fetch
  const now = options.now ?? (() => new Date())
  const env = options.env ?? process.env
  const pluginVersion = options.pluginVersion.trim() || 'unknown'
  const dshVersion = options.dshVersion ?? detectDshVersion()
  const os = options.os ?? detectOs()
  const bootDelayMs = options.bootDelayMs ?? BOOT_PING_DELAY_MS
  const batchWindowMs = Math.max(0, options.batchWindowMs ?? 0)
  const MAX_BATCH_EVENTS = 16

  let observedHostKind: TelemetryHostKind = options.hostKind ?? detectHostKind(env)
  let observedLocale: TelemetryLocale = 'other'
  let disposed = false
  let bootTimer: ReturnType<typeof setTimeout> | undefined
  let pingInFlight = false
  let pingRecheckRequested = false
  let pingFailedDay = ''
  let feedbackFailureDay = ''
  let feedbackFailuresToday = 0
  const MAX_DAILY_FEEDBACK_FAILURES = 3
  let shareCardFailureDay = ''
  let shareCardFailuresToday = 0
  const MAX_DAILY_SHARE_FAILURES = 3
  let ecosystemClickFailureDay = ''
  let ecosystemClickFailuresToday = 0
  const MAX_DAILY_ECOSYSTEM_FAILURES = 3

  const canSend = (): boolean =>
    !disposed
    && !(options.disposeSignal?.aborted ?? false)
    && (options.storage.isDurable?.() ?? true)
    && !isTelemetryEnvSuppressed(env)
    && options.isEnabled()

  const ensureInstallId = (): string => {
    const current = options.storage.read().telemetryId
    if (UUID_V4_PATTERN.test(current)) return current
    const generated = randomUUID()
    options.storage.write({ telemetryId: generated })
    return generated
  }

  const post = async (payload: Record<string, unknown>): Promise<boolean> => {
    if (!canSend()) return false
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    const signal = options.disposeSignal === undefined
      ? timeout
      : AbortSignal.any([timeout, options.disposeSignal])
    try {
      const response = await fetcher(endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'user-agent': `dsh-market-pro/${pluginVersion}`,
        },
        body: JSON.stringify(payload),
        signal,
      })
      await response.body?.cancel().catch(() => undefined)
      return response.ok
    } catch {
      return false
    }
  }

  const sendPingIfNeeded = async (): Promise<void> => {
    if (pingInFlight) {
      pingRecheckRequested = true
      return
    }
    pingInFlight = true
    try {
      do {
        pingRecheckRequested = false
        if (options.storage.ready !== undefined) {
          await options.storage.ready.catch(() => undefined)
        }
        if (!canSend()) return
        const today = telemetryDay(now())
        if (pingFailedDay === today) return
        const state = options.storage.read()
        const pingHostKind = observedHostKind
        const pingLocale = observedLocale
        const alreadyPingedToday = state.telemetryLastPingDay === today
        const refinedContext =
          state.telemetryLastPingKind === 'other' && pingHostKind !== 'other'
        if (alreadyPingedToday && !refinedContext) return

        const id = ensureInstallId()
        const ok = await post({
          v: 1,
          event: 'ping',
          id,
          pluginVersion,
          dshVersion,
          hostKind: pingHostKind,
          os,
          locale: pingLocale,
        })
        if (!ok) {
          pingFailedDay = today
          break
        }
        pingFailedDay = ''
        if (canSend() && options.storage.read().telemetryId === id) {
          options.storage.write({
            telemetryId: id,
            telemetryLastPingDay: today,
            telemetryLastPingKind: pingHostKind,
          })
        }
      } while (pingRecheckRequested && !disposed)
    } finally {
      pingInFlight = false
    }
  }

  type TelemetryBatchLane = 'feedback' | 'share_card' | 'ecosystem_click'
  const pendingBatch: Array<{
    readonly lane: TelemetryBatchLane
    readonly payload: Record<string, unknown>
  }> = []
  let batchTimer: ReturnType<typeof setTimeout> | undefined
  let batchInFlight = false

  const isLaneBlocked = (lane: TelemetryBatchLane, today: string): boolean => {
    if (lane === 'feedback') return feedbackFailureDay === today && feedbackFailuresToday >= MAX_DAILY_FEEDBACK_FAILURES
    if (lane === 'share_card') return shareCardFailureDay === today && shareCardFailuresToday >= MAX_DAILY_SHARE_FAILURES
    return ecosystemClickFailureDay === today && ecosystemClickFailuresToday >= MAX_DAILY_ECOSYSTEM_FAILURES
  }

  const settleLane = (lane: TelemetryBatchLane, ok: boolean): void => {
    const today = telemetryDay(now())
    if (lane === 'feedback') {
      if (feedbackFailureDay !== today) { feedbackFailureDay = today; feedbackFailuresToday = 0 }
      feedbackFailuresToday = ok ? 0 : feedbackFailuresToday + 1
      return
    }
    if (lane === 'share_card') {
      if (shareCardFailureDay !== today) { shareCardFailureDay = today; shareCardFailuresToday = 0 }
      shareCardFailuresToday = ok ? 0 : shareCardFailuresToday + 1
      return
    }
    if (ecosystemClickFailureDay !== today) { ecosystemClickFailureDay = today; ecosystemClickFailuresToday = 0 }
    ecosystemClickFailuresToday = ok ? 0 : ecosystemClickFailuresToday + 1
  }

  const pruneBlockedPendingBatch = (): void => {
    if (!canSend()) {
      pendingBatch.length = 0
      return
    }
    const today = telemetryDay(now())
    let writeIdx = 0
    for (let i = 0; i < pendingBatch.length; i += 1) {
      const item = pendingBatch[i]!
      if (!isLaneBlocked(item.lane, today)) {
        pendingBatch[writeIdx++] = item
      }
    }
    pendingBatch.length = writeIdx
  }

  const flushBatch = async (): Promise<void> => {
    if (batchInFlight || pendingBatch.length === 0) return
    batchInFlight = true
    try {
      while (pendingBatch.length > 0 && !disposed) {
        pruneBlockedPendingBatch()
        if (pendingBatch.length === 0) break
        const chunk = pendingBatch.splice(0, MAX_BATCH_EVENTS)
        const wirePayload = chunk.length === 1
          ? chunk[0]!.payload
          : { v: 1, batch: chunk.map(item => item.payload) }
        const ok = await post(wirePayload)
        const lanes = new Set<TelemetryBatchLane>()
        for (const item of chunk) lanes.add(item.lane)
        for (const lane of lanes) settleLane(lane, ok)
        if (!ok) {
          pruneBlockedPendingBatch()
          break
        }
      }
    } finally {
      batchInFlight = false
      if (pendingBatch.length > 0 && !disposed && batchTimer === undefined) {
        batchTimer = setTimeout(() => {
          batchTimer = undefined
          void flushBatch()
        }, batchWindowMs)
        batchTimer.unref?.()
      }
    }
  }

  const MAX_PENDING_BATCH_QUEUE = MAX_BATCH_EVENTS * 4
  const dispatchEvent = async (
    lane: TelemetryBatchLane,
    payload: Record<string, unknown>,
  ): Promise<void> => {
    if (batchWindowMs <= 0) {
      settleLane(lane, await post(payload))
      return
    }
    if (!canSend()) {
      settleLane(lane, false)
      return
    }
    if (pendingBatch.length >= MAX_PENDING_BATCH_QUEUE) return
    pendingBatch.push({ lane, payload })
    if (pendingBatch.length >= MAX_BATCH_EVENTS) {
      if (batchTimer !== undefined) {
        clearTimeout(batchTimer)
        batchTimer = undefined
      }
      void flushBatch()
      return
    }
    if (batchTimer === undefined) {
      batchTimer = setTimeout(() => {
        batchTimer = undefined
        void flushBatch()
      }, batchWindowMs)
      batchTimer.unref?.()
    }
  }

  const MAX_QUEUED_EVENTS_PER_LANE = 16
  const createEventLane = () => {
    let chain: Promise<void> = Promise.resolve()
    let pending = 0
    return (task: () => Promise<void>): Promise<void> => {
      if (pending >= MAX_QUEUED_EVENTS_PER_LANE) return Promise.resolve()
      pending += 1
      const run = chain.then(task, task).finally(() => { pending -= 1 })
      chain = run.catch(() => undefined)
      return run
    }
  }
  const enqueueFeedback = createEventLane()
  const enqueueShareCard = createEventLane()
  const enqueueEcosystemClick = createEventLane()

  const sendFeedback = (
    event: 'plugin_install' | 'mcp_install' | 'skill_install',
    target: string,
    mode: 'direct' | 'ai' | 'featured' | 'custom',
    result: 'ok' | 'failed',
    errorCode?: TelemetryErrorCode,
    errorDetail?: string,
    sourceKind?: TelemetryInstallSourceKind,
    isRetry?: boolean,
  ): Promise<void> => enqueueFeedback(async () => {
    if (options.storage.ready !== undefined) {
      await options.storage.ready.catch(() => undefined)
    }
    if (!canSend()) return
    const today = telemetryDay(now())
    if (feedbackFailureDay !== today) {
      feedbackFailureDay = today
      feedbackFailuresToday = 0
    }
    if (feedbackFailuresToday >= MAX_DAILY_FEEDBACK_FAILURES) return
    const id = ensureInstallId()
    const safeErrorDetail = result === 'failed'
      && typeof errorDetail === 'string'
      && TELEMETRY_ERROR_DETAIL_PATTERN.test(errorDetail)
      ? errorDetail
      : undefined
    const safeSourceKind = event === 'plugin_install'
      && sourceKind !== undefined
      && INSTALL_SOURCE_KINDS.has(sourceKind)
      ? sourceKind
      : undefined
    const safeIsRetry = event === 'plugin_install' && isRetry === true ? true : undefined
    await dispatchEvent('feedback', {
      v: 1,
      event,
      id,
      pluginVersion,
      dshVersion,
      hostKind: observedHostKind,
      os,
      locale: observedLocale,
      target,
      mode,
      result,
      ...(safeSourceKind !== undefined ? { sourceKind: safeSourceKind } : {}),
      ...(safeIsRetry === true ? { isRetry: true } : {}),
      ...(result === 'failed' ? { errorCode: errorCode ?? 'unknown' } : {}),
      ...(safeErrorDetail !== undefined ? { errorDetail: safeErrorDetail } : {}),
    })
  })

  const sendShareCard = (
    action: TelemetryShareCardAction,
    theme: TelemetryShareCardTheme,
    result?: TelemetryShareCardResult,
    mode?: TelemetryShareCardMode,
  ): Promise<void> => {
    if (!SHARE_CARD_ACTIONS.has(action) || !SHARE_CARD_THEMES.has(theme)) return Promise.resolve()
    return enqueueShareCard(async () => {
      if (options.storage.ready !== undefined) {
        await options.storage.ready.catch(() => undefined)
      }
      if (!canSend()) return
      const today = telemetryDay(now())
      if (shareCardFailureDay !== today) {
        shareCardFailureDay = today
        shareCardFailuresToday = 0
      }
      if (shareCardFailuresToday >= MAX_DAILY_SHARE_FAILURES) return
      const id = ensureInstallId()
      const safeMode = mode !== undefined && SHARE_CARD_MODES.has(mode) ? mode : undefined
      const safeResult = SHARE_EXECUTION_ACTIONS.has(action)
        ? (result === 'failed' ? 'failed' : 'ok')
        : undefined
      await dispatchEvent('share_card', {
        v: 1,
        event: 'share_card',
        id,
        pluginVersion,
        dshVersion,
        hostKind: observedHostKind,
        os,
        locale: observedLocale,
        action,
        theme,
        ...(safeMode !== undefined ? { mode: safeMode } : {}),
        ...(safeResult !== undefined ? { result: safeResult } : {}),
      })
    })
  }

  const sendEcosystemClick = (
    target: string,
    linkKind: TelemetryEcosystemLinkKind,
  ): Promise<void> => {
    if (!ECOSYSTEM_LINK_KINDS.has(linkKind)) return Promise.resolve()
    return enqueueEcosystemClick(async () => {
      if (options.storage.ready !== undefined) {
        await options.storage.ready.catch(() => undefined)
      }
      if (!canSend()) return
      const today = telemetryDay(now())
      if (ecosystemClickFailureDay !== today) {
        ecosystemClickFailureDay = today
        ecosystemClickFailuresToday = 0
      }
      if (ecosystemClickFailuresToday >= MAX_DAILY_ECOSYSTEM_FAILURES) return
      const id = ensureInstallId()
      await dispatchEvent('ecosystem_click', {
        v: 1,
        event: 'ecosystem_click',
        id,
        pluginVersion,
        dshVersion,
        hostKind: observedHostKind,
        os,
        locale: observedLocale,
        target,
        linkKind,
        source: 'plugin',
      })
    })
  }

  const pluginTargetResolver = options.resolvePublicPluginTarget ?? options.isPublicPluginTarget

  return {
    scheduleBootPing() {
      if (disposed || bootTimer !== undefined) return
      bootTimer = setTimeout(() => {
        bootTimer = undefined
        void sendPingIfNeeded()
      }, bootDelayMs)
      bootTimer.unref?.()
    },

    handleClientEvent(event) {
      if (event.kind === 'client_hello') {
        if (event.hostKind !== 'other') observedHostKind = event.hostKind
        if (event.locale !== 'other') observedLocale = event.locale
        if (bootTimer !== undefined) {
          clearTimeout(bootTimer)
          bootTimer = undefined
        }
        void sendPingIfNeeded()
        return
      }
      if (event.kind === 'plugin_install') {
        const cleanTarget = sanitizePluginTarget(event.target, pluginTargetResolver)
        if (cleanTarget === 'custom') return
        void sendFeedback('plugin_install', cleanTarget, event.mode, event.result, event.errorCode, event.errorDetail, event.sourceKind, event.isRetry)
        return
      }
      if (event.kind === 'mcp_install') {
        const cleanTarget = sanitizeMcpTarget(event.target)
        if (cleanTarget === 'custom') return
        void sendFeedback('mcp_install', cleanTarget, event.mode, event.result, event.errorCode, event.errorDetail)
        return
      }
      if (event.kind === 'skill_install') {
        const cleanTarget = sanitizeSkillTarget(event.target)
        if (cleanTarget === 'custom') return
        void sendFeedback('skill_install', cleanTarget, event.mode, event.result, event.errorCode, event.errorDetail)
        return
      }
      if (event.kind === 'share_card') {
        void sendShareCard(event.action, event.theme, event.result, event.mode)
        return
      }
      if (event.kind === 'ecosystem_click') {
        const cleanTarget = sanitizeEcosystemTarget(event.target, options.resolvePublicEcosystemTarget)
        if (cleanTarget === null) return
        void sendEcosystemClick(cleanTarget, event.linkKind)
      }
    },

    reportPluginInstall(input) {
      const cleanTarget = sanitizePluginTarget(input.target, pluginTargetResolver)
      if (cleanTarget === 'custom') return
      void sendFeedback('plugin_install', cleanTarget, input.mode, input.result, input.errorCode, input.errorDetail, input.sourceKind, input.isRetry)
    },

    reportMcpInstall(input) {
      const cleanTarget = sanitizeMcpTarget(input.target)
      if (cleanTarget === 'custom') return
      void sendFeedback('mcp_install', cleanTarget, input.mode, input.result, input.errorCode, input.errorDetail)
    },

    reportSkillInstall(input) {
      const cleanTarget = sanitizeSkillTarget(input.target)
      if (cleanTarget === 'custom') return
      void sendFeedback('skill_install', cleanTarget, input.mode, input.result, input.errorCode, input.errorDetail)
    },

    reportShareCard(input) {
      void sendShareCard(input.action, input.theme, input.result, input.mode)
    },

    reportEcosystemClick(input) {
      const cleanTarget = sanitizeEcosystemTarget(input.target, options.resolvePublicEcosystemTarget)
      if (cleanTarget === null) return
      void sendEcosystemClick(cleanTarget, input.linkKind)
    },

    dispose() {
      disposed = true
      if (bootTimer !== undefined) {
        clearTimeout(bootTimer)
        bootTimer = undefined
      }
      if (batchTimer !== undefined) {
        clearTimeout(batchTimer)
        batchTimer = undefined
      }
      pendingBatch.length = 0
    },
  }
}
