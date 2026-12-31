import { useRef } from 'react'
import type React from 'react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import type {
  SourceControlAiSettingsPatch,
  SourceControlAiSettings
} from '../../../../../shared/source-control/ai/settings/source-control-ai-settings-types'
import { normalizeSourceControlAiSettings } from '../../../../../shared/source-control/ai/settings/source-control-ai-settings'
import {
  readSourceControlAiModelChoiceForHost,
  selectSourceControlAiModelChoiceForHost,
  withDiscoveredModels
} from '../../../../../shared/source-control/ai/settings/source-control-ai-model-selection'
import {
  SOURCE_CONTROL_ACTION_IDS,
  SOURCE_CONTROL_TEXT_ACTION_IDS
} from '../../../../../shared/source-control/ai/recipes/source-control-ai-actions'

import {
  CUSTOM_AGENT_ID,
  isCustomAgentId,
  type CommitMessageModelCapability
} from '../../../../../shared/source-control/ai/generation/commit-message-agent-spec'
import { getCommitMessageModelDiscoveryHostKeyForScope } from '../../../../../shared/source-control/ai/generation/commit-message-host-key'
import { getRuntimeGitScope } from '../../../runtime/source-control/git/runtime-git-client-context'
import { useAppStore } from '../../../store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { CustomAgentCommandField } from './CustomAgentCommandField'
import { Label } from '../../ui/label'
import { Switch } from '../../ui/switch'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsGroup } from '../section-layout/SettingsGroup'

import {
  getSourceControlAiActionRecipeSectionId,
  SOURCE_CONTROL_AI_CUSTOM_COMMAND_ID,
  SOURCE_CONTROL_AI_RECIPES_SECTION_ID,
  SOURCE_CONTROL_AI_SETTINGS_SECTION_ID
} from './source-control-ai-settings-targets'
import { SourceControlAiActionRecipeDefaults } from './SourceControlAiActionRecipeDefaults'
import { matchesSettingsSearch } from '../search/settings-search'
import { getSettingOwnershipSummary } from '../page/setting-ownership'
import { useTranslate } from '@/i18n/use-translate'
import {
  getCustomCommandSearchEntry,
  getShowSourceControlAiActionsSearchEntry
} from './commit-message-ai-search'

const RESOLVED_WRITE_QUEUE = Promise.resolve()

type CommitMessageAiPaneProps = {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void | Promise<void>
  writeSourceControlAiSettings?: (patch: SourceControlAiSettingsPatch) => Promise<void>
  onCustomPromptDirtyChange?: (dirty: boolean) => void
  customPromptDiscardSignal?: number
  settingsSearchQuery?: string
}

function readSettings(settings: GlobalSettings): SourceControlAiSettings {
  return normalizeSourceControlAiSettings(settings.sourceControlAi, settings.commitMessageAi)
}

export function mergeDiscoveredModelsIntoCommitMessageConfig(
  config: SourceControlAiSettings,
  agentId: TuiAgent,
  models: CommitMessageModelCapability[],
  defaultModelId: string,
  hostKey = 'local'
): SourceControlAiSettings {
  const currentChoice = {
    selectedModelByAgent: config.selectedModelByAgent,
    selectedModelByAgentByHost: config.selectedModelByAgentByHost
  }
  const persisted = readSourceControlAiModelChoiceForHost(currentChoice, hostKey, agentId)
  const nextModelId = models.some((model) => model.id === persisted) ? persisted : defaultModelId
  const selectedModelChoice =
    nextModelId && nextModelId !== persisted
      ? selectSourceControlAiModelChoiceForHost(currentChoice, hostKey, agentId, nextModelId)
      : currentChoice
  return {
    ...config,
    ...withDiscoveredModels(config, agentId, models, hostKey),
    selectedModelByAgent: selectedModelChoice.selectedModelByAgent ?? config.selectedModelByAgent,
    selectedModelByAgentByHost: selectedModelChoice.selectedModelByAgentByHost
  }
}

export function getCommitMessageSettingsPaneDiscoveryHostKey(
  target: RuntimeClientTarget,
  activeConnectionId: string | null | undefined,
  hasActiveWorktree: boolean
): string {
  const runtimeScope = hasActiveWorktree
    ? getRuntimeGitScope(target, activeConnectionId)
    : activeConnectionId
  return getCommitMessageModelDiscoveryHostKeyForScope(runtimeScope)
}

export function CommitMessageAiPane({
  settings,
  updateSettings,
  writeSourceControlAiSettings,
  onCustomPromptDirtyChange,
  customPromptDiscardSignal,
  settingsSearchQuery
}: CommitMessageAiPaneProps): React.JSX.Element {
  const t = useTranslate()
  const storeSearchQuery = useAppStoreKey('settingsSearchQuery')
  const searchQuery = settingsSearchQuery ?? storeSearchQuery
  const config = readSettings(settings)
  const ownership = getSettingOwnershipSummary('sourceControlAiDefaults', t)
  const settingsWriteQueueRef = useRef<Promise<void>>(RESOLVED_WRITE_QUEUE)

  const localWriteConfig = (patch: SourceControlAiSettingsPatch): Promise<void> => {
    const next = settingsWriteQueueRef.current
      .catch(() => undefined)
      .then(async () => {
        const latestSettings = useAppStore.getState().settings ?? settings
        const current = readSettings(latestSettings)
        const resolvedPatch = typeof patch === 'function' ? patch(current) : patch
        await updateSettings({
          sourceControlAi: {
            ...current,
            ...resolvedPatch
          }
        })
      })
    settingsWriteQueueRef.current = next
    return next
  }
  const writeConfig = writeSourceControlAiSettings ?? localWriteConfig

  const writeImmediateConfig = (patch: SourceControlAiSettingsPatch): void => {
    void writeConfig(patch).catch((error: unknown) => {
      console.error('Failed to update settings:', error)
    })
  }

  const onToggleEnabled = (): void => {
    writeImmediateConfig({ enabled: !config.enabled })
  }

  const onCustomCommandChange = (value: string): void => {
    writeImmediateConfig({ customAgentCommand: value })
  }

  const customCommandInUse =
    isCustomAgentId(config.agentId) ||
    config.customAgentCommand.trim().length > 0 ||
    SOURCE_CONTROL_TEXT_ACTION_IDS.some(
      (actionId) => config.actions?.[actionId]?.agentId === CUSTOM_AGENT_ID
    )

  const showSourceControlAiActionsSearchEntry = getShowSourceControlAiActionsSearchEntry()
  const customCommandSearchEntry = getCustomCommandSearchEntry()

  return (
    <div
      className="space-y-6"
      id={SOURCE_CONTROL_AI_SETTINGS_SECTION_ID}
      data-settings-section={SOURCE_CONTROL_AI_SETTINGS_SECTION_ID}
    >
      {matchesSettingsSearch(searchQuery, showSourceControlAiActionsSearchEntry) ? (
        <SettingsGroup
          title={t(
            'auto.components.settings.CommitMessageAiPane.ad66ff886d',
            'Source Control AI defaults'
          )}
          description={ownership.description}
        >
          <SearchableSetting
            title={t(
              'auto.components.settings.CommitMessageAiPane.d5b45a3628',
              'Show Source Control AI actions'
            )}
            description={t(
              'auto.components.settings.CommitMessageAiPane.7bcad2b200',
              'Adds action recipes for Source Control commit, pull request, branch-name, and fix actions.'
            )}
            keywords={showSourceControlAiActionsSearchEntry.keywords}
            fallbackFor={
              config.enabled
                ? undefined
                : [
                    SOURCE_CONTROL_AI_RECIPES_SECTION_ID,
                    SOURCE_CONTROL_AI_CUSTOM_COMMAND_ID,
                    ...SOURCE_CONTROL_ACTION_IDS.map(getSourceControlAiActionRecipeSectionId)
                  ]
            }
            className="flex items-center justify-between gap-4 py-3"
          >
            <div className="space-y-1">
              <Label>
                {t(
                  'auto.components.settings.CommitMessageAiPane.d5b45a3628',
                  'Show Source Control AI actions'
                )}
              </Label>
              <p className="text-xs text-muted-foreground">
                {config.enabled
                  ? t(
                      'auto.components.settings.CommitMessageAiPane.2339a89104',
                      'Show buttons that run the selected agent with each action’s template.'
                    )
                  : t(
                      'settings.sourceControl.enableToConfigure',
                      'Turn on Git AI actions to choose agents and edit templates.'
                    )}
              </p>
            </div>
            <Switch
              aria-label={t(
                'auto.components.settings.CommitMessageAiPane.d5b45a3628',
                'Show Source Control AI actions'
              )}
              checked={config.enabled}
              onCheckedChange={onToggleEnabled}
            />
          </SearchableSetting>
        </SettingsGroup>
      ) : null}
      <SourceControlAiActionRecipeDefaults
        config={config}
        customPromptDiscardSignal={customPromptDiscardSignal}
        onCustomPromptDirtyChange={onCustomPromptDirtyChange}
        searchQuery={searchQuery}
        writeConfig={writeConfig}
      />
      {config.enabled &&
      (customCommandInUse || matchesSettingsSearch(searchQuery, customCommandSearchEntry)) ? (
        <SearchableSetting
          title={customCommandSearchEntry.title}
          description={customCommandSearchEntry.description}
          keywords={customCommandSearchEntry.keywords}
          className="border-t border-border pt-4"
        >
          <CustomAgentCommandField
            id={SOURCE_CONTROL_AI_CUSTOM_COMMAND_ID}
            value={config.customAgentCommand}
            onChange={onCustomCommandChange}
          />
        </SearchableSetting>
      ) : null}
    </div>
  )
}
