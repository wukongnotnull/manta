import {
  getEditSidebarEntry,
  getSidebarShortcutTitles
} from '../appearance/appearance-sidebar-search'
import { getUsageDisplaySearchEntries } from '../usage/usage-display-search'
import { parseSettingsTitleTargetId } from '../section-layout/settings-target-highlight'
import type { SettingsNavigationTarget } from './settings-navigation-types'

/** Redirect saved links to the current pane and the row that replaced the old control. */
export function resolveSettingsDisplayTarget(
  target: SettingsNavigationTarget
): SettingsNavigationTarget {
  const { pane, sectionId } = target
  if (pane === 'automations') {
    return {
      ...target,
      pane: 'appearance-window',
      sectionId: getEditSidebarEntry().targetSectionId
    }
  }
  if (pane === 'appearance-status' || pane === 'appearance' || pane === 'appearance-window') {
    const title = sectionId && parseSettingsTitleTargetId(sectionId)
    const usage = sectionId
      ? getUsageDisplaySearchEntries().find(
          (entry) => entry.targetSectionId === sectionId || entry.title === title
        )
      : undefined
    if (usage || pane === 'appearance-status') {
      return { ...target, pane: 'usage-display', sectionId: usage?.targetSectionId }
    }
  }
  if (
    sectionId &&
    ['appearance', 'appearance-window', 'mobile', 'artifacts', 'share-skills'].includes(pane)
  ) {
    const editor = getEditSidebarEntry()
    const title = parseSettingsTitleTargetId(sectionId)
    if (
      sectionId === editor.targetSectionId ||
      (title && (title === editor.title || getSidebarShortcutTitles().includes(title)))
    ) {
      return { ...target, pane: 'appearance-window', sectionId: editor.targetSectionId }
    }
  }
  return target
}
