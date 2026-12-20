import { Check, Star } from 'lucide-react'
import { AgentVariantIcon } from '@/components/agent/icons/AgentVariantIcon'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { isTuiAgent } from '../../../../../../../shared/agent-launch/catalog/tui-agent-config'
import { getStarredModelShortcutPrefix } from './native-chat-starred-models'

export function NativeChatMultiColumnModelRow({
  agent,
  showAgentIcon,
  label,
  detail,
  description,
  selected,
  highlighted = false,
  disabled,
  starred,
  shortcutNumber,
  onSelect,
  onHighlight,
  onToggleStar
}: {
  agent: string
  /** Where rows of several agents mix; one agent's own list is named by the rail. */
  showAgentIcon?: boolean
  label: string
  detail?: string
  description?: string
  selected: boolean
  /** Keyboard cursor row; hover reports back so mouse and keys share one highlight. */
  highlighted?: boolean
  disabled?: boolean
  starred: boolean
  shortcutNumber?: number | null
  onSelect: () => void
  onHighlight?: () => void
  onToggleStar: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const prefix = getStarredModelShortcutPrefix()

  return (
    <div
      data-current={selected || undefined}
      data-model-row=""
      data-highlighted={highlighted || undefined}
      onMouseEnter={onHighlight}
      className={cn(
        'group/model-row flex h-8 w-full shrink-0 items-center gap-1 rounded-md px-2 text-xs transition-colors',
        selected || highlighted
          ? 'bg-accent text-accent-foreground'
          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        disabled && 'opacity-50'
      )}
    >
      <button
        type="button"
        disabled={disabled}
        title={description}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2 text-left outline-none disabled:cursor-not-allowed"
      >
        {showAgentIcon && isTuiAgent(agent) ? (
          <AgentVariantIcon agent={agent} size={15} className="shrink-0" />
        ) : null}
        <span className="truncate font-medium text-foreground">{label}</span>
        {detail ? <span className="truncate text-2xs text-muted-foreground">{detail}</span> : null}
        {selected ? <Check className="size-3.5 shrink-0 text-foreground" aria-hidden /> : null}
      </button>

      <button
        type="button"
        aria-label={
          starred
            ? t('components.native-chat.modelPicker.unstarModel', 'Remove {{model}} from starred', {
                model: label
              })
            : t('components.native-chat.modelPicker.starModel', 'Star {{model}}', {
                model: label
              })
        }
        aria-pressed={starred}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          event.stopPropagation()
          onToggleStar()
        }}
        className={cn(
          'grid size-5 shrink-0 place-items-center rounded transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-ring',
          starred
            ? 'text-foreground opacity-100'
            : 'text-muted-foreground opacity-0 group-hover/model-row:opacity-100 focus-visible:opacity-100 hover:text-foreground',
          selected && !starred && 'opacity-70'
        )}
      >
        <Star className={cn('size-3.5', starred && 'fill-current')} />
      </button>

      {shortcutNumber ? (
        <ShortcutKeyCombo
          keys={[prefix === '⌘' ? '⌘' : 'Ctrl', String(shortcutNumber)]}
          size="compact"
          className="shrink-0 gap-0.5"
          keyCapClassName="border-0 bg-muted px-1 py-0.5 font-sans text-3xs leading-none"
          separatorClassName="text-3xs text-muted-foreground"
        />
      ) : null}
    </div>
  )
}
