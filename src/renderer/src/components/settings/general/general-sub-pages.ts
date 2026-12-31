import type { Translate } from '@/i18n/use-translate'

export type GeneralSubPage = 'confirmations' | 'about'

export function getGeneralSubPageTitle(page: GeneralSubPage, t: Translate): string {
  return page === 'confirmations'
    ? t('settings.general.confirmations.title', 'Confirmations')
    : t('settings.general.aboutManta', 'About Manta')
}

export function resolveGeneralSubPage(sectionId?: string): GeneralSubPage | null {
  if (sectionId === 'general-confirmations' || sectionId?.startsWith('general-skip-')) {
    return 'confirmations'
  }
  if (
    sectionId === 'general-about' ||
    sectionId === 'general-check-for-updates' ||
    sectionId === 'advanced-uninstall'
  ) {
    return 'about'
  }
  return null
}
