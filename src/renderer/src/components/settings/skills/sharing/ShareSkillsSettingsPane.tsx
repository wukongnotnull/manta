import { useOrcaProfileAuthStatusRefresh } from '@/components/orca-profiles/use-orca-profile-auth-status-refresh'
import { useTranslate } from '@/i18n/use-translate'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { SettingsSwitchRow } from '../../form-controls/SettingsFormControls'
import { SettingsGroup } from '../../section-layout/SettingsGroup'
import { OrcaSignInButton, OrcaSignInWaitNotice } from '../../../orca-profiles/OrcaSignInProgress'
import type { SettingsHostScope } from '../../host-scope/settings-host-scope'
import {
  getHostSettingUnsupportedNote,
  getHostSettingUpdateFailedMessage,
  useHostSetting
} from '../../host-scope/use-host-setting'
import { usePickedSettingsHostName } from '../../host-scope/setting-scope-label'
import { getLocalExecutionHostLabel } from '../../../../../../shared/execution-host/execution-host'
import { appStoreActions } from '@/store/actions'

export function ShareSkillsSettingsPane({
  hostScope
}: {
  hostScope: SettingsHostScope
}): React.JSX.Element {
  const t = useTranslate()
  const settings = useAppStoreKey('settings')
  const updateSettings = appStoreActions.updateSettings
  const authStatus = useAppStoreKey('orcaProfileAuthStatus')
  const signedIn = authStatus?.state === 'connected'
  const isWebClient = isWebClientLocation()
  const hostLabel = usePickedSettingsHostName() ?? getLocalExecutionHostLabel()
  // The host that runs an agent or the CLI checks its own switch, so the row edits that host's.
  const {
    setting: agentSharing,
    readOnly: agentSharingReadOnly,
    update: updateAgentSharing
  } = useHostSetting({
    owner: hostScope.target,
    available: hostScope.available,
    settingKey: 'agentSkillSharingEnabled',
    localSettings: settings ?? {},
    updateLocalSettings: updateSettings,
    updateFailedMessage: getHostSettingUpdateFailedMessage(hostLabel, t)
  })
  const agentSharingEnabled = agentSharing.state === 'ready' && agentSharing.value
  const canChangeAgentSharing =
    !isWebClient && hostScope.available && agentSharing.state === 'ready' && !agentSharingReadOnly

  function agentSharingDescription(): string {
    if (isWebClient) {
      return t(
        'auto.components.settings.shareSkills.allowAgentPublishingWebDescription',
        'On the host, open Settings → Manage sharing → Skills in the desktop app.'
      )
    }
    if (!hostScope.available || agentSharing.state === 'error') {
      return t(
        'settings.shareSkills.hostReadFailed',
        'Couldn’t load skill publishing settings from {{host}}.',
        { host: hostLabel }
      )
    }
    if (agentSharing.state === 'unsupported') {
      return t(
        'settings.shareSkills.hostUnsupported',
        'Skill publishing is unavailable on {{host}}.',
        {
          host: hostLabel
        }
      )
    }
    if (agentSharingReadOnly) {
      return getHostSettingUnsupportedNote(hostLabel, t)
    }
    return t(
      'auto.components.settings.shareSkills.allowAgentPublishingDescription',
      'Let commands publish named skills. Off by default because folders may contain scripts, settings or secrets.'
    )
  }

  useOrcaProfileAuthStatusRefresh()

  return (
    <SettingsGroup
      title={t('auto.components.settings.shareSkills.linkTitle', 'Unlisted skill links')}
      description={t(
        'auto.components.settings.shareSkills.linkDescription',
        'Bundles are unlisted. Anyone with the link has access, so share it only with people you trust.'
      )}
    >
      <SettingsSwitchRow
        label={t(
          'auto.components.settings.shareSkills.allowAgentPublishing',
          'Allow agents and the Manta CLI to publish skill links'
        )}
        description={agentSharingDescription()}
        checked={agentSharingEnabled}
        disabled={!canChangeAgentSharing}
        onChange={() => {
          if (canChangeAgentSharing) {
            void updateAgentSharing(!agentSharingEnabled)
          }
        }}
      />

      {!signedIn ? (
        <section data-settings-row="" className="flex flex-wrap items-center gap-4 py-3">
          <div className="min-w-0 grow basis-48 space-y-1">
            <h3 className="text-settings-heading font-semibold">
              {t('auto.components.settings.shareSkills.signInTitle', 'Sign in to share skills')}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {isWebClient
                ? t(
                    'auto.components.settings.shareSkills.signInWebDescription',
                    'Publishing and link management are available in the Orca desktop app.'
                  )
                : t(
                    'auto.components.settings.shareSkills.signInDescription',
                    'Use your Orca account to publish bundles and manage their links. Recipients do not need an account.'
                  )}
            </p>
          </div>
          {!isWebClient ? (
            <OrcaSignInButton size="sm" disabled={authStatus?.configured !== true}>
              {authStatus?.state === 'reconnect-required'
                ? t('auto.components.settings.shareSkills.signInAgain', 'Sign in again')
                : t('auto.components.settings.shareSkills.signIn', 'Sign in to Orca')}
            </OrcaSignInButton>
          ) : null}
          {!isWebClient ? <OrcaSignInWaitNotice className="basis-full" /> : null}
        </section>
      ) : null}
    </SettingsGroup>
  )
}
