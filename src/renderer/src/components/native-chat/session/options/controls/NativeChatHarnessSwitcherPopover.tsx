import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import {
  codexLiveSwitchDefaults,
  type AgentPickerDraft,
  type AgentPickerEntry
} from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'
import { agentPickerEffectiveChoices } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker-effective-choices'
import type {
  SessionOptionDescriptor,
  SessionOptionsSurface,
  SessionOptionsCliUpdate,
  SessionOptionValue
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import type { NativeChatHarnessSwitchControl } from '../structured/use-native-chat-harness-switch'
import {
  buildHarnessSwitcherChatEntries,
  liveHarnessPick,
  switchOptionsFromChoices
} from './native-chat-harness-switcher-options'
import { codexPickerOffersEffort } from './native-chat-harness-switcher-effort'
import { nativeChatHarnessSwitchPick } from './native-chat-harness-switch-pick'
import { useHarnessSwitcherEntries } from './use-harness-switcher-entries'
import { HarnessAgentMenu, type PickModel } from './NativeChatHarnessSwitcherCascade'
import { isTuiAgent } from '../../../../../../../shared/agent-launch/catalog/tui-agent-config'
import { DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu'

type NativeChatHarnessSwitcherPopoverProps = {
  harnessSwitch: NativeChatHarnessSwitchControl
  surface?: SessionOptionsSurface | null
  fullSnapshot?: readonly SessionOptionDescriptor[]
  model: SessionOptionDescriptor
  modelReason?: string | null
  options: readonly SessionOptionDescriptor[]
  pendingIds: ReadonlySet<string>
  cliUpdate?: SessionOptionsCliUpdate
  onActiveCliUpdated?: () => void
  onSetOption: (descriptor: SessionOptionDescriptor, value: SessionOptionValue) => void
  onAction?: (descriptor: SessionOptionDescriptor) => void
  onClose: () => void
  onNotePick: () => void
}

function selectedLiveValue(descriptor: SessionOptionDescriptor): string | undefined {
  return descriptor.kind.type === 'select'
    ? (descriptor.fallbackModel ?? descriptor.kind.currentValue)
    : undefined
}

function HarnessSwitcherMenu({
  entries,
  loadingAgents = 0,
  harnessSwitch,
  model,
  options,
  pendingIds,
  onSetOption,
  onNotePick
}: NativeChatHarnessSwitcherPopoverProps & {
  entries: AgentPickerEntry[]
  loadingAgents?: number
}): React.JSX.Element {
  const t = useTranslate()
  const live = useMemo(() => [model, ...options], [model, options])
  const effort = options.find((row) => row.id === 'effort')
  const liveEffort =
    effort?.kind.type === 'select' && effort.valueSource !== 'unknown'
      ? effort.kind.currentValue
      : undefined
  const chatEntries = useMemo(
    () =>
      buildHarnessSwitcherChatEntries(
        entries,
        harnessSwitch.activeAgent,
        harnessSwitch.selectedAgent,
        liveEffort,
        model,
        options
      ),
    [entries, harnessSwitch.activeAgent, harnessSwitch.selectedAgent, liveEffort, model, options]
  )
  const activeEntry = chatEntries.find((entry) => entry.agent === harnessSwitch.activeAgent)
  const writing = live.some((row) => pendingIds.has(row.id))
  const liveModel = selectedLiveValue(model)
  const pickedTarget = harnessSwitch.pickedTargetSelection

  const writeActivePick = (modelId: string | undefined, effortValue?: string): void => {
    if (writing || !activeEntry) {
      return
    }
    if (!modelId) {
      onNotePick()
      return
    }
    const write = (): void => {
      const chat: AgentPickerDraft = {
        agent: activeEntry.agent,
        surface: 'chat',
        choices: {
          model: modelId,
          ...(effortValue ? { options: { effort: effortValue } } : {})
        }
      }
      const choices = agentPickerEffectiveChoices(activeEntry, chat)
      const defaults = codexLiveSwitchDefaults(activeEntry, chat, model, live)
      const picked = switchOptionsFromChoices({
        ...choices,
        options: { ...defaults, ...choices.options }
      })
      liveHarnessPick(picked, live, activeEntry, true).forEach(([row, value]) =>
        onSetOption(row, value)
      )
    }
    onNotePick()
    if (harnessSwitch.pendingSwitch) {
      void harnessSwitch.switchTo(harnessSwitch.activeAgent).then((saved) => {
        if (saved) {
          write()
        }
      })
      return
    }
    write()
  }

  const pickModel: PickModel = (entry, modelId, effortValue) => {
    if (writing || harnessSwitch.switching) {
      return
    }
    if (entry.agent === harnessSwitch.activeAgent) {
      writeActivePick(modelId, effortValue)
      return
    }
    const chat: AgentPickerDraft = {
      agent: entry.agent,
      surface: 'chat',
      choices: {
        ...(modelId ? { model: modelId } : {}),
        ...(effortValue ? { options: { effort: effortValue } } : {})
      }
    }
    const picked = nativeChatHarnessSwitchPick(entry, chat)
    onNotePick()
    void harnessSwitch.switchTo(entry.agent, picked.options, picked.modelLabel)
  }

  const activeEffortSettable = (modelId: string | undefined, value?: string): boolean => {
    if (!modelId || !value || !effort) {
      return true
    }
    return (
      effort.settable ||
      codexPickerOffersEffort(activeEntry, live, { model: modelId, effort: value }, effort)
    )
  }

  return (
    <>
      <DropdownMenuLabel>{t('components.native-chat.composer.agent', 'Agent')}</DropdownMenuLabel>
      {chatEntries.length === 0 && loadingAgents > 0 ? (
        <DropdownMenuItem disabled>
          {t('auto.components.tab.bar.QuickLaunchButton.agentsLoading', 'Loading agents')}
        </DropdownMenuItem>
      ) : null}
      {chatEntries.map((entry) => {
        const selectedAgent = entry.agent === harnessSwitch.selectedAgent
        const selectedModel = selectedAgent
          ? pickedTarget?.agent === entry.agent
            ? (pickedTarget.options?.model ?? harnessSwitch.pendingSwitch?.model)
            : entry.agent === harnessSwitch.activeAgent
              ? liveModel
              : undefined
          : undefined
        const selectedEffort = selectedAgent
          ? pickedTarget?.agent === entry.agent
            ? (pickedTarget.options?.effort ?? harnessSwitch.pendingSwitch?.effort)
            : entry.agent === harnessSwitch.activeAgent
              ? liveEffort
              : undefined
          : undefined
        const entryDisabled =
          writing ||
          harnessSwitch.switching ||
          (entry.agent === harnessSwitch.activeAgent && !model.settable)
        return (
          <HarnessAgentMenu
            key={entry.agent}
            entry={entry}
            selectedAgent={selectedAgent}
            selectedModel={selectedModel}
            selectedEffort={selectedEffort}
            disabled={entryDisabled}
            onPick={(pickedEntry, modelId, effortValue) => {
              if (
                pickedEntry.agent === harnessSwitch.activeAgent &&
                !activeEffortSettable(modelId, effortValue)
              ) {
                return
              }
              pickModel(pickedEntry, modelId, effortValue)
            }}
          />
        )
      })}
    </>
  )
}

function ObservedHarnessSwitcherMenu(
  props: NativeChatHarnessSwitcherPopoverProps
): React.JSX.Element {
  const observedAgent = isTuiAgent(props.harnessSwitch.selectedAgent)
    ? props.harnessSwitch.selectedAgent
    : isTuiAgent(props.harnessSwitch.activeAgent)
      ? props.harnessSwitch.activeAgent
      : undefined
  const { entries, loadingAgents } = useHarnessSwitcherEntries(props.harnessSwitch, observedAgent)
  return <HarnessSwitcherMenu {...props} entries={entries} loadingAgents={loadingAgents} />
}

/** The composer harness switcher's cascading Agent → model → reasoning menu. */
export function NativeChatHarnessSwitcherPopover(
  props: NativeChatHarnessSwitcherPopoverProps
): React.JSX.Element {
  if (props.harnessSwitch.entries) {
    return <HarnessSwitcherMenu {...props} entries={props.harnessSwitch.entries} />
  }
  return <ObservedHarnessSwitcherMenu {...props} />
}
