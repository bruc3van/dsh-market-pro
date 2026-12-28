import {
  cloneElement,
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactElement,
} from 'react'
import type { MarketInstalledPackage, PluginReleaseNotesReader, PluginReleaseNotesResult } from '../contract.ts'
import {
  extractReleaseNotes,
  extractReleaseNotesPreview,
  tokenizeInline,
  type ExtractedReleaseNotes,
  type ReleaseNoteSection,
  type ReleaseNotesLocale,
} from '../releaseNotesFormat.ts'
import { isSafeGitHubReleaseUrl, isSafeVersion } from '../shapes.ts'
import type { MarketLocale } from './copy.ts'

const OPEN_DELAY_MS = 320
const CLOSE_GRACE_MS = 160
const POPOVER_LEAVE_MS = 120
const POPOVER_MARGIN = 12
const POPOVER_GAP = 8

type NotesState = PluginReleaseNotesResult | { readonly status: 'idle' | 'loading' | 'error' }

let dismissActivePopover: (() => void) | null = null

export function pluginReleaseNotesKey(plugin: MarketInstalledPackage, version: string): string {
  return JSON.stringify([plugin.packageName, plugin.repository, plugin.repositoryDirectory ?? '', version])
}

function formatVersionBadge(version: string): string {
  const trimmed = version.trim()
  if (trimmed === '') return ''
  return /^v(?=\d)/i.test(trimmed) ? trimmed : `v${trimmed}`
}

function usePluginReleaseNotes(plugin: MarketInstalledPackage, version: string, read: PluginReleaseNotesReader) {
  const [notes, setNotes] = useState<NotesState>({ status: 'idle' })
  const notesRef = useRef<NotesState>(notes)
  notesRef.current = notes
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  const load = async () => {
    if (request.current !== null) return
    const current = notesRef.current
    const canRetry = current.status === 'rate-limited' && Date.now() >= current.retryAt
    if (current.status !== 'idle' && current.status !== 'error' && !canRetry) return
    const controller = new AbortController()
    request.current = controller
    setNotes({ status: 'loading' })
    try {
      const result = await read({ packageName: plugin.packageName, version }, controller.signal)
      if (!controller.signal.aborted) setNotes(result)
    } catch {
      if (!controller.signal.aborted) setNotes({ status: 'error' })
    } finally {
      if (request.current === controller) request.current = null
    }
  }

  const cancel = () => {
    if (request.current === null) return
    request.current.abort()
    request.current = null
    setNotes({ status: 'idle' })
  }

  return { notes, load, cancel }
}

function renderInlineReact(text: string) {
  const tokens = tokenizeInline(text)
  return tokens.map((token, idx) => {
    if (token.kind === 'strong') return <strong key={idx}>{token.text}</strong>
    if (token.kind === 'code') {
      const code = <code className="dsh_market_notesInlineCode">{token.text}</code>
      return token.strong ? <strong key={idx}>{code}</strong> : <Fragment key={idx}>{code}</Fragment>
    }
    return <Fragment key={idx}>{token.text}</Fragment>
  })
}

function ReleaseNotesSections({ doc }: { doc: ExtractedReleaseNotes }) {
  return (
    <div className="dsh_market_notesDoc">
      {doc.sections.map((section, sectionIdx) => (
        <section key={sectionIdx} className="dsh_market_notesSection">
          {section.heading !== '' && (
            <h4 className="dsh_market_notesHeading">{renderInlineReact(section.heading)}</h4>
          )}
          {section.blocks.map((block, blockIdx) => {
            if (block.kind === 'list') {
              return (
                <ul key={blockIdx} className="dsh_market_notesList">
                  {block.items.map((item, itemIdx) => (
                    <li key={itemIdx}>
                      <span>{renderInlineReact(item.text)}</span>
                      {item.children.length > 0 && (
                        <ul className="dsh_market_notesSubList">
                          {item.children.map((child, childIdx) => (
                            <li key={childIdx}>{renderInlineReact(child)}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )
            }
            if (block.kind === 'quote') {
              return <blockquote key={blockIdx} className="dsh_market_notesQuote">{renderInlineReact(block.text)}</blockquote>
            }
            if (block.kind === 'code') {
              return <pre key={blockIdx} className="dsh_market_notesCodeBlock">{block.text}</pre>
            }
            return <p key={blockIdx} className="dsh_market_notesPara">{renderInlineReact(block.text)}</p>
          })}
        </section>
      ))}
    </div>
  )
}

export function PluginReleaseNotes({ plugin, version, read, t }: {
  plugin: MarketInstalledPackage
  version: string
  read: PluginReleaseNotesReader
  t: MarketLocale
}) {
  const { notes, load, cancel } = usePluginReleaseNotes(plugin, version, read)
  const locale: ReleaseNotesLocale = t('lang') === 'en' ? 'en' : 'zh'
  const extracted = useMemo(
    () => (notes.status === 'ready'
      ? extractReleaseNotes(notes.text, { locale, packageName: plugin.packageName, version })
      : null),
    [locale, notes, plugin.packageName, version],
  )
  if (plugin.error !== '' || !isSafeVersion(version)) return null

  return (
    <details className="dsh_market_installDiagnostic" onToggle={event => {
      if (event.currentTarget.open) void load()
      else cancel()
    }}>
      <summary>{t('batchUpdate.notes')}</summary>
      {notes.status === 'loading' && <p role="status" aria-busy="true">{t('batchUpdate.notesLoading')}</p>}
      {notes.status === 'missing' && <p>{t('batchUpdate.notesMissing')}</p>}
      {notes.status === 'unavailable' && <p>{t('update.notesUnavailable')}</p>}
      {notes.status === 'rate-limited' && <p role="alert">{t('update.notesRateLimited')}</p>}
      {notes.status === 'error' && <p role="alert">{t('batchUpdate.notesError')}</p>}
      {notes.status === 'ready' && (
        <>
          {extracted !== null && extracted.sections.length > 0 && (
            <div className="dsh_market_releaseNotes" tabIndex={0}>
              <ReleaseNotesSections doc={extracted} />
            </div>
          )}
          {(extracted === null || extracted.sections.length === 0) && <p>{t('update.notesEmpty')}</p>}
          {isSafeGitHubReleaseUrl(notes.url) && (
            <a className="dsh_market_inlineLink" href={notes.url} target="_blank" rel="noopener noreferrer">{t('batchUpdate.notesSource')}</a>
          )}
        </>
      )}
    </details>
  )
}

function appendInlineDom(parent: HTMLElement, text: string): void {
  for (const token of tokenizeInline(text)) {
    if (token.kind === 'strong') {
      const strong = document.createElement('strong')
      strong.textContent = token.text
      parent.appendChild(strong)
    } else if (token.kind === 'code') {
      const code = document.createElement('code')
      code.className = 'dsh_market_notesInlineCode'
      code.textContent = token.text
      if (token.strong) {
        const strong = document.createElement('strong')
        strong.appendChild(code)
        parent.appendChild(strong)
      } else {
        parent.appendChild(code)
      }
    } else {
      parent.appendChild(document.createTextNode(token.text))
    }
  }
}

function buildSectionDom(section: ReleaseNoteSection): HTMLElement {
  const sec = document.createElement('section')
  sec.className = 'dsh_market_notesSection'
  if (section.heading !== '') {
    const heading = document.createElement('h4')
    heading.className = 'dsh_market_notesHeading'
    appendInlineDom(heading, section.heading)
    sec.appendChild(heading)
  }
  for (const block of section.blocks) {
    if (block.kind === 'list') {
      const ul = document.createElement('ul')
      ul.className = 'dsh_market_notesList'
      for (const item of block.items) {
        const li = document.createElement('li')
        const span = document.createElement('span')
        appendInlineDom(span, item.text)
        li.appendChild(span)
        if (item.children.length > 0) {
          const subUl = document.createElement('ul')
          subUl.className = 'dsh_market_notesSubList'
          for (const child of item.children) {
            const subLi = document.createElement('li')
            appendInlineDom(subLi, child)
            subUl.appendChild(subLi)
          }
          li.appendChild(subUl)
        }
        ul.appendChild(li)
      }
      sec.appendChild(ul)
    } else if (block.kind === 'quote') {
      const quote = document.createElement('blockquote')
      quote.className = 'dsh_market_notesQuote'
      appendInlineDom(quote, block.text)
      sec.appendChild(quote)
    } else if (block.kind === 'code') {
      const pre = document.createElement('pre')
      pre.className = 'dsh_market_notesCodeBlock'
      pre.textContent = block.text
      sec.appendChild(pre)
    } else {
      const p = document.createElement('p')
      p.className = 'dsh_market_notesPara'
      appendInlineDom(p, block.text)
      sec.appendChild(p)
    }
  }
  return sec
}

function clearElementChildren(el: HTMLElement): void {
  while (el.firstChild !== null) {
    el.removeChild(el.firstChild)
  }
}

function renderPopoverDom(
  popoverEl: HTMLElement,
  notes: NotesState,
  preview: ExtractedReleaseNotes | null,
  version: string,
  t: MarketLocale,
): void {
  clearElementChildren(popoverEl)

  const badgeText = formatVersionBadge(version)
  popoverEl.setAttribute('aria-label', badgeText !== '' ? `${t('batchUpdate.notes')} ${badgeText}` : t('batchUpdate.notes'))

  if (notes.status !== 'ready') {
    popoverEl.setAttribute('data-compact', 'true')
    const status = document.createElement('p')
    status.className = 'dsh_market_notesPopoverStatus'
    if (notes.status === 'idle' || notes.status === 'loading') {
      status.setAttribute('role', 'status')
      status.setAttribute('aria-busy', 'true')
      status.textContent = t('batchUpdate.notesLoading')
    } else if (notes.status === 'missing') {
      status.textContent = t('batchUpdate.notesMissing')
    } else if (notes.status === 'unavailable') {
      status.textContent = t('update.notesUnavailable')
    } else if (notes.status === 'rate-limited') {
      status.setAttribute('role', 'alert')
      status.textContent = t('update.notesRateLimited')
    } else {
      status.setAttribute('role', 'alert')
      status.textContent = t('update.notesPreviewError')
    }
    popoverEl.appendChild(status)
    return
  }

  popoverEl.removeAttribute('data-compact')

  const head = document.createElement('div')
  head.className = 'dsh_market_notesPopoverHead'
  const title = document.createElement('span')
  title.className = 'dsh_market_notesPopoverTitle'
  title.textContent = t('batchUpdate.notes')
  head.appendChild(title)

  if (badgeText !== '') {
    const badge = document.createElement('span')
    badge.className = 'dsh_market_notesVersion'
    badge.textContent = badgeText
    head.appendChild(badge)
  }
  popoverEl.appendChild(head)

  const body = document.createElement('div')
  body.className = 'dsh_market_notesPopoverBody'
  body.setAttribute('tabindex', '0')
  if (preview !== null && preview.sections.length > 0) {
    const doc = document.createElement('div')
    doc.className = 'dsh_market_notesDoc'
    for (const section of preview.sections) {
      doc.appendChild(buildSectionDom(section))
    }
    body.appendChild(doc)
  } else {
    const empty = document.createElement('p')
    empty.className = 'dsh_market_notesPopoverEmpty'
    empty.textContent = t('update.notesEmpty')
    body.appendChild(empty)
  }
  popoverEl.appendChild(body)

  if (isSafeGitHubReleaseUrl(notes.url)) {
    const foot = document.createElement('div')
    foot.className = 'dsh_market_notesPopoverFoot'

    const hint = document.createElement('span')
    hint.className = 'dsh_market_notesTruncatedHint'
    if (preview?.truncated) {
      hint.textContent = t('update.notesTruncatedHint')
    }
    foot.appendChild(hint)

    const link = document.createElement('a')
    link.className = 'dsh_market_notesSourceLink'
    link.setAttribute('href', notes.url)
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')
    link.textContent = t('batchUpdate.notesSource')
    foot.appendChild(link)

    popoverEl.appendChild(foot)
  }
}

function findPopoverBody(popoverEl: HTMLElement): HTMLElement | null {
  if (typeof popoverEl.querySelector === 'function') {
    return popoverEl.querySelector('.dsh_market_notesPopoverBody') as HTMLElement | null
  }
  const children = popoverEl.children
  if (children) {
    for (let i = 0; i < children.length; i += 1) {
      const child = children[i] as HTMLElement | undefined
      if (child?.className === 'dsh_market_notesPopoverBody') return child
    }
  }
  return null
}

function positionPopover(popoverEl: HTMLElement, anchorEl: HTMLElement | null): boolean {
  if (anchorEl === null || typeof window === 'undefined') return false
  if ('isConnected' in anchorEl && !anchorEl.isConnected) return false
  if (typeof anchorEl.getBoundingClientRect !== 'function' || typeof popoverEl.getBoundingClientRect !== 'function') {
    popoverEl.style.visibility = 'visible'
    return true
  }
  const anchorRect = anchorEl.getBoundingClientRect()
  if (anchorRect.width === 0 && anchorRect.height === 0) return false
  const vw = window.innerWidth || 1280
  const vh = window.innerHeight || 800
  if (anchorRect.bottom < 0 || anchorRect.top > vh || anchorRect.right < 0 || anchorRect.left > vw) {
    return false
  }

  const spaceAbove = Math.max(0, anchorRect.top - POPOVER_MARGIN - POPOVER_GAP)
  const spaceBelow = Math.max(0, vh - anchorRect.bottom - POPOVER_MARGIN - POPOVER_GAP)
  const bodyEl = findPopoverBody(popoverEl)
  if (bodyEl !== null) bodyEl.style.maxHeight = ''
  popoverEl.style.maxHeight = ''

  let popRect = popoverEl.getBoundingClientRect()
  const popWidth = popRect.width || 320
  let popHeight = popRect.height || 40

  const placeTop = popHeight <= spaceAbove || spaceAbove >= spaceBelow
  const side = placeTop ? 'top' : 'bottom'
  const availableHeight = Math.max(80, Math.floor(placeTop ? spaceAbove : spaceBelow))
  const viewportCap = Math.max(80, Math.floor(vh - POPOVER_MARGIN * 2))
  const appliedMaxHeight = Math.min(availableHeight, viewportCap)
  popoverEl.style.maxHeight = `${appliedMaxHeight}px`

  if (bodyEl !== null) {
    const bodyRect = typeof bodyEl.getBoundingClientRect === 'function' ? bodyEl.getBoundingClientRect() : null
    const chromeHeight = bodyRect !== null && popRect.height > bodyRect.height
      ? Math.max(64, Math.ceil(popRect.height - bodyRect.height))
      : 84
    const bodyMax = Math.max(60, Math.min(240, appliedMaxHeight - chromeHeight))
    bodyEl.style.maxHeight = `${bodyMax}px`
  }

  popRect = popoverEl.getBoundingClientRect()
  popHeight = Math.min(popRect.height || 40, appliedMaxHeight)

  const rawTop = placeTop
    ? anchorRect.top - POPOVER_GAP - popHeight
    : anchorRect.bottom + POPOVER_GAP
  const top = Math.max(POPOVER_MARGIN, Math.min(vh - POPOVER_MARGIN - popHeight, rawTop))

  const idealLeft = anchorRect.left + anchorRect.width / 2 - popWidth / 2
  const left = Math.max(POPOVER_MARGIN, Math.min(vw - POPOVER_MARGIN - popWidth, idealLeft))

  popoverEl.style.left = `${Math.round(left)}px`
  popoverEl.style.top = `${Math.round(top)}px`
  popoverEl.setAttribute('data-side', side)
  popoverEl.style.visibility = 'visible'
  return true
}

function isKeyboardFocus(target: EventTarget | null, lastPointerDownAt: number): boolean {
  if (target !== null && typeof (target as HTMLElement).matches === 'function') {
    try {
      return (target as HTMLElement).matches(':focus-visible')
    } catch {
      // Fallback for DOM stubs without :focus-visible selector support.
    }
  }
  return Date.now() - lastPointerDownAt > 500
}

export function PluginReleaseNotesTooltip({ plugin, version, read, t, anchor }: {
  plugin: MarketInstalledPackage
  version: string
  read: PluginReleaseNotesReader
  t: MarketLocale
  anchor: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>
}) {
  const { notes, load, cancel } = usePluginReleaseNotes(plugin, version, read)
  const [open, setOpen] = useState(false)
  const openRef = useRef(open)
  openRef.current = open
  const popoverId = useId()
  const locale: ReleaseNotesLocale = t('lang') === 'en' ? 'en' : 'zh'
  const disabled = Boolean(anchor.props.disabled)
  const invalid = plugin.error !== '' || !isSafeVersion(version)

  const anchorElRef = useRef<HTMLButtonElement | null>(null)
  const popoverElRef = useRef<HTMLDivElement | null>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const hoveredRef = useRef(false)
  const focusedRef = useRef(false)
  const popoverHoveredRef = useRef(false)
  const popoverFocusedRef = useRef(false)
  const lastPointerDownAtRef = useRef(0)

  const preview = useMemo(
    () => (notes.status === 'ready'
      ? extractReleaseNotesPreview(notes.text, { locale, packageName: plugin.packageName, version })
      : null),
    [locale, notes, plugin.packageName, version],
  )

  const clearTimers = () => {
    clearTimeout(openTimerRef.current)
    clearTimeout(closeTimerRef.current)
    openTimerRef.current = undefined
    closeTimerRef.current = undefined
  }

  const closeImmediateRef = useRef<() => void>(() => {})
  // Stable per-instance handle so module-level coordination compares identity
  // across re-renders instead of stale render closures.
  const closeHandleRef = useRef<(() => void) | null>(null)
  if (closeHandleRef.current === null) {
    closeHandleRef.current = () => { closeImmediateRef.current() }
  }
  const closeHandle = closeHandleRef.current

  const closeImmediate = () => {
    clearTimers()
    hoveredRef.current = false
    focusedRef.current = false
    popoverHoveredRef.current = false
    popoverFocusedRef.current = false
    if (dismissActivePopover === closeHandle) {
      dismissActivePopover = null
    }
    cancel()
    setOpen(false)
  }
  closeImmediateRef.current = closeImmediate

  const scheduleClose = (delayMs: number) => {
    clearTimeout(openTimerRef.current)
    openTimerRef.current = undefined
    if (hoveredRef.current || focusedRef.current || popoverHoveredRef.current || popoverFocusedRef.current) {
      return
    }
    clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = undefined
      if (hoveredRef.current || focusedRef.current || popoverHoveredRef.current || popoverFocusedRef.current) {
        return
      }
      if (dismissActivePopover === closeHandle) {
        dismissActivePopover = null
      }
      cancel()
      setOpen(false)
    }, delayMs)
  }

  const scheduleOpen = () => {
    if (disabled || invalid) return
    clearTimeout(closeTimerRef.current)
    closeTimerRef.current = undefined
    if (openRef.current) return
    clearTimeout(openTimerRef.current)
    openTimerRef.current = setTimeout(() => {
      openTimerRef.current = undefined
      if (!hoveredRef.current && !focusedRef.current) return
      if (dismissActivePopover !== null && dismissActivePopover !== closeHandle) {
        dismissActivePopover()
      }
      dismissActivePopover = closeHandle
      setOpen(true)
      void load()
    }, OPEN_DELAY_MS)
  }

  useEffect(() => {
    if (disabled || invalid) closeImmediateRef.current()
  }, [disabled, invalid])

  useEffect(() => () => {
    closeImmediateRef.current()
  }, [])

  // Mount and clean up the pure-DOM portal node whenever `open` toggles so
  // the anchor button stays a direct child of `.dsh_market_updateSplit`.
  useEffect(() => {
    if (!open || typeof document === 'undefined' || !document.body) return

    const popoverEl = document.createElement('div')
    popoverEl.id = popoverId
    popoverEl.className = 'dsh_market_notesPopover'
    popoverEl.setAttribute('role', 'region')
    popoverEl.style.visibility = 'hidden'

    const onPopoverEnter = () => {
      popoverHoveredRef.current = true
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = undefined
    }
    const onPopoverLeave = () => {
      popoverHoveredRef.current = false
      scheduleClose(POPOVER_LEAVE_MS)
    }
    const onPopoverFocusIn = () => {
      popoverFocusedRef.current = true
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = undefined
    }
    const onPopoverFocusOut = (event: Event) => {
      const next = (event as FocusEvent).relatedTarget as Node | null
      if (next !== null && typeof popoverEl.contains === 'function' && popoverEl.contains(next)) return
      popoverFocusedRef.current = false
      scheduleClose(POPOVER_LEAVE_MS)
    }
    const onKeyDown = (event: Event) => {
      if ((event as KeyboardEvent).key === 'Escape') {
        closeImmediateRef.current()
      }
    }
    const onReposition = () => {
      if (!positionPopover(popoverEl, anchorElRef.current)) {
        closeImmediateRef.current()
      }
    }
    const onScroll = (event: Event) => {
      const target = event.target as Node | null
      if (target !== null && typeof popoverEl.contains === 'function' && popoverEl.contains(target)) {
        return
      }
      onReposition()
    }

    popoverEl.addEventListener('pointerenter', onPopoverEnter)
    popoverEl.addEventListener('pointerleave', onPopoverLeave)
    popoverEl.addEventListener('focusin', onPopoverFocusIn)
    popoverEl.addEventListener('focusout', onPopoverFocusOut)
    document.body.appendChild(popoverEl)
    popoverElRef.current = popoverEl

    const hasWindow = typeof window !== 'undefined' && typeof window.addEventListener === 'function'
    if (hasWindow) {
      window.addEventListener('keydown', onKeyDown)
      window.addEventListener('resize', onReposition)
      window.addEventListener('scroll', onScroll, true)
    }

    return () => {
      popoverEl.removeEventListener('pointerenter', onPopoverEnter)
      popoverEl.removeEventListener('pointerleave', onPopoverLeave)
      popoverEl.removeEventListener('focusin', onPopoverFocusIn)
      popoverEl.removeEventListener('focusout', onPopoverFocusOut)
      if (hasWindow && typeof window.removeEventListener === 'function') {
        window.removeEventListener('keydown', onKeyDown)
        window.removeEventListener('resize', onReposition)
        window.removeEventListener('scroll', onScroll, true)
      }
      if (popoverElRef.current === popoverEl) popoverElRef.current = null
      popoverEl.remove()
    }
  }, [open, popoverId])

  useEffect(() => {
    const popoverEl = popoverElRef.current
    if (!open || popoverEl === null) return
    renderPopoverDom(popoverEl, notes, preview, version, t)
    if (!positionPopover(popoverEl, anchorElRef.current)) {
      closeImmediateRef.current()
    }
  }, [open, notes, preview, version, t])

  if (invalid) return anchor

  return cloneElement(anchor, {
    onPointerEnter: event => {
      anchor.props.onPointerEnter?.(event)
      if (event.pointerType === 'mouse') {
        anchorElRef.current = event.currentTarget
        hoveredRef.current = true
        scheduleOpen()
      }
    },
    onPointerLeave: event => {
      anchor.props.onPointerLeave?.(event)
      hoveredRef.current = false
      scheduleClose(CLOSE_GRACE_MS)
    },
    onPointerDown: event => {
      anchor.props.onPointerDown?.(event)
      lastPointerDownAtRef.current = Date.now()
      closeImmediate()
    },
    onClick: event => {
      anchor.props.onClick?.(event)
      closeImmediate()
    },
    onFocus: event => {
      anchor.props.onFocus?.(event)
      anchorElRef.current = event.currentTarget
      if (isKeyboardFocus(event.currentTarget, lastPointerDownAtRef.current)) {
        focusedRef.current = true
        scheduleOpen()
      }
    },
    onBlur: event => {
      anchor.props.onBlur?.(event)
      focusedRef.current = false
      scheduleClose(CLOSE_GRACE_MS)
    },
    onKeyDown: event => {
      anchor.props.onKeyDown?.(event)
      if (event.key === 'Escape' && open) {
        closeImmediate()
      }
    },
  })
}
