import i18next, {
  type BackendModule,
  type i18n as I18nInstance,
  type InitOptions,
  type Module,
  type ReadCallback,
  type TOptions
} from 'i18next'
import { withEnglishPluralDefault } from './i18n-plural-family'
import { isPseudoLocalizationLocale, pseudoLocalizeString } from './pseudo-localization'
import { DEFAULT_UI_LOCALE } from './ui-locale'
import type { PluginLanguagePackRegistration } from '../plugins/artifacts/plugin-language-pack-artifact'
import { replacePluginLanguagePackResources } from '../plugins/plugin-language-pack-i18n-resources'

// A trailing "." blocks replacement only with a word char after it (Orca.exe/.app/.com stay);
// sentence-final "Orca." still rebrands.
const BRAND_ORCA_RE = /(?<![/@.A-Za-z0-9_-])Orca(?!\.[A-Za-z0-9_-]|[A-Za-z0-9_-])/g
const BRAND_ORCA_UPPER_RE = /(?<![/@.A-Za-z0-9_-])ORCA(?!\.[A-Za-z0-9_-]|[A-Za-z0-9_-])/g
const BRAND_ORCA_WORKTREES_RE = /(?<![/@A-Za-z0-9_-])\.orca\/worktrees(?![A-Za-z0-9_-])/g
const BRAND_ORCA_PLUGIN_FILE_RE = /(?<![/@A-Za-z0-9_-])orca-plugin\.json(?![A-Za-z0-9_-])/g
const BRAND_AN_ORCA_CATALOG_FILE_RE = /\b([Aa])n orca-catalog\.json(?![A-Za-z0-9_-])/g
const BRAND_ORCA_CATALOG_FILE_RE = /(?<![/@A-Za-z0-9_-])orca-catalog\.json(?![A-Za-z0-9_-])/g
const BRAND_A_PLUGIN_EN_RE = /\b([Aa]) plugin(?!\.[A-Za-z0-9_-]|[A-Za-z0-9_-])/g
const BRAND_PLUGIN_EN_RE =
  /(?<![/@.A-Za-z0-9_-])(Plugin|plugin)(s?)(?!\.[A-Za-z0-9_-]|[A-Za-z0-9_-])/g

// Third-party AI tool plugins (Claude/Codex/Antigravity) and search aliases keep "plugin" copy.
const PRESERVED_THIRD_PARTY_PLUGIN_KEY_PREFIXES = [
  'auto.components.skills.',
  'auto.components.sidebar.SidebarNav.skills',
  'auto.lib.claudeAgentRowView.',
  'auto.components.settings.claudeSubagentNavigation.',
  'components.native-chat.',
  'hostCopy.skillSource',
  'auto.components.settings.plugins.search.aliases'
] as const

function shouldRenamePluginTerminology(key: string): boolean {
  return !PRESERVED_THIRD_PARTY_PLUGIN_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))
}

// Map upstream UI copy at render time so locale catalogs stay mergeable with upstream/main.
function applyMantaBrandCopy(text: string, key: string): string {
  let result = text
  if (result.includes('Orca') || result.includes('ORCA') || result.includes('.orca/worktrees')) {
    result = result
      .replace(BRAND_ORCA_RE, 'Manta')
      .replace(BRAND_ORCA_UPPER_RE, 'MANTA')
      .replace(BRAND_ORCA_WORKTREES_RE, '.manta/worktrees')
  }
  if (!shouldRenamePluginTerminology(key)) {
    return result
  }
  if (result.includes('orca-plugin.json') || result.includes('orca-catalog.json')) {
    result = result
      .replace(BRAND_ORCA_PLUGIN_FILE_RE, 'manta-extension.json')
      .replace(BRAND_AN_ORCA_CATALOG_FILE_RE, '$1 manta-catalog.json')
      .replace(BRAND_ORCA_CATALOG_FILE_RE, 'manta-catalog.json')
  }
  if (result.includes('插件')) {
    result = result.replaceAll('插件', '扩展')
  }
  if (result.includes('外掛')) {
    result = result.replaceAll('外掛', '擴充功能')
  }
  if (result.includes('plugin') || result.includes('Plugin')) {
    result = result
      .replace(BRAND_A_PLUGIN_EN_RE, '$1n extension')
      .replace(BRAND_PLUGIN_EN_RE, (_match, word: string, plural: string) =>
        word === 'Plugin' ? `Extension${plural}` : `extension${plural}`
      )
  }
  return result
}

export type OrcaI18n = {
  i18n: I18nInstance
  translate: (key: string, fallback: string, options?: TOptions) => string
  /** Returns whether any pack's resources changed. */
  setPluginLanguagePacks: (packs: readonly PluginLanguagePackRegistration[]) => boolean
  getPluginLanguagePacks: () => readonly PluginLanguagePackRegistration[]
  /** Maps a resolved UI locale to its i18next resource language; an unknown pack falls back to English. */
  resolveResourceLanguage: (locale: string) => string
}

/** Main and renderer share one setup; only how a built-in catalog loads differs. */
export function createOrcaI18n(options: {
  /** Undefined for English and unknown locales, which use caller fallbacks. */
  loadCatalog: (language: string) => Promise<Record<string, unknown>> | undefined
  englishResources: Record<string, unknown>
  modules?: Module[]
  initOptions?: InitOptions
}): OrcaI18n {
  const i18n = i18next.createInstance()
  let pluginLanguagePacks: readonly PluginLanguagePackRegistration[] = []

  const backend: BackendModule = {
    type: 'backend',
    init: () => {},
    read: (language: string, _namespace: string, callback: ReadCallback) => {
      const load = options.loadCatalog(language)
      if (!load) {
        callback(null, false)
        return
      }
      load.then(
        (catalog) => callback(null, catalog),
        (error) => callback(error instanceof Error ? error : new Error(String(error)), false)
      )
    }
  }

  i18n.use(backend)
  for (const module of options.modules ?? []) {
    i18n.use(module)
  }
  // In-memory resources make init synchronous, so callers can translate at module load.
  void i18n.init({
    fallbackLng: DEFAULT_UI_LOCALE,
    lng: DEFAULT_UI_LOCALE,
    // Default 'all' expands zh-Hant to [zh-Hant, zh, en], so missing keys would render Simplified.
    load: 'currentOnly',
    // Serve eager English from resources while the backend lazily supplies other languages.
    partialBundledLanguages: true,
    resources: { [DEFAULT_UI_LOCALE]: { translation: options.englishResources } },
    // An empty catalog value falls back to English instead of rendering blank.
    returnEmptyString: false,
    interpolation: { escapeValue: false },
    ...options.initOptions
  })

  return {
    i18n,
    translate: (key, fallback, translateOptions) => {
      const value = applyMantaBrandCopy(
        i18n.t(key, withEnglishPluralDefault(fallback, translateOptions)),
        key
      )
      return isPseudoLocalizationLocale(i18n.language) ? pseudoLocalizeString(value) : value
    },
    setPluginLanguagePacks: (packs) => {
      if (packs === pluginLanguagePacks) {
        return false
      }
      const changed = replacePluginLanguagePackResources(i18n, pluginLanguagePacks, packs)
      pluginLanguagePacks = packs
      return changed.size > 0
    },
    getPluginLanguagePacks: () => pluginLanguagePacks,
    resolveResourceLanguage: (locale) =>
      pluginLanguagePacks.find((pack) => pack.id === locale)?.resourceLanguage ??
      (locale.startsWith('plugin:') ? DEFAULT_UI_LOCALE : locale)
  }
}
