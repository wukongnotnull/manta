import type { ArtifactRequestSource } from '@/components/artifacts/artifact-publish-flow'
import type { OpenFile } from '@/store/slices/editor/types/open-file'
import type { CustomEditorToggleValue, EditorToggleValue } from '../../view-mode/EditorViewToggle'
import type { EditorHeaderOpenFileState } from './editor-header'
import type { EditorReloadUi } from '../../external-changes/reload-from-disk/editor-reload-from-disk-feedback'
import { useAppStore } from '@/store'
import { dispatchWorkspaceTabCommand } from '@/lib/workspace/tabs/workspace-tab-commands'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'

export function closeWorkspaceTabById(tabId: string): void {
  // Why: an external file's tab can sit in a workspace other than the file's own.
  const worktreeId = ownWorkspaceEntries(useAppStore.getState().unifiedTabsByWorktree).find(
    ([, tabs]) => tabs.some((tab) => tab.id === tabId)
  )?.[0]
  if (worktreeId) {
    dispatchWorkspaceTabCommand({ type: 'close', target: { kind: 'tab', worktreeId, tabId } })
  }
}

export const NO_CUSTOM_EDITOR_TITLES: Readonly<Record<CustomEditorToggleValue, string>> = {}

export type EditorPanelHeaderProps = {
  activeFile: OpenFile
  copiedPathVisible: boolean
  isSingleDiff: boolean
  isDiffSurface: boolean
  isMarkdown: boolean
  isCsv: boolean
  isNotebook: boolean
  isSvg?: boolean
  /** Titles of the file's plugin editors, by toggle value; empty when none apply. */
  customEditorTitles?: Readonly<Record<CustomEditorToggleValue, string>>
  hasEditorToggle: boolean
  availableEditorToggleModes: readonly EditorToggleValue[]
  effectiveToggleValue: EditorToggleValue
  canOpenPreview: boolean
  canShowMarkdownPreview: boolean
  canShowMarkdownTableOfContents: boolean
  isMarkdownTableOfContentsDisabled: boolean
  shouldShowMarkdownExportAction: boolean
  canExportMarkdownToPdf: boolean
  showMarkdownTableOfContents: boolean
  canShowMarkdownFrontmatterToggle: boolean
  markdownFrontmatterVisible: boolean
  sideBySide: boolean
  openFileState: EditorHeaderOpenFileState
  onCopyPath: () => void
  onOpenDiffTargetFile: (preferredMarkdownViewMode?: 'rich') => void
  onOpenPreview: () => void
  onOpenMarkdownPreview: () => void
  onToggleSideBySide: () => void
  onEditorToggleChange: (next: EditorToggleValue) => void
  onToggleMarkdownTableOfContents: () => void
  onToggleMarkdownFrontmatter: () => void
  onExportMarkdownToPdf: () => void
  createArtifactRequest?: ArtifactRequestSource
  /** Reload from Disk; absent where the panel can't reload (e.g. fixtures without a panel). */
  onReloadFromDisk?: (ui?: EditorReloadUi) => void
  /** The workspace tab showing this panel; a top-edge group draws no tab strip to close it from. */
  closeTabId?: string | null
}
