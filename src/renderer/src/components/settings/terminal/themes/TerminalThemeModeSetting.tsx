import type { TerminalThemeSlot } from '../../../../../../shared/terminal-themes/terminal-color-overrides'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsSegmentedControl } from '../../form-controls/SettingsFormControls'
import { SearchableSetting } from '../../section-layout/SearchableSetting'
import { searchKeywords } from '../../search/settings-search-keywords'
import { TERMINAL_THEME_MODE_SETTING_ID } from './terminal-theme-search'

export function TerminalThemeModeSetting({
  target,
  onChange
}: {
  target: TerminalThemeSlot
  onChange: (target: TerminalThemeSlot) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <SearchableSetting
      id={TERMINAL_THEME_MODE_SETTING_ID}
      title={t('auto.components.settings.TerminalThemeSections.2318e07c68', 'Theme mode')}
      keywords={searchKeywords(
        [
          { key: 'auto.components.settings.terminal.search.f66a7cf715', fallback: 'terminal' },
          { key: 'auto.components.settings.terminal.search.0ce176909a', fallback: 'theme' },
          { key: 'auto.components.settings.terminal.search.f785374072', fallback: 'dark' },
          { key: 'auto.components.settings.terminal.search.411229c636', fallback: 'light' }
        ],
        t
      )}
      forceVisible
    >
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">
          {t('auto.components.settings.TerminalThemeSections.2318e07c68', 'Theme mode')}
        </p>
        <SettingsSegmentedControl
          value={target}
          onChange={onChange}
          ariaLabel={t(
            'auto.components.settings.TerminalThemeSections.target_aria',
            'Terminal theme mode'
          )}
          equalWidth
          options={[
            {
              value: 'dark',
              label: t('auto.components.settings.TerminalThemeSections.target_dark', 'Dark')
            },
            {
              value: 'light',
              label: t('auto.components.settings.TerminalThemeSections.target_light', 'Light')
            }
          ]}
        />
      </div>
    </SearchableSetting>
  )
}
