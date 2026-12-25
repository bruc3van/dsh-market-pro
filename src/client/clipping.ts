/** Minimal measurement surface of a clipped text element. */
export interface ClippingMeasurement {
  readonly scrollHeight: number
  readonly clientHeight: number
  readonly scrollWidth: number
  readonly clientWidth: number
}

/**
 * Whether the element's content overflows its box in either direction, with a
 * 1px tolerance absorbing sub-pixel rounding of line-clamped text.
 */
export function isElementClipped(el: ClippingMeasurement): boolean {
  return el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1
}

const elementListeners = new Map<HTMLElement, () => void>()
let sharedObserver: ResizeObserver | null = null
let sharedObserverCtor: typeof ResizeObserver | null = null

function ensureSharedObserver(): ResizeObserver | null {
  if (typeof ResizeObserver === 'undefined') return null
  if (sharedObserver !== null && sharedObserverCtor === ResizeObserver) return sharedObserver
  sharedObserver?.disconnect()
  elementListeners.clear()
  sharedObserverCtor = ResizeObserver
  sharedObserver = new ResizeObserver((entries) => {
    if (Array.isArray(entries) && entries.length > 0) {
      for (const entry of entries) {
        elementListeners.get(entry.target as HTMLElement)?.()
      }
      return
    }
    // Support test doubles that invoke the observer callback without entries.
    for (const fn of elementListeners.values()) fn()
  })
  return sharedObserver
}

/**
 * Measure clipping now and keep it current: re-measure on resize via a shared
 * singleton ResizeObserver, and once more when late-loading fonts settle.
 * The returned stop function unobserves the target and disconnects the shared
 * observer once no targets remain.
 */
export function watchElementClipping(el: HTMLElement, onClipping: (clipped: boolean) => void): () => void {
  let cancelled = false
  const measure = () => {
    if (!cancelled) onClipping(isElementClipped(el))
  }
  measure()
  if (typeof document !== 'undefined' && document.fonts?.status === 'loading') {
    void document.fonts.ready.then(measure)
  }
  const observer = ensureSharedObserver()
  elementListeners.set(el, measure)
  observer?.observe(el)
  return () => {
    cancelled = true
    if (elementListeners.get(el) === measure) {
      elementListeners.delete(el)
      if (observer && typeof observer.unobserve === 'function') {
        observer.unobserve(el)
      }
    }
    if (elementListeners.size === 0 && sharedObserver !== null) {
      sharedObserver.disconnect()
      sharedObserver = null
      sharedObserverCtor = null
    }
  }
}
