const CJK_LOCALE_BY_SCRIPT: Readonly<Record<string, string>> = {
  Hans: 'zh-Hans',
  Hant: 'zh-Hant',
  Jpan: 'ja',
  Kore: 'ko'
}

function cjkLocaleOfTag(tag: string | null | undefined): string | null {
  if (!tag) {
    return null
  }
  try {
    return CJK_LOCALE_BY_SCRIPT[new Intl.Locale(tag).maximize().script ?? ''] ?? null
  } catch {
    return null
  }
}

/** Tells main.css which CJK serif and dash to use: the UI language's, else the system's. */
export function applyCjkTypographyLocale(
  uiLocale: string,
  systemLocale: string | null | undefined
): void {
  const locale = cjkLocaleOfTag(uiLocale) ?? cjkLocaleOfTag(systemLocale)
  if (locale) {
    document.documentElement.dataset.cjkLocale = locale
  } else {
    delete document.documentElement.dataset.cjkLocale
  }
}
