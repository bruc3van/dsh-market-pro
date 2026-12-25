import { cloneElement, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactElement } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { MarketInstalledPackage, PluginReleaseNotesReader, PluginReleaseNotesResult } from '../contract.ts'
import { isSafeVersion } from '../shapes.ts'
import type { MarketLocale } from './copy.ts'

export function pluginReleaseNotesKey(plugin: MarketInstalledPackage, version: string): string {
  return JSON.stringify([plugin.packageName, plugin.repository, plugin.repositoryDirectory ?? '', version])
}

function usePluginReleaseNotes(plugin: MarketInstalledPackage, version: string, read: PluginReleaseNotesReader) {
  const [notes, setNotes] = useState<PluginReleaseNotesResult | { status: 'idle' | 'loading' | 'error' }>({ status: 'idle' })
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  const load = async () => {
    if (request.current !== null) return
    const canRetry = notes.status === 'rate-limited' && Date.now() >= notes.retryAt
    if (notes.status !== 'idle' && notes.status !== 'error' && !canRetry) return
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

export function PluginReleaseNotes({ plugin, version, read, t }: {
  plugin: MarketInstalledPackage
  version: string
  read: PluginReleaseNotesReader
  t: MarketLocale
}) {
  const { notes, load, cancel } = usePluginReleaseNotes(plugin, version, read)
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
          {notes.text !== '' && <p className="dsh_market_releaseNotes" tabIndex={0}>{notes.text}</p>}
          {notes.text === '' && <p>{t('update.notesEmpty')}</p>}
          <a className="dsh_market_inlineLink" href={notes.url} target="_blank" rel="noopener noreferrer">{t('batchUpdate.notesSource')}</a>
        </>
      )}
    </details>
  )
}

export function PluginReleaseNotesTooltip({ plugin, version, read, t, anchor }: {
  plugin: MarketInstalledPackage
  version: string
  read: PluginReleaseNotesReader
  t: MarketLocale
  anchor: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>
}) {
  const { notes, load, cancel } = usePluginReleaseNotes(plugin, version, read)
  const delay = 350
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const hovered = useRef(false)
  const focused = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])
  if (plugin.error !== '' || !isSafeVersion(version)) return anchor

  const scheduleLoad = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { void load() }, delay)
  }
  const maybeCancel = () => {
    if (hovered.current || focused.current) return
    clearTimeout(timer.current)
    cancel()
  }

  let label = t('batchUpdate.notesLoading')
  if (notes.status === 'missing') label = t('batchUpdate.notesMissing')
  if (notes.status === 'unavailable') label = t('update.notesUnavailable')
  if (notes.status === 'rate-limited') label = t('update.notesRateLimited')
  if (notes.status === 'error') label = t('update.notesPreviewError')
  if (notes.status === 'ready') {
    const limit = 240
    const preview = notes.text.length > limit ? notes.text.slice(0, limit).trimEnd() + '…' : notes.text
    label = preview === '' ? t('update.notesEmpty') : `${t('batchUpdate.notes')}\n${preview}`
  }

  return (
    <Tooltip label={label} side="top" portal delayMs={delay} maxWidth={360} disabled={anchor.props.disabled ?? false}>
      {cloneElement(anchor, {
        onPointerEnter: event => {
          anchor.props.onPointerEnter?.(event)
          if (event.pointerType === 'mouse') {
            hovered.current = true
            scheduleLoad()
          }
        },
        onPointerLeave: event => {
          anchor.props.onPointerLeave?.(event)
          hovered.current = false
          maybeCancel()
        },
        onFocus: event => {
          anchor.props.onFocus?.(event)
          focused.current = true
          scheduleLoad()
        },
        onBlur: event => {
          anchor.props.onBlur?.(event)
          focused.current = false
          maybeCancel()
        },
      })}
    </Tooltip>
  )
}
