import type { ExtensionSkillListing } from '../../../../../shared/plugins/contributions/extension-skill-contribution'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { PluginContribution } from './plugin-contributions'

export function withMode(
  kindLabel: string,
  mode: 'light' | 'dark' | 'unknown' | undefined,
  t: Translate = translate
): string {
  if (mode === 'dark') {
    return `${kindLabel} · ${t('auto.components.settings.pluginContributions.dark', 'Dark')}`
  }
  if (mode === 'light') {
    return `${kindLabel} · ${t('auto.components.settings.pluginContributions.light', 'Light')}`
  }
  return kindLabel
}

/** Each item's text, or its id when it shows only an icon. */
export function statusBarItemTitles(
  items: readonly { id: string; text?: string }[] | undefined
): string[] {
  return (items ?? []).map((item) => item.text || item.id)
}

export function statusBarContributionRows(
  titles: readonly string[],
  t: Translate = translate
): PluginContribution[] {
  const detail = t('auto.components.settings.pluginContributions.statusBar', 'Status bar')
  return titles.map((title, index) => ({
    key: `statusBarItems:${index}`,
    kind: 'statusBarItems',
    title,
    detail,
    tone: 'default'
  }))
}

export function fontContributionRows(
  families: readonly string[],
  t: Translate = translate
): PluginContribution[] {
  const detail = t(
    'auto.components.settings.pluginContributions.font',
    'Font for the terminal, editor or interface'
  )
  return families.map((title, index) => ({
    key: `fonts:${index}`,
    kind: 'fonts',
    title,
    detail,
    tone: 'default'
  }))
}

/** Each server with its URL or the command line that starts it, so a review shows what runs. */
export function mcpServerContributionRows(
  servers: readonly { name: string; detail: string }[],
  t: Translate = translate
): PluginContribution[] {
  const label = t('auto.components.settings.PluginDetailSections.mcpServer', 'MCP server')
  return servers.map((server, index) => ({
    key: `mcpServers:${index}`,
    kind: 'mcpServers',
    title: server.name,
    detail: server.detail ? `${label} · ${server.detail}` : label,
    tone: 'default'
  }))
}

export function vmRecipeContributionRows(
  titles: readonly string[],
  t: Translate = translate
): PluginContribution[] {
  const detail = t('auto.components.settings.PluginDetailSections.recipe', 'Machine recipe')
  return titles.map((title, index) => ({
    key: `vmRecipes:${index}`,
    kind: 'vmRecipes',
    title,
    detail,
    tone: 'default'
  }))
}

export function extensionSkillRows(
  skills: readonly ExtensionSkillListing[],
  t: Translate
): PluginContribution[] {
  const rows: PluginContribution[] = []
  for (const skill of skills) {
    const issue =
      skill.issue === 'modified-locally'
        ? t('extensionSkills.edited', 'Kept your local changes')
        : skill.issue === 'claimed-by-other-extension'
          ? t('extensionSkills.claimed', 'Another extension provides this skill')
          : skill.issue === 'existing-unowned'
            ? t('extensionSkills.exists', 'Kept the existing skill with this name')
            : skill.issue === 'provider-conflict'
              ? t('extensionSkills.provider', 'Kept an existing copy in an agent folder')
              : skill.issue === 'sync-failed'
                ? t('extensionSkills.failed', 'Could not sync this skill')
                : undefined
    rows.push({
      key: `skills:${skill.name}`,
      kind: 'skills',
      title: skill.name,
      detail: [t('extensionSkills.label', 'Agent skill'), issue, skill.description ?? skill.path]
        .filter(Boolean)
        .join(' · '),
      tone: issue ? 'warning' : 'default'
    })
  }
  return rows
}

/** "recipes/ubuntu-dev.json" → "Ubuntu dev"; manifests name these files by path only. */
export function nameFromContributionPath(path: string): string {
  const file = path.split('/').pop() ?? path
  const words = file
    .replace(/\.json$/i, '')
    .replace(/[-_.]+/g, ' ')
    .trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : path
}
