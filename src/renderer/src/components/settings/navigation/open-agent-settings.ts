import { appStoreActions } from '@/store/actions'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'

/** Commands live in the catalog. Shared defaults stay on the Agents page. */
export function openAgentSettingsAction(
  host: RuntimeClientTarget | undefined,
  t: Translate = translate,
  pane: 'agents' | 'agent-catalog' = 'agent-catalog'
): { label: string; disabled: false; onClick: () => void } {
  return {
    label: t('components.native-chat.install.openAgentSettings', 'Open Settings'),
    disabled: false,
    onClick: () => {
      appStoreActions.openSettingsTarget({
        pane,
        repoId: null,
        ...(host ? { hostScope: host } : {})
      })
      appStoreActions.openSettingsPage()
    }
  }
}
