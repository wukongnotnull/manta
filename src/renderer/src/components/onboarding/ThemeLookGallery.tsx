import type React from 'react'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import { usePluginTerminalThemes, usePluginThemes } from '@/store/plugins/appearance/plugin-themes'
import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import { buildThemeLooks, type ThemeLook, type ThemeLookBase } from './onboarding-theme-looks'
import { selectedThemeLookId } from './onboarding-theme-look-settings'

export type ThemeLooksByBase = Record<ThemeLookBase, ThemeLook[]>

/** The looks for both modes and which one each mode's slot holds now. */
export function useThemeLooks(
  settings: GlobalSettings | null,
  baseline: GlobalSettings | null
): {
  looks: ThemeLooksByBase
  selected: Record<ThemeLookBase, string | null>
  pluginTerminalThemes: ReturnType<typeof usePluginTerminalThemes>
} {
  const t = useTranslate()
  const pluginThemes = usePluginThemes()
  const pluginTerminalThemes = usePluginTerminalThemes()
  const languageRevision = useUiLanguageRevision()
  const looks = useMemo<ThemeLooksByBase>(() => {
    if (!baseline) {
      return { dark: [], light: [] }
    }
    const labels = {
      orca: t('components.onboarding.theme.looks.sourceBuiltIn', 'Built in'),
      community: t('components.onboarding.theme.looks.sourceCommunity', 'Terminal palette'),
      builtIn: (base: ThemeLookBase) =>
        base === 'dark'
          ? t('components.onboarding.theme.looks.orcaDark', 'Orca Dark')
          : t('components.onboarding.theme.looks.orcaLight', 'Orca Light')
    }
    const build = (base: ThemeLookBase): ThemeLook[] =>
      buildThemeLooks({ base, pluginThemes, pluginTerminalThemes, baseline, labels }, t)
    return { dark: build('dark'), light: build('light') }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- languageRevision re-reads translated labels
  }, [baseline, pluginThemes, pluginTerminalThemes, languageRevision, t])
  const selected = {
    dark: settings ? selectedThemeLookId(settings, 'dark', looks.dark) : null,
    light: settings ? selectedThemeLookId(settings, 'light', looks.light) : null
  }
  return { looks, selected, pluginTerminalThemes }
}

/** Under System: quiet borderless switch for which persisted look the strip edits. */
export function ThemeSlotControl({
  value,
  osBase,
  onChange
}: {
  value: ThemeLookBase
  osBase: ThemeLookBase
  onChange: (base: ThemeLookBase) => void
}): React.JSX.Element {
  const t = useTranslate()
  const options: { value: ThemeLookBase; label: string; tooltip: string }[] = [
    {
      value: 'dark',
      label: t('components.onboarding.theme.looks.darkLook', 'Dark look'),
      tooltip: t(
        'components.onboarding.theme.looks.showsWhenDark',
        'Shows when your system is dark'
      )
    },
    {
      value: 'light',
      label: t('components.onboarding.theme.looks.lightLook', 'Light look'),
      tooltip: t(
        'components.onboarding.theme.looks.showsWhenLight',
        'Shows when your system is light'
      )
    }
  ]

  return (
    <SegmentedControl
      ariaLabel={t('components.onboarding.theme.looks.slotLabel', 'Look to edit')}
      value={value}
      onChange={onChange}
      size="sm"
      overlayTooltip
      options={options.map((opt) => ({
        value: opt.value,
        label: (
          <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
            {opt.label}
            {opt.value === osBase ? (
              <span className="text-2xs font-normal text-muted-foreground">
                {t('components.onboarding.theme.looks.activeNow', 'now')}
              </span>
            ) : null}
          </span>
        ),
        tooltip: opt.tooltip
      }))}
    />
  )
}
