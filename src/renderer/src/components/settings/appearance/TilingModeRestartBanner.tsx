import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { guardedRestart } from '@/app-shell/updates/desktop-update-actions'
import { useTranslate } from '@/i18n/use-translate'
import { RestartBanner } from './RestartBanner'

export function TilingModeRestartBanner(): React.JSX.Element {
  const confirm = useConfirmationDialog()
  const t = useTranslate()
  return (
    <RestartBanner
      description={t(
        'settings.appearance.tilingWindowMode.restartDescription',
        'Restart Orca to apply the window frame change.'
      )}
      onRestart={() => guardedRestart(confirm, false)}
    />
  )
}
