import type { MarketSkillsResult } from '../contract.ts'

/** Stable session identity and readiness, backed by the session list store. */
export interface SkillsSessionSource {
  getSnapshot(): string
  subscribe(listener: () => void): () => void
}

/** Refresh on session changes and abort/discard superseded requests. */
export function watchSkills(source: SkillsSessionSource, read: (signal?: AbortSignal) => Promise<MarketSkillsResult>, observer: {
  loading(): void
  result(value: MarketSkillsResult): void
  error(error: unknown): void
}): () => void {
  let generation = 0
  let previous: string | undefined
  let activeController: AbortController | null = null
  const refresh = (): void => {
    const current = source.getSnapshot()
    if (current === previous) return
    previous = current
    activeController?.abort()
    const controller = new AbortController()
    activeController = controller
    const request = ++generation
    observer.loading()
    void Promise.resolve().then(() => read(controller.signal)).then(value => {
      if (generation === request && !controller.signal.aborted) observer.result(value)
    }, error => {
      if (generation === request && !controller.signal.aborted) observer.error(error)
    })
  }
  const unsubscribe = source.subscribe(refresh)
  refresh()
  return () => {
    generation += 1
    activeController?.abort()
    activeController = null
    unsubscribe()
  }
}
