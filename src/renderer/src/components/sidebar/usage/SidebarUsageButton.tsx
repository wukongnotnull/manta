import React, { useState } from 'react'
import { Gauge } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useLatchedOpen } from '@/app-shell/root-surfaces/use-latched-open'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useSidebarAgentUsage } from './use-sidebar-agent-usage'
import { SidebarUsagePopoverContent } from './SidebarUsagePopoverContent'

const COLLISION_PADDING = { top: 8, right: 8, bottom: 8, left: 8 } as const

export function SidebarUsageButton({
  projectScoped = false,
  defaultOpen = false
}: {
  projectScoped?: boolean
  /** Fixture/testing hook to render the popover initially open. */
  defaultOpen?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(defaultOpen)
  const [tooltipOpen, setTooltipOpen] = useState(false)
  const hasOpened = useLatchedOpen(open)
  const controller = useSidebarAgentUsage(open)

  const handleOpenChange = (nextOpen: boolean): void => {
    setOpen(nextOpen)
    if (nextOpen) {
      setTooltipOpen(false)
      controller.recordUsageOpen()
    }
  }

  const label = t('sidebar.usage.title', 'Agent usage')
  const warningHint =
    controller.worstHealthTone === 'urgent'
      ? t('sidebar.usage.urgentHint', 'Near limit')
      : controller.worstHealthTone === 'warning'
        ? t('sidebar.usage.warningHint', 'High usage')
        : null

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip open={tooltipOpen && !open} onOpenChange={setTooltipOpen}>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost-muted-disclosure"
              size="icon-xs"
              data-testid="sidebar-usage-button"
              aria-label={warningHint ? `${label} (${warningHint})` : label}
              className="group/usage relative"
            >
              <Gauge className="size-3.5" aria-hidden="true" />
              {controller.worstHealthTone ? (
                <span
                  data-sidebar-usage-dot={controller.worstHealthTone}
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute top-[3.5px] right-[3px] size-1 rounded-full ring-1 ring-worktree-sidebar transition-shadow group-hover/usage:ring-accent group-aria-expanded/usage:ring-accent',
                    controller.worstHealthTone === 'urgent'
                      ? 'bg-destructive/85'
                      : 'bg-status-warning'
                  )}
                />
              ) : null}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          <span>{label}</span>
          {warningHint ? <span className="ml-1.5 opacity-75">· {warningHint}</span> : null}
        </TooltipContent>
      </Tooltip>

      {hasOpened ? (
        <PopoverContent
          wheelScroll
          side="top"
          align="end"
          sideOffset={8}
          collisionPadding={COLLISION_PADDING}
          aria-label={label}
          data-sidebar-hover-hold=""
          data-testid="sidebar-usage-popover"
          className="w-74 max-w-[calc(100vw-1rem)]"
        >
          <SidebarUsagePopoverContent
            controller={controller}
            projectScoped={projectScoped}
            onClose={() => setOpen(false)}
          />
        </PopoverContent>
      ) : null}
    </Popover>
  )
}
