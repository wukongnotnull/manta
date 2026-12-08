import React from 'react'
import { Bot } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { HideSidebarMenu, SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from './sidebar-nav-controls'

const LazySidebarBotsSection = lazyWithRetry(() =>
  import('@/components/bots/SidebarBotsSection').then((module) => ({
    default: module.SidebarBotsSection
  }))
)

type SidebarBotsNavButtonProps = {
  open: boolean
  onOpen: () => void
  onHide: () => void
}

export function SidebarBotsNavButton({
  open,
  onOpen,
  onHide
}: SidebarBotsNavButtonProps): React.JSX.Element {
  const t = useTranslate()

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <button
          type="button"
          onClick={onOpen}
          aria-expanded={open}
          className={cn(
            'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] font-medium tracking-tight transition-colors',
            open
              ? 'bg-worktree-sidebar-accent text-worktree-sidebar-accent-foreground'
              : 'text-worktree-sidebar-foreground/60 hover:bg-worktree-sidebar-foreground/8'
          )}
        >
          <Bot
            className={cn('size-4 shrink-0', !open && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME)}
            strokeWidth={open ? 2.25 : 1.75}
          />
          <span className="flex-1">{t('bots.section.title', 'Bots')}</span>
        </button>
      </ContextMenuTrigger>
      <HideSidebarMenu onHide={onHide} />
    </ContextMenu>
  )
}

export function SidebarBotsDialog({
  open,
  onOpenChange
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent surface="panel" className="max-w-md overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>{t('bots.section.title', 'Bots')}</DialogTitle>
        </DialogHeader>
        <div className="flex max-h-[70vh] min-h-[260px] flex-col overflow-hidden py-2">
          <React.Suspense fallback={null}>
            <LazySidebarBotsSection onOpenBot={() => onOpenChange(false)} />
          </React.Suspense>
        </div>
      </DialogContent>
    </Dialog>
  )
}
