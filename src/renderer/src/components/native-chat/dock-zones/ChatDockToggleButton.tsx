import { SidebarSimple as PanelRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

export function ChatDockToggleButton({
  placement,
  onClick
}: {
  placement: 'chat' | 'new-session' | 'terminal' | 'dock'
  onClick: React.MouseEventHandler<HTMLButtonElement>
}): React.JSX.Element {
  const t = useTranslate()
  const hide = placement === 'dock'
  const label = hide
    ? t('components.native-chat.sidePanel.hide', 'Hide side panel')
    : t('components.native-chat.sidePanel.toggle', 'Side panel')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant={placement === 'terminal' ? 'pane-title' : 'chat-tool'}
          size="icon-sm"
          className={cn(
            'active:scale-none active:bg-control-ghost-selected!',
            // Match the dock's px-2.5 including the chromeless header's 2px inset.
            placement === 'chat' && 'mr-[calc(var(--spacing)*2.5-2px)]'
          )}
          aria-label={label}
          aria-pressed={hide ? undefined : false}
          onClick={onClick}
        >
          <PanelRight className="size-4 -scale-x-100" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
