import { lazy as lazyHistory, Suspense as HistorySuspense } from 'react'
import { CliSection } from '../cli/install/CliSection'
import {
  GeneralWorkspaceSettingsSection,
  WorktreeSettingsSection
} from '../general/GeneralWorkspaceSettingsSection'
import {
  GeneralEditorSettingsSection,
  EditorDiffSettings,
  EditorMarkdownSettings
} from '../editor/GeneralEditorSettingsSection'
import { SharedLinksSettingsPane } from '../bots/SharedLinksSettingsPane'
import { SessionHistorySettingsPane } from '../session-history/SessionHistorySettingsPane'
import { ArtifactsSettingsPane } from '../artifacts/ArtifactsSettingsPane'
import { getGeneralSubPageTitle } from '../general/general-sub-pages'
import { GeneralPane, getDesktopPlatformFromUserAgent } from '../general/GeneralPane'
import { IntegrationsHostBadge, IntegrationsPane } from '../integrations/IntegrationsPane'
import { MobileSettingsPane } from '../mobile/MobileSettingsPane'
import { OrcaAccountSettingsPane } from '../accounts/orca/OrcaAccountSettingsPane'
import { ServerOrcaAccountPane } from '../accounts/orca/ServerOrcaAccountPane'
import { SettingsHostScopeUnavailableNotice } from '../host-scope/SettingsHostScopePicker'
import { ShareSkillsSettingsPane } from '../skills/sharing/ShareSkillsSettingsPane'
import { SettingsSection } from '../section-layout/SettingsSection'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { getSettingsHostServerName, type SettingsRenderContext } from './settings-render-context'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { WorkspaceCleanupSettingsPane } from '../workspace-cleanup/WorkspaceCleanupSettingsPane'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'

export function renderOrcaAccountSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element | null {
  const { model, navigation, view } = context
  const serverName = getSettingsHostServerName(model, t)
  return model.showDesktopOnlySettings ? (
    <SettingsSection
      id="orca-account"
      title={t('auto.components.settings.orcaAccount.title', 'Orca Account')}
      description={
        serverName === null
          ? t(
              'auto.components.settings.orcaAccount.description',
              'Share work instantly and reach your desktop from Orca Mobile wherever you are.'
            )
          : t(
              'components.settings.orcaAccount.server.sectionDescription',
              'The Orca account {{host}} runs as, for its bots’ Slack, GitHub, Linear and webhooks.',
              { host: serverName }
            )
      }
      searchEntries={navigation.getSectionSearchEntries('orca-account')}
    >
      {!view.isSectionMounted('orca-account') ? null : !model.settingsHostScope.available ? (
        <SettingsHostScopeUnavailableNotice />
      ) : (
        <SettingsGroup bodyClassName="py-4">
          {model.settingsHostScope.target.kind === 'environment' ? (
            <ServerOrcaAccountPane environmentId={model.settingsHostScope.target.environmentId} />
          ) : (
            <OrcaAccountSettingsPane />
          )}
        </SettingsGroup>
      )}
    </SettingsSection>
  ) : null
}

export function renderGeneralSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element | null {
  const { model, interactions, navigation, terminal } = context
  const id = model.activeSectionId
  const settingsProps = { settings: model.settings, updateSettings: model.updateSettings }
  let content: React.ReactNode
  switch (id) {
    case 'general':
      content = (
        <GeneralPane
          {...settingsProps}
          subPage={model.generalSubPage}
          onSelectSubPage={(page) => {
            model.setGeneralSubPage(page)
            model.setHighlightedSettingsTarget(null)
            model.setSettingsSearchQuery('')
            interactions.contentScrollRef.current?.scrollTo({ top: 0 })
          }}
        />
      )
      break
    case 'workspace':
      content = (
        <GeneralWorkspaceSettingsSection {...settingsProps} hostScope={model.settingsHostScope} />
      )
      break
    case 'worktrees':
      content = (
        <WorktreeSettingsSection
          {...settingsProps}
          hostScope={model.settingsHostScope}
          wslSupportedPlatform={terminal.localWslSupportedPlatform}
          wslCapabilities={terminal.localWindowsRuntimeCapabilities}
        />
      )
      break
    case 'editor':
      content = (
        <GeneralEditorSettingsSection
          {...settingsProps}
          fontSuggestions={model.terminalFontSuggestions}
          onRequestFontSuggestions={interactions.requestFontSuggestions}
        />
      )
      break
    case 'editor-diff':
      content = <EditorDiffSettings {...settingsProps} />
      break
    case 'editor-markdown':
      content = <EditorMarkdownSettings {...settingsProps} />
      break
    case 'cli':
      content = (
        <CliSection
          currentPlatform={getDesktopPlatformFromUserAgent(navigator.userAgent)}
          settings={model.settings}
          wslSupportedPlatform={terminal.localWslSupportedPlatform}
          wslAvailable={terminal.localWindowsRuntimeCapabilities.wslAvailable}
          wslCapabilitiesLoading={terminal.localWindowsRuntimeCapabilities.isLoading}
        />
      )
      break
    default:
      return null
  }
  const searchEntries = navigation.getSectionSearchEntries(id)
  return (
    <SettingsSection
      id={id}
      title={
        id === 'general' && model.generalSubPage
          ? getGeneralSubPageTitle(model.generalSubPage, t)
          : searchEntries[0]?.title
      }
      searchEntries={searchEntries}
    >
      {content}
    </SettingsSection>
  )
}

export function renderIntegrationsSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element {
  const { model, navigation, view } = context
  return (
    <SettingsSection
      id="integrations"
      title={t('auto.components.settings.Settings.c9ca101a3b', 'Integrations')}
      badgeAccessory={<IntegrationsHostBadge hostScope={model.settingsHostScope} />}
      description={t(
        'auto.components.settings.Settings.b07041697f',
        'Connect GitHub, GitLab, Linear, and source-hosting services.'
      )}
      searchEntries={navigation.getSectionSearchEntries('integrations')}
    >
      {view.isSectionMounted('integrations') ? (
        <IntegrationsPane hostScope={model.settingsHostScope} />
      ) : null}
    </SettingsSection>
  )
}

export function renderMobileSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element | null {
  const { model, navigation, view } = context
  const serverName = getSettingsHostServerName(model, t)
  return model.showDesktopOnlySettings ? (
    <SettingsSection
      id="mobile"
      title={t('auto.components.settings.Settings.c40dadaac8', 'Mobile')}
      badge="Beta"
      description={
        serverName === null
          ? t(
              'auto.components.settings.Settings.c6c01ac209',
              'Control terminals and agents from your phone.'
            )
          : t(
              'components.settings.mobile.remoteHostDescription',
              'Control terminals and agents on {{host}} from your phone.',
              { host: serverName }
            )
      }
      searchEntries={navigation.getSectionSearchEntries('mobile')}
    >
      {view.isSectionMounted('mobile') ? (
        <MobileSettingsPane hostScope={model.settingsHostScope} />
      ) : null}
    </SettingsSection>
  ) : null
}

export function renderArtifactsSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element {
  const { model, navigation, view } = context
  return (
    <SettingsSection
      id="artifacts"
      title={t('auto.components.settings.artifacts.title', 'Artifacts')}
      badge="Beta"
      description={t(
        'auto.components.settings.artifacts.description',
        'Share HTML and Markdown files with your team and manage their public links.'
      )}
      searchEntries={navigation.getSectionSearchEntries('artifacts')}
    >
      {view.isSectionMounted('artifacts') ? (
        <ArtifactsSettingsPane
          hostScope={model.settingsHostScope}
          settings={model.settings}
          updateSettings={model.updateSettings}
        />
      ) : null}
    </SettingsSection>
  )
}

export function renderShareSkillsSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element {
  const { navigation, view } = context
  return (
    <SettingsSection
      id="share-skills"
      title={t('auto.components.settings.shareSkills.ca754fefa1', 'Share skills')}
      badge="Beta"
      description={t(
        'auto.components.settings.shareSkills.description',
        'Share your skills with an unlisted link. Anyone who has it can install them.'
      )}
      searchEntries={navigation.getSectionSearchEntries('share-skills')}
    >
      {view.isSectionMounted('share-skills') ? (
        <ShareSkillsSettingsPane hostScope={context.model.settingsHostScope} />
      ) : null}
    </SettingsSection>
  )
}

export function renderSharedLinksSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element | null {
  const { navigation, view } = context
  if (!navigation.navSections.some((section) => section.id === 'shared-links')) {
    return null
  }
  return (
    <SettingsSection
      id="shared-links"
      title={t('settings.sharedLinks.title', 'Shared links')}
      description={t('settings.sharedLinks.description', "Links you've published.")}
      searchEntries={navigation.getSectionSearchEntries('shared-links')}
    >
      {view.isSectionMounted('shared-links') ? <SharedLinksSettingsPane /> : null}
    </SettingsSection>
  )
}

const SessionHistoryBrowser = lazyHistory(() => import('../session-history/SessionHistoryBrowser'))
export function renderSessionManagement({ model, navigation, view }: SettingsRenderContext) {
  const { activePageRow } = view
  if (activePageRow?.id !== 'conversation-history') {
    return null
  }
  const section = activePageRow.members.find(({ id }) => id === model.activeSectionId)
  if (!section) {
    return null
  }
  const { id, title, tabTitle, description } = section
  return (
    <SettingsSection
      id={id}
      title={tabTitle ?? title}
      description={description}
      className="flex min-h-0 flex-1 flex-col"
      bodyClassName="min-h-0 flex-1 overflow-hidden"
      searchEntries={navigation.getSectionSearchEntries(id)}
    >
      {view.isSectionMounted(id) ? (
        <HistorySuspense fallback={null}>
          <SessionHistoryBrowser archived={id === 'archived-sessions'} />
        </HistorySuspense>
      ) : null}
    </SettingsSection>
  )
}

export function renderSessionHistorySettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element {
  const { model, navigation, view } = context
  return (
    <SettingsSection
      id="session-history"
      title={t('sessionHistory.settings.title', 'Agent Session Search')}
      description={t(
        'sessionHistory.settings.description',
        'Search agent conversations and actions here and on paired servers.'
      )}
      searchEntries={navigation.getSectionSearchEntries('session-history')}
    >
      {view.isSectionMounted('session-history') ? (
        <SessionHistorySettingsPane
          settings={model.settings}
          updateSettings={model.updateSettingsOrThrow}
        />
      ) : null}
    </SettingsSection>
  )
}

export function renderWorkspaceCleanupSettingsSection(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element | null {
  const { model, navigation, view } = context
  // A paired browser's settings are its own; the cleanup rules live on the host it pairs with.
  return model.showDesktopOnlySettings ? (
    <SettingsSection
      id="workspace-cleanup"
      title={t('components.settings.workspaceCleanup.title', 'Workspace Cleanup')}
      description={t(
        'components.settings.workspaceCleanup.description',
        'Orca rechecks for unsaved work before removing workspaces.'
      )}
      searchEntries={navigation.getSectionSearchEntries('workspace-cleanup')}
    >
      {view.isSectionMounted('workspace-cleanup') ? (
        <WorkspaceCleanupSettingsPane
          // A change waiting on its preview belongs to the host it was made for.
          key={runtimeTargetEnvironmentId(model.settingsHostScope.target) ?? 'local'}
          hostScope={model.settingsHostScope}
          settings={model.settings}
          updateSettings={model.updateSettingsOrThrow}
        />
      ) : null}
    </SettingsSection>
  ) : null
}
