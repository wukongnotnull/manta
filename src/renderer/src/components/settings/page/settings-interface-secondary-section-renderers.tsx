import { UsageDisplaySettings } from '../usage/UsageDisplaySettings'
import { StatsPane } from '../../stats/StatsPane'
import { TerminalAppearanceSection } from '../terminal/appearance/TerminalAppearanceSection'
import { AppearancePane } from '../appearance/AppearancePane'
import { appStoreActions } from '@/store/actions'
import { AGENT_DEFAULT_SURFACE_SECTION_ID } from '../agents/agent-settings-navigation'
import { ChatAppearanceSettingsSection, ChatSettingsSection } from '../chat/ChatSettingsSection'
import { InputPane } from '../input/InputPane'
import { NotificationsPane } from '../notifications/NotificationsPane'
import { ServerNotificationsPane } from '../notifications/ServerNotificationsPane'
import { ShortcutsPane } from '../shortcuts/ShortcutsPane'
import { SettingsSection } from '../section-layout/SettingsSection'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { getSettingsHostServerName, type SettingsRenderContext } from './settings-render-context'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { SettingsHostScopeUnavailableNotice } from '../host-scope/SettingsHostScopePicker'

export function renderAppearanceSettingsSection(
  context: SettingsRenderContext
): React.JSX.Element | null {
  const { model, interactions, navigation } = context
  const id = model.activeSectionId
  if (
    id !== 'appearance' &&
    id !== 'appearance-window' &&
    id !== 'appearance-fonts' &&
    id !== 'terminal-appearance'
  ) {
    return null
  }
  const searchEntries = navigation.getSectionSearchEntries(id)
  return (
    <SettingsSection id={id} title={searchEntries[0]?.title} searchEntries={searchEntries}>
      {id === 'terminal-appearance' ? (
        <SettingsGroup>
          <TerminalAppearanceSection
            settings={model.settings}
            updateSettings={model.updateSettings}
            systemPrefersDark={model.systemPrefersDark}
            terminalFontSuggestions={model.terminalFontSuggestions}
            onRequestFontSuggestions={interactions.requestFontSuggestions}
            terminalConfigImport={model.terminalConfigImport}
            warpThemes={model.warpThemes}
            forceVisiblePrimary={model.settingsSearchQuery.trim() === ''}
            hostScope={model.settingsHostScope}
          />
        </SettingsGroup>
      ) : (
        <AppearancePane
          section={id}
          settings={model.settings}
          updateSettings={model.updateSettings}
          applyTheme={navigation.applyTheme}
          fontSuggestions={model.fontSuggestions}
          onRequestFontSuggestions={interactions.requestFontSuggestions}
        />
      )}
    </SettingsSection>
  )
}

export function renderChatSettingsSection(context: SettingsRenderContext): React.JSX.Element {
  const { model, interactions, navigation, view } = context
  if (model.activeSectionId === 'chat-style' && !model.hasUnsavedChatPromptChanges) {
    return (
      <ChatAppearanceSettingsSection
        settings={model.settings}
        updateSettings={model.updateSettings}
        fontSuggestions={model.fontSuggestions}
        onRequestFontSuggestions={interactions.requestFontSuggestions}
        searchEntries={navigation.getSectionSearchEntries('chat-style')}
      />
    )
  }
  return (
    <ChatSettingsSection
      settings={model.settings}
      onOpenAgentDefaults={async () => {
        if (await interactions.confirmDiscardSourceControlAiPromptChanges()) {
          appStoreActions.openSettingsTarget({
            pane: 'agent-catalog',
            repoId: null,
            hostScope: { kind: 'local' },
            sectionId: AGENT_DEFAULT_SURFACE_SECTION_ID
          })
        }
      }}
      updateSettings={model.updateSettings}
      writeSourceControlAiSettings={interactions.writeSourceControlAiSettingsOrThrow}
      onChatPromptDirtyChange={model.setHasUnsavedChatPromptChanges}
      chatPromptDiscardSignal={model.sourceControlAiPromptDiscardSignal}
      hasUnsavedChatPromptChanges={model.hasUnsavedChatPromptChanges}
      searchEntries={navigation.getSectionSearchEntries('chat')}
      showDesktopOnlySettings={model.showDesktopOnlySettings}
      hostScope={model.settingsHostScope}
      isMounted={view.isSectionMounted('chat')}
    />
  )
}

export function renderInputSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element {
  const { model, navigation } = context
  return (
    <SettingsSection
      id="input"
      title={t('auto.components.settings.Settings.f1fddf7764', 'Input & editing')}
      description={t(
        'auto.components.settings.Settings.d0b7021d64',
        'Selection and editing behavior.'
      )}
      searchEntries={navigation.getSectionSearchEntries('input')}
    >
      <InputPane settings={model.settings} updateSettings={model.updateSettings} />
    </SettingsSection>
  )
}

export function renderNotificationsSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element | null {
  const { model, navigation, view } = context
  const serverName = getSettingsHostServerName(model, t)
  return model.showDesktopOnlySettings ? (
    <SettingsSection
      id="notifications"
      title={t('auto.components.settings.Settings.9907545fa3', 'Notifications')}
      description={
        serverName === null
          ? t(
              'auto.components.settings.Settings.7210ac09c4',
              'Native desktop notifications for agent activity and terminal events.'
            )
          : t(
              'components.settings.notifications.server.sectionDescription',
              'Alerts {{host}} sends for its agents and terminals.',
              { host: serverName }
            )
      }
      searchEntries={navigation.getSectionSearchEntries('notifications')}
    >
      {!view.isSectionMounted('notifications') ? null : !model.settingsHostScope.available ? (
        <SettingsHostScopeUnavailableNotice />
      ) : model.settingsHostScope.target.kind === 'environment' ? (
        <ServerNotificationsPane environmentId={model.settingsHostScope.target.environmentId} />
      ) : (
        <NotificationsPane settings={model.settings} updateSettings={model.updateSettings} />
      )}
    </SettingsSection>
  ) : null
}

export function renderShortcutsSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element {
  const { navigation, view } = context
  return (
    <SettingsSection
      id="shortcuts"
      title={t('auto.components.settings.Settings.23bf7a1ad4', 'Shortcuts')}
      description={t(
        'auto.components.settings.Settings.a737a4bb22',
        'Keyboard shortcuts for common actions.'
      )}
      searchEntries={navigation.getSectionSearchEntries('shortcuts')}
      className={
        view.isFocusedShortcutsPane ? 'flex min-h-0 flex-1 flex-col space-y-0 gap-6' : undefined
      }
      bodyClassName={view.isFocusedShortcutsPane ? 'min-h-0 flex-1 overflow-hidden' : undefined}
    >
      {view.isSectionMounted('shortcuts') ? <ShortcutsPane /> : null}
    </SettingsSection>
  )
}

export function renderStatsSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element {
  const { model, navigation, view } = context
  if (model.activeSectionId === 'usage-display') {
    const entries = navigation.getSectionSearchEntries('usage-display')
    return (
      <SettingsSection
        id="usage-display"
        title={t('settings.usageDisplay.title', 'Display settings')}
        searchEntries={entries}
      >
        <UsageDisplaySettings entries={entries} />
      </SettingsSection>
    )
  }
  const hostTarget = model.settingsHostScope.target
  const hostName =
    hostTarget.kind === 'environment'
      ? (model.runtimeEnvironments.find(
          (environment) => environment.id === hostTarget.environmentId
        )?.name ?? hostTarget.environmentId)
      : null
  return (
    <SettingsSection
      id="stats"
      title={t('auto.components.settings.Settings.084f34826d', 'Stats & usage')}
      description={t(
        'auto.components.settings.Settings.8acf3f22e0',
        'Orca stats plus Claude, Codex, OpenCode, Muse token analytics and Grok subscription usage.'
      )}
      searchEntries={navigation.getSectionSearchEntries('stats')}
    >
      {!view.isSectionMounted('stats') ? null : !model.settingsHostScope.available ? (
        <SettingsHostScopeUnavailableNotice />
      ) : (
        <SettingsGroup bodyClassName="py-4">
          <StatsPane host={{ target: hostTarget, name: hostName }} />
        </SettingsGroup>
      )}
    </SettingsSection>
  )
}
