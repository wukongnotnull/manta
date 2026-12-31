import { useMemo } from 'react'
import type React from 'react'
import { toast } from 'sonner'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import { isFolderRepo } from '../../../../../shared/repository/repo-kind'
import type {
  SourceControlAiSettings,
  SourceControlAiSettingsPatch
} from '../../../../../shared/source-control/ai/settings/source-control-ai-settings-types'
import {
  CUSTOM_AGENT_ID,
  type CustomAgentId
} from '../../../../../shared/source-control/ai/generation/commit-message-agent-spec'

import {
  SOURCE_CONTROL_ACTION_IDS,
  setSourceControlActionAgentDefault,
  type SourceControlActionRecipe,
  type SourceControlActionId,
  type SourceControlAiActionDefaults
} from '../../../../../shared/source-control/ai/recipes/source-control-ai-actions'
import { SettingsGroupHeader } from '../section-layout/SettingsGroup'
import { useRepos } from '@/store/repos/use-repository-catalog'
import {
  summarizeReposOverridingActionRecipe,
  type SourceControlActionRecipeOverrideSummary
} from '../../../../../shared/source-control/ai/source-control-launch-agent-selection'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { getRepositorySourceControlAiActionRecipeSectionId } from '../repository/repository-settings-targets'
import { matchesSettingsSearch } from '../search/settings-search'
import { SourceControlActionRecipeRow } from './SourceControlActionRecipeRow'
import { getSourceControlAiActionRecipeSectionId } from './source-control-ai-settings-targets'
import { SourceControlActionRepoOverrideNote } from './SourceControlActionRepoOverrideNote'
import { retireActionLaunchPreferences } from './source-control-ai-action-recipe-draft'
import { useSourceControlActionRecipeDraftState } from './source-control-action-recipe-draft-state'
import { getActionRecipesSearchEntry } from './commit-message-ai-search'
import { useTranslate } from '@/i18n/use-translate'
import { useSourceControlActionAgentInventory } from './use-source-control-action-agent'
import { appStoreActions } from '@/store/actions'

type SourceControlAiActionRecipeDefaultsProps = {
  config: SourceControlAiSettings
  customPromptDiscardSignal?: number
  onCustomPromptDirtyChange?: (dirty: boolean) => void
  searchQuery: string
  writeConfig: (patch: SourceControlAiSettingsPatch) => Promise<void>
}

export function SourceControlAiActionRecipeDefaults({
  config,
  customPromptDiscardSignal,
  onCustomPromptDirtyChange,
  searchQuery,
  writeConfig
}: SourceControlAiActionRecipeDefaultsProps): React.JSX.Element | null {
  const t = useTranslate()
  const recipesEntry = getActionRecipesSearchEntry()
  useSourceControlActionAgentInventory(
    config.enabled && matchesSettingsSearch(searchQuery, recipesEntry)
  )
  const allRepos = useRepos()
  // Memoize the O(actions × repos) override scan so sibling recipe typing cannot repeat it.
  const repos = useMemo(() => allRepos.filter((repo) => !isFolderRepo(repo)), [allRepos])
  const overrideSummaries = useMemo(
    () =>
      Object.fromEntries(
        SOURCE_CONTROL_ACTION_IDS.map((actionId) => [
          actionId,
          summarizeReposOverridingActionRecipe({ repos, actionId })
        ])
      ) as Record<SourceControlActionId, SourceControlActionRecipeOverrideSummary>,
    [repos]
  )
  const openSettingsPage = appStoreActions.openSettingsPage
  const openSettingsTarget = appStoreActions.openSettingsTarget
  const {
    actionRecipeDraftState,
    savingActionTemplateIds,
    onActionTemplateChange,
    onActionAgentArgsChange,
    onActionLaunchPreferencesChange,
    retireActionAgentDocument,
    onTextModelChoiceChange,
    saveActionTemplateDraft,
    discardActionTemplateDraft,
    appendVariable
  } = useSourceControlActionRecipeDraftState({
    config,
    customPromptDiscardSignal,
    onCustomPromptDirtyChange,
    writeConfig
  })

  const writeActionDefault = async (
    update: (actions: SourceControlAiActionDefaults | undefined) => SourceControlAiActionDefaults
  ): Promise<boolean> => {
    try {
      await writeConfig((current) => {
        return { actions: update(current.actions) }
      })
      return true
    } catch (error) {
      console.error('Failed to save Source Control AI action agent default', error)
      toast.error(
        t(
          'auto.components.settings.SourceControlAiActionRecipeDefaults.b5f46664d3',
          'Failed to save Source Control AI action default: {{value0}}',
          { value0: error instanceof Error ? error.message : 'Unknown error' }
        )
      )
      return false
    }
  }

  const onActionAgentChange = async (
    actionId: SourceControlActionId,
    value: string,
    choice?: Pick<SourceControlActionRecipe, 'surface'>
  ): Promise<void> => {
    const agentId =
      value === '__default_agent__'
        ? null
        : value === CUSTOM_AGENT_ID
          ? CUSTOM_AGENT_ID
          : (value as TuiAgent)
    const changed = config.actions?.[actionId]?.agentId !== agentId
    const captured = actionRecipeDraftState.values[actionId].launchPreferences
    const saved = await writeActionDefault((actions) => {
      const next = setSourceControlActionAgentDefault(actions, actionId, agentId)
      if (choice) {
        const { surface: _previous, ...recipe } = next[actionId] ?? {}
        next[actionId] = { ...recipe, ...(choice.surface ? { surface: choice.surface } : {}) }
      }
      return next
    })
    if (saved && changed) {
      retireActionAgentDocument(actionId, agentId)
    }
    if (saved && changed && captured) {
      onActionLaunchPreferencesChange(actionId, (current) =>
        retireActionLaunchPreferences(current, captured, agentId)
      )
    }
  }

  const openRepoSourceControlAiSettings = (
    repoId: string,
    actionId: SourceControlActionId
  ): void => {
    openSettingsTarget({
      pane: 'repo',
      repoId,
      sectionId: getRepositorySourceControlAiActionRecipeSectionId(repoId, actionId)
    })
    openSettingsPage()
  }

  if (!config.enabled || !matchesSettingsSearch(searchQuery, recipesEntry)) {
    return null
  }

  return (
    <SearchableSetting id={recipesEntry.targetSectionId} {...recipesEntry} className="space-y-3">
      <SettingsGroupHeader
        title={recipesEntry.title}
        description={t(
          'auto.components.settings.SourceControlAiActionRecipeDefaults.bf84dea6af',
          'Use variables to include context. Default follows your preferred agent.'
        )}
      />
      <div className="divide-y divide-border border-t border-border">
        {SOURCE_CONTROL_ACTION_IDS.map((actionId) => {
          const recipe = config.actions?.[actionId]
          const selectedAgent = recipe?.agentId ?? null
          const overrideSummary = overrideSummaries[actionId]
          return (
            <SourceControlActionRecipeRow
              collapsible
              source={config}
              onTextModelChoiceChange={onTextModelChoiceChange}
              writeSourceControlAiSettings={writeConfig}
              setupDiscardSignal={customPromptDiscardSignal}
              key={actionId}
              actionId={actionId}
              sectionId={getSourceControlAiActionRecipeSectionId(actionId)}
              selectedAgent={selectedAgent as TuiAgent | CustomAgentId | null}
              draftValue={actionRecipeDraftState.values[actionId]}
              baseValue={actionRecipeDraftState.baseValues[actionId]}
              isSavingTemplate={savingActionTemplateIds[actionId] === true}
              repoOverrideNote={
                <SourceControlActionRepoOverrideNote
                  summary={overrideSummary}
                  onReviewRepo={(repoId) => openRepoSourceControlAiSettings(repoId, actionId)}
                />
              }
              surface={recipe?.surface}
              onAgentChange={(id, value, choice) => void onActionAgentChange(id, value, choice)}
              launchPreferences={actionRecipeDraftState.values[actionId].launchPreferences}
              onLaunchPreferencesChange={(id, value, userArgs, nodes) =>
                void onActionLaunchPreferencesChange(id, value, userArgs, nodes)
              }
              onTemplateChange={onActionTemplateChange}
              onAgentArgsChange={onActionAgentArgsChange}
              onAppendVariable={appendVariable}
              onDiscard={discardActionTemplateDraft}
              onSave={(id) => void saveActionTemplateDraft(id).catch(console.error)}
            />
          )
        })}
      </div>
    </SearchableSetting>
  )
}
