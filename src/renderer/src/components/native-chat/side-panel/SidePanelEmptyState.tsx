import type { Icon } from '@phosphor-icons/react'
import { cn } from '@/lib/class-names'

export function SidePanelEmptyState({
  icon: Icon,
  title,
  body,
  wide = false,
  children
}: {
  icon: Icon
  title: string
  body?: string
  wide?: boolean
  children?: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
      <Icon className="mb-1.5 size-5 text-chat-hint" />
      <div className="text-sm font-medium text-chat-foreground-strong">{title}</div>
      {body ? (
        <p
          className={cn(
            'm-0 text-xs leading-relaxed text-chat-hint',
            wide ? 'max-w-64' : 'max-w-60'
          )}
        >
          {body}
        </p>
      ) : null}
      {children}
    </div>
  )
}
