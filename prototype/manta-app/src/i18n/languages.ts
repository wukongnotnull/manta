export type LocaleCode = "zh-Hans" | "en-US";

export interface LanguageOption {
  code: LocaleCode;
  englishName: string;
  localName: string;
}

const LANGUAGE_DEFINITIONS: readonly LanguageOption[] = [
  { code: "zh-Hans", englishName: "Chinese (Simplified)", localName: "中文（简体）" },
  { code: "en-US", englishName: "English (United States)", localName: "English (United States)" },
];

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [...LANGUAGE_DEFINITIONS].sort((a, b) =>
  a.englishName.localeCompare(b.englishName)
);

export const DEFAULT_LOCALE: LocaleCode = "zh-Hans";
export const LANGUAGE_STORAGE_KEY = "manta-prototype.locale";

export function isLocaleCode(value: unknown): value is LocaleCode {
  return typeof value === "string" && LANGUAGE_OPTIONS.some((option) => option.code === value);
}

export function normalizeLocale(value: unknown): LocaleCode {
  return isLocaleCode(value) ? value : DEFAULT_LOCALE;
}
