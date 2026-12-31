import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { useOrcaProfileAuthStatusRefresh } from '@/components/orca-profiles/use-orca-profile-auth-status-refresh'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { useTranslate } from '@/i18n/use-translate'
import { OrcaSignInButton, OrcaSignInWaitNotice } from '../../orca-profiles/OrcaSignInProgress'
import { useOrcaTeamFeatureBlocked } from '@/lib/orca-team-policy'
import { ORCA_CLOUD_TEAM_POLICY_FLAGS } from '../../../../../shared/orca-profiles/orca-cloud-team-policy'
import type { SettingsHostScope } from '../host-scope/settings-host-scope'
import {
  getHostSettingUnsupportedNote,
  getHostSettingUpdateFailedMessage,
  useServerSettingValue,
  useSettingsHostLabel,
  type HostSettingsReply
} from '../host-scope/use-host-setting'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'

function readArtifactSharing(
  settings: HostSettingsReply & { artifactSharingBlockedByTeam?: boolean }
): { enabled: boolean; blockedByTeam?: boolean } | undefined {
  if (typeof settings.artifactSharingEnabled !== 'boolean') {
    return undefined
  }
  return {
    enabled: settings.artifactSharingEnabled,
    blockedByTeam: settings.artifactSharingBlockedByTeam
  }
}

export function ArtifactsSettingsPane({
  hostScope,
  settings,
  updateSettings
}: {
  hostScope: SettingsHostScope
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const authStatus = useAppStoreKey('orcaProfileAuthStatus')
  const signedIn = authStatus?.state === 'connected'
  const isWebClient = isWebClientLocation()
  const localTeamBlocked = useOrcaTeamFeatureBlocked(ORCA_CLOUD_TEAM_POLICY_FLAGS.artifactSharing)
  const environmentId = runtimeTargetEnvironmentId(hostScope.target)
  const hostLabel = useSettingsHostLabel(hostScope.target)
  const { setting, update } = useServerSettingValue({
    environmentId: hostScope.available ? environmentId : null,
    read: readArtifactSharing,
    updateFailedMessage: getHostSettingUpdateFailedMessage(hostLabel, t)
  })
  const sharing = environmentId
    ? setting.state === 'ready'
      ? setting.value
      : undefined
    : { enabled: settings.artifactSharingEnabled === true, blockedByTeam: localTeamBlocked }
  const teamBlocked = sharing?.blockedByTeam === true
  const sharingEnabled = !teamBlocked && sharing?.enabled === true
  const canChangeSharing = !isWebClient && hostScope.available && sharing?.blockedByTeam === false

  useOrcaProfileAuthStatusRefresh()

  function publishingDescription(): string {
    if (teamBlocked) {
      return t('settings.artifacts.teamDisabled', 'Artifact sharing is turned off by your team.')
    }
    if (isWebClient) {
      return t(
        'auto.components.settings.artifacts.allowPublishingWebDescription',
        'On the host, open Settings → Manage sharing → Artifacts in the desktop app.'
      )
    }
    if (!hostScope.available || setting.state === 'error') {
      return t(
        'settings.artifacts.hostReadFailed',
        'Couldn’t load artifact publishing settings from {{host}}.',
        { host: hostLabel }
      )
    }
    if (setting.state === 'unsupported') {
      return t(
        'settings.artifacts.hostUnsupported',
        'Artifact publishing is unavailable on {{host}}.',
        { host: hostLabel }
      )
    }
    if (environmentId && sharing && sharing.blockedByTeam === undefined) {
      return getHostSettingUnsupportedNote(hostLabel, t)
    }
    return t(
      'auto.components.settings.artifacts.allowPublishingDescription',
      'Anyone with the link can view published HTML or Markdown. Links stay public until deleted in Artifacts.'
    )
  }

  return (
    <SettingsGroup title={t('settings.content.publicLinks', 'Public links')}>
      <SettingsSwitchRow
        label={t(
          'auto.components.settings.artifacts.allowPublishing',
          'Allow publishing public artifact links'
        )}
        description={publishingDescription()}
        checked={sharingEnabled}
        disabled={!canChangeSharing}
        onChange={() => {
          if (canChangeSharing) {
            const enabled = !sharingEnabled
            const patch = { artifactSharingEnabled: enabled }
            void (environmentId
              ? update(patch, { enabled, blockedByTeam: false })
              : updateSettings(patch))
          }
        }}
      />
      {!signedIn && !localTeamBlocked ? (
        <section data-settings-row="" className="flex flex-wrap items-center gap-4 py-3">
          <div className="min-w-0 grow basis-48 space-y-1">
            <h3 className="text-settings-heading font-semibold">
              {t('auto.components.settings.artifacts.signInTitle', 'Sign in to share artifacts')}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t(
                'auto.components.settings.artifacts.signInDescription',
                'Use your Orca account to upload artifacts and manage their public links.'
              )}
            </p>
          </div>
          <OrcaSignInButton size="sm" disabled={authStatus?.configured !== true}>
            {authStatus?.state === 'reconnect-required'
              ? t('auto.components.settings.artifacts.signInAgain', 'Sign in again')
              : t('auto.components.settings.artifacts.signIn', 'Sign in to Orca')}
          </OrcaSignInButton>
          <OrcaSignInWaitNotice className="basis-full" />
        </section>
      ) : null}
    </SettingsGroup>
  )
}
