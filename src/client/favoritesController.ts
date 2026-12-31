import type {
  MarketFavoritePlugin,
  MarketFavoritesResult,
  RemoveFavoriteRequest,
  UpsertFavoritesRequest,
} from '../contract.ts'
import {
  indexFavorites,
  mergeFavorites,
  removeFavoriteById,
  type FavoriteLookupIndex,
} from '../favorites.ts'
import type { MarketLocale } from './copy.ts'
import type { NotificationCenter } from './notifications.ts'

export interface FavoritesRemoteFace {
  readonly list: () => Promise<MarketFavoritesResult>
  readonly upsert: (request: UpsertFavoritesRequest) => Promise<MarketFavoritesResult>
  readonly remove: (request: RemoveFavoriteRequest) => Promise<MarketFavoritesResult>
}

export interface FavoritesState {
  readonly status: 'idle' | 'loading' | 'ready' | 'error'
  readonly favorites: readonly MarketFavoritePlugin[]
  readonly index: FavoriteLookupIndex
  readonly durable: boolean
  readonly error: string
}

export interface ToggleFavoriteResult {
  readonly ok: boolean
  readonly starred: boolean
  readonly removed?: MarketFavoritePlugin
  readonly error?: string
}

export type FavoriteExistingResolver = (index: FavoriteLookupIndex) => MarketFavoritePlugin | undefined

export interface FavoritesController {
  getSnapshot(): FavoritesState
  subscribe(listener: () => void): () => void
  load(force?: boolean): Promise<void>
  reset(): void
  add(items: readonly MarketFavoritePlugin[]): Promise<{ readonly ok: boolean; readonly error?: string }>
  remove(id: string): Promise<{ readonly ok: boolean; readonly removed?: MarketFavoritePlugin; readonly error?: string }>
  toggle(candidate: MarketFavoritePlugin, resolveExisting?: FavoriteExistingResolver): Promise<ToggleFavoriteResult>
}

export function notifyFavoriteOutcome(options: {
  readonly notifications?: NotificationCenter
  readonly favorites?: FavoritesController
  readonly t: MarketLocale
  readonly name: string
  readonly id: string
  readonly outcome: ToggleFavoriteResult
}): void {
  const { notifications, favorites, t, name, id, outcome } = options
  if (notifications === undefined) return
  if (!outcome.ok) {
    notifications.push({
      tone: 'error',
      title: t('favorites.toastFailedTitle'),
      detail: outcome.error ? `${name}: ${outcome.error}` : name,
      dedupeKey: `fav:${id}`,
    })
    return
  }
  if (outcome.starred) {
    notifications.push({
      tone: 'success',
      title: t('favorites.toastAddedTitle'),
      detail: name,
      dedupeKey: `fav:${id}`,
    })
    return
  }
  const removed = outcome.removed
  notifications.push({
    tone: 'info',
    title: t('favorites.toastRemovedTitle'),
    detail: name,
    ...(removed !== undefined && favorites !== undefined
      ? {
          action: {
            label: t('favorites.toastUndo'),
            onClick: () => {
              void favorites.add([removed]).then((result) => {
                if (!result.ok) {
                  notifications.push({
                    tone: 'error',
                    title: t('favorites.toastFailedTitle'),
                    detail: result.error ? `${name}: ${result.error}` : name,
                    dedupeKey: `fav:${id}`,
                  })
                }
              })
            },
          },
        }
      : {}),
    dedupeKey: `fav:${id}`,
  })
}

function makeState(
  status: FavoritesState['status'],
  favorites: readonly MarketFavoritePlugin[],
  durable: boolean,
  error: string,
): FavoritesState {
  return {
    status,
    favorites,
    index: indexFavorites(favorites),
    durable,
    error,
  }
}

export function createFavoritesController(remote: FavoritesRemoteFace): FavoritesController {
  let state: FavoritesState = makeState('idle', [], true, '')
  const listeners = new Set<() => void>()
  let mutationCount = 0
  let loadSeq = 0
  let inFlightLoad: Promise<void> | null = null
  let mutationChain: Promise<void> = Promise.resolve()

  const emit = (next: FavoritesState): void => {
    state = next
    for (const listener of [...listeners]) listener()
  }

  const enqueueMutation = <T>(task: () => Promise<T>): Promise<T> => {
    const run = mutationChain.then(task, task)
    mutationChain = run.then(() => undefined, () => undefined)
    return run
  }

  const rollbackAfterWriteError = (previous: FavoritesState, message: string): void => {
    // Keep a previously ready list interactive (error is surfaced via return value / toast)
    // and never revert to 'loading' where an already-superseded load would stall the UI.
    const nextStatus: FavoritesState['status'] = previous.status === 'ready' ? 'ready' : 'error'
    const nextError = nextStatus === 'error' ? message : previous.error
    emit(makeState(nextStatus, previous.favorites, previous.durable, nextError))
  }

  let activeMutations = 0
  let resetSeq = 0

  const runAdd = async (items: readonly MarketFavoritePlugin[]): Promise<{ readonly ok: boolean; readonly error?: string }> => {
    const startedResetSeq = resetSeq
    mutationCount += 1
    activeMutations += 1
    const previous = state
    const optimistic = mergeFavorites(state.favorites, items)
    emit(makeState('ready', optimistic, state.durable, ''))
    try {
      const result = await remote.upsert({ items })
      if (startedResetSeq !== resetSeq) return { ok: false, error: 'favorites state was reset' }
      emit(makeState('ready', result.favorites, result.durable, ''))
      return { ok: true }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (startedResetSeq === resetSeq) rollbackAfterWriteError(previous, message)
      return { ok: false, error: message }
    } finally {
      if (startedResetSeq === resetSeq) {
        activeMutations = Math.max(0, activeMutations - 1)
        mutationCount += 1
      }
    }
  }

  const runRemove = async (id: string): Promise<{ readonly ok: boolean; readonly removed?: MarketFavoritePlugin; readonly error?: string }> => {
    const startedResetSeq = resetSeq
    mutationCount += 1
    activeMutations += 1
    const previous = state
    const removed = previous.favorites.find(entry => entry.id.toLowerCase() === id.toLowerCase())
    const optimistic = removeFavoriteById(state.favorites, id)
    emit(makeState('ready', optimistic, state.durable, ''))
    try {
      const result = await remote.remove({ id })
      if (startedResetSeq !== resetSeq) return { ok: false, error: 'favorites state was reset' }
      emit(makeState('ready', result.favorites, result.durable, ''))
      return { ok: true, ...(removed !== undefined ? { removed } : {}) }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (startedResetSeq === resetSeq) rollbackAfterWriteError(previous, message)
      return { ok: false, error: message }
    } finally {
      if (startedResetSeq === resetSeq) {
        activeMutations = Math.max(0, activeMutations - 1)
        mutationCount += 1
      }
    }
  }

  const load = async (force = false): Promise<void> => {
    if (!force && inFlightLoad !== null) return await inFlightLoad
    const seq = (loadSeq += 1)
    const startedMutationCount = mutationCount
    const startedResetSeq = resetSeq
    if (state.status === 'idle' || state.status === 'error') {
      emit(makeState('loading', state.favorites, state.durable, ''))
    }
    let flight!: Promise<void>
    flight = (async () => {
      try {
        const result = await remote.list()
        if (seq !== loadSeq || startedResetSeq !== resetSeq || activeMutations > 0 || mutationCount !== startedMutationCount) return
        emit(makeState('ready', result.favorites, result.durable, ''))
      } catch (error) {
        if (seq !== loadSeq || startedResetSeq !== resetSeq || activeMutations > 0 || mutationCount !== startedMutationCount) return
        const message = error instanceof Error ? error.message : String(error)
        emit(makeState('error', state.favorites, state.durable, message))
      } finally {
        if (inFlightLoad === flight) inFlightLoad = null
      }
    })()
    inFlightLoad = flight
    await flight
  }

  const reset = (): void => {
    resetSeq += 1
    loadSeq += 1
    inFlightLoad = null
    activeMutations = 0
    mutationCount += 1
    emit(makeState('idle', [], true, ''))
  }

  const add = async (items: readonly MarketFavoritePlugin[]): Promise<{ readonly ok: boolean; readonly error?: string }> => {
    if (items.length === 0) return { ok: true }
    return await enqueueMutation(() => runAdd(items))
  }

  const remove = async (id: string): Promise<{ readonly ok: boolean; readonly removed?: MarketFavoritePlugin; readonly error?: string }> => {
    return await enqueueMutation(() => runRemove(id))
  }

  const toggle = async (
    candidate: MarketFavoritePlugin,
    resolveExisting?: FavoriteExistingResolver,
  ): Promise<ToggleFavoriteResult> => {
    return await enqueueMutation(async () => {
      const target = resolveExisting !== undefined
        ? resolveExisting(state.index)
        : state.index.byId.get(candidate.id.toLowerCase())
      if (target !== undefined) {
        const outcome = await runRemove(target.id)
        return {
          ok: outcome.ok,
          starred: !outcome.ok,
          ...(outcome.removed !== undefined ? { removed: outcome.removed } : {}),
          ...(outcome.error !== undefined ? { error: outcome.error } : {}),
        }
      }
      const outcome = await runAdd([candidate])
      return {
        ok: outcome.ok,
        starred: outcome.ok,
        ...(outcome.error !== undefined ? { error: outcome.error } : {}),
      }
    })
  }

  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    load,
    reset,
    add,
    remove,
    toggle,
  }
}
