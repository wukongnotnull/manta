import { useExtensionTabTargetSessionKey } from '@/components/native-chat/dock-zones/extension-tab-target'
import { toast } from 'sonner'
import type { PluginHostPanel } from '../../../../../shared/plugins/plugin-list-entry'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import { Button } from '../../ui/button'
import {
  canOpenExtensionTab,
  openExtensionTab
} from '@/components/native-chat/dock-zones/extension-tab-actions'

export function openPluginPanelFromSettings(panel: Pick<PluginHostPanel, 'tabKey'>): void {
  if (!canOpenExtensionTab()) {
    toast.info(translate('extensionTabs.needsSession', 'Choose a session to open this tab.'))
  } else if (!openExtensionTab(panel.tabKey)) {
    toast.info(translate('extensionTabs.unavailable', 'This extension tab is unavailable.'))
  }
}

export function PluginContributionActionPanel({
  panel
}: {
  panel: PluginHostPanel
}): React.JSX.Element {
  const t = useTranslate()
  const available = useExtensionTabTargetSessionKey() !== null
  return (
    <span className="flex items-center gap-2">
      {!available ? (
        <span className="text-xs text-muted-foreground">
          {t('extensionTabs.needsSession', 'Choose a session to open this tab.')}
        </span>
      ) : null}
      <Button
        variant="outline"
        size="xs"
        disabled={!available}
        aria-label={t('extensionTabs.openNamed', 'Open extension tab {{name}}', {
          name: panel.title
        })}
        onClick={() => openPluginPanelFromSettings(panel)}
      >
        {t('extensionTabs.open', 'Open extension tab')}
      </Button>
    </span>
  )
}
