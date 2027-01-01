import {
  SidePanelDocumentActions,
  SidePanelDocumentPath,
  SidePanelTreeActions,
  UnsavedChangesDot
} from '../SidePanelToolbarControls'
import type React from 'react'
import { Code, Eye, PenNib as PenTool } from '@phosphor-icons/react'
import type { CustomEditorToggleValue } from '@/components/editor/view-mode/EditorViewToggle'
import {
  customEditorKeyOfToggle,
  customEditorToggleValue
} from '@/components/editor/view-mode/custom-editor-toggle'
import type { ActivePluginCustomEditor } from '@/store/plugins/file-editors/plugin-custom-editors'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useTranslate } from '@/i18n/use-translate'
import { basename } from '@/lib/path'
import {
  SidePanelFilesActionsMenu,
  type SidePanelFilesActionFile
} from './SidePanelFilesActionsMenu'
import type { SidePanelFileView } from './NativeChatSidePanelFiles'

const NO_CUSTOM_EDITORS: readonly ActivePluginCustomEditor[] = []

export function NativeChatSidePanelFilesToolbar({
  previewPath,
  fileDir,
  file,
  isEditableMarkdown,
  showSaveControl,
  canCopy = true,
  isDirty,
  saving,
  justSaved,
  copied,
  view,
  customEditors = NO_CUSTOM_EDITORS,
  activeCustomEditor = null,
  showTableOfContents,
  isTableOfContentsDisabled,
  hasFrontMatter,
  showFrontmatter,
  treeVisible,
  canCollapseAll,
  exportRootRef,
  onSave,
  onViewChange,
  onSelectCustomEditor,
  onToggleTableOfContents,
  onCopy,
  onCollapseAll,
  onToggleTree,
  onGoToFile,
  onToggleFrontmatter
}: {
  previewPath: string | null
  fileDir: string
  file: SidePanelFilesActionFile | null
  isEditableMarkdown: boolean
  showSaveControl?: boolean
  canCopy?: boolean
  isDirty: boolean
  saving: boolean
  justSaved: boolean
  copied: boolean
  view: SidePanelFileView
  customEditors?: readonly ActivePluginCustomEditor[]
  activeCustomEditor?: ActivePluginCustomEditor | null
  showTableOfContents: boolean
  isTableOfContentsDisabled: boolean
  hasFrontMatter: boolean
  showFrontmatter: boolean
  treeVisible: boolean
  canCollapseAll: boolean
  exportRootRef: React.RefObject<HTMLDivElement | null>
  onSave: () => void
  onViewChange: (view: SidePanelFileView) => void
  onSelectCustomEditor?: (editorKey: string) => void
  onToggleTableOfContents: () => void
  onCopy: () => void
  onCollapseAll: () => void
  onToggleTree: () => void
  onGoToFile: () => void
  onToggleFrontmatter: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const showSave = showSaveControl ?? isEditableMarkdown
  const showMarkdownActions = isEditableMarkdown && activeCustomEditor === null
  const hasCustomEditors = customEditors.length > 0
  type ViewControlValue = SidePanelFileView | CustomEditorToggleValue
  const activeViewValue: ViewControlValue = activeCustomEditor
    ? customEditorToggleValue(activeCustomEditor)
    : hasCustomEditors && !isEditableMarkdown
      ? 'code'
      : view
  const viewOptions: {
    value: ViewControlValue
    label: React.ReactNode
    ariaLabel: string
    tooltip: string
  }[] = hasCustomEditors
    ? [
        ...customEditors.map((editor) => ({
          value: customEditorToggleValue(editor),
          label: <PenTool className="size-3.5" />,
          ariaLabel: editor.title,
          tooltip: editor.title
        })),
        ...(isEditableMarkdown
          ? [
              {
                value: 'preview' as const,
                label: <Eye className="size-3.5" />,
                ariaLabel: t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor'),
                tooltip: t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor')
              }
            ]
          : []),
        {
          value: 'code' as const,
          label: <Code className="size-3.5" />,
          ariaLabel: t('components.native-chat.sidePanel.markdownSourceMode', 'Source'),
          tooltip: t('components.native-chat.sidePanel.markdownSourceMode', 'Source')
        }
      ]
    : [
        {
          value: 'preview' as const,
          label: <Eye className="size-3.5" />,
          ariaLabel: isEditableMarkdown
            ? t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor')
            : t('components.native-chat.sidePanel.filePreviewMode', 'Preview'),
          tooltip: isEditableMarkdown
            ? t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor')
            : t('components.native-chat.sidePanel.filePreviewMode', 'Preview')
        },
        {
          value: 'code' as const,
          label: <Code className="size-3.5" />,
          ariaLabel: isEditableMarkdown
            ? t('components.native-chat.sidePanel.markdownSourceMode', 'Source')
            : t('components.native-chat.sidePanel.fileCodeMode', 'Code'),
          tooltip: isEditableMarkdown
            ? t('components.native-chat.sidePanel.markdownSourceMode', 'Source')
            : t('components.native-chat.sidePanel.fileCodeMode', 'Code')
        }
      ]

  return (
    <div
      role="toolbar"
      aria-label={t('components.native-chat.sidePanel.filesControls', 'File Explorer controls')}
      className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-3"
    >
      <div
        className="flex min-w-0 items-center text-xs"
        title={file?.relativePath ?? (previewPath ? basename(previewPath) : undefined)}
      >
        {previewPath ? (
          <>
            <SidePanelDocumentPath relativeDir={fileDir} title={basename(previewPath)} />
            {showSave && isDirty ? <UnsavedChangesDot className="ml-1.5" /> : null}
          </>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {previewPath ? (
          <SidePanelDocumentActions
            isDirty={isDirty}
            saving={saving}
            justSaved={justSaved}
            onSave={showSave ? onSave : undefined}
            showTableOfContents={showTableOfContents}
            isTableOfContentsDisabled={isTableOfContentsDisabled}
            onToggleTableOfContents={showMarkdownActions ? onToggleTableOfContents : undefined}
            copied={copied}
            onCopy={onCopy}
            canCopy={canCopy}
          >
            <SegmentedControl<ViewControlValue>
              value={activeViewValue}
              onChange={(next) => {
                if (next === 'preview' || next === 'code') {
                  onViewChange(next)
                } else {
                  onSelectCustomEditor?.(customEditorKeyOfToggle(next))
                }
              }}
              size="icon"
              ariaLabel={t('components.native-chat.sidePanel.fileViewMode', 'File view mode')}
              options={viewOptions}
            />
          </SidePanelDocumentActions>
        ) : null}
        <SidePanelTreeActions
          canCollapseAllFolders={canCollapseAll}
          onCollapseAllFolders={onCollapseAll}
          showFileTree={treeVisible}
          onToggleFileTree={onToggleTree}
        />
        <SidePanelFilesActionsMenu
          treeVisible={treeVisible}
          canCollapseAll={canCollapseAll}
          file={file}
          isEditableMarkdown={showMarkdownActions}
          exportRootRef={exportRootRef}
          canExportMarkdownToPdf={!isTableOfContentsDisabled}
          canShowFrontmatterToggle={hasFrontMatter}
          frontmatterVisible={showFrontmatter}
          showTableOfContents={showTableOfContents}
          isTableOfContentsDisabled={isTableOfContentsDisabled}
          onGoToFile={onGoToFile}
          onToggleTree={onToggleTree}
          onCollapseAll={onCollapseAll}
          onToggleTableOfContents={onToggleTableOfContents}
          onToggleFrontmatter={onToggleFrontmatter}
        />
      </div>
    </div>
  )
}
