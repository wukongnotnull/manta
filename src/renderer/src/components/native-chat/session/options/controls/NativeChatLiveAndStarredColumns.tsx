import { useCallback, useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { structuredAgentLabel } from '@/lib/agent-session/launch/structured-agent-session-launch-label'
import { useLegacyModelsExpanded } from '../../../../agent/use-legacy-models-expanded'
import type {
  SessionOptionDescriptor,
  SessionOptionValue
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import {
  nativeChatModelPillLabel,
  nativeChatSessionChoiceLabel,
  nativeChatSessionOptionActionLabel
} from '../../../../../../../shared/native-chat/input/session-options/native-chat-session-option-labels'
import { nativeChatModelDuplicateNameDetails } from '../../../../../../../shared/native-chat/input/session-options/native-chat-model-duplicate-names'
import {
  nativeChatModelSearchMatcher,
  nativeChatModelSearchText
} from '../../../../../../../shared/native-chat/input/session-options/native-chat-model-search'
import { sayNativeChatSessionOptionTranslated as say } from './native-chat-session-option-labels-text'
import { NativeChatSessionOptionWriteGroup } from './NativeChatSessionOptionWriteGroup'
import type { NativeChatHarnessSwitchControl } from '../structured/use-native-chat-harness-switch'
import { NativeChatMultiColumnModelRow } from './NativeChatMultiColumnModelRow'
import { NativeChatModelReasoningColumn } from './NativeChatModelReasoningColumn'
import { useStarredChatModels, type StarredChatModel } from './native-chat-starred-models'
import { useNativeChatModelListHighlight } from './use-native-chat-model-list-highlight'

export function NativeChatLiveAndStarredColumns({
  autoFocusSearch = false,
  mode,
  installedAgents,
  harnessSwitch,
  model,
  modelReason,
  options,
  pendingIds,
  onSetLiveOption,
  onAction,
  onNotePick,
  effortWriteAllowed,
  onPickAgentModel
}: {
  /** Focus the search input on mount, after a pointer pane pick. */
  autoFocusSearch?: boolean
  mode: 'favorites' | 'live'
  /** Starred models of agents this host lacks stay saved but aren't listed. */
  installedAgents: ReadonlySet<string>
  harnessSwitch: NativeChatHarnessSwitchControl
  model: SessionOptionDescriptor
  modelReason: string | null
  options: readonly SessionOptionDescriptor[]
  pendingIds: ReadonlySet<string>
  onSetLiveOption: (descriptor: SessionOptionDescriptor, value: SessionOptionValue) => void
  onAction: (descriptor: SessionOptionDescriptor) => void
  onNotePick: () => void
  effortWriteAllowed?: (descriptor: SessionOptionDescriptor, value: SessionOptionValue) => boolean
  onPickAgentModel: (item: StarredChatModel) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [query, setQuery] = useState('')
  const focusSearchRef = useCallback(
    (node: HTMLInputElement | null) => {
      if (node && autoFocusSearch) {
        node.focus({ preventScroll: true })
      }
    },
    [autoFocusSearch]
  )
  const { starredModels, isStarred, getShortcutNumber, toggleStarred } = useStarredChatModels()

  const currentLiveModel =
    model.kind.type === 'select' ? (model.fallbackModel ?? model.kind.currentValue) : undefined
  const liveChoices = model.kind.type === 'select' ? model.kind.choices : []
  const [legacyExpanded, toggleLegacy] = useLegacyModelsExpanded(
    liveChoices.some((choice) => choice.value === currentLiveModel && choice.legacy)
  )

  const matcher = nativeChatModelSearchMatcher(query)
  const listedLiveChoices = liveChoices.filter(
    (choice) => Boolean(matcher) || !choice.hidden || choice.value === currentLiveModel
  )
  const duplicateDetails = nativeChatModelDuplicateNameDetails(listedLiveChoices, (choice) =>
    nativeChatSessionChoiceLabel(choice, say)
  )
  const visibleLiveChoices = listedLiveChoices.filter((choice) => {
    if (!matcher && choice.legacy && !legacyExpanded) {
      return false
    }
    if (!matcher) {
      return true
    }
    const label = nativeChatSessionChoiceLabel(choice, say)
    return matcher(nativeChatModelSearchText([choice.value, label, choice.description ?? '']))
  })
  const legacyCount = listedLiveChoices.filter((choice) => Boolean(choice.legacy)).length
  const visibleStarred = starredModels.filter(
    (item) =>
      installedAgents.has(item.agent) &&
      (!matcher ||
        matcher(
          nativeChatModelSearchText([
            item.agent,
            item.model,
            item.label ?? '',
            structuredAgentLabel(item.agent)
          ])
        ))
  )
  const liveModelShortLabel = nativeChatModelPillLabel(model, say)
  const writing = [model, ...options].some((row) => pendingIds.has(row.id))

  const showingSelectList = mode === 'favorites' || (model.kind.type === 'select' && !model.action)
  const pickRow = (index: number): void => {
    if (mode === 'favorites') {
      const item = visibleStarred[index]
      if (!item || harnessSwitch.switching) {
        return
      }
      onNotePick()
      if (item.agent === harnessSwitch.activeAgent) {
        onSetLiveOption(model, item.model)
      } else {
        onPickAgentModel(item)
      }
      return
    }
    const choice = visibleLiveChoices[index]
    if (!choice || !model.settable || harnessSwitch.switching) {
      return
    }
    onSetLiveOption(model, choice.value)
  }
  const preferredIndex =
    mode === 'favorites'
      ? visibleStarred.findIndex((item) =>
          harnessSwitch.pendingSwitch !== null
            ? harnessSwitch.pendingSwitch.agent === item.agent &&
              harnessSwitch.pickedTargetSelection?.options?.model === item.model
            : harnessSwitch.activeAgent === item.agent && currentLiveModel === item.model
        )
      : visibleLiveChoices.findIndex(
          (choice) => !harnessSwitch.pendingSwitch && choice.value === currentLiveModel
        )
  const highlight = useNativeChatModelListHighlight({
    rowCount:
      mode === 'favorites'
        ? visibleStarred.length
        : showingSelectList
          ? visibleLiveChoices.length
          : 0,
    preferredIndex,
    query,
    onPick: pickRow
  })

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border/70 px-3 focus-within:border-primary">
          <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            ref={focusSearchRef}
            type="text"
            cmdk-input=""
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={highlight.onKeyDown}
            placeholder={t('components.native-chat.composer.searchModels', 'Search models…')}
            className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>

        {mode === 'favorites' ? (
          <NativeChatSessionOptionWriteGroup
            busy={writing}
            className="flex max-h-80 flex-1 flex-col gap-0.5 overflow-y-auto p-1.5 scrollbar-sleek"
          >
            {visibleStarred.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                {!matcher
                  ? t(
                      'components.native-chat.modelPicker.noFavorites',
                      'Click ☆ beside any model to pin it here.'
                    )
                  : t(
                      'components.native-chat.composer.noModelsMatch',
                      'No models match your search.'
                    )}
              </div>
            ) : (
              visibleStarred.map((item, index) => {
                const selected =
                  harnessSwitch.pendingSwitch !== null
                    ? harnessSwitch.pendingSwitch.agent === item.agent &&
                      harnessSwitch.pickedTargetSelection?.options?.model === item.model
                    : harnessSwitch.activeAgent === item.agent && currentLiveModel === item.model
                const label = item.label ?? item.model
                return (
                  <NativeChatMultiColumnModelRow
                    key={`${item.agent}::${item.model}`}
                    agent={item.agent}
                    showAgentIcon
                    label={label}
                    detail={structuredAgentLabel(item.agent)}
                    selected={selected}
                    highlighted={index === highlight.highlightedIndex}
                    disabled={harnessSwitch.switching}
                    starred
                    shortcutNumber={getShortcutNumber(item.agent, item.model)}
                    onSelect={() => {
                      onNotePick()
                      if (item.agent === harnessSwitch.activeAgent) {
                        onSetLiveOption(model, item.model)
                      } else {
                        onPickAgentModel(item)
                      }
                    }}
                    onHighlight={() => highlight.highlightRow(index)}
                    onToggleStar={() => toggleStarred(item)}
                  />
                )
              })
            )}
          </NativeChatSessionOptionWriteGroup>
        ) : model.kind.type === 'select' && !model.action ? (
          <NativeChatSessionOptionWriteGroup
            busy={writing}
            className="flex max-h-80 flex-1 flex-col gap-0.5 overflow-y-auto p-1.5 scrollbar-sleek"
          >
            {!model.settable && modelReason ? (
              <div className="px-2 py-1 text-xs text-muted-foreground">{modelReason}</div>
            ) : null}
            {visibleLiveChoices.length === 0 ? (
              <div className="px-2.5 py-6 text-center text-xs text-muted-foreground">
                {t('components.native-chat.composer.noModelsMatch', 'No models match your search.')}
              </div>
            ) : (
              visibleLiveChoices.map((choice, index) => {
                const label = nativeChatSessionChoiceLabel(choice, say)
                const selected = !harnessSwitch.pendingSwitch && choice.value === currentLiveModel
                return (
                  <NativeChatMultiColumnModelRow
                    key={choice.value}
                    agent={harnessSwitch.activeAgent}
                    label={label}
                    detail={duplicateDetails.get(choice.value)}
                    description={choice.description}
                    selected={selected}
                    highlighted={index === highlight.highlightedIndex}
                    disabled={!model.settable || harnessSwitch.switching}
                    starred={isStarred(harnessSwitch.activeAgent, choice.value)}
                    shortcutNumber={getShortcutNumber(harnessSwitch.activeAgent, choice.value)}
                    onSelect={() => onSetLiveOption(model, choice.value)}
                    onHighlight={() => highlight.highlightRow(index)}
                    onToggleStar={() =>
                      toggleStarred({
                        agent: harnessSwitch.activeAgent,
                        model: choice.value,
                        label
                      })
                    }
                  />
                )
              })
            )}
            {legacyCount > 0 && !matcher ? (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={toggleLegacy}
                className="mt-0.5 flex h-7 w-full items-center px-2 text-left text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {legacyExpanded
                  ? t('components.native-chat.modelPicker.showLess', 'Show less')
                  : t('components.native-chat.modelPicker.showMore', 'Show more')}
              </button>
            ) : null}
          </NativeChatSessionOptionWriteGroup>
        ) : (
          <NativeChatSessionOptionWriteGroup
            busy={pendingIds.has(model.id)}
            className="flex flex-1 flex-col p-2"
          >
            {modelReason && !model.settable ? (
              <div className="px-2 py-1 text-xs text-muted-foreground">{modelReason}</div>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={!model.settable}
              className="w-full justify-start"
              onClick={() => onAction(model)}
            >
              {nativeChatSessionOptionActionLabel(model, say)}
            </Button>
          </NativeChatSessionOptionWriteGroup>
        )}
      </div>

      <NativeChatModelReasoningColumn
        options={options}
        modelShortLabel={liveModelShortLabel}
        pendingIds={pendingIds}
        busy={writing}
        effortWriteAllowed={effortWriteAllowed}
        onSet={onSetLiveOption}
      />
    </div>
  )
}
