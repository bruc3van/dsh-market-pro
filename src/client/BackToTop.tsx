import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect, useState, type RefObject } from 'react'

/** Minimal DOM surface used to resolve and reset the active scroll container. */
export interface ScrollHost {
  scrollTop: number
  clientHeight?: number
  scrollTo: (options?: ScrollToOptions) => void
  closest: (selector: string) => ScrollHost | null
  querySelector?: (selector: string) => ScrollHost | null
}

/**
 * Resolve the active scroll container for `BackToTop`.
 *
 * Inside `.dsh_market_pluginTab`, the plugin hands vertical scrolling to the
 * host's `[data-plugin-body]`; standalone surfaces keep scrolling inside the
 * active panel's `.dsh_market_results`.
 */
export function resolveBackToTopScroller<T extends ScrollHost>(root: T | null): T | null {
  if (!root || root.closest('[hidden]') !== null) return null
  if (root.closest('.dsh_market_pluginTab') !== null) {
    const hostBody = root.closest('[data-plugin-body]') as T | null
    if (hostBody) return hostBody
  }
  if (root.closest('[data-unified-scroll="true"]') !== null) return root
  return (root.querySelector?.('[role="tabpanel"]:not([hidden]) .dsh_market_results') as T | null) ?? null
}

/**
 * Reset a results list to the top, falling back to `[data-plugin-body]` only
 * when the list is visible inside `.dsh_market_pluginTab`.
 */
export function scrollResultsContainerToTop(list: ScrollHost | null, behavior?: ScrollBehavior): void {
  if (!list) return
  if (list.scrollTop > 0) {
    list.scrollTo({ top: 0, behavior })
    return
  }
  if (list.closest('[hidden]') !== null) return
  const unifiedRoot = list.closest('[data-unified-scroll="true"]')
  if (unifiedRoot && unifiedRoot.scrollTop > 0) {
    unifiedRoot.scrollTo({ top: 0, behavior })
    return
  }
  if (list.closest('.dsh_market_pluginTab') === null) return
  const hostBody = list.closest('[data-plugin-body]')
  if (hostBody && hostBody.scrollTop > 0) hostBody.scrollTo({ top: 0, behavior })
}

/** Return the active list to its start without scrolling the surrounding app. */
export function BackToTop({ root, page, label, unifiedScroll = false }: {
  root: RefObject<HTMLDivElement | null>
  page: string
  label: string
  unifiedScroll?: boolean
}) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const element = root.current
    if (!element) return
    const hostBody = element.closest('.dsh_market_pluginTab') !== null
      ? element.closest<HTMLElement>('[data-plugin-body]')
      : null
    let observedScroller: HTMLElement | null = null
    let rafId: number | null = null
    let resize: ResizeObserver | null = null
    const syncObservedScroller = (next: HTMLElement | null) => {
      if (next === observedScroller) return
      if (resize !== null) {
        if (observedScroller !== null && observedScroller !== element) {
          resize.unobserve(observedScroller)
        }
        if (next !== null && next !== element) {
          resize.observe(next)
        }
      }
      observedScroller = next
    }
    const update = () => {
      if (element.closest('[hidden]') !== null) {
        setVisible(false)
        return
      }
      const scroller = resolveBackToTopScroller(element)
      syncObservedScroller(scroller)
      setVisible(Boolean(scroller && scroller.scrollTop > Math.max(240, scroller.clientHeight * .5)))
    }
    const scheduleUpdate = () => {
      if (rafId !== null) return
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(() => {
          rafId = null
          update()
        })
      } else {
        update()
      }
    }
    const onResize = () => {
      scheduleUpdate()
    }
    resize = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null
    resize?.observe(element)
    update()
    const scrollTarget: HTMLElement = hostBody ?? element
    const capture = hostBody === null
    scrollTarget.addEventListener('scroll', scheduleUpdate, { capture, passive: true })
    return () => {
      if (rafId !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId)
      scrollTarget.removeEventListener('scroll', scheduleUpdate, { capture })
      resize?.disconnect()
    }
  }, [root, page, unifiedScroll])
  return <Tooltip label={label} side="top" portal disabled={!visible}><button
    type="button"
    className="dsh_market_backToTop"
    data-visible={visible ? 'true' : 'false'}
    aria-label={label}
    aria-hidden={!visible || undefined}
    tabIndex={visible ? 0 : -1}
    onClick={() => {
      if (!visible) return
      const element = root.current
      const scroller = resolveBackToTopScroller(element)
      if (!element || !scroller) return
      element.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true })
      const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
      scroller.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
    }}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h14M12 20V8M6 14l6-6 6 6" />
    </svg>
  </button></Tooltip>
}
