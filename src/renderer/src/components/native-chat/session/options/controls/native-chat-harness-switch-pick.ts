import { agentLaunchSetupShownChoices } from '../../../../agent/agent-launch-setup-state'
import {
  codexChatPickDefaults,
  type AgentPickerDraft,
  type AgentPickerEntry
} from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'
import { agentPickerEffectiveChoices } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker-effective-choices'
import { switchModelLabel, switchOptionsFromChoices } from './native-chat-harness-switcher-options'

/** The explicit chat launch options a harness-switch pick carries, including Codex's displayed defaults. */
export function nativeChatHarnessSwitchPick(
  entry: AgentPickerEntry,
  chat: AgentPickerDraft
): {
  options: Record<string, string> | undefined
  modelLabel: string | undefined
} {
  const choices = agentLaunchSetupShownChoices(entry, chat)
  const defaults = codexChatPickDefaults(
    entry,
    choices.model && !chat.delegated?.includes('model')
      ? { ...chat, choices: { ...chat.choices, model: choices.model } }
      : chat,
    { ignoreEffortDelegation: true }
  )
  const shownOptions =
    entry.agent === 'codex' &&
    choices.options?.serviceTier !== undefined &&
    agentPickerEffectiveChoices(entry, chat).options?.serviceTier === undefined
      ? Object.fromEntries(Object.entries(choices.options).filter(([key]) => key !== 'serviceTier'))
      : choices.options
  const picked = { ...choices, options: { ...defaults, ...shownOptions } }
  return {
    options: switchOptionsFromChoices(picked),
    modelLabel: switchModelLabel(entry, picked)
  }
}
