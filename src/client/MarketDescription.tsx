import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import { watchElementClipping } from './clipping.ts'

function useClippedText(text: string, className: string) {
  const ref = useRef<HTMLParagraphElement | null>(null)
  const [clipped, setClipped] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (el === null) return
    return watchElementClipping(el, setClipped)
  }, [text, className])
  return { ref, clipped }
}

export function MarketCardText({
  text,
  className,
  role,
  maxWidth = 320,
}: {
  text: string
  className: string
  role?: 'alert' | 'status'
  maxWidth?: number
}): ReactElement {
  const { ref, clipped } = useClippedText(text, className)
  return (
    <Tooltip label={text} side="top" portal openOnClick maxWidth={maxWidth} disabled={!clipped}>
      <p
        ref={ref}
        role={role}
        className={className}
        data-clipped={clipped ? 'true' : undefined}
        tabIndex={clipped ? 0 : undefined}
      >
        {text}
      </p>
    </Tooltip>
  )
}

export function MarketDescription({ text }: { text: string }): ReactElement {
  const { ref, clipped } = useClippedText(text, 'dsh_market_desc')
  return (
    <Tooltip label={text} side="top" portal openOnClick maxWidth={320} disabled={!clipped}>
      <p
        ref={ref}
        className="dsh_market_desc"
        data-clipped={clipped ? 'true' : undefined}
        tabIndex={clipped ? 0 : undefined}
      >
        {text}
      </p>
    </Tooltip>
  )
}

export function MarketFullDescription({ text }: { text: string }): ReactElement {
  return <p className="dsh_market_desc">{text}</p>
}
