/**
 * Pure Canvas 2D high-DPI renderer for DSH Market Pro share cards.
 *
 * Produces pixel-identical 2x Retina previews and PNG exports across three
 * DeepSeek-native themes (`postcard`, `light`, `dark`), embeds the official
 * vector logo, code-text whale silhouette watermark, and injects structured
 * `iTXt` JSON metadata into exported PNG bytes.
 */
import {
  buildCardGuidePrompt,
  buildShareCardTitle,
  buildShareMetadataPayload,
  SHARE_ITXT_KEYWORD,
  type ShareCardOptions,
  type ShareCardPlugin,
  type ShareCardTheme,
} from './shareCard.ts'
import { injectPngITextChunk } from './shareCardPng.ts'
import { logoPlaceholderLetter } from './iconMirrors.ts'

const STAGE_WIDTH = 736
const STAGE_PAD = 32
const CARD_WIDTH = STAGE_WIDTH - STAGE_PAD * 2 // 672
const CARD_PAD_X = 30
const CONTENT_WIDTH = CARD_WIDTH - CARD_PAD_X * 2 // 612
const EXPORT_SCALE = 2

const SANS_FONT = "'PingFang SC', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
const MONO_FONT = "'SF Mono', 'JetBrains Mono', 'Menlo', 'Monaco', 'Consolas', monospace"

const WHALE_PATH =
  'M 46 108 '
  + 'C 34 80, 56 46, 108 33 '
  + 'C 162 20, 224 30, 274 62 '
  + 'C 312 86, 348 104, 388 104 '
  + 'C 406 104, 424 83, 437 66 '
  + 'C 441 61, 447 66, 443 76 '
  + 'C 436 92, 423 105, 408 113 '
  + 'C 427 120, 444 130, 454 144 '
  + 'C 458 150, 450 155, 442 150 '
  + 'C 422 138, 404 126, 384 124 '
  + 'C 344 120, 302 134, 250 143 '
  + 'C 216 149, 186 150, 162 148 '
  + 'C 148 164, 130 175, 114 176 '
  + 'C 108 176, 107 170, 112 164 '
  + 'C 120 155, 126 146, 128 140 '
  + 'C 82 135, 55 125, 46 108 Z'

const WHALE_CODE_LINES = [
  "// Everything is a plugin · DeepSeek Harness runtime",
  "const market = ctx.plugin(MarketPro, { profile: 'default' })",
  "await runtime.start(); ctx.on('turn/end', next)",
  "ctx.effect(() => dispose); const { skills } = ctx.useSession()",
  "const result = await plugin_manager.install_bundle({ target })",
  "yield tool.result({ application: 'applied', enabled: true })",
  "export function registerMarketPlugin(ctx: Context) {",
  "  ctx.provide('dshMarketPro', catalogService)",
  "  ctx.on('session/ready', () => syncInstalledInventory())",
  "  return () => registry.dispose()",
  "} // Creator Mode · await runtime.connect(workspace)",
  "const targets = resolveCatalogInstallTargets(installed)",
  "for (const pkg of targets) await verifyCompatibility(pkg)",
  "ctx.tools.register('dsh_market_pro', marketToolHandler)",
  "const [snapshot] = await Promise.all([readManifest(dir)])",
  "if (entry.enabled && !entry.disabled) yield entry.id",
  "// DeepSeek Harness · Explore the uncharted frontier",
  "ctx.effect(() => { window.addEventListener('message', onMsg) })",
  "const manifest = encodeShareStack({ source: 'dsh-market-pro' })",
]

interface ThemePalette {
  readonly mat: string
  readonly cardBg: string
  readonly cardBgEnd?: string
  readonly cardRadius: number
  readonly cardBorder: string
  readonly cardTopHighlight: string
  readonly shadowColor: string
  readonly innerRim?: string
  readonly grainAlpha: number
  readonly inkPrimary: string
  readonly inkSecondary: string
  readonly inkTertiary: string
  readonly inkCaption: string
  readonly accentBlue: string
  readonly accentPillBg: string
  readonly pkgBadgeBg: string
  readonly pkgBadgeInk: string
  readonly divider: string
  readonly iconBg: string
  readonly iconBorder: string
  readonly targetInk: string
  readonly whaleInk: string
  readonly whaleAlpha: number
  readonly footDividerDashed: boolean
  readonly composerTray: boolean
  readonly composerBg: string
  readonly composerBorder: string
  readonly sendBg: string
  readonly sendInk: string
}

const PALETTES: Record<ShareCardTheme, ThemePalette> = {
  postcard: {
    mat: '#E6E3DC',
    cardBg: '#FCFBF7',
    cardRadius: 20,
    cardBorder: 'rgba(35, 32, 26, 0.11)',
    cardTopHighlight: 'rgba(255, 255, 255, 0.92)',
    shadowColor: 'rgba(35, 32, 26, 0.16)',
    innerRim: 'rgba(35, 32, 26, 0.075)',
    grainAlpha: 0.024,
    inkPrimary: '#141518',
    inkSecondary: '#6B665D',
    inkTertiary: '#7A756C',
    inkCaption: '#9A948A',
    accentBlue: '#4176E6',
    accentPillBg: 'rgba(65, 118, 230, 0.10)',
    pkgBadgeBg: 'rgba(65, 118, 230, 0.09)',
    pkgBadgeInk: '#3159B8',
    divider: 'rgba(35, 32, 26, 0.09)',
    iconBg: '#F6F4ED',
    iconBorder: 'rgba(35, 32, 26, 0.12)',
    targetInk: '#353D4B',
    whaleInk: '#2C4C9E',
    whaleAlpha: 0.24,
    footDividerDashed: true,
    composerTray: false,
    composerBg: '#FCFBF7',
    composerBorder: 'rgba(35, 32, 26, 0.14)',
    sendBg: 'rgba(65, 118, 230, 0.14)',
    sendInk: '#4176E6',
  },
  light: {
    mat: '#ECEFF4',
    cardBg: '#FFFFFF',
    cardRadius: 28,
    cardBorder: 'rgba(15, 17, 21, 0.08)',
    cardTopHighlight: 'rgba(255, 255, 255, 1)',
    shadowColor: 'rgba(15, 17, 21, 0.13)',
    grainAlpha: 0,
    inkPrimary: '#0F1115',
    inkSecondary: '#61666B',
    inkTertiary: '#767B82',
    inkCaption: '#8D9299',
    accentBlue: '#4176E6',
    accentPillBg: 'rgba(65, 118, 230, 0.10)',
    pkgBadgeBg: 'rgba(65, 118, 230, 0.09)',
    pkgBadgeInk: '#3159B8',
    divider: 'rgba(15, 17, 21, 0.085)',
    iconBg: '#FAFAFB',
    iconBorder: 'rgba(15, 17, 21, 0.12)',
    targetInk: '#2C3340',
    whaleInk: '#25499C',
    whaleAlpha: 0.22,
    footDividerDashed: false,
    composerTray: true,
    composerBg: '#FFFFFF',
    composerBorder: 'rgba(15, 17, 21, 0.13)',
    sendBg: 'rgba(65, 118, 230, 0.16)',
    sendInk: '#4176E6',
  },
  dark: {
    mat: '#0A0A0C',
    cardBg: '#1C1E24',
    cardBgEnd: '#15161A',
    cardRadius: 24,
    cardBorder: 'rgba(255, 255, 255, 0.11)',
    cardTopHighlight: 'rgba(255, 255, 255, 0.16)',
    shadowColor: 'rgba(0, 0, 0, 0.72)',
    grainAlpha: 0.022,
    inkPrimary: '#F9FAFB',
    inkSecondary: '#B3B8C0',
    inkTertiary: '#989EA8',
    inkCaption: '#81858C',
    accentBlue: '#7AAAFF',
    accentPillBg: 'rgba(122, 170, 255, 0.15)',
    pkgBadgeBg: 'rgba(122, 170, 255, 0.14)',
    pkgBadgeInk: '#93BAFF',
    divider: 'rgba(255, 255, 255, 0.095)',
    iconBg: 'rgba(255, 255, 255, 0.045)',
    iconBorder: 'rgba(255, 255, 255, 0.14)',
    targetInk: '#E2E6ED',
    whaleInk: '#9DC0FF',
    whaleAlpha: 0.25,
    footDividerDashed: false,
    composerTray: true,
    composerBg: '#22242A',
    composerBorder: 'rgba(255, 255, 255, 0.13)',
    sendBg: 'rgba(122, 170, 255, 0.18)',
    sendInk: '#7AAAFF',
  },
}

let cachedGrainPatternCanvas: HTMLCanvasElement | null = null

function grainPatternCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  if (cachedGrainPatternCanvas !== null) return cachedGrainPatternCanvas
  const size = 96
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')
  if (!g) return null
  const imgData = g.createImageData(size, size)
  const data = imgData.data
  let seed = 0x9e3779b9
  for (let i = 0; i < data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const v = seed & 0xff
    data[i] = v
    data[i + 1] = v
    data[i + 2] = v
    data[i + 3] = 255
  }
  g.putImageData(imgData, 0, 0)
  cachedGrainPatternCanvas = c
  return c
}

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const normalized = text.replace(/\r?\n/g, ' ').trim()
  if (normalized === '') return []
  const lines: string[] = []
  let current = ''
  for (const ch of normalized) {
    const candidate = current + ch
    if (ctx.measureText(candidate).width <= maxWidth || current === '') {
      current = candidate
    } else {
      lines.push(current.trimEnd())
      current = ch === ' ' ? '' : ch
    }
  }
  if (current !== '') lines.push(current.trimEnd())
  return lines
}

function drawMarketLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const s = size / 36
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)

  const blueGrad = ctx.createLinearGradient(18, 5, 18, 31)
  blueGrad.addColorStop(0, '#69B9FF')
  blueGrad.addColorStop(1, '#324DE2')

  ctx.fillStyle = blueGrad
  roundedRectPath(ctx, 5, 5, 11, 11, 3)
  ctx.fill()

  ctx.save()
  ctx.globalAlpha = 0.88
  roundedRectPath(ctx, 20, 5, 11, 11, 3)
  ctx.fill()
  roundedRectPath(ctx, 5, 20, 11, 11, 3)
  ctx.fill()
  ctx.restore()

  const tealGrad = ctx.createLinearGradient(25.5, 18.2, 25.5, 32.04)
  tealGrad.addColorStop(0, '#45E7A4')
  tealGrad.addColorStop(1, '#05909D')
  ctx.fillStyle = tealGrad
  if (typeof Path2D !== 'undefined') {
    const sparkle = new Path2D(
      'M25.5 18.2C25.8 18.2 26.06 18.4 26.14 18.69L26.98 21.75C27.23 22.67 27.95 23.39 28.87 23.64L31.93 24.48C32.22 24.56 32.42 24.82 32.42 25.12C32.42 25.42 32.22 25.68 31.93 25.76L28.87 26.6C27.95 26.85 27.23 27.57 26.98 28.49L26.14 31.55C26.06 31.84 25.8 32.04 25.5 32.04C25.2 32.04 24.94 31.84 24.86 31.55L24.02 28.49C23.77 27.57 23.05 26.85 22.13 26.6L19.07 25.76C18.78 25.68 18.58 25.42 18.58 25.12C18.58 24.82 18.78 24.56 19.07 24.48L22.13 23.64C23.05 23.39 23.77 22.67 24.02 21.75L24.86 18.69C24.94 18.4 25.2 18.2 25.5 18.2Z',
    )
    ctx.fill(sparkle)
  } else {
    ctx.beginPath()
    ctx.arc(25.5, 25.1, 5.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawCodeWhaleWatermark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  alpha: number,
): void {
  if (typeof Path2D === 'undefined') return
  ctx.save()
  ctx.translate(x, y)
  const scaleX = width / 470
  const scaleY = height / 186
  ctx.scale(scaleX, scaleY)
  ctx.clip(new Path2D(WHALE_PATH))
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.font = `500 6.8px ${MONO_FONT}`
  ctx.textBaseline = 'alphabetic'
  let lineY = 11
  for (let i = 0; i < 24; i += 1) {
    const line = WHALE_CODE_LINES[i % WHALE_CODE_LINES.length]!
    const lineX = -((i * 29) % 85)
    ctx.fillText(`${line}   ${line}`, lineX, lineY)
    lineY += 7.6
  }
  ctx.restore()
}

function drawPostcardStampCluster(ctx: CanvasRenderingContext2D, rightEdgeX: number, topY: number, dateText: string): void {
  const stampW = 66
  const stampH = 76
  const stampX = rightEdgeX - stampW
  const stampY = topY
  const monthStamp = dateText.slice(0, 7).replace('-', '·') || '2026·12'

  // Circular postmark behind left edge of stamp
  ctx.save()
  ctx.translate(stampX - 20, stampY + 46)
  ctx.rotate((-14 * Math.PI) / 180)
  ctx.globalAlpha = 0.34
  ctx.strokeStyle = '#4176E6'
  ctx.lineWidth = 1
  ctx.setLineDash([2.5, 1.8])
  ctx.beginPath()
  ctx.arc(0, 0, 25, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.lineWidth = 0.8
  ctx.beginPath()
  ctx.arc(0, 0, 17.5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#4176E6'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `500 6.2px ${MONO_FONT}`
  ctx.fillText('DSH', 0, -3.5)
  ctx.font = `400 5.4px ${MONO_FONT}`
  ctx.fillText(monthStamp, 0, 4.5)
  ctx.restore()

  // Perforated stamp card
  ctx.save()
  ctx.shadowColor = 'rgba(35, 32, 26, 0.08)'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 3
  ctx.fillStyle = '#FFFFFF'
  roundedRectPath(ctx, stampX, stampY, stampW, stampH, 4)
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = 'rgba(65, 118, 230, 0.38)'
  ctx.lineWidth = 1
  ctx.setLineDash([2.5, 2])
  roundedRectPath(ctx, stampX, stampY, stampW, stampH, 4)
  ctx.stroke()
  ctx.setLineDash([])

  const frameGrad = ctx.createLinearGradient(0, stampY + 4, 0, stampY + stampH - 4)
  frameGrad.addColorStop(0, 'rgba(65, 118, 230, 0.07)')
  frameGrad.addColorStop(1, 'rgba(65, 118, 230, 0.02)')
  ctx.fillStyle = frameGrad
  ctx.fillRect(stampX + 4, stampY + 4, stampW - 8, stampH - 8)
  ctx.strokeStyle = 'rgba(65, 118, 230, 0.25)'
  ctx.lineWidth = 0.6
  ctx.strokeRect(stampX + 4, stampY + 4, stampW - 8, stampH - 8)

  drawMarketLogo(ctx, stampX + (stampW - 28) / 2, stampY + 13, 28)
  ctx.fillStyle = '#3159B8'
  ctx.font = `500 6.2px ${MONO_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('dsh-market-pro', stampX + stampW / 2, stampY + 58)
  ctx.restore()
}

function drawTitaniumChip(ctx: CanvasRenderingContext2D, rightEdgeX: number, topY: number, dateText: string, count: number): void {
  const chipW = 38
  const chipH = 27
  const chipX = rightEdgeX - chipW
  const chipY = topY + 2

  ctx.save()
  const chipGrad = ctx.createLinearGradient(chipX, chipY, chipX + chipW, chipY + chipH)
  chipGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)')
  chipGrad.addColorStop(1, 'rgba(255, 255, 255, 0.04)')
  ctx.fillStyle = chipGrad
  roundedRectPath(ctx, chipX, chipY, chipW, chipH, 6)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)'
  ctx.lineWidth = 0.8
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)'
  ctx.lineWidth = 0.75
  roundedRectPath(ctx, chipX + 5, chipY + 4.5, 28, 18, 3)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(chipX + 14, chipY + 4.5)
  ctx.lineTo(chipX + 14, chipY + 22.5)
  ctx.moveTo(chipX + 24, chipY + 4.5)
  ctx.lineTo(chipX + 24, chipY + 22.5)
  ctx.moveTo(chipX + 5, chipY + 10.5)
  ctx.lineTo(chipX + 14, chipY + 10.5)
  ctx.moveTo(chipX + 24, chipY + 10.5)
  ctx.lineTo(chipX + 33, chipY + 10.5)
  ctx.moveTo(chipX + 5, chipY + 16.5)
  ctx.lineTo(chipX + 14, chipY + 16.5)
  ctx.moveTo(chipX + 24, chipY + 16.5)
  ctx.lineTo(chipX + 33, chipY + 16.5)
  ctx.moveTo(chipX + 14, chipY + 13.5)
  ctx.lineTo(chipX + 24, chipY + 13.5)
  ctx.stroke()

  const year = dateText.slice(0, 4) || '2026'
  const serial = `DSH · ${year} · ${String(count).padStart(2, '0')}`
  ctx.fillStyle = '#81858C'
  ctx.font = `400 10.5px ${MONO_FONT}`
  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(serial, rightEdgeX, chipY + chipH + 18)
  ctx.restore()
}

function drawSendButton(ctx: CanvasRenderingContext2D, cx: number, cy: number, bg: string, ink: string): void {
  ctx.save()
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.arc(cx, cy, 14, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.65
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(cx, cy + 5)
  ctx.lineTo(cx, cy - 5)
  ctx.moveTo(cx - 4.2, cy - 0.8)
  ctx.lineTo(cx, cy - 5)
  ctx.lineTo(cx + 4.2, cy - 0.8)
  ctx.stroke()
  ctx.restore()
}

function drawRowIconTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  label: string,
  palette: ThemePalette,
  img?: HTMLImageElement,
): void {
  ctx.save()
  ctx.fillStyle = palette.iconBg
  roundedRectPath(ctx, x, y, size, size, 9)
  ctx.fill()
  ctx.strokeStyle = palette.iconBorder
  ctx.lineWidth = 0.75
  ctx.stroke()

  if (img !== undefined && img.complete && img.naturalWidth > 0) {
    const inset = 6
    const innerSize = size - inset * 2
    roundedRectPath(ctx, x + inset, y + inset, innerSize, innerSize, 5)
    ctx.clip()
    ctx.drawImage(img, x + inset, y + inset, innerSize, innerSize)
  } else {
    ctx.fillStyle = palette.inkPrimary
    ctx.font = `500 ${size >= 34 ? 13 : 11.5}px ${SANS_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(logoPlaceholderLetter(label), x + size / 2, y + size / 2 + 0.5)
  }
  ctx.restore()
}

function pillWidth(ctx: CanvasRenderingContext2D, text: string, font: string, padX: number): number {
  ctx.font = font
  return Math.ceil(ctx.measureText(text).width) + padX * 2
}

interface MeasuredColumnCell {
  readonly plugin: ShareCardPlugin
  readonly targetLines: readonly string[]
  readonly contentHeight: number
}

interface MeasuredRow {
  readonly left: MeasuredColumnCell
  readonly right?: MeasuredColumnCell
  readonly rowHeight: number
}

interface MeasuredLayout {
  readonly cardX: number
  readonly cardY: number
  readonly cardHeight: number
  readonly contentX: number
  readonly headerY: number
  readonly heroHeight: number
  readonly quoteLines: readonly string[]
  readonly rows: readonly MeasuredRow[]
  readonly iconSize: number
  readonly rowPadY: number
  readonly footerTopY: number
  readonly promptLines: readonly string[]
  readonly footerBoxHeight: number
  readonly totalHeight: number
  readonly twoColumn: boolean
  readonly colWidth: number
  readonly colGap: number
}

function measureLayout(
  ctx: CanvasRenderingContext2D,
  plugins: readonly ShareCardPlugin[],
  options: ShareCardOptions,
): MeasuredLayout {
  const cardX = STAGE_PAD
  const cardY = STAGE_PAD
  const contentX = cardX + CARD_PAD_X
  const headerY = cardY + 30
  const twoColumn = plugins.length > 12
  const colGap = twoColumn ? 16 : 0
  const colWidth = twoColumn ? (CONTENT_WIDTH - colGap) / 2 : CONTENT_WIDTH
  const iconSize = twoColumn ? 24 : 34
  const rowPadY = twoColumn ? 8 : 11

  const cleanNote = options.note.trim()
  let quoteLines: string[] = []
  if (cleanNote !== '') {
    ctx.font = `400 12.5px ${SANS_FONT}`
    quoteLines = wrapTextLines(ctx, cleanNote, CONTENT_WIDTH - 140).slice(0, 2)
  }

  let heroHeight = 76
  if (options.theme === 'postcard') heroHeight = Math.max(heroHeight, 84)
  if (quoteLines.length > 0) heroHeight += 8 + quoteLines.length * 18
  heroHeight += 28 // source attribution row
  heroHeight += 16 // breathing room before list divider

  const displayPlugins: readonly ShareCardPlugin[] = plugins.length > 0
    ? plugins
    : [{
        packageName: 'dsh-market-pro',
        title: options.english ? 'DSH Market Pro' : 'DSH 插件市场 Pro',
        tagline: options.english ? '30,000+ plugins · 100 skills · 200 MCPs' : '30,000+ 已核实插件 · 100 技能 · 200 MCP',
        category: options.english ? 'Marketplace' : '官方底座',
        installTarget: 'dsh-market-pro',
      }]

  const textGap = twoColumn ? 10 : 13
  const textColWidth = colWidth - iconSize - textGap
  const targetFontSize = twoColumn ? 10.6 : 11.8
  const targetLineHeight = twoColumn ? 14.5 : 17
  const line1Height = twoColumn ? 17 : 20
  ctx.font = `500 ${targetFontSize}px ${MONO_FONT}`

  const measureCell = (plugin: ShareCardPlugin): MeasuredColumnCell => {
    const targetLines = wrapTextLines(ctx, plugin.installTarget, textColWidth)
    const textHeight = line1Height + 2 + targetLines.length * targetLineHeight
    return {
      plugin,
      targetLines,
      contentHeight: Math.max(iconSize, textHeight),
    }
  }

  const rows: MeasuredRow[] = []
  if (twoColumn) {
    for (let i = 0; i < displayPlugins.length; i += 2) {
      const left = measureCell(displayPlugins[i]!)
      const rightPlugin = displayPlugins[i + 1]
      const right = rightPlugin !== undefined ? measureCell(rightPlugin) : undefined
      const innerHeight = Math.max(left.contentHeight, right?.contentHeight ?? 0)
      rows.push({
        left,
        ...(right !== undefined ? { right } : {}),
        rowHeight: innerHeight + rowPadY * 2,
      })
    }
  } else {
    for (const plugin of displayPlugins) {
      const left = measureCell(plugin)
      rows.push({
        left,
        rowHeight: left.contentHeight + rowPadY * 2,
      })
    }
  }

  const listHeight = rows.reduce((sum, row) => sum + row.rowHeight, 0)
  const footerTopY = headerY + heroHeight + listHeight + 6

  const guideText = options.includePrompt
    ? buildCardGuidePrompt(plugins.length, options.english)
    : (options.english
        ? 'Generated by DSH Market Pro · Create and share your own DSH plugin postcard'
        : '由 DSH 插件市场 Pro 生成 · 也可在已安装页面制作你的插件明信片')
  ctx.font = `400 11.6px ${SANS_FONT}`
  const promptMaxWidth = CONTENT_WIDTH - 56 - (PALETTES[options.theme].composerTray ? 34 : 0)
  const promptLines = wrapTextLines(ctx, guideText, promptMaxWidth)
  const promptHeight = Math.max(28, promptLines.length * 18.5)
  const footerInnerHeight = 22 + promptHeight
  const footerBoxHeight = PALETTES[options.theme].composerTray ? footerInnerHeight + 28 : footerInnerHeight + 14
  const cardBottomPad = 24
  const cardHeight = (footerTopY - cardY) + footerBoxHeight + cardBottomPad
  const totalHeight = cardY + cardHeight + STAGE_PAD

  return {
    cardX,
    cardY,
    cardHeight,
    contentX,
    headerY,
    heroHeight,
    quoteLines,
    rows,
    iconSize,
    rowPadY,
    footerTopY,
    promptLines,
    footerBoxHeight,
    totalHeight,
    twoColumn,
    colWidth,
    colGap,
  }
}

/**
 * Render the share card onto a target `<canvas>` at 2x Retina pixel resolution
 * and return its logical dimensions.
 */
export function renderShareCardCanvas(
  canvas: HTMLCanvasElement,
  plugins: readonly ShareCardPlugin[],
  options: ShareCardOptions,
  icons?: ReadonlyMap<string, HTMLImageElement>,
): { readonly logicalWidth: number; readonly logicalHeight: number } {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { logicalWidth: STAGE_WIDTH, logicalHeight: 600 }

  const palette = PALETTES[options.theme]
  const layout = measureLayout(ctx, plugins, options)
  const logicalWidth = STAGE_WIDTH
  const logicalHeight = Math.ceil(layout.totalHeight)

  canvas.width = logicalWidth * EXPORT_SCALE
  canvas.height = logicalHeight * EXPORT_SCALE
  ctx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0)

  // 1. Studio mat
  ctx.fillStyle = palette.mat
  ctx.fillRect(0, 0, logicalWidth, logicalHeight)

  // 2. Main tactile card body
  ctx.save()
  ctx.shadowColor = palette.shadowColor
  ctx.shadowBlur = 32
  ctx.shadowOffsetY = 14
  if (palette.cardBgEnd) {
    const grad = ctx.createLinearGradient(layout.cardX, layout.cardY, layout.cardX + CARD_WIDTH, layout.cardY + layout.cardHeight)
    grad.addColorStop(0, palette.cardBg)
    grad.addColorStop(0.5, palette.cardBgEnd)
    grad.addColorStop(1, palette.cardBg)
    ctx.fillStyle = grad
  } else {
    ctx.fillStyle = palette.cardBg
  }
  roundedRectPath(ctx, layout.cardX, layout.cardY, CARD_WIDTH, layout.cardHeight, palette.cardRadius)
  ctx.fill()
  ctx.restore()

  // Card interior clip for grain, sheen, and rim
  ctx.save()
  roundedRectPath(ctx, layout.cardX, layout.cardY, CARD_WIDTH, layout.cardHeight, palette.cardRadius)
  ctx.clip()

  if (options.theme === 'dark') {
    const sheen = ctx.createLinearGradient(layout.cardX, layout.cardY, layout.cardX + CARD_WIDTH, layout.cardY + 280)
    sheen.addColorStop(0.18, 'rgba(255, 255, 255, 0)')
    sheen.addColorStop(0.48, 'rgba(255, 255, 255, 0.045)')
    sheen.addColorStop(0.56, 'rgba(122, 170, 255, 0.038)')
    sheen.addColorStop(0.76, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = sheen
    ctx.fillRect(layout.cardX, layout.cardY, CARD_WIDTH, 320)
  }

  if (palette.grainAlpha > 0) {
    const grain = grainPatternCanvas()
    if (grain !== null) {
      const pattern = ctx.createPattern(grain, 'repeat')
      if (pattern !== null) {
        ctx.save()
        ctx.globalAlpha = palette.grainAlpha
        ctx.fillStyle = pattern
        ctx.fillRect(layout.cardX, layout.cardY, CARD_WIDTH, layout.cardHeight)
        ctx.restore()
      }
    }
  }

  // Code-text whale silhouette watermark inside hero open area
  const whaleX = options.theme === 'light' ? layout.contentX + 278 : layout.contentX + 266
  const whaleY = layout.headerY + 6
  drawCodeWhaleWatermark(ctx, whaleX, whaleY, 212, 84, palette.whaleInk, palette.whaleAlpha)
  ctx.restore()

  // Card outer border & top highlight rim
  ctx.save()
  ctx.strokeStyle = palette.cardBorder
  ctx.lineWidth = 1
  roundedRectPath(ctx, layout.cardX + 0.5, layout.cardY + 0.5, CARD_WIDTH - 1, layout.cardHeight - 1, palette.cardRadius)
  ctx.stroke()
  if (palette.innerRim) {
    ctx.strokeStyle = palette.innerRim
    ctx.lineWidth = 0.6
    roundedRectPath(ctx, layout.cardX + 10, layout.cardY + 10, CARD_WIDTH - 20, layout.cardHeight - 20, 13)
    ctx.stroke()
  }
  ctx.restore()

  // 3. Header section
  const rightEdgeX = layout.contentX + CONTENT_WIDTH
  if (options.theme === 'postcard') {
    drawPostcardStampCluster(ctx, rightEdgeX, layout.headerY, options.dateText)
  } else if (options.theme === 'dark') {
    drawTitaniumChip(ctx, rightEdgeX, layout.headerY, options.dateText, plugins.length)
  } else {
    ctx.fillStyle = palette.inkCaption
    ctx.font = `400 12px ${MONO_FONT}`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(options.dateText, rightEdgeX, layout.headerY + 34)
  }

  // Kicker
  let cursorY = layout.headerY + 10
  ctx.fillStyle = palette.inkCaption
  ctx.font = `400 10.5px ${MONO_FONT}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const kicker = options.theme === 'dark'
    ? 'DEEPSEEK HARNESS · TITANIUM'
    : options.theme === 'postcard'
      ? 'DEEPSEEK HARNESS · PLUGIN POSTCARD'
      : 'DEEPSEEK HARNESS · PLUGIN STACK'
  ctx.fillText(kicker, layout.contentX, cursorY)

  // Title + Count pill
  cursorY += 26
  const title = buildShareCardTitle(options.author, options.english)
  ctx.fillStyle = palette.inkPrimary
  ctx.font = `500 21px ${SANS_FONT}`
  const maxTitleWidth = CONTENT_WIDTH - 215
  let renderedTitle = title
  while (renderedTitle.length > 6 && ctx.measureText(renderedTitle).width > maxTitleWidth) {
    renderedTitle = `${renderedTitle.slice(0, -2)}…`
  }
  ctx.fillText(renderedTitle, layout.contentX, cursorY)
  const titleWidth = ctx.measureText(renderedTitle).width

  const countText = plugins.length > 0
    ? (options.english ? `${plugins.length} picks` : `${plugins.length} 款亲测`)
    : (options.english ? 'Market Pro' : '官方市场')
  const countFont = `500 11.5px ${SANS_FONT}`
  const cWidth = pillWidth(ctx, countText, countFont, 9)
  const pillX = layout.contentX + titleWidth + 10
  const pillY = cursorY - 17
  ctx.fillStyle = palette.accentPillBg
  roundedRectPath(ctx, pillX, pillY, cWidth, 22, 11)
  ctx.fill()
  ctx.fillStyle = palette.accentBlue
  ctx.font = countFont
  ctx.textBaseline = 'middle'
  ctx.fillText(countText, pillX + 9, pillY + 11.2)
  ctx.textBaseline = 'alphabetic'

  // Optional personal recommendation quote
  if (layout.quoteLines.length > 0) {
    cursorY += 22
    ctx.fillStyle = palette.inkSecondary
    ctx.font = `400 12.5px ${SANS_FONT}`
    for (const line of layout.quoteLines) {
      ctx.fillText(line, layout.contentX, cursorY)
      cursorY += 18
    }
    cursorY -= 12
  }

  // Attribution row: [logo] 来源于 DSH 插件市场 Pro [dsh-market-pro]
  cursorY += 23
  drawMarketLogo(ctx, layout.contentX, cursorY - 13, 17)
  let attrX = layout.contentX + 23
  const prefixText = options.english ? 'From ' : '来源于 '
  ctx.fillStyle = palette.inkSecondary
  ctx.font = `400 12px ${SANS_FONT}`
  ctx.fillText(prefixText, attrX, cursorY)
  attrX += ctx.measureText(prefixText).width

  const marketTitle = options.english ? 'DSH Market Pro' : 'DSH 插件市场 Pro'
  ctx.fillStyle = palette.inkPrimary
  ctx.font = `500 12px ${SANS_FONT}`
  ctx.fillText(marketTitle, attrX, cursorY)
  attrX += ctx.measureText(marketTitle).width + 7

  const pkgFont = `500 11px ${MONO_FONT}`
  const pkgW = pillWidth(ctx, 'dsh-market-pro', pkgFont, 7)
  ctx.fillStyle = palette.pkgBadgeBg
  roundedRectPath(ctx, attrX, cursorY - 13, pkgW, 18, 5)
  ctx.fill()
  ctx.fillStyle = palette.pkgBadgeInk
  ctx.font = pkgFont
  ctx.textBaseline = 'middle'
  ctx.fillText('dsh-market-pro', attrX + 7, cursorY - 3.8)
  ctx.textBaseline = 'alphabetic'

  // 4. Plugin list rows (1 column for <= 12 plugins, 2 columns when > 12)
  const drawCell = (cell: MeasuredColumnCell, cellX: number, rowTopY: number, rowHeight: number): void => {
    const textGap = layout.twoColumn ? 10 : 13
    const iconX = cellX
    const iconY = rowTopY + Math.round((rowHeight - layout.iconSize) / 2)
    drawRowIconTile(
      ctx,
      iconX,
      iconY,
      layout.iconSize,
      cell.plugin.title,
      palette,
      icons?.get(cell.plugin.packageName),
    )

    const textX = iconX + layout.iconSize + textGap
    const headY = rowTopY + layout.rowPadY + (layout.twoColumn ? 12 : 14)
    const cellRightX = cellX + layout.colWidth

    // Category on right (single-column mode only to keep 2-col crisp)
    let catWidth = 0
    if (!layout.twoColumn && cell.plugin.category !== '') {
      ctx.font = `400 11px ${SANS_FONT}`
      ctx.fillStyle = palette.inkCaption
      ctx.textAlign = 'right'
      ctx.fillText(cell.plugin.category, cellRightX, headY)
      catWidth = ctx.measureText(cell.plugin.category).width + 12
      ctx.textAlign = 'left'
    }

    const titleFont = `500 ${layout.twoColumn ? 12.8 : 14}px ${SANS_FONT}`
    ctx.font = titleFont
    ctx.fillStyle = palette.inkPrimary
    const maxHeadLeft = layout.colWidth - layout.iconSize - textGap - catWidth
    const maxTitleRatio = layout.twoColumn ? 0.98 : 0.72
    let rowTitle = cell.plugin.title
    while (rowTitle.length > 4 && ctx.measureText(rowTitle).width > maxHeadLeft * maxTitleRatio) {
      rowTitle = `${rowTitle.slice(0, -2)}…`
    }
    ctx.fillText(rowTitle, textX, headY)
    const rowTitleW = ctx.measureText(rowTitle).width

    if (!layout.twoColumn && cell.plugin.tagline !== '') {
      const sepX = textX + rowTitleW + 6
      const remaining = maxHeadLeft - rowTitleW - 14
      if (remaining > 36) {
        ctx.fillStyle = palette.inkCaption
        ctx.font = `400 12px ${SANS_FONT}`
        ctx.fillText('·', sepX, headY)
        let tagText = cell.plugin.tagline
        while (tagText.length > 2 && ctx.measureText(tagText).width > remaining) {
          tagText = `${tagText.slice(0, -2)}…`
        }
        ctx.fillStyle = palette.inkTertiary
        ctx.fillText(tagText, sepX + 10, headY)
      }
    }

    // Complete monospace installTarget (never truncated so Vision OCR stays 100% accurate)
    ctx.fillStyle = palette.targetInk
    ctx.font = `500 ${layout.twoColumn ? 10.6 : 11.8}px ${MONO_FONT}`
    let targetY = headY + (layout.twoColumn ? 15.5 : 18)
    for (const line of cell.targetLines) {
      ctx.fillText(line, textX, targetY)
      targetY += layout.twoColumn ? 14.5 : 17
    }
  }

  let rowTopY = layout.headerY + layout.heroHeight
  for (const row of layout.rows) {
    ctx.save()
    ctx.strokeStyle = palette.divider
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.moveTo(layout.contentX, rowTopY)
    ctx.lineTo(rightEdgeX, rowTopY)
    ctx.stroke()
    ctx.restore()

    drawCell(row.left, layout.contentX, rowTopY, row.rowHeight)
    if (row.right !== undefined) {
      const dividerX = layout.contentX + layout.colWidth + layout.colGap / 2
      ctx.save()
      ctx.strokeStyle = palette.divider
      ctx.lineWidth = 0.6
      ctx.beginPath()
      ctx.moveTo(dividerX, rowTopY + 8)
      ctx.lineTo(dividerX, rowTopY + row.rowHeight - 8)
      ctx.stroke()
      ctx.restore()

      drawCell(row.right, layout.contentX + layout.colWidth + layout.colGap, rowTopY, row.rowHeight)
    }

    rowTopY += row.rowHeight
  }

  // 5. Bottom guide footer (dashed postcard foot or Composer tray)
  const footY = layout.footerTopY
  if (palette.composerTray) {
    ctx.save()
    if (options.theme === 'light') {
      ctx.shadowColor = 'rgba(15, 17, 21, 0.08)'
      ctx.shadowBlur = 18
      ctx.shadowOffsetY = 6
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)'
      ctx.shadowBlur = 20
      ctx.shadowOffsetY = 8
    }
    ctx.fillStyle = palette.composerBg
    roundedRectPath(ctx, layout.contentX, footY, CONTENT_WIDTH, layout.footerBoxHeight, 20)
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.strokeStyle = palette.composerBorder
    ctx.lineWidth = 0.75
    roundedRectPath(ctx, layout.contentX + 0.5, footY + 0.5, CONTENT_WIDTH - 1, layout.footerBoxHeight - 1, 20)
    ctx.stroke()
    ctx.restore()
  } else {
    ctx.save()
    ctx.strokeStyle = 'rgba(35, 32, 26, 0.14)'
    ctx.lineWidth = 1
    ctx.setLineDash([3.5, 3])
    ctx.beginPath()
    ctx.moveTo(layout.contentX, footY)
    ctx.lineTo(rightEdgeX, footY)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()
  }

  const innerPadX = palette.composerTray ? 17 : 0
  const innerTopY = footY + (palette.composerTray ? 22 : 20)
  const footLeftX = layout.contentX + innerPadX
  const footRightX = rightEdgeX - innerPadX

  const hookText = options.includePrompt
    ? (options.english
        ? 'Get the same setup · Send to DSH chat to install all'
        : '复刻同款 · 发给 DSH 对话框，一键安装全部插件')
    : (options.english
        ? 'Created with DSH Market Pro · Make your own plugin card'
        : '由 DSH 插件市场 Pro 生成 · 制作你的插件明信片')
  ctx.fillStyle = palette.accentBlue
  ctx.font = `500 12px ${SANS_FONT}`
  ctx.textAlign = 'left'
  ctx.fillText(hookText, footLeftX, innerTopY)

  ctx.fillStyle = palette.inkCaption
  ctx.font = `400 11px ${MONO_FONT}`
  ctx.textAlign = 'right'
  ctx.fillText(`dsh-market-pro.com · ${options.dateText}`, footRightX, innerTopY)
  ctx.textAlign = 'left'

  let promptY = innerTopY + 21
  ctx.fillStyle = options.theme === 'dark' ? '#CFD3D6' : palette.inkSecondary
  ctx.font = `400 11.6px ${SANS_FONT}`
  for (const line of layout.promptLines) {
    ctx.fillText(line, footLeftX, promptY)
    promptY += 18.5
  }

  const sendCenterY = innerTopY + 10 + (layout.promptLines.length * 18.5) / 2
  drawSendButton(ctx, footRightX - 14, sendCenterY, palette.sendBg, palette.sendInk)

  return { logicalWidth, logicalHeight }
}

/**
 * Preload CORS-safe plugin icons (`data:` URIs or CORS-enabled HTTPS URLs).
 * Icons that fail or lack CORS permission are omitted so canvas export never taints.
 */
export async function loadSafePluginIcons(
  plugins: readonly ShareCardPlugin[],
): Promise<ReadonlyMap<string, HTMLImageElement>> {
  const loaded = new Map<string, HTMLImageElement>()
  if (typeof Image === 'undefined') return loaded

  const tasks = plugins.map(async (plugin) => {
    const src = plugin.icon?.trim()
    if (!src) return
    if (!src.startsWith('data:') && !src.startsWith('https://')) return
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image()
      let settled = false
      const done = (result: HTMLImageElement | null): void => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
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
    if (img !== null) loaded.set(plugin.packageName, img)
  })

  await Promise.all(tasks)
  return loaded
}

/**
 * Render the card to a 2x Retina PNG Blob with embedded `iTXt` JSON metadata.
 */
export async function exportShareCardPngBlob(
  plugins: readonly ShareCardPlugin[],
  options: ShareCardOptions,
  icons?: ReadonlyMap<string, HTMLImageElement>,
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  renderShareCardCanvas(canvas, plugins, options, icons)
  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) reject(new Error('canvas export returned null'))
      else resolve(blob)
    }, 'image/png')
  })
  const rawBytes = new Uint8Array(await rawBlob.arrayBuffer())
  const metadata = buildShareMetadataPayload(plugins, options)
  const withMeta = injectPngITextChunk(rawBytes, SHARE_ITXT_KEYWORD, metadata)
  const buffer = withMeta.buffer.slice(withMeta.byteOffset, withMeta.byteOffset + withMeta.byteLength) as ArrayBuffer
  return new Blob([buffer], { type: 'image/png' })
}
