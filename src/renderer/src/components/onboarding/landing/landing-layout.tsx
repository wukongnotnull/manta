import { ShortcutKeyCombo } from '../../ui/ShortcutKeyCombo'
import type { ShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import logo from '../../../../../../resources/logo.svg'
import { useTranslate } from '@/i18n/use-translate'

export type LandingShortcutItem = {
  id: string
  shortcut: ShortcutKeyComboDetails
  action: string
}

export function LandingBrand(): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <div className="flex size-16 items-center justify-center rounded-2xl bg-brand-clay shadow-xs">
        <img
          src={logo}
          alt={t('auto.components.Landing.520304a067', 'Manta logo')}
          className="size-10"
        />
      </div>
      <h1 className="text-title font-semibold text-foreground">
        {t('auto.components.Landing.6ca6ff404e', 'MANTA')}
      </h1>
    </>
  )
}

export function LandingShortcutList({
  shortcuts
}: {
  shortcuts: readonly LandingShortcutItem[]
}): React.JSX.Element {
  return (
    <div className="mt-3 w-full max-w-xs space-y-3 border-t border-border pt-5">
      {shortcuts.map((shortcut) => (
        <div key={shortcut.id} className="grid grid-cols-[1fr_auto] items-center gap-3">
          <span className="min-w-0 text-footnote text-muted-foreground">{shortcut.action}</span>
          <ShortcutKeyCombo keys={shortcut.shortcut.keys} doubleTap={shortcut.shortcut.doubleTap} />
        </div>
      ))}
    </div>
  )
}
