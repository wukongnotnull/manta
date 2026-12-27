import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import type {
  AgentPickerEntry,
  AgentPickerModel
} from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'
import { agentPickerModels } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker-catalog'
import { structuredModelEfforts } from '../../../../../../../shared/agent-session/options/model-catalog/structured-agent-session-discovered-model'
import {
  nativeChatModelSearchMatcher,
  nativeChatModelSearchText
} from '../../../../../../../shared/native-chat/input/session-options/native-chat-model-search'
import { nativeChatSessionChoiceLabel } from '../../../../../../../shared/native-chat/input/session-options/native-chat-session-option-labels'
import { sayNativeChatSessionOptionTranslated as say } from './native-chat-session-option-labels-text'
import { entrySetupLabel } from '../../../../agent/launch-menu/agent-menu-row-presentation'
import { agentLaunchSetupCatalogState } from '../../../../agent/agent-launch-setup-option-rows'
import { demandAgentPickerModelEfforts } from '../../../../agent/agent-launch-picker-acquisition'
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'

export type PickModel = (
  entry: AgentPickerEntry,
  modelId: string | undefined,
  effort?: string
) => void

function menuStatus(
  entry: AgentPickerEntry,
  t: ReturnType<typeof useTranslate>
): string | undefined {
  if (entry.catalog.unavailable?.reason === 'notSignedIn') {
    return t('components.native-chat.usage.signedOut', 'Not signed in')
  }
  if (entry.catalog.unavailable?.reason === 'cliMissing') {
    return t('auto.components.tab.bar.QuickLaunchButton.chatNotInstalled', 'Not installed')
  }
  return entrySetupLabel(entry, t)
}

function ModelSearchInput({
  value,
  onValueChange
}: {
  value: string
  onValueChange: (value: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <input
      ref={inputRef}
      type="text"
      value={value}
      aria-label={t('components.native-chat.composer.searchModels', 'Search models…')}
      placeholder={t('components.native-chat.composer.searchModels', 'Search models…')}
      onChange={(event) => onValueChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.stopPropagation()
          if (!event.nativeEvent.isComposing) {
            event.preventDefault()
            const menu = event.currentTarget.closest('[data-slot="dropdown-menu-sub-content"]')
            const rows = [
              ...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([data-disabled])') ??
                [])
            ]
            rows[event.key === 'ArrowDown' ? 0 : rows.length - 1]?.focus()
          }
          return
        }
        if (
          event.nativeEvent.isComposing ||
          event.key.length === 1 ||
          ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
        ) {
          event.stopPropagation()
        }
      }}
      className="h-8 w-full border-b border-menu-separator bg-transparent px-2.5 text-xs text-foreground outline-none placeholder:text-muted-foreground"
    />
  )
}

function EffortMenuItems({
  entry,
  modelRow,
  selectedModel,
  selectedEffort,
  disabled,
  onPick
}: {
  entry: AgentPickerEntry
  modelRow: AgentPickerModel
  selectedModel: boolean
  selectedEffort?: string
  disabled: boolean
  onPick: PickModel
}): React.JSX.Element {
  const t = useTranslate()
  const efforts = structuredModelEfforts(modelRow)
  const loading = modelRow.effortsKnown === false && efforts.length === 0
  const checkedEffort = selectedModel ? (selectedEffort ?? modelRow.defaultEffort) : undefined
  return (
    <>
      <DropdownMenuLabel>
        <span className="block truncate">
          {t('components.native-chat.modelPicker.reasoning', 'Reasoning')} · {modelRow.label}
        </span>
      </DropdownMenuLabel>
      {loading ? (
        <DropdownMenuItem disabled>
          {t('agentPicker.loadingModels', 'Loading models…')}
        </DropdownMenuItem>
      ) : efforts.length === 0 ? (
        <DropdownMenuItem disabled>{say('noEffortLevels')}</DropdownMenuItem>
      ) : (
        efforts.map((choice) => {
          const checked = choice.value === checkedEffort
          return (
            <DropdownMenuItem
              key={choice.value}
              disabled={disabled}
              onSelect={() => onPick(entry, modelRow.id, choice.value)}
            >
              <span className="min-w-0 flex-1 truncate">
                {nativeChatSessionChoiceLabel(choice, say, 'effort')}
              </span>
              {checked ? <Check className="ml-auto size-3.5 shrink-0" aria-hidden /> : null}
            </DropdownMenuItem>
          )
        })
      )}
    </>
  )
}

function CascadeModelRow({
  entry,
  modelRow,
  selected,
  selectedEffort,
  disabled,
  onPick
}: {
  entry: AgentPickerEntry
  modelRow: AgentPickerModel
  selected: boolean
  selectedEffort?: string
  disabled: boolean
  onPick: PickModel
}): React.JSX.Element {
  const efforts = structuredModelEfforts(modelRow)
  const unknownEfforts = modelRow.effortsKnown === false
  const hasEffortMenu = efforts.length > 0 || unknownEfforts
  const demandEfforts = useCallback(() => {
    if (unknownEfforts && entry.ownerKey) {
      demandAgentPickerModelEfforts(entry.ownerKey, entry.agent, modelRow.id)
    }
  }, [entry, modelRow.id, unknownEfforts])

  if (!hasEffortMenu) {
    return (
      <DropdownMenuItem disabled={disabled} onSelect={() => onPick(entry, modelRow.id)}>
        <span className="min-w-0 flex-1 truncate">{modelRow.label}</span>
        {selected ? <Check className="ml-auto size-3.5 shrink-0" aria-hidden /> : null}
      </DropdownMenuItem>
    )
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger
        disabled={disabled}
        onPointerMove={demandEfforts}
        onFocus={demandEfforts}
      >
        <span className="min-w-0 flex-1 truncate">{modelRow.label}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        collisionPadding={8}
        alignOffset={-5}
        className="flex min-w-44 max-w-64 flex-col"
      >
        <EffortMenuItems
          entry={entry}
          modelRow={modelRow}
          selectedModel={selected}
          selectedEffort={selectedEffort}
          disabled={disabled}
          onPick={onPick}
        />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

function AgentModelSubmenu({
  entry,
  selectedAgent,
  selectedModel,
  selectedEffort,
  disabled,
  onPick
}: {
  entry: AgentPickerEntry
  selectedAgent: boolean
  selectedModel?: string
  selectedEffort?: string
  disabled: boolean
  onPick: PickModel
}): React.JSX.Element {
  const t = useTranslate()
  const [query, setQuery] = useState('')
  const models = useMemo(() => agentPickerModels(entry, 'chat'), [entry])
  const rows = useMemo(() => {
    const listed =
      selectedModel && !models.some((candidate) => candidate.id === selectedModel)
        ? [
            ...models,
            {
              id: selectedModel,
              label: selectedModel,
              isDefault: false,
              efforts: []
            } satisfies AgentPickerModel
          ]
        : models
    const matcher = nativeChatModelSearchMatcher(query)
    return listed.filter((candidate) => {
      if (candidate.hidden && candidate.id !== selectedModel && !matcher) {
        return false
      }
      return matcher
        ? matcher(
            nativeChatModelSearchText([candidate.id, candidate.label, candidate.description ?? ''])
          )
        : true
    })
  }, [models, query, selectedModel])
  const catalog = agentLaunchSetupCatalogState(entry, models, selectedModel, 'chat', t)
  return (
    <DropdownMenuSubContent
      variant="picker"
      collisionPadding={8}
      alignOffset={-5}
      className="w-80 max-w-[calc(100vw-1rem)]"
    >
      <ModelSearchInput value={query} onValueChange={setQuery} />
      <div
        className="scrollbar-sleek flex flex-col gap-0.5 overflow-y-auto p-1"
        style={{ maxHeight: 'min(420px, calc(100vh - 10rem))' }}
      >
        {rows.length === 0 ? (
          <DropdownMenuItem disabled>
            {query
              ? t('components.native-chat.composer.noModelsMatch', 'No models match your search.')
              : (catalog.catalogMessage ??
                t('agentPicker.catalogEmpty', '{{agent}} has no available models.', {
                  agent: entry.label
                }))}
          </DropdownMenuItem>
        ) : (
          rows.map((candidate) => (
            <CascadeModelRow
              key={candidate.id}
              entry={entry}
              modelRow={candidate}
              selected={selectedAgent && candidate.id === selectedModel}
              selectedEffort={selectedEffort}
              disabled={disabled}
              onPick={onPick}
            />
          ))
        )}
      </div>
    </DropdownMenuSubContent>
  )
}

export function HarnessAgentMenu({
  entry,
  selectedAgent,
  selectedModel,
  selectedEffort,
  disabled,
  onPick
}: {
  entry: AgentPickerEntry
  selectedAgent: boolean
  selectedModel?: string
  selectedEffort?: string
  disabled: boolean
  onPick: PickModel
}): React.JSX.Element {
  const t = useTranslate()
  const status = menuStatus(entry, t)
  const models = useMemo(() => agentPickerModels(entry, 'chat'), [entry])
  if (status) {
    return (
      <DropdownMenuItem disabled>
        <span className="min-w-0 flex-1 truncate">{entry.label}</span>
        <span className="ml-auto max-w-28 truncate text-xs text-muted-foreground">{status}</span>
      </DropdownMenuItem>
    )
  }
  if (models.length === 0) {
    return (
      <DropdownMenuItem disabled={disabled} onSelect={() => onPick(entry, undefined)}>
        <span className="min-w-0 flex-1 truncate">{entry.label}</span>
        {selectedAgent && !selectedModel ? (
          <Check className="ml-auto size-3.5 shrink-0" aria-hidden />
        ) : null}
      </DropdownMenuItem>
    )
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger disabled={disabled}>
        <span className="min-w-0 flex-1 truncate">{entry.label}</span>
      </DropdownMenuSubTrigger>
      <AgentModelSubmenu
        entry={entry}
        selectedAgent={selectedAgent}
        selectedModel={selectedModel}
        selectedEffort={selectedEffort}
        disabled={disabled}
        onPick={onPick}
      />
    </DropdownMenuSub>
  )
}
