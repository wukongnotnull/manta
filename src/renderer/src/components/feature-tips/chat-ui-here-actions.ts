import { toast } from 'sonner'
import type { AgentDefaultSurface } from '../../../../shared/native-chat/settings/native-chat-appearance-settings'
import { normalizeAgentDefaultSurface } from '../../../../shared/native-chat/settings/native-chat-providers'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import { AGENT_DEFAULT_SURFACE_SECTION_ID } from '../settings/agents/agent-settings-navigation'
import { appStoreActions } from '@/store/actions'
import { showKeptSurfaceNotice } from '../settings/agents/surfaces/kept-surface-notice'
import {
  trackAgentDefaultSurfaceChanged,
  trackChatUiFeatureTipAction
} from './feature-tip-telemetry'

const KEPT_SURFACE_NOTICE_ID = 'feature-tip-kept-surface'

/** `saved` leaves confirmation to the caller; `reported` means a notice named the agents kept on their own surface, or a later change superseded this one. */
export type FeatureTipSurfaceResult = 'failed' | 'saved' | 'reported'

export async function setAgentDefaultSurfaceFromFeatureTip(
  surface: AgentDefaultSurface,
  { confirmWithToast = true }: { confirmWithToast?: boolean } = {}
): Promise<FeatureTipSurfaceResult> {
  const { settings, updateSettingsOrThrow } = useAppStore.getState()
  const fromSurface = normalizeAgentDefaultSurface(settings?.agentDefaultSurface)
  try {
    // Explicit per-agent choices survive a change to the default.
    await updateSettingsOrThrow({ agentDefaultSurface: surface })
    trackChatUiFeatureTipAction(
      surface === 'chat' ? 'chat-ui-off' : 'chat-ui-on',
      surface === 'chat' ? 'use_chat_ui' : 'switch_to_terminal'
    )
    trackAgentDefaultSurfaceChanged({
      from_mode: fromSurface,
      to_mode: surface,
      source: 'launch_card',
      launch_tip_shown: true
    })
    const latest = useAppStore.getState().settings
    // A later write superseded this one, so there is nothing to confirm.
    if (!latest || normalizeAgentDefaultSurface(latest.agentDefaultSurface) !== surface) {
      return 'reported'
    }
    // Agents set for themselves still open on the other surface; name them instead of the generic confirmation.
    if (
      showKeptSurfaceNotice({
        id: KEPT_SURFACE_NOTICE_ID,
        surface,
        writer: { fallbackSettings: latest, updateSettings: updateSettingsOrThrow }
      })
    ) {
      return 'reported'
    }
    if (surface === 'chat' && confirmWithToast) {
      toast.success(
        translate(
          'featureTips.chatUiHere.switched',
          'Chat UI is now the default for new agents. You can switch back any time in Settings → Agent catalog → Defaults.'
        )
      )
    }
    return 'saved'
  } catch {
    toast.error(
      surface === 'chat'
        ? translate(
            'featureTips.chatUiHere.saveFailed',
            'Could not turn on Chat UI. Turn it on in Settings → Agent catalog → Defaults.'
          )
        : translate(
            'featureTips.chatUiHere.terminalSaveFailed',
            'Could not switch to terminal. Turn off Chat UI in Settings → Agent catalog → Defaults.'
          )
    )
    return 'failed'
  }
}

export function openChatUiFeatureTipSettings(): void {
  appStoreActions.openSettingsTarget({
    pane: 'agent-catalog',
    repoId: null,
    hostScope: { kind: 'local' },
    sectionId: AGENT_DEFAULT_SURFACE_SECTION_ID
  })
  appStoreActions.openSettingsPage()
}
