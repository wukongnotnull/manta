import { useEffect, useId, type JSX } from 'react'
import { toast } from 'sonner'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import type { AgentDefaultSurface } from '../../../../../../shared/native-chat/settings/native-chat-appearance-settings'
import { useImmediateMutation } from '@/hooks/useImmediateMutation'
import { useMountedRef } from '@/hooks/useMountedRef'
import { useTranslate } from '@/i18n/use-translate'
import { trackAgentDefaultSurfaceChanged } from '../../../feature-tips/feature-tip-telemetry'
import { AGENT_DEFAULT_SURFACE_SECTION_ID } from '../agents-search'
import { SettingsRow, SettingsSegmentedControl } from '../../form-controls/SettingsFormControls'
import { SettingsGroup } from '../../section-layout/SettingsGroup'
import { Button } from '../../../ui/button'
import {
  resolveEffectiveAgentSurface,
  saveAgentDefaultSurface
} from '../../../../lib/agent-session/launch/native-chat-provider-choice'
import type { SettingsHostScope } from '../../host-scope/settings-host-scope'
import { LOCAL_SETTINGS_HOST_SCOPE } from '../../host-scope/settings-host-scope'
import {
  getHostSettingUnsupportedNote,
  getHostSettingUpdateFailedMessage,
  useHostSetting,
  useSettingsHostLabel
} from '../../host-scope/use-host-setting'
import {
  agentSettingsSaveFailed,
  showKeptSurfaceNotice,
  type KeptSurfaceWriter
} from './kept-surface-notice'
import { appStoreActions } from '@/store/actions'

/** Settings-owned notice: only while mounted, and dismissed when Settings unmounts. */
function useKeptSurfaceNotice(): (surface: AgentDefaultSurface, writer: KeptSurfaceWriter) => void {
  const id = useId()
  const mounted = useMountedRef()
  useEffect(
    () => () => {
      toast.dismiss(id)
    },
    [id]
  )
  return (surface, writer) => {
    if (mounted.current) {
      showKeptSurfaceNotice({ id, surface, writer })
    }
  }
}

/** The picked host's default surface; on This computer, agents set on their own Installed row keep their choice. */
export function AgentDefaultSurfaceSection({
  settings,
  hostScope = LOCAL_SETTINGS_HOST_SCOPE,
  presentation = 'segmented'
}: {
  settings: GlobalSettings
  /** A server's value only decides the agents that server starts itself. */
  hostScope?: SettingsHostScope
  presentation?: 'segmented' | 'switch'
}): JSX.Element {
  const t = useTranslate()
  const notify = useKeptSurfaceNotice()
  const updateSettings = appStoreActions.updateSettingsOrThrow
  const mutation = useImmediateMutation()
  const hostLabel = useSettingsHostLabel(hostScope.target)
  const hostSurface = useHostSetting({
    owner: hostScope.target,
    settingKey: 'agentDefaultSurface',
    localSettings: settings,
    updateLocalSettings: updateSettings,
    updateFailedMessage: getHostSettingUpdateFailedMessage(hostLabel, t)
  })
  const onServer = hostScope.target.kind === 'environment'
  const serverReady = hostScope.available && hostSurface.setting.state === 'ready'
  const pending = mutation.isPending('default-surface') || (onServer && !serverReady)
  const surface = onServer
    ? hostSurface.setting.state === 'ready'
      ? hostSurface.setting.value
      : null
    : resolveEffectiveAgentSurface(settings)
  const choose = (next: AgentDefaultSurface): void => {
    if (onServer) {
      void hostSurface.update(next)
      return
    }
    const writer = { fallbackSettings: settings, updateSettings }
    void mutation.run('default-surface', {
      mutate: () => saveAgentDefaultSurface({ surface: next, ...writer }),
      onSuccess: () => {
        trackAgentDefaultSurfaceChanged({
          from_mode: resolveEffectiveAgentSurface(settings),
          to_mode: next,
          source: 'settings'
        })
        notify(next, writer)
      },
      onError: agentSettingsSaveFailed
    })
  }
  const title = t('settings.agents.defaultSurfaceTitle', 'Open agents as')
  if (presentation === 'switch') {
    return (
      <SettingsGroup>
        <SettingsRow
          label={
            <span className="text-lg font-semibold">
              {surface === 'chat'
                ? t('settings.chat.launch.on', 'Chat UI is on')
                : t('settings.chat.launch.off', 'Chat UI is off')}
            </span>
          }
          description={
            surface === 'chat'
              ? t('settings.chat.launch.chatDescription', 'New agents open in chat by default.')
              : t('settings.chat.launch.cliDescription', 'New agents open in the CLI by default.')
          }
          control={
            <Button
              variant={surface === 'chat' ? 'outline' : 'default'}
              disabled={pending}
              onClick={() => choose(surface === 'chat' ? 'terminal' : 'chat')}
            >
              {surface === 'chat'
                ? t('settings.chat.launch.turnOff', 'Turn off')
                : t('settings.chat.launch.turnOn', 'Turn on')}
            </Button>
          }
        />
      </SettingsGroup>
    )
  }
  const description = !onServer
    ? t('settings.agents.defaultSurfaceDescription', 'The default for agents on this computer.')
    : hostSurface.setting.state === 'unsupported'
      ? getHostSettingUnsupportedNote(hostLabel, t)
      : t(
          'settings.agents.defaultSurfaceServerDescription',
          'Agents started by {{host}} use this default, including CLI and orchestration workers. Agents you open from this computer use this computer’s setting.',
          { host: hostLabel }
        )
  const selectSurface = (next: AgentDefaultSurface | ''): void => {
    if (pending || (next !== 'chat' && next !== 'terminal')) {
      return
    }
    if (!onServer && next === surface) {
      return
    }
    choose(next)
  }
  return (
    <div id={AGENT_DEFAULT_SURFACE_SECTION_ID} className="scroll-mt-8" aria-busy={pending}>
      <SettingsGroup>
        <SettingsRow
          label={title}
          description={description}
          control={
            <SettingsSegmentedControl<AgentDefaultSurface | ''>
              size="sm"
              value={surface ?? ''}
              onChange={selectSurface}
              ariaLabel={title}
              options={[
                {
                  value: 'chat',
                  label: t('settings.agents.defaultOpensAsChat', 'Chat'),
                  disabled: pending
                },
                {
                  value: 'terminal',
                  label: t('settings.agents.defaultOpensAsCli', 'CLI'),
                  disabled: pending
                }
              ]}
            />
          }
        />
      </SettingsGroup>
    </div>
  )
}
