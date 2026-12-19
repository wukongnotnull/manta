import { useCallback, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { AgentLaunchInstallPrompt } from '../../../../agent/AgentLaunchInstallPrompt'
import { useAgentPickerSetup } from '../../../../agent/agent-launch-picker-drafts'
import { useAgentLaunchSetupState } from '../../../../agent/agent-launch-setup-state'
import { agentLaunchSetupModelRows } from '../../../../agent/agent-launch-setup-option-rows'
import { useLegacyModelsExpanded } from '../../../../agent/use-legacy-models-expanded'
import type { TuiAgent } from '../../../../../../../shared/agent-launch/catalog/tui-agent'
import type {
  AgentPickerDraft,
  AgentPickerDraftOwner,
  AgentPickerEntry
} from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'
import { applyAgentPickerEdit } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker-edits'
import {
  nativeChatModelSearchMatcher,
  nativeChatModelSearchText
} from '../../../../../../../shared/native-chat/input/session-options/native-chat-model-search'
import type { NativeChatComposerPickedSwitch } from './native-chat-harness-switcher-options'
import { nativeChatHarnessSwitchPick } from './native-chat-harness-switch-pick'
import { NativeChatMultiColumnModelRow } from './NativeChatMultiColumnModelRow'
import { NativeChatModelReasoningColumn } from './NativeChatModelReasoningColumn'
import { useStarredChatModels } from './native-chat-starred-models'
import { useNativeChatModelListHighlight } from './use-native-chat-model-list-highlight'

function pendingDraftForEntry(
  entry: AgentPickerEntry,
  pendingSwitch: NativeChatComposerPickedSwitch | null | undefined
): AgentPickerDraft | undefined {
  if (!pendingSwitch) {
    return undefined
  }
  const options: Record<string, string> = {}
  if (pendingSwitch.effort) {
    options.effort = pendingSwitch.effort
  }
  if (pendingSwitch.fastMode) {
    options.fastMode = pendingSwitch.fastMode
  }
  if (pendingSwitch.serviceTier) {
    options.serviceTier = pendingSwitch.serviceTier
  }
  return {
    agent: entry.agent,
    surface: 'chat',
    choices: {
      ...(pendingSwitch.model ? { model: pendingSwitch.model } : {}),
      ...(Object.keys(options).length > 0 ? { options } : {})
    }
  }
}

export function NativeChatOtherAgentColumns({
  autoFocusSearch = false,
  entry,
  draftScope,
  pendingSwitch,
  disabled,
  onCommit
}: {
  /** Focus the search input on mount, after a pointer pane pick. */
  autoFocusSearch?: boolean
  entry: AgentPickerEntry
  draftScope: AgentPickerDraftOwner
  pendingSwitch: NativeChatComposerPickedSwitch | null | undefined
  disabled: boolean
  onCommit: (
    agent: TuiAgent,
    options: Record<string, string> | undefined,
    modelLabel?: string
  ) => Promise<boolean>
}): React.JSX.Element | null {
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
  const seed = useMemo(() => pendingDraftForEntry(entry, pendingSwitch), [entry, pendingSwitch])
  const setup = useAgentPickerSetup({
    entry,
    initial: seed,
    seed,
    surface: 'chat',
    draftScope,
    mode: 'select',
    open: true
  })
  const state = useAgentLaunchSetupState(entry, setup.draft, disabled)
  const [legacyExpanded, toggleLegacy] = useLegacyModelsExpanded(
    state.models.some((candidate) => candidate.id === state.currentModel && candidate.isLegacy)
  )
  const { isStarred, getShortcutNumber, toggleStarred } = useStarredChatModels()

  const matcher = nativeChatModelSearchMatcher(query)
  const modelRows = agentLaunchSetupModelRows(
    state.models,
    state.currentModel,
    query,
    legacyExpanded,
    state.modelInArguments
  )
  const candidateRows = [...modelRows.rows, ...modelRows.legacyRows].filter((row) =>
    matcher ? matcher(nativeChatModelSearchText([row.id, row.label, row.description ?? ''])) : true
  )
  const isAgentPicked = pendingSwitch?.agent === entry.agent

  const commitDraft = (next: AgentPickerDraft): void => {
    const chatDraft: AgentPickerDraft = { ...next, surface: 'chat' }
    setup.change(chatDraft)
    if (!setup.accept(chatDraft, true)) {
      return
    }
    const picked = nativeChatHarnessSwitchPick(entry, chatDraft)
    void onCommit(entry.agent, picked.options, picked.modelLabel)
  }
  const pickModel = (modelId: string): void => {
    const current = setup.getDraft()
    if (current) {
      commitDraft(
        applyAgentPickerEdit(entry, current, {
          kind: 'choice',
          patch: { model: modelId }
        })
      )
    }
  }

  const highlight = useNativeChatModelListHighlight({
    rowCount: candidateRows.length,
    preferredIndex: candidateRows.findIndex(
      (candidate) => isAgentPicked && candidate.id === state.currentModel
    ),
    query,
    onPick: (index) => {
      const candidate = candidateRows[index]
      if (!candidate || disabled) {
        return
      }
      pickModel(candidate.id)
    }
  })

  if (!setup.ready) {
    return null
  }

  const installed = entry.surfaces.length > 0
  const currentModelLabel =
    state.models.find((candidate) => candidate.id === state.currentModel)?.label ??
    state.currentModel ??
    null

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

        {!installed ? (
          <div className="p-3">
            <AgentLaunchInstallPrompt entry={entry} />
          </div>
        ) : (
          <div className="flex max-h-80 flex-1 flex-col gap-0.5 overflow-y-auto p-1.5 scrollbar-sleek">
            {candidateRows.length === 0 ? (
              <div className="px-2.5 py-6 text-center text-xs text-muted-foreground">
                {state.catalogPending
                  ? t('agentPicker.loadingModels', 'Loading models…')
                  : t(
                      'components.native-chat.composer.noModelsMatch',
                      'No models match your search.'
                    )}
              </div>
            ) : (
              candidateRows.map((candidate, index) => {
                const selected = isAgentPicked && candidate.id === state.currentModel
                return (
                  <NativeChatMultiColumnModelRow
                    key={candidate.id}
                    agent={entry.agent}
                    label={candidate.label}
                    detail={modelRows.details.get(candidate.id)}
                    description={candidate.description}
                    selected={selected}
                    highlighted={index === highlight.highlightedIndex}
                    disabled={disabled}
                    starred={isStarred(entry.agent, candidate.id)}
                    shortcutNumber={getShortcutNumber(entry.agent, candidate.id)}
                    onSelect={() => pickModel(candidate.id)}
                    onHighlight={() => highlight.highlightRow(index)}
                    onToggleStar={() =>
                      toggleStarred({
                        agent: entry.agent,
                        model: candidate.id,
                        label: candidate.label
                      })
                    }
                  />
                )
              })
            )}

            {modelRows.legacyCount > 0 && !matcher ? (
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
          </div>
        )}
      </div>

      {installed ? (
        <NativeChatModelReasoningColumn
          options={state.optionRows}
          modelShortLabel={currentModelLabel}
          disabled={disabled}
          onSet={(descriptor, value) => {
            const current = setup.getDraft()
            if (!current || typeof value !== 'string') {
              return
            }
            commitDraft(
              applyAgentPickerEdit(entry, current, {
                kind: 'choice',
                patch: { options: { [descriptor.id]: value } }
              })
            )
          }}
        />
      ) : null}
    </div>
  )
}
