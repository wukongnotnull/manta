import { CaretDown as ChevronDown, SlidersHorizontal } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { PopoverTrigger } from '@/components/ui/popover'
import { DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { AgentVariantIcon } from '@/components/agent/icons/AgentVariantIcon'
import { AgentTypeIcon } from '@/components/agent/icons/agent-type-icon'
import { isTuiAgent } from '../../../../../../../shared/agent-launch/catalog/tui-agent-config'

export function NativeChatSessionOptionPickerTrigger({
  triggerRef,
  ...props
}: {
  agentIcon?: string | null
  /** The logo that stands in for the whole label in a compact toolbar. */
  compactAgentIcon?: string | null
  /** The selected agent name, shown beside the model when composer width allows. */
  agentLabel?: string | null
  modelLabel: string
  /** The options' values, shown after the model; empty when there are none to show. */
  optionsLabel: string
  accessibleName: string
  ariaDescription?: string | null
  tooltipLabel: string
  disabled: boolean
  disabledReason: string | null
  dispatched: boolean
  triggerRef: React.Ref<HTMLButtonElement>
  onKeyDown: React.KeyboardEventHandler<HTMLButtonElement>
  /** Which overlay primitive owns the button. */
  triggerKind?: 'popover' | 'dropdown'
}): React.JSX.Element {
  const t = useTranslate()
  const button = (
    <Button
      ref={triggerRef}
      type="button"
      variant="ghost"
      size="xs"
      aria-label={props.accessibleName}
      aria-description={props.ariaDescription || undefined}
      aria-disabled={props.disabled || undefined}
      className="max-w-full group-data-[detail=true]/toolbar:max-w-none group-data-[detail=false]/toolbar:max-w-64"
      onClick={(event) => {
        if (props.disabled) {
          event.preventDefault()
        }
      }}
      onKeyDown={(event) => {
        if (props.disabled) {
          if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
            event.preventDefault()
          }
          return
        }
        props.onKeyDown(event)
      }}
    >
      {/* Why: -mx-0.5 keeps the px-1.5 inset a direct svg child used to give xs buttons. */}
      <span data-composer-label className="-mx-0.5 flex min-w-0 items-center gap-1">
        <span className="truncate text-chat-foreground">{props.modelLabel}</span>
        {props.agentLabel ? (
          <span data-composer-detail className="inline-flex shrink-0 items-center gap-1">
            <span aria-hidden>·</span>
            <span>{props.agentLabel}</span>
          </span>
        ) : null}
        {props.optionsLabel ? (
          <>
            {props.agentLabel ? (
              <span data-composer-detail aria-hidden className="shrink-0">
                ·
              </span>
            ) : null}
            <span className="shrink-0">{props.optionsLabel}</span>
          </>
        ) : null}
        <ChevronDown className="size-3 shrink-0" />
      </span>
      <span data-composer-compact-icon aria-hidden className="-mx-0.5 hidden size-3.5 shrink-0">
        <span className="grid size-full place-items-center">
          {!props.compactAgentIcon ? (
            <SlidersHorizontal className="size-3.5" />
          ) : isTuiAgent(props.compactAgentIcon) ? (
            <AgentVariantIcon agent={props.compactAgentIcon} size={14} className="size-3.5" />
          ) : (
            <AgentTypeIcon agentType={props.compactAgentIcon} size={14} className="size-3.5" />
          )}
        </span>
      </span>
    </Button>
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {props.triggerKind === 'dropdown' ? (
          <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
        ) : (
          <PopoverTrigger asChild>{button}</PopoverTrigger>
        )}
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        <div className="space-y-0.5">
          <div className="line-clamp-2 max-w-64 break-words">{props.tooltipLabel}</div>
          {props.disabledReason ? <div>{props.disabledReason}</div> : null}
          {props.dispatched ? (
            <div>
              {t(
                'components.native-chat.composer.sentNotConfirmed',
                'Sent to the agent — not confirmed'
              )}
            </div>
          ) : null}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}
