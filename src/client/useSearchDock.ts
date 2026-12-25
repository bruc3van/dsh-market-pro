import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * The docked search box's height; styles.ts sets the same value on the docked
 * input. Shorter than the 40px resting box so it sits inside the tab row
 * instead of running over the row's bottom rule.
 */
const DOCKED_HEIGHT = 30
const MIN_DOCK_WIDTH = 440
export const NARROW_SCROLL_MAX_WIDTH = 560
const TOP_REST_PX = 4
const COMPACT_THRESHOLD_PX = 40
const EXPAND_THRESHOLD_PX = -16

/** Inputs for determining mobile unified scroll and sticky-collapse state. */
export interface NarrowScrollMeasurement {
  readonly rootWidth: number
  readonly inPluginTab: boolean
  readonly scrollTop: number
  readonly tabStripTop: number
  readonly rootTop: number
  readonly controlsBottom: number | null
  readonly tabStripBottom: number
}

/** Narrow-container unified scroll and sticky-tab-strip flags. */
export interface NarrowScrollState {
  readonly unifiedScroll: boolean
  readonly tabsStuck: boolean
  readonly controlsHidden: boolean
}

const INITIAL_NARROW_SCROLL_STATE: NarrowScrollState = {
  unifiedScroll: false,
  tabsStuck: false,
  controlsHidden: false,
}

/** Pure classification of narrow unified scroll, sticky tab strip, and scrolled-past controls. */
export function resolveNarrowScrollState(input: NarrowScrollMeasurement): NarrowScrollState {
  const unifiedScroll = !input.inPluginTab && input.rootWidth > 0 && input.rootWidth <= NARROW_SCROLL_MAX_WIDTH
  if (!unifiedScroll) return INITIAL_NARROW_SCROLL_STATE
  const tabsStuck = input.scrollTop > TOP_REST_PX && input.tabStripTop <= input.rootTop + 1
  const controlsHidden = input.scrollTop > TOP_REST_PX
    && input.controlsBottom !== null
    && input.controlsBottom <= input.tabStripBottom + 4
  return { unifiedScroll, tabsStuck, controlsHidden }
}

/** Explicit hysteresis state for the docking search bar. */
export type SearchDockMode = 'expanded' | 'compact'

export interface SearchDockState {
  readonly mode: SearchDockMode
  readonly previousTop: number
  readonly viewportHeight: number
  readonly scrollDelta: number
}

export type SearchDockEvent =
  | { readonly type: 'reset' }
  | { readonly type: 'resize'; readonly rootWidth: number; readonly focusInside: boolean }
  | {
    readonly type: 'scroll'
    readonly scrollTop: number
    readonly clientHeight: number
    readonly rootWidth: number
    readonly focusInside: boolean
  }

export const INITIAL_SEARCH_DOCK_STATE: SearchDockState = {
  mode: 'expanded',
  previousTop: 0,
  viewportHeight: 0,
  scrollDelta: 0,
}

/** Pure hysteresis transition for docking/undocking the search bar without DOM coupling. */
export function stepSearchDock(state: SearchDockState, event: SearchDockEvent): SearchDockState {
  if (event.type === 'reset') return INITIAL_SEARCH_DOCK_STATE
  if (event.type === 'resize') {
    if (event.rootWidth < MIN_DOCK_WIDTH && !event.focusInside && state.mode !== 'expanded') {
      return { ...state, mode: 'expanded', scrollDelta: 0 }
    }
    return state
  }
  const delta = event.scrollTop - state.previousTop
  // Ignore scroll shifts caused by a container resize rather than user scroll.
  if (state.viewportHeight > 0 && state.viewportHeight !== event.clientHeight) {
    return { ...state, previousTop: event.scrollTop, viewportHeight: event.clientHeight }
  }
  if (event.scrollTop <= TOP_REST_PX) {
    return {
      mode: event.focusInside ? state.mode : 'expanded',
      previousTop: event.scrollTop,
      viewportHeight: event.clientHeight,
      scrollDelta: 0,
    }
  }
  const baseDistance = Math.sign(delta) !== Math.sign(state.scrollDelta) ? 0 : state.scrollDelta
  const scrollDelta = baseDistance + delta
  if (scrollDelta > COMPACT_THRESHOLD_PX && event.rootWidth >= MIN_DOCK_WIDTH) {
    return {
      mode: event.focusInside ? state.mode : 'compact',
      previousTop: event.scrollTop,
      viewportHeight: event.clientHeight,
      scrollDelta: 0,
    }
  }
  if (scrollDelta < EXPAND_THRESHOLD_PX) {
    return {
      mode: event.focusInside ? state.mode : 'expanded',
      previousTop: event.scrollTop,
      viewportHeight: event.clientHeight,
      scrollDelta: 0,
    }
  }
  return {
    mode: state.mode,
    previousTop: event.scrollTop,
    viewportHeight: event.clientHeight,
    scrollDelta,
  }
}

/** Move the existing search controls, retaining their value and keyboard focus. */
export function useSearchDock(page: string) {
  const root = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)
  const [narrowState, setNarrowState] = useState<NarrowScrollState>(INITIAL_NARROW_SCROLL_STATE)
  const before = useRef<DOMRect | null>(null)
  const bar = () => root.current?.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden]) .dsh_market_dockable')
  useEffect(() => {
    setCompact(false)
    const element = root.current
    if (!element) return
    let dockState: SearchDockState = INITIAL_SEARCH_DOCK_STATE
    let cachedBar: HTMLElement | null = null
    const resolveBar = () => {
      if (cachedBar !== null && cachedBar.isConnected) return cachedBar
      cachedBar = bar() ?? null
      return cachedBar
    }
    const place = () => {
      const control = resolveBar()
      const tab = element.querySelector<HTMLElement>('.dsh_market_tabs [role="tab"]')
      if (!control || !tab) return
      const tabRect = tab.getBoundingClientRect()
      const labelCentre = tabRect.top - element.getBoundingClientRect().top + tabRect.height / 2
      control.style.top = `${Math.round(labelCentre - DOCKED_HEIGHT / 2)}px`
    }
    const dispatch = (event: SearchDockEvent) => {
      const next = stepSearchDock(dockState, event)
      const modeChanged = next.mode !== dockState.mode
      dockState = next
      if (!modeChanged) return
      before.current = resolveBar()?.getBoundingClientRect() ?? null
      if (next.mode === 'compact') place()
      setCompact(next.mode === 'compact')
    }
    const geometry = () => {
      cachedBar = null
      const control = resolveBar()
      if (control !== null && dockState.mode === 'compact') place()
      dispatch({
        type: 'resize',
        rootWidth: element.clientWidth,
        focusInside: Boolean(control?.contains(document.activeElement)),
      })
    }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(geometry) : null
    observer?.observe(element)
    const tabs = element.querySelector('.dsh_market_tabs')
    if (tabs) observer?.observe(tabs)
    geometry()
    let pendingList: HTMLElement | null = null
    let scrollRaf: number | null = null
    const flushScroll = () => {
      scrollRaf = null
      const list = pendingList
      pendingList = null
      if (!list) return
      const control = resolveBar()
      if (!control) return
      dispatch({
        type: 'scroll',
        scrollTop: list.scrollTop,
        clientHeight: list.clientHeight,
        rootWidth: element.clientWidth,
        focusInside: Boolean(control.contains(document.activeElement)),
      })
    }
    const scroll = (event: Event) => {
      const list = event.target
      if (!(list instanceof HTMLElement) || !list.matches('.dsh_market_results')) return
      if (!resolveBar()) return
      pendingList = list
      if (scrollRaf !== null) return
      if (typeof requestAnimationFrame === 'function') {
        scrollRaf = requestAnimationFrame(flushScroll)
      } else {
        flushScroll()
      }
    }
    element.addEventListener('scroll', scroll, { capture: true, passive: true })
    return () => {
      if (scrollRaf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(scrollRaf)
      observer?.disconnect()
      element.removeEventListener('scroll', scroll, { capture: true })
    }
  }, [page])
  useLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const inPluginTab = element.closest('.dsh_market_pluginTab') !== null
    if (!inPluginTab && element.clientWidth > 0 && element.clientWidth <= NARROW_SCROLL_MAX_WIDTH && element.scrollTop > 0) {
      element.scrollTo?.({ top: 0, behavior: 'instant' })
    }
    let observedTabStrip: HTMLElement | null = null
    let observedControls: HTMLElement | null = null
    let observer: ResizeObserver | null = null
    let narrowRaf: number | null = null
    const refreshNodes = () => {
      const tabStrip = element.querySelector<HTMLElement>('.dsh_market_tabStrip')
      const controls = element.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden]) .dsh_market_controls')
      if (observer) {
        if (tabStrip !== observedTabStrip) {
          if (observedTabStrip) observer.unobserve(observedTabStrip)
          if (tabStrip) observer.observe(tabStrip)
          observedTabStrip = tabStrip
        }
        if (controls !== observedControls) {
          if (observedControls) observer.unobserve(observedControls)
          if (controls) observer.observe(controls)
          observedControls = controls
        }
      } else {
        observedTabStrip = tabStrip
        observedControls = controls
      }
    }
    const measureNarrow = () => {
      const rootWidth = element.clientWidth
      if (inPluginTab || rootWidth <= 0 || rootWidth > NARROW_SCROLL_MAX_WIDTH) {
        setNarrowState(previous => (
          previous.unifiedScroll === INITIAL_NARROW_SCROLL_STATE.unifiedScroll
          && previous.tabsStuck === INITIAL_NARROW_SCROLL_STATE.tabsStuck
          && previous.controlsHidden === INITIAL_NARROW_SCROLL_STATE.controlsHidden
            ? previous
            : INITIAL_NARROW_SCROLL_STATE
        ))
        return
      }
      if (!observedTabStrip?.isConnected || !observedControls?.isConnected) {
        refreshNodes()
      }
      const rootRect = element.getBoundingClientRect()
      const tabStripRect = observedTabStrip?.getBoundingClientRect()
      const controlsRect = observedControls?.getBoundingClientRect()
      const next = resolveNarrowScrollState({
        rootWidth,
        inPluginTab,
        scrollTop: element.scrollTop,
        rootTop: rootRect.top,
        tabStripTop: tabStripRect?.top ?? rootRect.top,
        tabStripBottom: tabStripRect?.bottom ?? rootRect.top,
        controlsBottom: controlsRect ? controlsRect.bottom : null,
      })
      setNarrowState(previous => (
        previous.unifiedScroll === next.unifiedScroll
        && previous.tabsStuck === next.tabsStuck
        && previous.controlsHidden === next.controlsHidden
          ? previous
          : next
      ))
    }
    const scheduleMeasure = () => {
      if (narrowRaf !== null) return
      if (typeof requestAnimationFrame === 'function') {
        narrowRaf = requestAnimationFrame(() => {
          narrowRaf = null
          measureNarrow()
        })
      } else {
        measureNarrow()
      }
    }
    const onResize = () => {
      refreshNodes()
      scheduleMeasure()
    }
    observer = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null
    observer?.observe(element)
    refreshNodes()
    measureNarrow()
    element.addEventListener('scroll', scheduleMeasure, { passive: true })
    return () => {
      if (narrowRaf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(narrowRaf)
      observer?.disconnect()
      element.removeEventListener('scroll', scheduleMeasure)
    }
  }, [page])
  useLayoutEffect(() => {
    const control = bar()
    const old = before.current
    before.current = null
    const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!control || !old || reducedMotion || typeof control.animate !== 'function') return
    const next = control.getBoundingClientRect()
    const dx = old.left - next.left
    const dy = old.top - next.top
    const keyframes: Keyframe[] = old.width < next.width
      ? [
          { transform: `translate3d(${dx}px, ${dy}px, 0)`, clipPath: `inset(0 ${Math.round(next.width - old.width)}px 0 0 round 10px)` },
          { transform: 'translate3d(0, 0, 0)', clipPath: 'inset(0 0 0 0 round 10px)' },
        ]
      : [
          { transform: `translate3d(${dx}px, ${dy}px, 0)`, opacity: 0.85 },
          { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        ]
    const animation = control.animate(keyframes, { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
    return () => animation.cancel()
  }, [compact])
  return { root, compact, ...narrowState }
}
