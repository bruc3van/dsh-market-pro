import type { TelemetryHostKind } from '../contract.ts'

export function detectClientHostKind(): TelemetryHostKind {
  try {
    const win = globalThis as unknown as {
      dshDesktop?: unknown
      __TAURI__?: unknown
      __TAURI_INTERNALS__?: unknown
      process?: { versions?: { electron?: string } }
    }
    const ua = typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string' ? navigator.userAgent : ''
    if (
      win.dshDesktop !== undefined
      || win.__TAURI__ !== undefined
      || win.__TAURI_INTERNALS__ !== undefined
      || (typeof win.process?.versions?.electron === 'string' && win.process.versions.electron !== '')
      || /Electron|DSHDesktop|Tauri/i.test(ua)
    ) {
      return 'desktop'
    }
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      return 'web'
    }
  } catch {
    /* Fall through to other. */
  }
  return 'other'
}

export function isWindowsDesktopHost(desktopOverride?: boolean): boolean {
  const ua = typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string' ? navigator.userAgent : ''
  if (!/Windows/i.test(ua)) return false
  if (desktopOverride !== undefined) return desktopOverride
  return detectClientHostKind() === 'desktop'
}
