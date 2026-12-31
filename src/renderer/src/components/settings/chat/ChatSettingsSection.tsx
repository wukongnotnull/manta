import { useTranslate } from '@/i18n/use-translate'
import { AppearanceChatSection } from '../appearance/chat/AppearanceChatSection'
import { ChatBehaviorSetting } from './ChatBehaviorSetting'
import { ChatNamingSetting } from './ChatNamingSetting'
import { NativeChatInlineVisualsSetting } from './NativeChatInlineVisualsSetting'
import { SettingsSection } from '../section-layout/SettingsSection'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { matchesSettingsSearch, type SettingsSearchEntry } from '../search/settings-search'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import type { SourceControlAiSettingsPatch } from '../../../../../shared/source-control/ai/settings/source-control-ai-settings-types'

import { useAppStoreKey } from '@/store/use-app-store-keys'
import { ChatTurnActivitySetting } from './ChatTurnActivitySetting'
import { getChatTurnActivityTitle } from './chat-turn-activity-search'
import { getChatBehaviorTitle } from './chat-behavior-search'
import { SettingsNavigationRow } from '../form-controls/SettingsNavigationRow'
import { resolveEffectiveAgentSurface } from '@/lib/agent-session/launch/native-chat-provider-choice'
import { ChatAgentLaunchSettings } from './ChatAgentLaunchSettings'
import { getChatLaunchEntriesByKey } from './chat-launch-search'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import type { SettingsHostScope } from '../host-scope/settings-host-scope'

export function ChatAppearanceSettingsSection({
  settings,
  updateSettings,
  fontSuggestions,
  onRequestFontSuggestions,
  searchEntries
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void | Promise<void>
  fontSuggestions: string[]
  onRequestFontSuggestions: () => void
  searchEntries: SettingsSearchEntry[]
}): React.JSX.Element {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery')
  return (
    <SettingsSection
      id="chat-style"
      title={t('settings.tabs.chatStyle', 'Chat appearance')}
      searchEntries={searchEntries}
    >
      <SettingsGroup id="chat-appearance">
        <AppearanceChatSection
          settings={settings}
          updateSettings={updateSettings}
          fontSuggestions={fontSuggestions}
          onRequestFontSuggestions={onRequestFontSuggestions}
          forceVisiblePrimary={query.trim() === ''}
        />
      </SettingsGroup>
    </SettingsSection>
  )
}

export function ChatSettingsSection({
  settings,
  updateSettings,
  onOpenAgentDefaults,
  writeSourceControlAiSettings,
  onChatPromptDirtyChange,
  chatPromptDiscardSignal,
  hasUnsavedChatPromptChanges = false,
  searchEntries,
  showDesktopOnlySettings,
  hostScope,
  isMounted
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void | Promise<void>
  onOpenAgentDefaults: () => void
  writeSourceControlAiSettings: (patch: SourceControlAiSettingsPatch) => Promise<void>
  onChatPromptDirtyChange?: (dirty: boolean) => void
  chatPromptDiscardSignal?: number
  hasUnsavedChatPromptChanges?: boolean
  searchEntries: SettingsSearchEntry[]
  showDesktopOnlySettings: boolean
  hostScope: SettingsHostScope
  isMounted: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery')
  const title = t('settings.tabs.chatBehavior', 'Chat behavior')
  const launchEntries = getChatLaunchEntriesByKey(t)
  const showAllBehavior = matchesSettingsSearch(query, [
    { title },
    { title: getChatBehaviorTitle(t) }
  ])
  return (
    <SettingsSection
      id="chat"
      title={title}
      description={t('settings.chat.description', 'Choose how chats look and behave.')}
      searchEntries={searchEntries}
      forceVisible={hasUnsavedChatPromptChanges}
    >
      {isMounted ? (
        <>
          {showDesktopOnlySettings ? (
            <>
              <SearchableSetting
                {...launchEntries.default}
                id={launchEntries.default.targetSectionId}
                className="max-w-none"
                forceVisible={matchesSettingsSearch(query, [{ title }])}
              >
                <SettingsGroup>
                  <SettingsNavigationRow
                    title={launchEntries.default.title}
                    description={t(
                      'settings.chat.manageDefault',
                      'Change the default for new agents in Agent catalog.'
                    )}
                    value={
                      resolveEffectiveAgentSurface(settings) === 'chat'
                        ? t('settings.agents.defaultOpensAsChat', 'Chat')
                        : t('settings.agents.defaultOpensAsCli', 'CLI')
                    }
                    onClick={onOpenAgentDefaults}
                  />
                </SettingsGroup>
              </SearchableSetting>
              <SearchableSetting
                {...launchEntries.agents}
                id={launchEntries.agents.targetSectionId}
                className="max-w-none"
                forceVisible={matchesSettingsSearch(query, [{ title }])}
              >
                <ChatAgentLaunchSettings settings={settings} updateSettings={updateSettings} />
              </SearchableSetting>
            </>
          ) : null}
          <ChatTurnActivitySetting
            settings={settings}
            updateSettings={updateSettings}
            forceVisible={matchesSettingsSearch(query, [
              { title },
              { title: getChatTurnActivityTitle(t) }
            ])}
          />
          {showDesktopOnlySettings ? (
            <NativeChatInlineVisualsSetting
              settings={settings}
              updateSettings={updateSettings}
              forceVisible={matchesSettingsSearch(query, [{ title }])}
            />
          ) : null}
          <ChatBehaviorSetting
            settings={settings}
            updateSettings={updateSettings}
            hostScope={hostScope}
            forceVisible={showAllBehavior}
          />
          {showDesktopOnlySettings ? (
            <ChatNamingSetting
              key={chatPromptDiscardSignal}
              settings={settings}
              updateSettings={updateSettings}
              writeSourceControlAiSettings={writeSourceControlAiSettings}
              hostScope={hostScope}
              onDirtyChange={onChatPromptDirtyChange}
              forceVisible={
                matchesSettingsSearch(query, [{ title }]) || hasUnsavedChatPromptChanges
              }
            />
          ) : null}
        </>
      ) : null}
    </SettingsSection>
  )
}
