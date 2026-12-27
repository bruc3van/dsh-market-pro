/**
 * Browser-side live controller over DSH's `remote:connectorAccounts` stream.
 *
 * Uses purely structural types so the client bundle never imports
 * `@deepseek-ai/dsh-client-ui-connector-account` at runtime and stays
 * compatible with DSH 0.2.2 hosts where that Remote is absent.
 */

export type ConnectorLocalizedText = string | Readonly<Record<string, string>>

export type ConnectorAccountPhase = 'checking' | 'connecting' | 'connected' | 'disconnected' | 'unavailable'

export type ConnectorAccountCommand =
  | { readonly kind: 'start'; readonly operation: string }
  | { readonly kind: 'cancel' }
  | { readonly kind: 'open' }

export interface ConnectorAccountConfirmation {
  readonly title: ConnectorLocalizedText
  readonly body: ConnectorLocalizedText
  readonly label: ConnectorLocalizedText
}

export interface ConnectorAccountButton {
  readonly label: ConnectorLocalizedText
  readonly command: ConnectorAccountCommand
  readonly variant?: 'primary' | 'ghost'
  readonly confirm?: ConnectorAccountConfirmation
}

export interface ConnectorAccountNote {
  readonly text: ConnectorLocalizedText
  readonly button?: ConnectorAccountButton
}

export interface ConnectorAccountFailure {
  readonly text: ConnectorLocalizedText
  readonly details?: readonly string[]
}

export interface ConnectorAccountDisplay {
  readonly phase: ConnectorAccountPhase
  readonly status: ConnectorLocalizedText
  readonly badge?: ConnectorLocalizedText
  readonly buttons: readonly ConnectorAccountButton[]
  readonly connect?: Extract<ConnectorAccountCommand, { readonly kind: 'start' }>
  readonly detail?: ConnectorLocalizedText
  readonly notes: readonly ConnectorAccountNote[]
  readonly failure?: ConnectorAccountFailure
}

export interface ConnectorAccountCopy {
  readonly title: ConnectorLocalizedText
  readonly hint: ConnectorLocalizedText
  readonly activation?: {
    readonly title: ConnectorLocalizedText
    readonly body: ConnectorLocalizedText
    readonly connect: ConnectorLocalizedText
  }
}

export interface ConnectorAccountEntry {
  readonly key: string
  readonly packageName?: string
  readonly copy: ConnectorAccountCopy
  readonly display: ConnectorAccountDisplay
  readonly operation?: {
    readonly id: string
    readonly authorizationUrl?: string
  }
  readonly result?: {
    readonly id: string
    readonly notice?: ConnectorLocalizedText
  }
}

export interface ConnectorAccountsFrame {
  readonly accounts: readonly ConnectorAccountEntry[]
}

type RemoteReply<T> = { ok: true; value: T } | { ok: false; error: { code?: string; message: string } }

/** Structural face of `remote:connectorAccounts` (with `remote.connectorAccounts` fallback on pre-0.4 hosts). */
export interface ConnectorAccountsHost {
  watch(signal?: AbortSignal): AsyncIterable<ConnectorAccountsFrame> & { dispose?(): void }
  start(key: string, operation: string): Promise<RemoteReply<string>>
  cancel(key: string, id: string): Promise<RemoteReply<void>>
}

export interface ConnectorAccountsSnapshot {
  readonly status: 'idle' | 'connecting' | 'ready' | 'unavailable' | 'error'
  readonly accounts: readonly ConnectorAccountEntry[]
  readonly byKey: ReadonlyMap<string, ConnectorAccountEntry>
  readonly byPackageName: ReadonlyMap<string, ConnectorAccountEntry>
  readonly busyKeys: ReadonlySet<string>
  readonly error: string
}

export interface ConnectorAccountsController {
  isAvailable(): boolean
  getSnapshot(): ConnectorAccountsSnapshot
  subscribe(listener: () => void): () => void
  attach(): () => void
  reset(): void
  runCommand(account: ConnectorAccountEntry, command: ConnectorAccountCommand): Promise<string>
  dispose(): void
}

export interface ConnectorAccountsControllerOptions {
  readonly host: () => ConnectorAccountsHost | undefined
  readonly onNotice?: (accountKey: string, notice: ConnectorLocalizedText) => void
  readonly onError?: (accountKey: string, message: string) => void
  readonly openUrl?: (url: string) => boolean
  readonly wait?: (ms: number) => Promise<void>
}

export function pickConnectorText(value: ConnectorLocalizedText | undefined, english: boolean): string {
  if (value === undefined) return ''
  if (typeof value === 'string') return value.trim()
  const byLower = new Map<string, string>()
  for (const [key, candidate] of Object.entries(value)) {
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      const lower = key.toLowerCase()
      if (!byLower.has(lower)) byLower.set(lower, candidate.trim())
    }
  }
  const order = english
    ? ['en', 'en-us', 'zh', 'zh-cn', 'zh-hans']
    : ['zh', 'zh-cn', 'zh-hans', 'en', 'en-us']
  for (const key of order) {
    const found = byLower.get(key)
    if (found !== undefined) return found
  }
  const first = byLower.values().next()
  return first.done ? '' : first.value
}

export function isSafeAuthorizationUrl(raw: string | undefined): boolean {
  if (typeof raw !== 'string') return false
  const trimmed = raw.trim()
  if (trimmed === '') return false
  try {
    const parsed = new URL(trimmed)
    if (parsed.username !== '' || parsed.password !== '') return false
    if (parsed.protocol === 'https:') return parsed.hostname !== ''
    if (parsed.protocol === 'http:') {
      const host = parsed.hostname.toLowerCase()
      return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1'
    }
    return false
  } catch {
    return false
  }
}

export function openAuthorizationUrl(url: string | undefined): boolean {
  if (!isSafeAuthorizationUrl(url)) return false
  if (typeof window === 'undefined' || typeof window.open !== 'function') return false
  const opened = window.open(url!.trim(), '_blank', 'noopener,noreferrer')
  return opened !== null
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

const EMPTY_SNAPSHOT: ConnectorAccountsSnapshot = {
  status: 'idle',
  accounts: [],
  byKey: new Map(),
  byPackageName: new Map(),
  busyKeys: new Set(),
  error: '',
}

export function createConnectorAccountsController(
  options: ConnectorAccountsControllerOptions,
): ConnectorAccountsController {
  const wait = options.wait ?? ((ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms) }))
  const openUrl = options.openUrl ?? openAuthorizationUrl
  const listeners = new Set<() => void>()
  let state: ConnectorAccountsSnapshot = EMPTY_SNAPSHOT
  let attached = 0
  let disposed = false
  let generation = 0
  let activeAbort: AbortController | undefined
  // Tracks operations started in THIS browser tab so only this tab auto-opens
  // authorization URLs and emits completion notices.
  const followedOps = new Map<string, { readonly id: string; seenActive: boolean; openedUrl?: string }>()

  const publish = (patch: Partial<ConnectorAccountsSnapshot>): void => {
    if (disposed) return
    const accounts = patch.accounts ?? state.accounts
    const rebuildIndex = 'accounts' in patch
    const byKey = rebuildIndex
      ? new Map(accounts.map(account => [account.key, account]))
      : state.byKey
    const byPackageName = rebuildIndex
      ? new Map(
          accounts
            .filter((account): account is ConnectorAccountEntry & { readonly packageName: string } => typeof account.packageName === 'string' && account.packageName !== '')
            .map(account => [account.packageName, account]),
        )
      : state.byPackageName
    state = {
      ...state,
      ...patch,
      accounts,
      byKey,
      byPackageName,
    }
    for (const listener of [...listeners]) listener()
  }

  const processFrame = (accounts: readonly ConnectorAccountEntry[]): void => {
    const presentKeys = new Set(accounts.map(account => account.key))
    for (const [key, tracked] of followedOps) {
      if (!presentKeys.has(key) && tracked.seenActive) {
        followedOps.delete(key)
      }
    }
    for (const account of accounts) {
      const tracked = followedOps.get(account.key)
      if (tracked === undefined) continue
      const op = account.operation
      if (op !== undefined && op.id === tracked.id) {
        tracked.seenActive = true
        if (op.authorizationUrl && op.authorizationUrl !== tracked.openedUrl && isSafeAuthorizationUrl(op.authorizationUrl)) {
          tracked.openedUrl = op.authorizationUrl
          openUrl(op.authorizationUrl)
        }
        continue
      }
      if (account.result !== undefined && account.result.id === tracked.id) {
        followedOps.delete(account.key)
        if (account.result.notice !== undefined) {
          options.onNotice?.(account.key, account.result.notice)
        }
      } else if ((op === undefined && tracked.seenActive) || (op !== undefined && op.id !== tracked.id)) {
        followedOps.delete(account.key)
      }
    }
    publish({ status: 'ready', accounts, error: '' })
  }

  const stopWatch = (): void => {
    generation += 1
    activeAbort?.abort()
    activeAbort = undefined
  }

  const runWatch = async (gen: number): Promise<void> => {
    let backoff = 1_000
    while (!disposed && attached > 0 && gen === generation) {
      const remote = options.host()
      if (remote === undefined || typeof remote.watch !== 'function') {
        publish({ status: 'unavailable', accounts: [], error: '' })
        return
      }
      if (state.status === 'idle' || state.status === 'unavailable' || state.status === 'error') {
        publish({ status: 'connecting', error: '' })
      }
      const abort = new AbortController()
      activeAbort = abort
      try {
        for await (const frame of remote.watch(abort.signal)) {
          if (disposed || gen !== generation || abort.signal.aborted) return
          processFrame(Array.isArray(frame?.accounts) ? frame.accounts : [])
          backoff = 1_000
        }
      } catch (error) {
        if (disposed || gen !== generation || abort.signal.aborted) return
        publish({ status: 'error', error: errorMessage(error) })
      } finally {
        if (activeAbort === abort) activeAbort = undefined
      }
      if (disposed || attached === 0 || gen !== generation) return
      await wait(backoff)
      backoff = Math.min(backoff * 2, 15_000)
    }
  }

  const startWatch = (): void => {
    stopWatch()
    if (disposed || attached === 0) return
    const gen = generation
    void runWatch(gen)
  }

  const setBusy = (key: string, busy: boolean): void => {
    const next = new Set(state.busyKeys)
    if (busy) next.add(key)
    else next.delete(key)
    publish({ busyKeys: next })
  }

  return {
    isAvailable: () => {
      const remote = options.host()
      return remote !== undefined && typeof remote.watch === 'function'
    },
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    attach() {
      if (disposed) return () => {}
      attached += 1
      if (attached === 1) startWatch()
      let live = true
      return () => {
        if (!live) return
        live = false
        attached -= 1
        if (attached === 0) stopWatch()
      }
    },
    reset() {
      if (disposed) return
      stopWatch()
      if (attached > 0) startWatch()
    },
    async runCommand(account, command): Promise<string> {
      if (disposed) return 'disposed'
      if (command.kind === 'open') {
        const url = account.operation?.authorizationUrl
        if (!url || !isSafeAuthorizationUrl(url)) {
          const msg = 'authorization URL is unavailable or invalid'
          options.onError?.(account.key, msg)
          return msg
        }
        if (!openUrl(url)) {
          const msg = 'authorization popup was blocked'
          options.onError?.(account.key, msg)
          return msg
        }
        return ''
      }

      const remote = options.host()
      if (remote === undefined) {
        const msg = 'connectorAccounts is unavailable'
        options.onError?.(account.key, msg)
        return msg
      }

      if (state.busyKeys.has(account.key)) return ''
      setBusy(account.key, true)
      try {
        if (command.kind === 'cancel') {
          const opId = account.operation?.id
          if (!opId) return ''
          const reply = await remote.cancel(account.key, opId)
          if (!reply.ok) {
            options.onError?.(account.key, reply.error.message)
            return reply.error.message
          }
          followedOps.delete(account.key)
          return ''
        }

        const reply = await remote.start(account.key, command.operation)
        if (!reply.ok) {
          options.onError?.(account.key, reply.error.message)
          return reply.error.message
        }
        const opId = reply.value
        if (typeof opId === 'string' && opId !== '') {
          const current = state.byKey.get(account.key)
          if (current?.result?.id === opId) {
            if (current.result.notice !== undefined) {
              options.onNotice?.(account.key, current.result.notice)
            }
            return ''
          }
          const activeNow = current?.operation?.id === opId
          const tracked: { readonly id: string; seenActive: boolean; openedUrl?: string } = {
            id: opId,
            seenActive: activeNow,
          }
          followedOps.set(account.key, tracked)
          const authUrl = activeNow ? current.operation?.authorizationUrl : undefined
          if (authUrl && isSafeAuthorizationUrl(authUrl)) {
            tracked.openedUrl = authUrl
            openUrl(authUrl)
          }
        }
        return ''
      } catch (error) {
        const msg = errorMessage(error)
        options.onError?.(account.key, msg)
        return msg
      } finally {
        setBusy(account.key, false)
      }
    },
    dispose() {
      disposed = true
      stopWatch()
      followedOps.clear()
      listeners.clear()
    },
  }
}
