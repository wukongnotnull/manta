import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import {
  AI_TEXT_ACTION_IDS,
  SOURCE_CONTROL_TEXT_ACTION_IDS,
  type AiActionId,
  type AiTextActionId
} from '../../../../../shared/source-control/ai/recipes/source-control-ai-actions'
import {
  type CustomAgentId,
  isCustomAgentId,
  listCommitMessageAgentCapabilities
} from '../../../../../shared/source-control/ai/generation/commit-message-agent-spec'
import { getAgentCatalog, type AgentCatalogEntry } from '@/lib/agent-catalog/agent-catalog'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'

export { getActionDescriptions, getSourceControlActionLabel } from './source-control-action-copy'

export const AI_TEXT_ACTION_ID_SET = new Set<string>(AI_TEXT_ACTION_IDS)
export const SOURCE_CONTROL_TEXT_ACTION_ID_SET = new Set<string>(SOURCE_CONTROL_TEXT_ACTION_IDS)

function isAiTextActionId(actionId: AiActionId): actionId is AiTextActionId {
  return AI_TEXT_ACTION_ID_SET.has(actionId)
}

function textGenerationAgentIds(actionId: AiTextActionId): Set<string> {
  return new Set(listCommitMessageAgentCapabilities(actionId).map((capability) => capability.id))
}

// The model picker owns the model, so the example names no model that could differ from what runs.
export const SOURCE_CONTROL_AGENT_ARGS_PLACEHOLDER = '--flag value'

// Only text generators can run these actions; retain unsupported saved selections for visibility.
export function getAgentCatalogForAction(
  actionId: AiActionId,
  selectedAgent: TuiAgent | CustomAgentId | null | undefined
): AgentCatalogEntry[] {
  if (!isAiTextActionId(actionId)) {
    return getAgentCatalog()
  }
  const agentIds = textGenerationAgentIds(actionId)
  return getAgentCatalog().filter((agent) => agentIds.has(agent.id) || agent.id === selectedAgent)
}

function formatSupportedAgentLabels(actionId: AiTextActionId, t: Translate = translate): string {
  return [
    ...listCommitMessageAgentCapabilities(actionId).map((capability) => capability.label),
    t(
      'auto.components.settings.source.control.action.recipe.options.customCommand',
      'Custom command'
    )
  ].join(', ')
}

export function getSourceControlActionAgentSupportText(
  actionId: AiActionId,
  t: Translate = translate
): string | null {
  if (!isAiTextActionId(actionId)) {
    return null
  }
  return t(
    'auto.components.settings.source.control.action.recipe.options.supportedAgents',
    'Supported agents for this recipe: {{value0}}.',
    { value0: formatSupportedAgentLabels(actionId, t) }
  )
}

export function getSourceControlActionAgentWarningText(
  actionId: AiActionId,
  selectedAgent: TuiAgent | CustomAgentId | null | undefined,
  t: Translate = translate
): string | null {
  if (!isAiTextActionId(actionId)) {
    return null
  }

  if (selectedAgent && !isCustomAgentId(selectedAgent)) {
    if (textGenerationAgentIds(actionId).has(selectedAgent)) {
      return null
    }
    const agentLabel = getAgentCatalog().find((agent) => agent.id === selectedAgent)?.label
    return t(
      'auto.components.settings.source.control.action.recipe.options.unsupportedSavedAgent',
      '{{value0}} cannot run this text-generation recipe. Pick one of the supported agents below.',
      { value0: agentLabel ?? selectedAgent }
    )
  }

  return null
}
