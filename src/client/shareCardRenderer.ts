/**
 * Thin browser facade for share-card artwork loading, plugin icon preloading,
 * polymorphic Canvas rendering, and 2x Retina PNG export with `iTXt` metadata.
 */
import { logoSourceChainOf, noteIconFailed, noteIconLoaded } from './iconMirrors.ts'
import { SHARE_ITXT_KEYWORD, type ShareCardPlugin, type ShareCardTheme } from './shareCard.ts'
import { injectPngITextChunk } from './shareCardPng.ts'
import { buildShareDocumentMetadata, type ShareCardDocument, type SingleSharePlugin } from './shareCardSingle.ts'
import type { LogicalCardSize } from './shareCardCanvasPrimitives.ts'
import { renderSpotlightShareCard } from './shareCardSpotlightLayout.ts'
import { renderStackShareCard } from './shareCardStackLayout.ts'
import type { ShareCardArtTheme } from '../contract.ts'

export interface ShareCardAssets {
  readonly icons?: ReadonlyMap<string, HTMLImageElement>
  readonly singleIcon?: HTMLImageElement
  readonly artwork?: HTMLImageElement
}

const artworkLoads = new Map<ShareCardTheme, Promise<HTMLImageElement | undefined>>()
let artworkLoader: ((theme: ShareCardArtTheme) => Promise<string>) | null = null

export function setShareCardArtLoader(loader: ((theme: ShareCardArtTheme) => Promise<string>) | null): void {
  artworkLoader = loader
}

export function loadShareCardArtwork(theme: ShareCardTheme): Promise<HTMLImageElement | undefined> | undefined {
  if ((theme !== 'whale-chibi' && theme !== 'whale-portrait') || typeof Image === 'undefined') return
  let load = artworkLoads.get(theme)
  if (load === undefined) {
    const loader = artworkLoader
    if (loader === null) return undefined
    load = loader(theme).then((dataUrl) => {
      if (!dataUrl || !dataUrl.startsWith('data:image/')) return undefined
      const image = new Image()
      image.src = dataUrl
      return image.decode().then(() => image, () => undefined)
    }, () => undefined).then((resolved) => {
      if (resolved === undefined && artworkLoads.get(theme) === load) artworkLoads.delete(theme)
      return resolved
    })
    artworkLoads.set(theme, load)
  }
  return load
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const el = new Image()
    let settled = false
    const done = (result: HTMLImageElement | null): void => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      el.onload = null
      el.onerror = null
      if (result === null) el.src = ''
      resolve(result)
    }
    const timer = window.setTimeout(() => done(null), 2500)
    if (!src.startsWith('data:')) {
      el.crossOrigin = 'anonymous'
      el.referrerPolicy = 'no-referrer'
    }
    el.onload = () => done(el.naturalWidth > 0 ? el : null)
    el.onerror = () => done(null)
    el.src = src
  })
}

const SHARE_ICON_CONCURRENCY = 6
const SHARE_ICON_CACHE_MAX = 128
const loadedCanvasIconCache = new Map<string, HTMLImageElement>()

function rememberCanvasIcon(url: string, image: HTMLImageElement): void {
  if (loadedCanvasIconCache.has(url)) loadedCanvasIconCache.delete(url)
  while (loadedCanvasIconCache.size >= SHARE_ICON_CACHE_MAX) {
    const oldest = loadedCanvasIconCache.keys().next().value
    if (oldest === undefined) break
    loadedCanvasIconCache.delete(oldest)
  }
  loadedCanvasIconCache.set(url, image)
}

async function loadIconFromChain(icon?: string, avatarUrl?: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return null
  const { sources } = logoSourceChainOf(icon, avatarUrl)
  for (let i = 0; i < sources.length; i += 1) {
    const src = sources[i]!
    if (!src.startsWith('data:') && !src.startsWith('https://')) continue
    const cached = loadedCanvasIconCache.get(src)
    if (cached !== undefined) {
      noteIconLoaded(icon, src, i > 0)
      return cached
    }
    const image = await loadCanvasImage(src)
    if (image !== null) {
      rememberCanvasIcon(src, image)
      noteIconLoaded(icon, src, i > 0)
      return image
    }
    noteIconFailed(src)
  }
  return null
}

/**
 * Follow the marketplace's logo fallback order using canvas-safe image loads
 * with bounded concurrency so large installed lists do not saturate browser sockets.
 */
export async function loadSafePluginIcons(
  plugins: readonly ShareCardPlugin[],
): Promise<ReadonlyMap<string, HTMLImageElement>> {
  const loaded = new Map<string, HTMLImageElement>()
  if (typeof Image === 'undefined' || plugins.length === 0) return loaded

  let cursor = 0
  const workers = Math.min(SHARE_ICON_CONCURRENCY, plugins.length)
  await Promise.all(Array.from({ length: workers }, async () => {
    while (cursor < plugins.length) {
      const plugin = plugins[cursor++]!
      const image = await loadIconFromChain(plugin.icon, plugin.avatarUrl)
      if (image !== null) loaded.set(plugin.packageName, image)
    }
  }))
  return loaded
}

/** Load one plugin's icon/avatar safely for the single-plugin spotlight card. */
export async function loadSinglePluginIcon(
  plugin: Pick<SingleSharePlugin, 'id' | 'icon' | 'avatarUrl'>,
): Promise<HTMLImageElement | undefined> {
  return (await loadIconFromChain(plugin.icon, plugin.avatarUrl)) ?? undefined
}

async function canvasToPngBlobWithIText(canvas: HTMLCanvasElement, metadata: string): Promise<Blob> {
  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) reject(new Error('canvas export returned null'))
      else resolve(blob)
    }, 'image/png')
  })
  const rawBytes = new Uint8Array(await rawBlob.arrayBuffer())
  const withMeta = injectPngITextChunk(rawBytes, SHARE_ITXT_KEYWORD, metadata)
  const buffer = withMeta.buffer.slice(withMeta.byteOffset, withMeta.byteOffset + withMeta.byteLength) as ArrayBuffer
  return new Blob([buffer], { type: 'image/png' })
}

/** Polymorphic 2x Retina Canvas renderer for both stack and single-plugin documents. */
export function renderShareCardDocument(
  canvas: HTMLCanvasElement,
  doc: ShareCardDocument,
  assets: ShareCardAssets = {},
): LogicalCardSize {
  return doc.mode === 'single'
    ? renderSpotlightShareCard(canvas, doc.plugin, doc.options, assets.singleIcon, assets.artwork)
    : renderStackShareCard(canvas, doc.plugins, doc.options, assets.icons, assets.artwork)
}

/** Polymorphic 2x Retina PNG exporter with embedded `iTXt` JSON metadata. */
export async function exportShareCardDocumentPngBlob(
  doc: ShareCardDocument,
  assets: Omit<ShareCardAssets, 'artwork'> = {},
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  const artwork = await loadShareCardArtwork(doc.options.theme)
  renderShareCardDocument(canvas, doc, { ...assets, artwork })
  return canvasToPngBlobWithIText(canvas, buildShareDocumentMetadata(doc))
}
