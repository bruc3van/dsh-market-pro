import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Guard hook for dialogs with an active background-capable or critical task:
 * prevents accidental backdrop/Escape dismissal while `busy` is true and surfaces
 * a temporary inline hint explaining why the modal stayed open.
 */
export function useBusyModalGuard(
  busy: boolean,
  durationMs = 2600,
): {
  readonly guardHintVisible: boolean
  readonly notifyBlockedClose: () => void
} {
  const [guardHintVisible, setGuardHintVisible] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!busy) {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      setGuardHintVisible(false)
    }
  }, [busy])

  useEffect(() => () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const notifyBlockedClose = useCallback(() => {
    if (!busy) return
    setGuardHintVisible(true)
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      setGuardHintVisible(false)
    }, durationMs)
  }, [busy, durationMs])

  return { guardHintVisible, notifyBlockedClose }
}
