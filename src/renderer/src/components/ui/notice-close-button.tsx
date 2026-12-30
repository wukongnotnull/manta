import { X } from '@phosphor-icons/react'
import { cn } from '@/lib/class-names'

/** Shared borderless ghost dismiss button for toasts and corner notification cards. */
export function NoticeCloseButton({
  label,
  disabled,
  inline = false,
  onClick,
  className
}: {
  label: string
  disabled?: boolean
  /** Places the button in normal flex flow instead of pinning it to the card's top-right corner. */
  inline?: boolean
  onClick: () => void
  className?: string
}): React.JSX.Element {
  return (
    <button
      type="button"
      data-close-button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        !inline && 'absolute top-2 right-2 z-10',
        'grid size-5 shrink-0 cursor-pointer place-items-center rounded-sm border-0 bg-transparent text-[var(--notice-description)] opacity-65 shadow-none transition-[opacity,color,background-color] duration-75 ease-out hover:bg-[var(--notice-accent)] hover:text-[var(--notice-accent-foreground)] hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:shadow-control-focus disabled:pointer-events-none disabled:opacity-35',
        className
      )}
    >
      <X className="size-3" aria-hidden="true" />
    </button>
  )
}
