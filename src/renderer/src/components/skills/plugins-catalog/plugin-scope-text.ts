import type { DiscoveredPlugin } from '../../../../../shared/skills/discovery/plugins'
import { projectNameOfPath } from './plugin-scope'
import type { Translate } from '@/i18n/use-translate'

/** Prototype scope phrasing: `User · External`, `Project · This machine`, project name appended. */
export function pluginScopeText(plugin: DiscoveredPlugin, t: Translate): string {
  let base: string
  if (plugin.scope === 'user') {
    base = plugin.builtin
      ? t('auto.components.skills.plugins.scopeText.userBuiltin', 'User · Built-in')
      : t('auto.components.skills.plugins.scopeText.userExternal', 'User · External')
  } else if (plugin.scope === 'project') {
    base = t('auto.components.skills.plugins.scopeText.projectShared', 'Project · Shared')
  } else {
    base = t('auto.components.skills.plugins.scopeText.projectLocal', 'Project · This machine')
  }
  return plugin.projectPath ? `${base} · ${projectNameOfPath(plugin.projectPath)}` : base
}

/** Distinct scope phrases for the row meta line, in stable order. */
export function pluginScopeSummary(records: readonly DiscoveredPlugin[], t: Translate): string {
  return [...new Set(records.map((record) => pluginScopeText(record, t)))].join('; ')
}
