import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { IconCloseOutlineRegular, Modal, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import type { MarketCatalog, MarketInstalledPackage } from '../contract.ts'
import type { MarketLocale } from './copy.ts'
import { MarketButton } from './MarketButton.tsx'
import {
  buildPlainTextSharePrompt,
  collectShareablePlugins,
  createShareTelemetrySession,
  defaultShareNote,
  defaultShareSelection,
  filterShareablePlugins,
  formatLocalDateText,
  formatShareFilename,
  SHARE_AUTHOR_STORAGE_KEY,
  SHARE_NOTE_STORAGE_KEY,
  SHARE_RECOMMENDED_LIMIT,
  SHARE_THEME_STORAGE_KEY,
  type ShareCardOptions,
  type ShareCardTelemetryPayload,
  type ShareCardTheme,
  type ShareTelemetrySession,
} from './shareCard.ts'
import {
  exportShareCardPngBlob,
  loadSafePluginIcons,
  renderShareCardCanvas,
} from './shareCardRenderer.ts'

function readStoredString(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null
  } catch {
    return null
  }
}

function writeStoredString(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value)
  } catch {
    /* ignore quota / privacy mode failures */
  }
}

function readStoredTheme(): ShareCardTheme {
  const raw = readStoredString(SHARE_THEME_STORAGE_KEY)
  return raw === 'light' || raw === 'dark' || raw === 'postcard' ? raw : 'postcard'
}

type ShareFeedback =
  | { readonly kind: 'none' }
  | { readonly kind: 'ok' | 'warn' | 'error'; readonly text: string }

/**
 * Interactive share-card builder opened from the "已安装" view.
 * Defaults to selecting every catalog-installable installed plugin, supports
 * click-to-remove curation, live 2x Canvas preview, PNG download, clipboard
 * image copy, and plain-text prompt fallback.
 */
export function SharePluginsPanel({ open, packages, catalog, catalogLoading, english, t, onTelemetry, onClose }: {
  open: boolean
  packages: readonly MarketInstalledPackage[]
  catalog: MarketCatalog | null
  catalogLoading: boolean
  english: boolean
  t: MarketLocale
  onTelemetry?: (event: ShareCardTelemetryPayload) => void
  onClose: () => void
}): ReactElement {
  const inventory = useMemo(
    () => collectShareablePlugins(open ? packages : [], catalog, english),
    [open, packages, catalog, english],
  )
  const shareable = inventory.shareable

  // Until the user edits the selection, `defaultShareSelection` picks all
  // shareable plugins (up to SHARE_RECOMMENDED_LIMIT, enabled plugins first).
  const [selected, setSelected] = useState<readonly string[] | null>(null)
  const [query, setQuery] = useState('')
  const [selectedOnly, setSelectedOnly] = useState(false)
  const [author, setAuthor] = useState(() => readStoredString(SHARE_AUTHOR_STORAGE_KEY) ?? '')
  const [note, setNote] = useState(() => {
    const stored = readStoredString(SHARE_NOTE_STORAGE_KEY)
    return stored !== null ? stored : defaultShareNote(english)
  })
  const [theme, setTheme] = useState<ShareCardTheme>(readStoredTheme)
  const [includePrompt, setIncludePrompt] = useState(true)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<ShareFeedback>({ kind: 'none' })
  const [icons, setIcons] = useState<ReadonlyMap<string, HTMLImageElement>>(() => new Map())
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const themeRef = useRef(theme)
  themeRef.current = theme
  const onTelemetryRef = useRef(onTelemetry)
  onTelemetryRef.current = onTelemetry
  const telemetrySessionRef = useRef<ShareTelemetrySession | null>(null)
  if (telemetrySessionRef.current === null) {
    telemetrySessionRef.current = createShareTelemetrySession(event => {
      onTelemetryRef.current?.(event)
    })
  }

  useEffect(() => {
    const session = telemetrySessionRef.current
    if (!session) return
    if (open) {
      session.open(themeRef.current)
      return
    }
    session.close(themeRef.current)
    setSelected(null)
    setQuery('')
    setSelectedOnly(false)
    setFeedback({ kind: 'none' })
  }, [open])

  useEffect(() => () => {
    telemetrySessionRef.current?.close(themeRef.current)
  }, [])

  useEffect(() => {
    if (!open || shareable.length === 0) return
    let cancelled = false
    void loadSafePluginIcons(shareable).then((loaded) => {
      if (!cancelled) setIcons(loaded)
    })
    return () => { cancelled = true }
  }, [open, shareable])

  const defaultSelectedNames = useMemo(() => defaultShareSelection(shareable), [shareable])
  const selectedSet = useMemo(
    () => new Set(selected ?? defaultSelectedNames),
    [selected, defaultSelectedNames],
  )
  const selectedPlugins = useMemo(
    () => shareable.filter(item => selectedSet.has(item.packageName)),
    [shareable, selectedSet],
  )
  const visiblePlugins = useMemo(
    () => filterShareablePlugins(shareable, query, selectedOnly, selectedSet),
    [shareable, query, selectedOnly, selectedSet],
  )
  const dateText = useMemo(() => formatLocalDateText(), [open])
  const cardOptions: ShareCardOptions = useMemo(() => ({
    theme,
    author,
    note,
    includePrompt,
    dateText,
    english,
  }), [theme, author, note, includePrompt, dateText, english])

  useEffect(() => {
    if (!open || catalogLoading) return
    const canvas = canvasRef.current
    if (!canvas) return
    renderShareCardCanvas(canvas, selectedPlugins, cardOptions, icons)
  }, [open, catalogLoading, selectedPlugins, cardOptions, icons])

  const togglePackage = (packageName: string): void => {
    setFeedback({ kind: 'none' })
    setSelected(previous => {
      const current = previous ?? defaultSelectedNames
      return current.includes(packageName)
        ? current.filter(name => name !== packageName)
        : [...current, packageName]
    })
  }

  const selectVisibleOrAll = (): void => {
    setFeedback({ kind: 'none' })
    if (query.trim() === '' && !selectedOnly) {
      setSelected(shareable.map(item => item.packageName))
      return
    }
    setSelected(previous => {
      const merged = new Set(previous ?? defaultSelectedNames)
      for (const item of visiblePlugins) merged.add(item.packageName)
      return [...merged]
    })
  }

  const updateAuthor = (value: string): void => {
    setAuthor(value)
    writeStoredString(SHARE_AUTHOR_STORAGE_KEY, value)
  }

  const updateNote = (value: string): void => {
    setNote(value)
    writeStoredString(SHARE_NOTE_STORAGE_KEY, value)
  }

  const updateTheme = (next: ShareCardTheme): void => {
    setTheme(next)
    writeStoredString(SHARE_THEME_STORAGE_KEY, next)
  }

  const copyPlainText = async (): Promise<void> => {
    const activeTheme = theme
    const attempt = telemetrySessionRef.current?.beginShare('copy_text', activeTheme)
    const prompt = buildPlainTextSharePrompt(selectedPlugins, english)
    try {
      await navigator.clipboard.writeText(prompt)
      attempt?.finish(true)
      setFeedback({ kind: 'ok', text: t('share.textCopied') })
    } catch (error) {
      attempt?.finish(false)
      setFeedback({
        kind: 'error',
        text: t('share.exportFailed', { reason: error instanceof Error ? error.message : String(error) }),
      })
    }
  }

  const downloadPng = async (): Promise<void> => {
    if (busy) return
    const activeTheme = theme
    const attempt = telemetrySessionRef.current?.beginShare('download_png', activeTheme)
    setBusy(true)
    setFeedback({ kind: 'none' })
    try {
      const blob = await exportShareCardPngBlob(selectedPlugins, cardOptions, icons)
      const filename = formatShareFilename(dateText)
      const url = URL.createObjectURL(blob)
      try {
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = filename
        anchor.rel = 'noopener'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      attempt?.finish(true)
      setFeedback({ kind: 'ok', text: t('share.downloaded', { filename }) })
    } catch (error) {
      attempt?.finish(false)
      setFeedback({
        kind: 'error',
        text: t('share.exportFailed', { reason: error instanceof Error ? error.message : String(error) }),
      })
    } finally {
      setBusy(false)
    }
  }

  const copyImage = async (): Promise<void> => {
    if (busy) return
    const activeTheme = theme
    if (typeof ClipboardItem === 'undefined' || typeof navigator?.clipboard?.write !== 'function') {
      telemetrySessionRef.current?.recordShare('copy_image', activeTheme, false)
      setFeedback({ kind: 'warn', text: t('share.copyUnsupported') })
      return
    }
    const attempt = telemetrySessionRef.current?.beginShare('copy_image', activeTheme)
    setBusy(true)
    setFeedback({ kind: 'none' })
    try {
      // Pass the promise into ClipboardItem synchronously inside the click gesture
      // so Safari/WebKit keeps clipboard-write user activation alive.
      const blobPromise = exportShareCardPngBlob(selectedPlugins, cardOptions, icons)
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })])
      attempt?.finish(true)
      setFeedback({ kind: 'ok', text: t('share.imageCopied') })
    } catch {
      try {
        const blob = await exportShareCardPngBlob(selectedPlugins, cardOptions, icons)
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        attempt?.finish(true)
        setFeedback({ kind: 'ok', text: t('share.imageCopied') })
      } catch {
        attempt?.finish(false)
        setFeedback({ kind: 'warn', text: t('share.copyUnsupported') })
      }
    } finally {
      setBusy(false)
    }
  }

  const allVisibleSelected = visiblePlugins.length > 0 && visiblePlugins.every(item => selectedSet.has(item.packageName))
  const isRecommendedSelection = selected === null
    || (selectedPlugins.length === defaultSelectedNames.length
      && defaultSelectedNames.every(name => selectedSet.has(name)))
  const showFilterBar = shareable.length > 6

  return (
    <Modal open={open} headless title={t('share.title')} onClose={onClose} className="dsh_market_modal dsh_market_modalShare">
      <div className="dsh_market_directPanel dsh_market_shareDialog">
        <div className="dsh_market_directHead">
          <div className="dsh_market_installHeading">
            <span>{t('installed.chip')}</span>
            <h3>{t('share.title')}</h3>
            <small>{t('share.subtitle')}</small>
          </div>
          <button
            type="button"
            className="dsh_market_directClose"
            aria-label={t('direct.close')}
            onClick={onClose}
          >
            <IconCloseOutlineRegular size={16} />
          </button>
        </div>

        <div className="dsh_market_shareGrid">
          <div className="dsh_market_shareControls">
            <div className="dsh_market_shareField">
              <span className="dsh_market_shareLabel">{t('share.themeLabel')}</span>
              <div className="dsh_market_shareThemes" role="group" aria-label={t('share.themeLabel')}>
                {(['postcard', 'light', 'dark'] as const).map(item => (
                  <button
                    key={item}
                    type="button"
                    className="dsh_market_shareThemeBtn"
                    aria-pressed={theme === item}
                    onClick={() => updateTheme(item)}
                  >
                    {t(`share.theme.${item}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="dsh_market_shareInputsRow">
              <label className="dsh_market_shareField">
                <span className="dsh_market_shareLabel">{t('share.authorLabel')}</span>
                <input
                  type="text"
                  className="dsh_market_shareInput"
                  maxLength={28}
                  value={author}
                  placeholder={t('share.authorPlaceholder')}
                  onChange={event => updateAuthor(event.target.value)}
                />
              </label>

              <label className="dsh_market_shareField">
                <span className="dsh_market_shareLabel">{t('share.noteLabel')}</span>
                <input
                  type="text"
                  className="dsh_market_shareInput"
                  maxLength={64}
                  value={note}
                  placeholder={t('share.notePlaceholder')}
                  onChange={event => updateNote(event.target.value)}
                />
              </label>
            </div>

            <div className="dsh_market_shareSwitchRow">
              <span className="dsh_market_shareLabel">{t('share.includePrompt')}</span>
              <Switch
                checked={includePrompt}
                label={t('share.includePrompt')}
                onChange={setIncludePrompt}
              />
            </div>

            <div className="dsh_market_sharePicker">
              <div className="dsh_market_shareListHead">
                <span className="dsh_market_shareLabel">
                  {t('share.listTitle')} · {t('share.selectedCount', {
                    selected: String(selectedPlugins.length),
                    total: String(shareable.length),
                  })}
                </span>
                {shareable.length > 0 && (
                  <span className="dsh_market_shareListActions">
                    {shareable.length > SHARE_RECOMMENDED_LIMIT && (
                      <button
                        type="button"
                        className="dsh_market_shareTextBtn"
                        disabled={isRecommendedSelection}
                        onClick={() => setSelected(defaultSelectedNames)}
                      >
                        {t('share.pickRecommended', { limit: String(SHARE_RECOMMENDED_LIMIT) })}
                      </button>
                    )}
                    <button
                      type="button"
                      className="dsh_market_shareTextBtn"
                      disabled={allVisibleSelected}
                      onClick={selectVisibleOrAll}
                    >
                      {t('share.selectAll')}
                    </button>
                    <button
                      type="button"
                      className="dsh_market_shareTextBtn"
                      disabled={selectedPlugins.length === 0}
                      onClick={() => setSelected([])}
                    >
                      {t('share.clearAll')}
                    </button>
                  </span>
                )}
              </div>

              {!catalogLoading && showFilterBar && (
                <div className="dsh_market_shareFilterRow">
                  <input
                    type="search"
                    className="dsh_market_shareSearchInput"
                    value={query}
                    aria-label={t('share.searchPlaceholder')}
                    placeholder={t('share.searchPlaceholder')}
                    onChange={event => setQuery(event.target.value)}
                  />
                  <button
                    type="button"
                    className="dsh_market_shareFilterBtn"
                    aria-pressed={selectedOnly}
                    onClick={() => setSelectedOnly(current => !current)}
                  >
                    {selectedOnly
                      ? t('share.filterAll')
                      : t('share.filterSelected', { count: String(selectedPlugins.length) })}
                  </button>
                </div>
              )}

              {catalogLoading ? (
                <p className="dsh_market_shareHint" role="status">{t('loading.title')}</p>
              ) : shareable.length === 0 ? (
                <p className="dsh_market_shareHint">{t('share.emptyNotice')}</p>
              ) : visiblePlugins.length === 0 ? (
                <p className="dsh_market_shareHint">{t('share.noMatches')}</p>
              ) : (
                <ul className="dsh_market_shareList">
                  {visiblePlugins.map(item => (
                    <li key={item.packageName}>
                      <label className="dsh_market_shareItem">
                        <input
                          type="checkbox"
                          checked={selectedSet.has(item.packageName)}
                          onChange={() => togglePackage(item.packageName)}
                        />
                        <span className="dsh_market_shareItemText">
                          <span className="dsh_market_shareItemHead">
                            <span className="dsh_market_shareItemTitle">{item.title}</span>
                            {item.enabled === false && (
                              <span className="dsh_market_shareDisabledBadge">{t('share.disabledBadge')}</span>
                            )}
                          </span>
                          <span className="dsh_market_shareItemTarget">{item.installTarget}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="dsh_market_shareHintStack">
              <p className="dsh_market_shareHint">{t('share.baseHint')}</p>
              {!catalogLoading && shareable.length > SHARE_RECOMMENDED_LIMIT && selected === null && (
                <p className="dsh_market_shareHint">
                  {t('share.autoCappedNotice', {
                    limit: String(SHARE_RECOMMENDED_LIMIT),
                    total: String(shareable.length),
                  })}
                </p>
              )}
              {!catalogLoading && inventory.skippedCount > 0 && (
                <p className="dsh_market_shareHint">
                  {t('share.skippedNotice', { count: String(inventory.skippedCount) })}
                </p>
              )}
              {shareable.length > 0 && selectedPlugins.length === 0 && (
                <p className="dsh_market_shareHint">{t('share.emptySelection')}</p>
              )}
              {selectedPlugins.length > SHARE_RECOMMENDED_LIMIT && (
                <p className="dsh_market_shareHint">
                  {t('share.tooManyNotice', { limit: String(SHARE_RECOMMENDED_LIMIT) })}
                </p>
              )}
            </div>
          </div>

          <div className="dsh_market_sharePreviewPane" aria-label={t('share.previewAria')}>
            {!catalogLoading && <canvas ref={canvasRef} className="dsh_market_shareCanvas" />}
          </div>
        </div>

        <div className="dsh_market_shareFooter">
          {feedback.kind !== 'none' && (
            <p
              className="dsh_market_shareFeedback"
              data-tone={feedback.kind === 'ok' ? undefined : feedback.kind}
              role="status"
            >
              {feedback.text}
            </p>
          )}
          <div className="dsh_market_shareButtons">
            <MarketButton intent="secondary" disabled={catalogLoading} onClick={() => void copyPlainText()}>
              {t('share.copyText')}
            </MarketButton>
            <MarketButton intent="secondary" disabled={catalogLoading || busy} onClick={() => void downloadPng()}>
              {t('share.downloadPng')}
            </MarketButton>
            <MarketButton intent="primary" disabled={catalogLoading || busy} onClick={() => void copyImage()}>
              {busy ? t('share.copying') : t('share.copyImage')}
            </MarketButton>
          </div>
        </div>
      </div>
    </Modal>
  )
}
