import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { IconCloseOutlineRegular, Modal, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import type { MarketCatalog, MarketInstalledPackage } from '../contract.ts'
import type { MarketLocale } from './copy.ts'
import { MarketButton } from './MarketButton.tsx'
import {
  buildPlainTextSharePrompt,
  collectShareablePlugins,
  defaultShareNote,
  formatLocalDateText,
  formatShareFilename,
  SHARE_AUTHOR_STORAGE_KEY,
  SHARE_NOTE_STORAGE_KEY,
  SHARE_RECOMMENDED_LIMIT,
  SHARE_THEME_STORAGE_KEY,
  type ShareCardOptions,
  type ShareCardTheme,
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
export function SharePluginsPanel({ open, packages, catalog, catalogLoading, english, t, onClose }: {
  open: boolean
  packages: readonly MarketInstalledPackage[]
  catalog: MarketCatalog | null
  catalogLoading: boolean
  english: boolean
  t: MarketLocale
  onClose: () => void
}): ReactElement {
  const inventory = useMemo(
    () => collectShareablePlugins(open ? packages : [], catalog, english),
    [open, packages, catalog, english],
  )
  const shareable = inventory.shareable

  // Until the user edits the selection, every verified plugin is selected,
  // including those discovered after the dialog opens.
  const [selected, setSelected] = useState<readonly string[] | null>(null)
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

  useEffect(() => {
    if (!open) {
      setSelected(null)
      setFeedback({ kind: 'none' })
    }
  }, [open])

  useEffect(() => {
    if (!open || shareable.length === 0) return
    let cancelled = false
    void loadSafePluginIcons(shareable).then((loaded) => {
      if (!cancelled) setIcons(loaded)
    })
    return () => { cancelled = true }
  }, [open, shareable])

  const selectedSet = useMemo(() => selected === null ? null : new Set(selected), [selected])
  const selectedPlugins = useMemo(
    () => selectedSet === null ? shareable : shareable.filter(item => selectedSet.has(item.packageName)),
    [shareable, selectedSet],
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
      const current = previous ?? shareable.map(item => item.packageName)
      return current.includes(packageName)
        ? current.filter(name => name !== packageName)
        : [...current, packageName]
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
    const prompt = buildPlainTextSharePrompt(selectedPlugins, english)
    try {
      await navigator.clipboard.writeText(prompt)
      setFeedback({ kind: 'ok', text: t('share.textCopied') })
    } catch (error) {
      setFeedback({
        kind: 'error',
        text: t('share.exportFailed', { reason: error instanceof Error ? error.message : String(error) }),
      })
    }
  }

  const downloadPng = async (): Promise<void> => {
    if (busy) return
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
      setFeedback({ kind: 'ok', text: t('share.downloaded', { filename }) })
    } catch (error) {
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
    if (typeof ClipboardItem === 'undefined' || typeof navigator?.clipboard?.write !== 'function') {
      setFeedback({ kind: 'warn', text: t('share.copyUnsupported') })
      return
    }
    setBusy(true)
    setFeedback({ kind: 'none' })
    try {
      // Pass the promise into ClipboardItem synchronously inside the click gesture
      // so Safari/WebKit keeps clipboard-write user activation alive.
      const blobPromise = exportShareCardPngBlob(selectedPlugins, cardOptions, icons)
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })])
      setFeedback({ kind: 'ok', text: t('share.imageCopied') })
    } catch {
      try {
        const blob = await exportShareCardPngBlob(selectedPlugins, cardOptions, icons)
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setFeedback({ kind: 'ok', text: t('share.imageCopied') })
      } catch {
        setFeedback({ kind: 'warn', text: t('share.copyUnsupported') })
      }
    } finally {
      setBusy(false)
    }
  }

  const allSelected = shareable.length > 0 && selectedPlugins.length === shareable.length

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

            <div className="dsh_market_shareSwitchRow">
              <span className="dsh_market_shareLabel">{t('share.includePrompt')}</span>
              <Switch
                checked={includePrompt}
                label={t('share.includePrompt')}
                onChange={setIncludePrompt}
              />
            </div>

            <div className="dsh_market_shareField">
              <div className="dsh_market_shareListHead">
                <span className="dsh_market_shareLabel">
                  {t('share.listTitle')} · {t('share.selectedCount', {
                    selected: String(selectedPlugins.length),
                    total: String(shareable.length),
                  })}
                </span>
                {shareable.length > 0 && (
                  <span className="dsh_market_shareListActions">
                    <button
                      type="button"
                      className="dsh_market_shareTextBtn"
                      disabled={allSelected}
                      onClick={() => setSelected(shareable.map(item => item.packageName))}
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

              {catalogLoading ? (
                <p className="dsh_market_shareHint" role="status">{t('loading.title')}</p>
              ) : shareable.length > 0 ? (
                <ul className="dsh_market_shareList">
                  {shareable.map(item => (
                    <li key={item.packageName}>
                      <label className="dsh_market_shareItem">
                        <input
                          type="checkbox"
                          checked={selectedSet === null || selectedSet.has(item.packageName)}
                          onChange={() => togglePackage(item.packageName)}
                        />
                        <span className="dsh_market_shareItemText">
                          <span className="dsh_market_shareItemTitle">{item.title}</span>
                          <span className="dsh_market_shareItemTarget">{item.installTarget}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dsh_market_shareHint">{t('share.emptyNotice')}</p>
              )}
            </div>

            <p className="dsh_market_shareHint">{t('share.baseHint')}</p>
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
