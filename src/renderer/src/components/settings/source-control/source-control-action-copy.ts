import type {
  AiActionId,
  SourceControlActionId
} from '../../../../../shared/source-control/ai/recipes/source-control-ai-actions'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'

export function getSourceControlActionLabel(
  actionId: SourceControlActionId,
  t: Translate = translate
): string {
  switch (actionId) {
    case 'commitMessage':
      return t('settings.sourceControl.actionLabel.commitMessage', 'Commit message')
    case 'pullRequest':
      return t('settings.sourceControl.actionLabel.pullRequest', 'Pull request details')
    case 'branchName':
      return t('settings.sourceControl.actionLabel.branchName', 'Branch name')
    case 'fixCommitFailure':
      return t('settings.sourceControl.actionLabel.fixCommitFailure', 'Commit failure fixes')
    case 'fixPushFailure':
      return t('settings.sourceControl.actionLabel.fixPushFailure', 'Push failure fixes')
    case 'fixChecks':
      return t('settings.sourceControl.actionLabel.fixChecks', 'Broken checks fixes')
    case 'resolveConflicts':
      return t('settings.sourceControl.actionLabel.resolveConflicts', 'Conflict resolution')
    case 'resolveComments':
      return t('settings.sourceControl.actionLabel.resolveComments', 'Review comment resolution')
  }
}

export const getActionDescriptions = createLocalizedCatalog((): Record<AiActionId, string> => ({
  conversationName: translate(
    'settings.chat.names.recipeDescription',
    'Generate a short name from the first message in a new chat.'
  ),
  dictationCleanup: translate(
    'settings.voice.cleanup.recipeDescription',
    'Clean up dictated text before it lands.'
  ),
  commitMessage: translate(
    'auto.components.settings.source.control.action.recipe.options.commitMessage',
    'Generate the commit message from staged changes.'
  ),
  pullRequest: translate(
    'auto.components.settings.source.control.action.recipe.options.pullRequest',
    'Generate the hosted review title and description.'
  ),
  branchName: translate(
    'auto.components.settings.source.control.action.recipe.options.branchName',
    'Rename Manta-created branches from the initial agent task.'
  ),
  fixCommitFailure: translate(
    'auto.components.settings.source.control.action.recipe.options.fixCommitFailure',
    'Start an agent when a commit hook or git commit fails.'
  ),
  fixPushFailure: translate(
    'auto.components.settings.source.control.action.recipe.options.fixPushFailure',
    'Start an agent when a pre-push hook or git push fails.'
  ),
  fixChecks: translate(
    'auto.components.settings.source.control.action.recipe.options.fixChecks',
    'Start an agent from failed hosted-review checks.'
  ),
  resolveConflicts: translate(
    'auto.components.settings.source.control.action.recipe.options.resolveConflicts',
    'Start an agent for local or hosted-review merge conflicts.'
  ),
  resolveComments: translate(
    'auto.components.settings.source.control.action.recipe.options.resolveComments',
    'Start an agent from selected unresolved PR or MR comments.'
  )
}))
