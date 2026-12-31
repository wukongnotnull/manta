import type { SourceControlActionId } from '../../../../../shared/source-control/ai/recipes/source-control-ai-actions'

/** The Source Control AI defaults group, which holds the switch that shows the action recipes. */
export const SOURCE_CONTROL_AI_SETTINGS_SECTION_ID = 'source-control-ai-settings'

export const SOURCE_CONTROL_AI_RECIPES_SECTION_ID = 'source-control-ai-recipes'
export const SOURCE_CONTROL_AI_CUSTOM_COMMAND_ID = 'source-control-ai-custom-command'

const ACTION_RECIPE_PREFIX = 'source-control-ai-action-'

export function isSourceControlAiTarget(sectionId: string): boolean {
  return (
    sectionId === SOURCE_CONTROL_AI_SETTINGS_SECTION_ID ||
    sectionId === SOURCE_CONTROL_AI_RECIPES_SECTION_ID ||
    sectionId === SOURCE_CONTROL_AI_CUSTOM_COMMAND_ID ||
    sectionId.startsWith(ACTION_RECIPE_PREFIX)
  )
}

/** A global action recipe row; repo rows use getRepositorySourceControlAiActionRecipeSectionId. */
export function getSourceControlAiActionRecipeSectionId(actionId: SourceControlActionId): string {
  return `${ACTION_RECIPE_PREFIX}${actionId}`
}
