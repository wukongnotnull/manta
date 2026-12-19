import { Settings, Star } from 'lucide-react'
import { AgentVariantIcon } from '@/components/agent/icons/AgentVariantIcon'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { TuiAgent } from '../../../../../../../shared/agent-launch/catalog/tui-agent'
import type { AgentPickerEntry } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'

export type NativeChatModelPickerPaneId = 'favorites' | TuiAgent

export function NativeChatAgentPickerRail({
  entries,
  selectedPane,
  hasFavorites,
  onSelectPane,
  onManageAgents
}: {
  entries: readonly AgentPickerEntry[]
  selectedPane: NativeChatModelPickerPaneId | null
  hasFavorites: boolean
  onSelectPane: (pane: NativeChatModelPickerPaneId, viaPointer: boolean) => void
  onManageAgents: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const manageLabel = t('auto.components.tab.bar.QuickLaunchButton.348a04c1ad', 'Agent settings…')
  const favoritesLabel = t('components.native-chat.modelPicker.favorites', 'Starred models')
  const favoritesSelected = selectedPane === 'favorites'

  return (
    <TooltipProvider skipDelayDuration={250}>
      <div
        role="tablist"
        aria-orientation="vertical"
        aria-label={t('agentPicker.agents', 'Agents')}
        className="flex w-11 shrink-0 flex-col items-center border-r border-border/70 py-1.5"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            return
          }
          const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')]
          const index = event.target instanceof HTMLElement ? tabs.indexOf(event.target) : -1
          if (index < 0) {
            return
          }
          const move = (next: number): void => {
            event.preventDefault()
            event.stopPropagation()
            tabs[(next + tabs.length) % tabs.length]?.focus()
          }
          if (event.key === 'ArrowDown') {
            move(index + 1)
          } else if (event.key === 'ArrowUp') {
            move(index - 1)
          } else if (event.key === 'Home') {
            move(0)
          } else if (event.key === 'End') {
            move(tabs.length - 1)
          }
        }}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            {/* oxlint-disable-next-line manta/shared-controls -- rail-owned roving tabindex tablist: pointer down must keep focus out of the rail so the search input keeps it, which the shared Tabs composition does not express. */}
            <button
              type="button"
              role="tab"
              tabIndex={favoritesSelected ? 0 : -1}
              aria-selected={favoritesSelected}
              aria-label={favoritesLabel}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => onSelectPane('favorites', event.detail > 0)}
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                favoritesSelected
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <Star
                className={cn('size-[17px]', (favoritesSelected || hasFavorites) && 'fill-current')}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent side="left" sideOffset={6}>
            {favoritesLabel}
          </TooltipContent>
        </Tooltip>

        <div aria-hidden className="my-1.5 h-px w-6 shrink-0 bg-border/70" />

        <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-0.5 overflow-y-auto scrollbar-sleek">
          {entries.map((entry) => {
            const selected = selectedPane === entry.agent
            const missing = entry.surfaces.length === 0
            return (
              <Tooltip key={entry.agent}>
                <TooltipTrigger asChild>
                  {/* oxlint-disable-next-line manta/shared-controls -- rail-owned roving tabindex tablist: pointer down must keep focus out of the rail so the search input keeps it, which the shared Tabs composition does not express. */}
                  <button
                    type="button"
                    role="tab"
                    tabIndex={selected ? 0 : -1}
                    aria-selected={selected}
                    aria-label={entry.label}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => onSelectPane(entry.agent, event.detail > 0)}
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-md outline-none transition-[color,background-color,opacity] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                      selected
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                      missing && (selected ? 'opacity-65' : 'opacity-40 hover:opacity-70')
                    )}
                  >
                    <AgentVariantIcon agent={entry.agent} size={18} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="left" sideOffset={6}>
                  {entry.label}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={manageLabel}
              onClick={onManageAgents}
              className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <Settings className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="left" sideOffset={6}>
            {manageLabel}
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  )
}
