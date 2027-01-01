import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { SwitchIndicator } from '@/components/ui/switch'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { getKeepScreenOnTitle } from '../settings/agents/behavior/keep-screen-on-copy'
import { useComputerNeedsScreenOn } from '../settings/agents/behavior/use-computer-needs-screen-on'

export function KeepScreenOnMenuItem({ awakeOff }: { awakeOff: boolean }): React.JSX.Element {
  const t = useTranslate()
  const keepScreenOn = useAppStoreKey('settings', (settings) => settings?.keepScreenOn === true)
  const needsScreenOn = useComputerNeedsScreenOn()
  const checked = !awakeOff && (needsScreenOn || keepScreenOn)
  return (
    <DropdownMenuItem
      role="menuitemcheckbox"
      aria-checked={checked}
      disabled={awakeOff || needsScreenOn}
      variant="setting"
      data-required={needsScreenOn}
      onSelect={(event) => {
        event.preventDefault()
        void appStoreActions.updateSettings({ keepScreenOn: !checked })
      }}
    >
      <span className="flex flex-col">
        <span>{getKeepScreenOnTitle(t)}</span>
        {needsScreenOn && (
          <span className="text-control-xs">
            {t('settings.keepScreenOn.menuRequired', 'This computer needs it on to stay awake')}
          </span>
        )}
      </span>
      <SwitchIndicator
        size="menu"
        checked={checked}
        data-disabled={needsScreenOn}
        className="ml-auto"
      />
    </DropdownMenuItem>
  )
}
