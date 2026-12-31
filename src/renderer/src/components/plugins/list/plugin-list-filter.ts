import type { PluginCatalogType } from '../../../../../shared/plugins/catalog/plugin-catalog-types'
import { isSkillsEntry, type PluginListEntry } from './plugin-list-entries'

/** Narrowing the list by kind and by catalog; empty sets mean "any". */
export type PluginListFilter = {
  categories: ReadonlySet<string>
  sourceIds: ReadonlySet<string>
}

export const NO_PLUGIN_LIST_FILTER: PluginListFilter = {
  categories: new Set(),
  sourceIds: new Set()
}

/** Synthetic source for plugins no catalog lists: dev folders, local and Git installs. */
export const PLUGIN_LOCAL_SOURCE_ID = 'local'

// Why: "official" is trust, shown by the verified mark; it isn't a kind of plugin to filter by.
const NON_KIND_CATEGORIES = new Set(['official'])

/** Catalog categories folded into the kinds people look for; unknown ones stand alone. */
const KIND_BY_CATEGORY: Readonly<Record<string, PluginFilterKind>> = {
  themes: 'themes',
  'app-themes': 'themes',
  'terminal-themes': 'themes',
  icons: 'icons',
  'icon-themes': 'icons',
  languages: 'languages',
  syntax: 'languages',
  syntaxes: 'languages',
  'language-packs': 'translations',
  localization: 'translations',
  i18n: 'translations',
  translations: 'translations',
  editors: 'editors',
  'file-viewers': 'editors',
  keybindings: 'commands',
  commands: 'commands',
  panels: 'commands',
  'vm-recipes': 'machines',
  machines: 'machines',
  recipes: 'machines',
  games: 'games'
}

const PLUGIN_FILTER_KINDS = [
  'themes',
  'languages',
  'translations',
  'icons',
  'editors',
  'skills',
  'commands',
  'machines',
  'games'
] as const
export type PluginFilterKind = (typeof PLUGIN_FILTER_KINDS)[number]

export function isPluginFilterKind(value: string): value is PluginFilterKind {
  return PLUGIN_FILTER_KINDS.some((kind) => kind === value)
}

const KIND_BY_TYPE: Readonly<Record<PluginCatalogType, PluginFilterKind>> = {
  'app-theme': 'themes',
  'terminal-theme': 'themes',
  'icon-theme': 'icons',
  syntax: 'languages',
  'interface-language': 'translations',
  instructions: 'commands',
  panel: 'commands',
  editor: 'editors',
  worker: 'commands'
}

/** The filter kinds one plugin belongs to: known kinds, or the raw category when unmapped.
 *  Without catalog categories (local, dev, bundled) its contributed types decide. */
export function pluginFilterKinds(
  entry: Pick<PluginListEntry, 'categories'> &
    Partial<Pick<PluginListEntry, 'types' | 'installed' | 'listing'>>
): Set<string> {
  const kinds = new Set<string>()
  const onlySkills = isSkillsEntry({
    installed: entry.installed ?? null,
    listing: entry.listing ?? null
  })
  if (onlySkills) {
    kinds.add('skills')
  }
  for (const category of entry.categories) {
    if (
      !NON_KIND_CATEGORIES.has(category) &&
      !(onlySkills && KIND_BY_CATEGORY[category] === 'commands')
    ) {
      kinds.add(KIND_BY_CATEGORY[category] ?? category)
    }
  }
  if (kinds.size === 0) {
    for (const type of entry.types ?? []) {
      kinds.add(KIND_BY_TYPE[type])
    }
  }
  if (
    entry.installed?.skills?.length ||
    entry.listing?.release?.contributes?.some((item) => item.kind === 'skills')
  ) {
    kinds.add('skills')
  }
  return kinds
}

/** Kinds present in the list with how many plugins each has; known kinds first, in a fixed order. */
export function pluginFilterCategories(entries: readonly PluginListEntry[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const entry of entries) {
    for (const kind of pluginFilterKinds(entry)) {
      counts.set(kind, (counts.get(kind) ?? 0) + 1)
    }
  }
  const rank = (kind: string): number => {
    return isPluginFilterKind(kind) ? PLUGIN_FILTER_KINDS.indexOf(kind) : PLUGIN_FILTER_KINDS.length
  }
  return [...counts.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
}

export function matchesPluginFilter(entry: PluginListEntry, filter: PluginListFilter): boolean {
  if (filter.categories.size > 0) {
    const kinds = pluginFilterKinds(entry)
    if (![...filter.categories].some((kind) => kinds.has(kind))) {
      return false
    }
  }
  if (filter.sourceIds.size > 0) {
    if (entry.catalogIds.some((sourceId) => filter.sourceIds.has(sourceId))) {
      return true
    }
    return entry.catalogIds.length === 0 && filter.sourceIds.has(PLUGIN_LOCAL_SOURCE_ID)
  }
  return true
}

export function pluginFilterSize(filter: PluginListFilter): number {
  return filter.categories.size + filter.sourceIds.size
}
