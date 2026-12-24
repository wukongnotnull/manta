import type { DiscoveredPlugin } from '../../../../../shared/skills/discovery/plugins'

/** Prototype scope taxonomy: user-level splits builtin/external, project-level shared/local. */
export type PluginScopeFilter =
  | 'all'
  | 'user'
  | 'project'
  | 'builtin'
  | 'external'
  | 'shared'
  | 'local'

export function pluginMatchesScope(plugin: DiscoveredPlugin, scope: PluginScopeFilter): boolean {
  switch (scope) {
    case 'all':
      return true
    case 'user':
      return plugin.scope === 'user'
    case 'project':
      return plugin.scope === 'project' || plugin.scope === 'local'
    case 'builtin':
      return plugin.scope === 'user' && plugin.builtin
    case 'external':
      return plugin.scope === 'user' && !plugin.builtin
    case 'shared':
      return plugin.scope === 'project'
    case 'local':
      return plugin.scope === 'local'
  }
}

/** A sub-scope selection highlights its parent row chip, like the prototype's parentScope. */
export function parentScopeOf(scope: PluginScopeFilter): 'all' | 'user' | 'project' {
  if (scope === 'builtin' || scope === 'external') {
    return 'user'
  }
  if (scope === 'shared' || scope === 'local') {
    return 'project'
  }
  return scope
}

export function isProjectScope(scope: PluginScopeFilter): boolean {
  return scope === 'project' || scope === 'shared' || scope === 'local'
}

export function projectNameOfPath(projectPath: string): string {
  const parts = projectPath.split(/[/\\]/).filter(Boolean)
  return parts.at(-1) ?? projectPath
}
