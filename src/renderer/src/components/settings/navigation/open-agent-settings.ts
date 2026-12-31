import { AGENTS_INSTALLED_SECTION_ID } from '../agents/agent-settings-navigation'
import { appStoreActions } from '@/store/actions'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'

export function openAgentSettingsAction(
  host: RuntimeClientTarget | undefined,
  t: Translate = translate,
  sectionId = AGENTS_INSTALLED_SECTION_ID
): { label: string; disabled: false; onClick: () => void } {
  return {
    label: t('components.native-chat.install.openAgentSettings', 'Open Settings'),
    disabled: false,
    onClick: () => {
      appStoreActions.openSettingsTarget({
        pane: 'agent-catalog',
        sectionId,
        repoId: null,
        ...(host ? { hostScope: host } : {})
      })
      appStoreActions.openSettingsPage()
    }
  }
}
