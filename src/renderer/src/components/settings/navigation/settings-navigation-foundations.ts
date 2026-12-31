import type { MutableRefObject } from 'react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import type { SpeechModelState } from '../../../../../shared/speech/speech-types'
import type { SourceControlAiSettings } from '../../../../../shared/source-control/ai/settings/source-control-ai-settings-types'
import { normalizeSourceControlAiSettings } from '../../../../../shared/source-control/ai/settings/source-control-ai-settings'
import { getDefaultVoiceSettings } from '../../../../../shared/orca-profiles/constants'
import type {
  SettingsNavSection,
  SettingsNavTarget
} from '@/components/settings/navigation/settings-navigation-types'
import type { SettingsDeepLinkTargetWatch } from './settings-deep-link-target-watcher'
import { getStatusBarEntries } from '../appearance/appearance-search'
import { USAGE_PERCENTAGE_DISPLAY_SETTING_ID } from '../appearance/appearance-usage-percentage-search'
import { WORKTREE_CARD_STYLE_SETTING_ID } from '../appearance/appearance-worktree-card-style-search'
import { OSC52_CLIPBOARD_SETTING_ID } from '../../terminal-pane/clipboard/osc52-clipboard-setting-anchor'
import { TERMINAL_THEME_MODE_SETTING_ID } from '../terminal/themes/terminal-theme-search'
import { TERMINAL_MAC_YEN_SETTING_ID } from '../terminal/platform/terminal-advanced-platform-search'
import { GENERAL_SETTING_OWNERS } from '../general/general-setting-anchors'
import { getBrowserPaneSearchGroups } from '../browser/browser-pane-search'
import { isSourceControlAiTarget } from '../source-control/source-control-ai-settings-targets'
import {
  getCommitMessageAiPaneSearchEntries,
  getHostedReviewCreationDefaultsSearchEntry
} from '../source-control/commit-message-ai-search'
import { getGitProviderApiBudgetSearchEntries } from '../source-control/git-provider-api-budget-search'
import { getAgentHistorySearchEntries } from '../agents/agents-search'
import { getChatAppearanceSearchEntries } from '../appearance/chat/chat-appearance-search'
import { isAgentCatalogTarget } from '../agents/agent-settings-navigation'
import { botSettingsSectionId } from '../bots/bot-settings-section-ids'
import {
  cancelSettingsListReveal,
  settingsScrollInset
} from '../section-layout/settings-list-scroll'
import { parseSettingsTitleTargetId } from '../section-layout/settings-target-highlight'

export const SHORTCUTS_ESCAPE_CONFIRM_TOAST_ID = 'shortcuts-escape-confirm'
export const SHORTCUTS_ESCAPE_CONFIRM_WINDOW_MS = 2200
export const SETTINGS_TARGET_HIGHLIGHT_MS = 3_000

export function getSettingsSectionId(
  pane: SettingsNavTarget,
  repoId: string | null,
  repoIdToRepresentative: Map<string, string>,
  sectionId?: string
): string {
  if (pane === 'bots' && sectionId) {
    return botSettingsSectionId(sectionId)
  }
  if (pane === 'repo' && repoId) {
    // Each project has one pane; map every host’s repo ID to its representative.
    return `repo-${repoIdToRepresentative.get(repoId) ?? repoId}`
  }
  if (pane === 'project-settings') {
    const firstRepoId = repoId
      ? (repoIdToRepresentative.get(repoId) ?? repoId)
      : repoIdToRepresentative.values().next().value
    return firstRepoId ? `repo-${firstRepoId}` : 'general'
  }
  if (
    pane === 'chat' &&
    sectionId &&
    (sectionId === 'chat-appearance' ||
      getChatAppearanceSearchEntries().some((entry) => entry.targetSectionId === sectionId))
  ) {
    return 'chat-style'
  }
  if (pane === 'browser' && sectionId) {
    if (sectionId === 'browser-suggest-sign-in-import') {
      return 'browser-profiles'
    }
    const title = parseSettingsTitleTargetId(sectionId)
    return (
      Object.entries(getBrowserPaneSearchGroups()).find(([, entries]) =>
        entries.some((entry) => entry.targetSectionId === sectionId || entry.title === title)
      )?.[0] ?? pane
    )
  }
  if (pane === 'git' && sectionId) {
    const title = parseSettingsTitleTargetId(sectionId)
    if (
      isSourceControlAiTarget(sectionId) ||
      (title && getCommitMessageAiPaneSearchEntries().some((entry) => entry.title === title))
    ) {
      return 'git-ai'
    }
    if (
      [
        getHostedReviewCreationDefaultsSearchEntry(),
        ...getGitProviderApiBudgetSearchEntries()
      ].some((entry) => entry.targetSectionId === sectionId || entry.title === title)
    ) {
      return 'git-reviews'
    }
  }
  if (pane === 'agents' && sectionId) {
    if (isAgentCatalogTarget(sectionId)) {
      return 'agent-catalog'
    }
    const title = parseSettingsTitleTargetId(sectionId)
    if (title && getAgentHistorySearchEntries(true).some((entry) => entry.title === title)) {
      return 'agent-history'
    }
  }
  if ((pane === 'appearance' || pane === 'appearance-window') && sectionId) {
    const title = parseSettingsTitleTargetId(sectionId)
    if (
      sectionId === USAGE_PERCENTAGE_DISPLAY_SETTING_ID ||
      (title && getStatusBarEntries().some((entry) => entry.title === title))
    ) {
      return 'appearance-status'
    }
    switch (sectionId) {
      case 'appearance-language':
      case 'appearance-language-row':
        return 'general'
      case WORKTREE_CARD_STYLE_SETTING_ID:
        return 'appearance-window'
      case TERMINAL_THEME_MODE_SETTING_ID:
        return 'terminal-appearance'
    }
  }
  if (pane === 'terminal' && sectionId === OSC52_CLIPBOARD_SETTING_ID) {
    return 'terminal-interaction'
  }
  if (pane === 'terminal' && sectionId === TERMINAL_MAC_YEN_SETTING_ID) {
    return 'terminal-advanced'
  }
  if (pane === 'general' && sectionId) {
    return sectionId === 'cli' ? 'cli' : (GENERAL_SETTING_OWNERS.get(sectionId) ?? pane)
  }
  if (pane === 'advanced' && sectionId === 'advanced-uninstall') {
    return 'general'
  }
  if (pane === 'advanced' && sectionId === 'advanced-orca-account') {
    return 'orca-account'
  }
  return pane
}

export function getFallbackVisibleSection(
  sections: SettingsNavSection[]
): SettingsNavSection | undefined {
  return sections.at(0)
}

export function hasReadyVoiceModel(
  settings: GlobalSettings,
  modelStates: readonly SpeechModelState[]
): boolean {
  const voiceSettings = settings.voice ?? getDefaultVoiceSettings()
  if (
    voiceSettings.sttModel !== '' &&
    modelStates.some((state) => state.id === voiceSettings.sttModel && state.status === 'ready')
  ) {
    return true
  }
  return modelStates.some((state) => state.status === 'ready')
}

export function getSettingsScrollTarget(
  sectionId: string,
  container?: HTMLElement | null
): HTMLElement | null {
  const title = parseSettingsTitleTargetId(sectionId)
  if (title !== null) {
    const activeId = container?.dataset.settingsActiveSection
    const root = activeId
      ? container?.querySelector<HTMLElement>(`[data-settings-section="${CSS.escape(activeId)}"]`)
      : (container ?? document)
    if (!root) {
      return null
    }
    return (
      root.querySelector<HTMLElement>(`[data-settings-search-title="${CSS.escape(title)}"]`) ??
      (root instanceof HTMLElement ? findSettingsRowByVisibleTitle(title, root) : null)
    )
  }
  return (
    container?.querySelector<HTMLElement>(`[data-settings-section="${CSS.escape(sectionId)}"]`) ??
    document.getElementById(sectionId)
  )
}

// Rows not wrapped in SearchableSetting are found by the label they render.
function findSettingsRowByVisibleTitle(title: string, root: HTMLElement): HTMLElement | null {
  const wanted = title.trim().toLowerCase()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement
    // The pane's own h2 heading is not a setting row.
    if (node.textContent?.trim().toLowerCase() !== wanted || !element || element.closest('h2')) {
      continue
    }
    // A group title stands for its whole card, not the heading text.
    const groupCard = element
      .closest('[data-settings-group-heading]')
      ?.closest('[data-settings-group]')
      ?.querySelector<HTMLElement>('[data-settings-group-card]')
    // Free-form card content has no row; the card stands in rather than the bare label.
    return (
      groupCard ??
      element.closest<HTMLElement>('[data-settings-row]') ??
      element.closest<HTMLElement>('[data-settings-group-card]') ??
      element
    )
  }
  return null
}

function hasNestedScroller(target: HTMLElement, container: HTMLElement): boolean {
  for (let node = target.parentElement; node && node !== container; node = node.parentElement) {
    const overflowY = getComputedStyle(node).overflowY
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return true
    }
  }
  return false
}

export function scrollSubsectionIntoView(
  targetId: string,
  container?: HTMLElement | null,
  scrollMode: 'always' | 'if-needed' = 'always'
): void {
  cancelSettingsListReveal()
  // Whole-pane swaps need inner scrolling only when the pane exceeds the viewport.
  const target = getSettingsScrollTarget(targetId, container)
  if (!target) {
    return
  }
  // A target inside its own scroll area (the Shortcuts list) needs every scroller moved, not just the page.
  if (!container || hasNestedScroller(target, container)) {
    target.scrollIntoView({ block: container ? 'center' : 'start' })
    return
  }
  const containerRect = container.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  const visibleTop = containerRect.top + settingsScrollInset(container)
  // Keep the group's context when a search result is already in view.
  if (
    scrollMode === 'if-needed' &&
    parseSettingsTitleTargetId(targetId) !== null &&
    targetRect.top >= visibleTop &&
    targetRect.bottom <= containerRect.bottom
  ) {
    return
  }
  const targetTop = targetRect.top - visibleTop + container.scrollTop
  const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight)
  container.scrollTo({ top: Math.min(Math.max(0, targetTop - 16), maxScrollTop) })
}

export function scrollActiveSettingsNavItemIntoView(container: HTMLElement | null): void {
  const active = container?.querySelector<HTMLElement>('[data-current="true"]')
  if (!container || !active) {
    return
  }
  const containerRect = container.getBoundingClientRect()
  const activeRect = active.getBoundingClientRect()
  if (activeRect.top >= containerRect.top && activeRect.bottom <= containerRect.bottom) {
    return
  }
  active.scrollIntoView({ block: 'center' })
}

export function readSourceControlAiSettings(settings: GlobalSettings): SourceControlAiSettings {
  return normalizeSourceControlAiSettings(settings.sourceControlAi, settings.commitMessageAi)
}

export function cancelPendingSettingsSubsectionScrollFrame(
  frameRef: MutableRefObject<number | null>
): void {
  if (frameRef.current !== null) {
    cancelAnimationFrame(frameRef.current)
    frameRef.current = null
  }
}

export function scheduleSettingsSubsectionScroll(
  frameRef: MutableRefObject<number | null>,
  scroll: () => void
): void {
  scroll()
  cancelPendingSettingsSubsectionScrollFrame(frameRef)
  let completed = false
  let frameId: number | undefined
  frameId = requestAnimationFrame(() => {
    completed = true
    if (frameRef.current === frameId) {
      frameRef.current = null
    }
    scroll()
  })
  if (!completed) {
    frameRef.current = frameId
  }
}

export function cancelPendingSettingsDeepLinkTargetWatch(
  watchRef: MutableRefObject<SettingsDeepLinkTargetWatch | null>
): void {
  watchRef.current?.cancel()
  watchRef.current = null
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  if (target.isContentEditable) {
    return true
  }
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}
