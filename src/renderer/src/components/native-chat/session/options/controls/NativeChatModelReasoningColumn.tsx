import { Check, ChevronRight } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type {
  SessionOptionDescriptor,
  SessionOptionValue
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import {
  nativeChatSessionChoiceLabel,
  nativeChatSessionOptionLabel,
  selectedNativeChatChoice
} from '../../../../../../../shared/native-chat/input/session-options/native-chat-session-option-labels'
import { sayNativeChatSessionOptionTranslated as say } from './native-chat-session-option-labels-text'
import { AGENT_CHAT_PERMISSION_MODE_OPTION_ID } from '../../../../../../../shared/agent-launch/permissions/agent-chat-permission-mode'
import { NativeChatSessionOptionWriteGroup } from './NativeChatSessionOptionWriteGroup'

export function NativeChatModelReasoningColumn({
  options,
  modelShortLabel,
  pendingIds,
  disabled = false,
  busy = false,
  effortWriteAllowed,
  onSet
}: {
  options: readonly SessionOptionDescriptor[]
  modelShortLabel?: string | null
  pendingIds?: ReadonlySet<string>
  disabled?: boolean
  /** A live option write is in flight; reject picks without disabling the focused control. */
  busy?: boolean
  effortWriteAllowed?: (descriptor: SessionOptionDescriptor, value: SessionOptionValue) => boolean
  onSet: (descriptor: SessionOptionDescriptor, value: SessionOptionValue) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const filtered = options.filter(
    (option) =>
      option.id !== AGENT_CHAT_PERMISSION_MODE_OPTION_ID && option.id !== 'interactionMode'
  )
  const effort = filtered.find(
    (option) =>
      (option.id === 'effort' || option.category === 'thought_level') &&
      option.kind.type === 'select' &&
      option.kind.choices.length > 0
  )
  const secondaryOptions = filtered.filter((option) => option.id !== effort?.id)

  if (!effort && secondaryOptions.length === 0) {
    return null
  }

  const writeBusy = busy || filtered.some((option) => pendingIds?.has(option.id))

  return (
    <NativeChatSessionOptionWriteGroup
      busy={writeBusy}
      className="scrollbar-sleek flex min-h-0 w-40 shrink-0 flex-col overflow-y-auto border-l border-border/70"
    >
      {effort && effort.kind.type === 'select' ? (
        <>
          <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-border/60 px-3 text-xs text-muted-foreground">
            <span className="font-medium">
              {t('components.native-chat.modelPicker.reasoning', 'Reasoning')}
            </span>
            {modelShortLabel ? (
              <span className="max-w-20 truncate text-2xs">{modelShortLabel}</span>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col gap-0.5 p-1.5">
            {effort.kind.choices
              .filter((choice) => !choice.hidden || choice.value === effort.kind.currentValue)
              .map((choice) => {
                const active = choice.value === effort.kind.currentValue
                const writable =
                  effort.settable || effortWriteAllowed?.(effort, choice.value) === true
                const itemDisabled = disabled || !writable
                return (
                  <Button
                    key={choice.value}
                    type="button"
                    variant="hit-zone"
                    size="inlineInherit"
                    disabled={itemDisabled}
                    aria-disabled={itemDisabled || writeBusy || undefined}
                    data-current={active || undefined}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      if (!writeBusy) {
                        onSet(effort, choice.value)
                      }
                    }}
                    className="w-full"
                  >
                    <span
                      className={cn(
                        'flex h-7 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
                        active
                          ? 'bg-accent font-medium text-accent-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      )}
                    >
                      <span className="truncate">
                        {nativeChatSessionChoiceLabel(choice, say, effort.id)}
                      </span>
                      {active ? <Check className="size-3.5 shrink-0" aria-hidden /> : null}
                    </span>
                  </Button>
                )
              })}
          </div>
        </>
      ) : null}

      {secondaryOptions.length > 0 ? (
        <div className="mt-auto flex shrink-0 flex-col divide-y divide-border/60 border-t border-border/60">
          {secondaryOptions.map((descriptor) => {
            const rowDisabled = disabled || !descriptor.settable
            const label = nativeChatSessionOptionLabel(descriptor, say)
            if (descriptor.kind.type === 'boolean') {
              const current = descriptor.kind.currentValue
              return (
                <label
                  key={descriptor.id}
                  className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="truncate text-muted-foreground">{label}</span>
                  <Switch
                    size="compact"
                    disabled={rowDisabled}
                    aria-disabled={rowDisabled || writeBusy || undefined}
                    checked={current}
                    onCheckedChange={(next) => {
                      if (!writeBusy) {
                        onSet(descriptor, next)
                      }
                    }}
                  />
                </label>
              )
            }
            if (descriptor.kind.type === 'select' && descriptor.kind.choices.length > 0) {
              const choices = descriptor.kind.choices
              const activeChoice = selectedNativeChatChoice(descriptor)
              const activeLabel = activeChoice
                ? nativeChatSessionChoiceLabel(activeChoice, say, descriptor.id)
                : descriptor.kind.currentValue
              const activeIdx = choices.findIndex((c) => c.value === descriptor.kind.currentValue)
              const nextChoice = choices[(activeIdx + 1) % choices.length]
              return (
                <Button
                  key={descriptor.id}
                  type="button"
                  variant="hit-zone"
                  size="inlineInherit"
                  disabled={rowDisabled || !nextChoice}
                  aria-disabled={rowDisabled || writeBusy || !nextChoice || undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (nextChoice && !writeBusy) {
                      onSet(descriptor, nextChoice.value)
                    }
                  }}
                  className="w-full"
                >
                  <span className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50">
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-2xs text-muted-foreground">{label}</span>
                      <span className="truncate text-xs font-medium text-foreground">
                        {activeLabel}
                      </span>
                    </span>
                    <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  </span>
                </Button>
              )
            }
            return null
          })}
        </div>
      ) : null}
    </NativeChatSessionOptionWriteGroup>
  )
}
