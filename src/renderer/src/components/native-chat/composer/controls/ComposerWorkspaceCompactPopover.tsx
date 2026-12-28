import React, { useState } from 'react'
import { CaretDown, Folder, GitBranch, HardDrives as Server } from '@phosphor-icons/react'
import { WorktreeSplitIcon } from '@/components/icons/WorktreeSplitIcon'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

export function ComposerWorkspacePopoverRow({
  label,
  children
}: {
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex min-h-7 items-center justify-between gap-2 rounded-md px-2 py-0.5">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <div className="flex min-w-0 items-center justify-end">{children}</div>
    </div>
  )
}

export function ComposerWorkspacePopoverRows({
  host,
  folder,
  worktree,
  branch
}: {
  host?: React.ReactNode
  folder?: React.ReactNode
  worktree?: React.ReactNode
  branch?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      {host ? (
        <ComposerWorkspacePopoverRow
          label={t('components.native-chat.composerWorkspace.host', 'Host')}
        >
          {host}
        </ComposerWorkspacePopoverRow>
      ) : null}
      {folder ? (
        <ComposerWorkspacePopoverRow
          label={t('components.native-chat.composerWorkspace.folder', 'Folder')}
        >
          {folder}
        </ComposerWorkspacePopoverRow>
      ) : null}
      {worktree ? (
        <ComposerWorkspacePopoverRow
          label={t('components.native-chat.composerWorkspace.worktree', 'Worktree')}
        >
          {worktree}
        </ComposerWorkspacePopoverRow>
      ) : null}
      {branch ? (
        <ComposerWorkspacePopoverRow
          label={t('components.native-chat.composerWorkspace.branch', 'Branch')}
        >
          {branch}
        </ComposerWorkspacePopoverRow>
      ) : null}
    </>
  )
}

export function ComposerWorkspaceCompactPopover({
  isRemoteHost = false,
  primaryLabel,
  secondaryLabel,
  secondaryKind = 'branch',
  ariaLabel,
  tooltip,
  renderContent
}: {
  isRemoteHost?: boolean
  primaryLabel: string
  secondaryLabel?: string | null
  secondaryKind?: 'branch' | 'worktree'
  ariaLabel: string
  tooltip?: string
  renderContent: () => React.ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useState(false)

  const triggerButton = (
    <Button
      type="button"
      variant="ghost-muted-disclosure"
      size="xs"
      data-composer-workspace-compact-trigger=""
      aria-label={ariaLabel}
      className="min-w-0 max-w-full shrink justify-start"
    >
      {isRemoteHost ? (
        <Server className="size-3.5 shrink-0" aria-hidden />
      ) : (
        <Folder className="size-3.5 shrink-0" aria-hidden />
      )}
      <span className="min-w-0 truncate">{primaryLabel}</span>
      {secondaryLabel ? (
        <>
          <span className="shrink-0 opacity-45" aria-hidden>
            ·
          </span>
          {secondaryKind === 'branch' ? (
            <GitBranch className="size-3 shrink-0 opacity-75" aria-hidden />
          ) : (
            <WorktreeSplitIcon className="size-3 shrink-0 opacity-75" />
          )}
          <span
            className={cn(
              'min-w-0 max-w-28 truncate',
              secondaryKind === 'branch' && 'font-mono text-2xs'
            )}
          >
            {secondaryLabel}
          </span>
        </>
      ) : null}
      <CaretDown className="size-3 shrink-0 opacity-60" aria-hidden />
    </Button>
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {tooltip && !open ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4}>
            {tooltip}
          </TooltipContent>
        </Tooltip>
      ) : (
        <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
      )}
      {open ? (
        <PopoverContent
          tone="menu"
          align="start"
          side="top"
          sideOffset={6}
          data-composer-workspace-compact-popover=""
          className="w-64"
          // Why: nested host/project/worktree/branch pickers portal to body; interacting inside them must keep this panel open.
          onInteractOutside={(event) => {
            const target = event.target
            if (
              target instanceof Element &&
              target.closest('[data-slot="popover-content"], [data-slot="dropdown-menu-content"]')
            ) {
              event.preventDefault()
            }
          }}
        >
          <div className="flex flex-col gap-0.5">{renderContent()}</div>
        </PopoverContent>
      ) : null}
    </Popover>
  )
}
