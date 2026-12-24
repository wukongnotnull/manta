import { getRendererLanguageDetection } from '../../../../shared/i18n/ui-locale'
import { isPluginUiLanguage, UI_LANGUAGE_SYSTEM } from '../../../../shared/i18n/ui-language'
import { useLanguageReadiness } from '@/i18n/language-readiness'
import { getUiLanguageNativeLabel } from '@/i18n/supported-languages'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { usePluginLanguagePacks } from '@/store/plugins/localization/plugin-language-packs'
import { languageNames } from './language-pack-options'

/** The system language System resolves to, in its own script: the System row's gloss. */
export function useSystemLanguageNativeName(): string {
  const detection =
    useLanguageReadiness((state) => state.detection) ?? getRendererLanguageDetection()
  return getUiLanguageNativeLabel(detection.locale)
}

/** What the UI speaks now, named in its own script: the gloss on Help's Language row. */
export function useCurrentUiLanguageName(): string {
  const uiLanguage = useAppStoreKey('settings', (settings) => settings?.uiLanguage ?? null)
  const packs = usePluginLanguagePacks()
  const systemName = useSystemLanguageNativeName()
  if (uiLanguage === null || uiLanguage === UI_LANGUAGE_SYSTEM) {
    return systemName
  }
  if (isPluginUiLanguage(uiLanguage)) {
    const pack = packs.find((entry) => entry.id === uiLanguage)
    return pack ? languageNames(pack.locale).native : systemName
  }
  return getUiLanguageNativeLabel(uiLanguage) ?? systemName
}
