/**
 * Stand-in for `@deepseek-ai/dsh-client-ui-primitives` in tests that bundle a
 * client module with esbuild only to transform JSX. Production resolves the
 * real package from the host's module table; these tests never render it.
 */
import { cloneElement, forwardRef, isValidElement, type ReactElement, type ReactNode } from 'react'

type Props = { children?: ReactNode } & Record<string, unknown>

const passthrough = ({ children }: Props) => <>{children}</>
const icon = () => null

export const Button = forwardRef<HTMLButtonElement, Props>(function Button({ children, onClick, disabled, className, 'aria-label': ariaLabel }, ref) {
  return <button ref={ref} type="button" className={className as string | undefined} aria-label={ariaLabel as string | undefined} disabled={disabled as boolean | undefined} onClick={onClick as (() => void) | undefined}>{children}</button>
})
export const Switch = ({ checked, disabled, label, onChange }: Props) => (
  <input
    type="checkbox"
    role="switch"
    aria-label={label as string | undefined}
    aria-checked={Boolean(checked)}
    checked={Boolean(checked)}
    disabled={Boolean(disabled)}
    onChange={() => (onChange as ((next: boolean) => void) | undefined)?.(!checked)}
  />
)
export const Menu = ({ anchor, open, items, onSelect }: {
  anchor?: ReactNode
  open?: boolean
  items?: readonly { id: string; label?: ReactNode }[]
  onSelect?: (id: string) => void
}) => (
  <>
    {anchor}
    {open && items?.map(item => (
      <button key={item.id} type="button" role="menuitem" onClick={() => onSelect?.(item.id)}>
        {item.label}
      </button>
    ))}
  </>
)
export const Modal = ({ open, children }: { open: boolean; children?: ReactNode }) => (open ? <>{children}</> : null)
export const Tooltip = ({ label, children }: Props) => (
  typeof label === 'string' && label !== '' && isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, { 'data-tooltip': label })
    : <>{children}</>
)
export const StateDot = icon
export const TextShimmer = passthrough
export const IconChevronDownOutlineRegular = icon
export const IconChevronRightOutlineMedium = icon
export const IconCloseOutlineRegular = icon
export const IconInfoOutlineRegular = icon
