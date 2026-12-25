/**
 * Global macOS-style top-right notification banner store and pure-DOM overlay.
 *
 * Mounted at `document.body` outside the plugin's React roots so completion
 * and failure alerts stay visible after switching tabs, closing modals, or
 * leaving the marketplace view while a background task finishes.
 * Uses pure DOM nodes (no `react-dom` import) to keep client bundle imports
 * restricted to the Host's shared module seeds.
 * @module dsh-market-pro/client/notifications
 */
import { isWindowsDesktopHost } from './hostPlatform.ts'

export type NotificationTone = 'success' | 'info' | 'warning' | 'error'

export interface NotificationAction {
  readonly label: string
  readonly onClick: () => void
}

export interface NotificationInput {
  readonly tone: NotificationTone
  readonly title: string
  readonly detail?: string
  readonly action?: NotificationAction
  readonly durationMs?: number
  readonly dedupeKey?: string
}

export interface NotificationItem extends NotificationInput {
  readonly id: string
  readonly createdAt: number
  readonly durationMs: number
}

const DEFAULT_DURATION_MS: Record<NotificationTone, number> = {
  success: 4500,
  info: 4500,
  warning: 6500,
  error: 8000,
}

const MAX_NOTIFICATIONS = 4
const TOAST_STACK_ID = 'dsh-market-pro-toast-stack'
const SVG_NS = 'http://www.w3.org/2000/svg'

interface TimerEntry {
  timer: ReturnType<typeof setTimeout> | null
  remainingMs: number
  startedAt: number | null
  paused: boolean
}

function createToneIcon(tone: NotificationTone): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('width', '15')
  svg.setAttribute('height', '15')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')

  const addPath = (d: string) => {
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', d)
    svg.appendChild(path)
  }

  if (tone === 'success') {
    addPath('M20 6 9 17l-5-5')
  } else if (tone === 'warning') {
    addPath('M12 9v4')
    addPath('M12 17h.01')
    addPath('M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z')
  } else if (tone === 'error') {
    const circle = document.createElementNS(SVG_NS, 'circle')
    circle.setAttribute('cx', '12')
    circle.setAttribute('cy', '12')
    circle.setAttribute('r', '9')
    svg.appendChild(circle)
    addPath('m15 9-6 6')
    addPath('m9 9 6 6')
  } else {
    const circle = document.createElementNS(SVG_NS, 'circle')
    circle.setAttribute('cx', '12')
    circle.setAttribute('cy', '12')
    circle.setAttribute('r', '9')
    svg.appendChild(circle)
    addPath('M12 16v-4')
    addPath('M12 8h.01')
  }
  return svg
}

function createCloseIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('width', '13')
  svg.setAttribute('height', '13')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', 'M18 6 6 18M6 6l12 12')
  svg.appendChild(path)
  return svg
}

export interface NotificationCenterOptions {
  readonly maxItems?: number
  readonly now?: () => number
}

export interface NotificationCenter {
  getSnapshot(): readonly NotificationItem[]
  subscribe(listener: () => void): () => void
  push(input: NotificationInput): string
  dismiss(id: string): void
  clear(): void
  pause(id: string): void
  resume(id: string): void
  mountDom(options?: { readonly ariaLabel?: string; readonly closeLabel?: string; readonly desktop?: boolean }): () => void
}

/** Create a macOS-style notification center with deduplication, stack limit, and hover/focus timer pause. */
export function createNotificationCenter(options: NotificationCenterOptions = {}): NotificationCenter {
  const maxItems = Math.max(1, options.maxItems ?? MAX_NOTIFICATIONS)
  const now = options.now ?? (() => Date.now())
  let items: NotificationItem[] = []
  let seq = 0
  const timers = new Map<string, TimerEntry>()
  const listeners = new Set<() => void>()

  const emit = () => {
    for (const listener of [...listeners]) listener()
  }

  const clearTimer = (id: string) => {
    const entry = timers.get(id)
    if (entry?.timer !== null && entry?.timer !== undefined) {
      clearTimeout(entry.timer)
    }
    timers.delete(id)
  }

  const dismiss = (id: string) => {
    clearTimer(id)
    const next = items.filter(item => item.id !== id)
    if (next.length === items.length) return
    items = next
    emit()
  }

  const scheduleTimer = (id: string, durationMs: number) => {
    clearTimer(id)
    if (!Number.isFinite(durationMs) || durationMs <= 0) return
    const startedAt = now()
    const timer = setTimeout(() => { dismiss(id) }, durationMs)
    timers.set(id, { timer, remainingMs: durationMs, startedAt, paused: false })
  }

  const pause = (id: string) => {
    const entry = timers.get(id)
    if (!entry || entry.paused) return
    if (entry.timer !== null) clearTimeout(entry.timer)
    const elapsed = entry.startedAt !== null ? Math.max(0, now() - entry.startedAt) : 0
    entry.timer = null
    entry.remainingMs = Math.max(0, entry.remainingMs - elapsed)
    entry.startedAt = null
    entry.paused = true
  }

  const resume = (id: string) => {
    const entry = timers.get(id)
    if (!entry || !entry.paused) return
    if (entry.remainingMs <= 0) {
      dismiss(id)
      return
    }
    entry.paused = false
    entry.startedAt = now()
    entry.timer = setTimeout(() => { dismiss(id) }, entry.remainingMs)
  }

  const push = (input: NotificationInput): string => {
    const id = `dsh-toast-${String(++seq)}`
    const durationMs = input.durationMs ?? DEFAULT_DURATION_MS[input.tone]
    const item: NotificationItem = {
      ...input,
      id,
      createdAt: now(),
      durationMs,
    }
    let next = items
    if (input.dedupeKey !== undefined && input.dedupeKey !== '') {
      const removed = next.filter(existing => existing.dedupeKey === input.dedupeKey)
      for (const old of removed) clearTimer(old.id)
      next = next.filter(existing => existing.dedupeKey !== input.dedupeKey)
    }
    next = [item, ...next]
    if (next.length > maxItems) {
      const evicted = next.slice(maxItems)
      for (const old of evicted) clearTimer(old.id)
      next = next.slice(0, maxItems)
    }
    items = next
    scheduleTimer(id, durationMs)
    emit()
    return id
  }

  const clear = () => {
    for (const id of [...timers.keys()]) clearTimer(id)
    if (items.length === 0) return
    items = []
    emit()
  }

  const mountDom = (mountOptions?: {
    readonly ariaLabel?: string
    readonly closeLabel?: string
    readonly desktop?: boolean
  }): (() => void) => {
    if (typeof document === 'undefined' || !document.body) {
      return () => { clear() }
    }
    document.getElementById(TOAST_STACK_ID)?.remove()
    const stack = document.createElement('div')
    stack.id = TOAST_STACK_ID
    stack.className = 'dsh_market_toastStack'
    if (isWindowsDesktopHost(mountOptions?.desktop)) stack.setAttribute('data-platform', 'windows')
    stack.setAttribute('role', 'region')
    stack.setAttribute('aria-live', 'polite')
    stack.setAttribute('aria-label', mountOptions?.ariaLabel ?? 'Notifications')
    document.body.appendChild(stack)

    const closeLabel = mountOptions?.closeLabel ?? 'Close'
    const renderedById = new Map<string, HTMLElement>()
    const hoverReleasers = new Map<string, () => void>()

    const buildCard = (item: NotificationItem): HTMLElement => {
      const card = document.createElement('div')
      card.className = 'dsh_market_toast'
      card.setAttribute('data-tone', item.tone)
      card.setAttribute('data-toast-id', item.id)
      card.setAttribute('role', item.tone === 'error' ? 'alert' : 'status')

      let hovered = false
      let focused = false
      const releaseHover = () => {
        if (!hovered) return
        hovered = false
        if (!focused) resume(item.id)
      }
      hoverReleasers.set(item.id, releaseHover)
      card.addEventListener('pointerenter', () => {
        hovered = true
        pause(item.id)
      })
      card.addEventListener('pointerleave', releaseHover)
      card.addEventListener('pointercancel', releaseHover)
      card.addEventListener('focusin', () => {
        focused = true
        pause(item.id)
      })
      card.addEventListener('focusout', (event) => {
        const nextFocus = (event as FocusEvent).relatedTarget as Node | null
        if (nextFocus && card.contains(nextFocus)) return
        focused = false
        if (!hovered) resume(item.id)
      })

      const iconWrap = document.createElement('span')
      iconWrap.className = 'dsh_market_toastIcon'
      iconWrap.setAttribute('data-tone', item.tone)
      iconWrap.setAttribute('aria-hidden', 'true')
      iconWrap.appendChild(createToneIcon(item.tone))
      card.appendChild(iconWrap)

      const body = document.createElement('div')
      body.className = 'dsh_market_toastBody'

      const title = document.createElement('p')
      title.className = 'dsh_market_toastTitle'
      title.textContent = item.title
      body.appendChild(title)

      if (item.detail !== undefined && item.detail.trim() !== '') {
        const detail = document.createElement('p')
        detail.className = 'dsh_market_toastDetail'
        detail.textContent = item.detail
        body.appendChild(detail)
      }

      if (item.action !== undefined) {
        const actions = document.createElement('div')
        actions.className = 'dsh_market_toastActions'
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'dsh_market_toastActionBtn'
        btn.textContent = item.action.label
        btn.addEventListener('click', () => {
          const handler = item.action?.onClick
          dismiss(item.id)
          handler?.()
        })
        actions.appendChild(btn)
        body.appendChild(actions)
      }

      card.appendChild(body)

      const closeBtn = document.createElement('button')
      closeBtn.type = 'button'
      closeBtn.className = 'dsh_market_toastClose'
      closeBtn.setAttribute('aria-label', closeLabel)
      closeBtn.appendChild(createCloseIcon())
      closeBtn.addEventListener('click', () => dismiss(item.id))
      card.appendChild(closeBtn)

      return card
    }

    const leavingTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>()
    const shouldAnimateExit = () =>
      typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const removeToastNode = (node: HTMLElement) => {
      if (!shouldAnimateExit()) {
        node.remove()
        return
      }
      if (node.getAttribute('data-leaving') === 'true') return
      node.setAttribute('data-leaving', 'true')
      let finished = false
      const onAnimationEnd = (event: Event) => {
        if (event.target !== node) return
        const name = (event as AnimationEvent).animationName
        if (name && name !== 'dsh_market_toastOut') return
        finalize()
      }
      const finalize = () => {
        if (finished) return
        finished = true
        node.removeEventListener('animationend', onAnimationEnd)
        const timer = leavingTimers.get(node)
        if (timer !== undefined) {
          clearTimeout(timer)
          leavingTimers.delete(node)
        }
        node.remove()
      }
      node.addEventListener('animationend', onAnimationEnd)
      const fallback = setTimeout(finalize, 200)
      leavingTimers.set(node, fallback)
    }

    const reconcile = () => {
      const liveIds = new Set(items.map(item => item.id))
      for (const [id, node] of [...renderedById.entries()]) {
        if (!liveIds.has(id)) {
          renderedById.delete(id)
          hoverReleasers.delete(id)
          removeToastNode(node)
        }
      }
      const activeChildren = Array.from(stack.children).filter(
        child => child.getAttribute('data-leaving') !== 'true',
      )
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]!
        let node = renderedById.get(item.id)
        if (!node) {
          node = buildCard(item)
          renderedById.set(item.id, node)
        }
        const currentAt = activeChildren[i] ?? null
        if (currentAt !== node) {
          stack.insertBefore(node, currentAt)
          const existingIdx = activeChildren.indexOf(node)
          if (existingIdx >= 0) activeChildren.splice(existingIdx, 1)
          activeChildren.splice(i, 0, node)
        }
      }
    }

    const onWindowBlur = () => {
      for (const release of [...hoverReleasers.values()]) release()
    }
    const listenWindowBlur = typeof window !== 'undefined' && typeof window.addEventListener === 'function'
    if (listenWindowBlur) {
      window.addEventListener('blur', onWindowBlur)
    }

    reconcile()
    const unsubscribe = subscribe(reconcile)

    return () => {
      unsubscribe()
      if (listenWindowBlur && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('blur', onWindowBlur)
      }
      for (const timer of leavingTimers.values()) clearTimeout(timer)
      leavingTimers.clear()
      hoverReleasers.clear()
      clear()
      renderedById.clear()
      stack.remove()
    }
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }

  return {
    getSnapshot: () => items,
    subscribe,
    push,
    dismiss,
    clear,
    pause,
    resume,
    mountDom,
  }
}
