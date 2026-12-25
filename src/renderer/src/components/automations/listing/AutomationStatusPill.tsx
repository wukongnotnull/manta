import React from 'react'
import { cn } from '@/lib/class-names'

export type AutomationStatusPillTone = 'success' | 'error' | 'neutral' | 'working' | 'warning'

function toneClass(tone: AutomationStatusPillTone): string {
  switch (tone) {
    case 'success':
      return 'bg-status-success-background text-status-success'
    case 'error':
      return 'bg-destructive/10 text-destructive'
    case 'neutral':
      return 'bg-control-secondary text-muted-foreground'
    case 'working':
      return 'bg-workspace-status-progress/15 text-[color-mix(in_srgb,var(--workspace-status-progress)_80%,var(--foreground))]'
    case 'warning':
      return 'bg-status-warning-background text-status-warning-text'
  }
}

/** The card's last-run/state pill: a compact rounded chip in the prototype's pillstatus language. */
export function AutomationStatusPill({
  tone,
  children,
  title,
  onClick,
  className
}: {
  tone: AutomationStatusPillTone
  children: React.ReactNode
  title?: string
  /** Pills with an action (a failed run opening its history) render as buttons. */
  onClick?: (event: React.MouseEvent) => void
  className?: string
}): React.JSX.Element {
  const pillClass = cn(
    'inline-flex h-[18px] max-w-44 shrink-0 items-center gap-1 rounded-full px-[7px] text-[10.5px] font-medium',
    toneClass(tone),
    onClick && 'cursor-pointer transition-colors hover:brightness-95 dark:hover:brightness-110',
    className
  )
  const content = <span className="min-w-0 truncate">{children}</span>
  if (onClick) {
    return (
      // oxlint-disable-next-line manta/shared-controls -- a clickable status pill reuses the static pill chrome at caption scale, below every shared button size.
      <button type="button" title={title} className={pillClass} onClick={onClick}>
        {content}
      </button>
    )
  }
  return (
    <span title={title} className={pillClass}>
      {content}
    </span>
  )
}
