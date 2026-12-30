import type React from 'react'
import {
  ArrowsInLineVertical,
  Check,
  Code,
  Copy,
  Eye,
  ListBullets,
  ListDashes,
  SpinnerGap as LoaderCircle,
  FloppyDisk as Save
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { basename } from '@/lib/path'
import {
  SidePanelFilesActionsMenu,
  type SidePanelFilesActionFile
} from './SidePanelFilesActionsMenu'
import type { SidePanelFileView } from './NativeChatSidePanelFiles'

function ToolbarButton({
  label,
  pressed,
  disabled,
  onClick,
  children
}: {
  label: string
  pressed?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const button = (
    <Button
      type="button"
      variant="chat-tool"
      size="icon-sm"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {disabled ? <span className="inline-flex">{button}</span> : button}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export function NativeChatSidePanelFilesToolbar({
  previewPath,
  fileDir,
  file,
  isEditableMarkdown,
  isDirty,
  saving,
  justSaved,
  copied,
  view,
  showTableOfContents,
  isTableOfContentsDisabled,
  hasFrontMatter,
  showFrontmatter,
  treeVisible,
  canCollapseAll,
  exportRootRef,
  onSave,
  onViewChange,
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
  isDirty: boolean
  saving: boolean
  justSaved: boolean
  copied: boolean
  view: SidePanelFileView
  showTableOfContents: boolean
  isTableOfContentsDisabled: boolean
  hasFrontMatter: boolean
  showFrontmatter: boolean
  treeVisible: boolean
  canCollapseAll: boolean
  exportRootRef: React.RefObject<HTMLDivElement | null>
  onSave: () => void
  onViewChange: (view: SidePanelFileView) => void
  onToggleTableOfContents: () => void
  onCopy: () => void
  onCollapseAll: () => void
  onToggleTree: () => void
  onGoToFile: () => void
  onToggleFrontmatter: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const copyLabel = copied
    ? t('components.native-chat.copyMessage.copied', 'Copied')
    : t('components.native-chat.sidePanel.copyFileContents', 'Copy file contents')
  const saveLabel = saving
    ? t('components.native-chat.sidePanel.savingFile', 'Saving…')
    : justSaved && !isDirty
      ? t('components.native-chat.sidePanel.savedFile', 'Saved')
      : t('components.native-chat.sidePanel.saveFile', 'Save file')
  const collapseAllLabel = t(
    'components.native-chat.sidePanel.collapseAllFolders',
    'Collapse all folders'
  )
  const treeLabel = t('components.native-chat.sidePanel.showFileTree', 'Show file tree')
  const tocLabel = isTableOfContentsDisabled
    ? t(
        'auto.components.editor.EditorPanelHeader.146cb5473c',
        'Table of Contents is available in rich or preview mode'
      )
    : t('auto.components.editor.EditorPanelHeader.5447c4f68f', 'Table of Contents')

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
            {fileDir ? (
              <>
                <span className="path-display-prefix text-chat-hint">{fileDir}</span>
                <span aria-hidden="true" className="shrink-0 px-1 text-chat-hint/60">
                  /
                </span>
              </>
            ) : null}
            <span className="path-display-file font-medium text-chat-foreground-strong">
              {basename(previewPath)}
            </span>
            {isEditableMarkdown && isDirty ? (
              <span
                className="ml-1.5 size-1.5 shrink-0 rounded-full bg-primary"
                title={t('components.native-chat.sidePanel.unsavedChanges', 'Unsaved changes')}
                aria-label={t('components.native-chat.sidePanel.unsavedChanges', 'Unsaved changes')}
              />
            ) : null}
          </>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {previewPath ? (
          <>
            {isEditableMarkdown ? (
              <ToolbarButton label={saveLabel} disabled={saving || !isDirty} onClick={onSave}>
                {saving ? (
                  <LoaderCircle className="size-3.5 animate-spin" />
                ) : justSaved && !isDirty ? (
                  <Check className="size-3.5" />
                ) : (
                  <Save className="size-3.5" />
                )}
              </ToolbarButton>
            ) : null}
            <SegmentedControl<SidePanelFileView>
              value={view}
              onChange={onViewChange}
              size="icon"
              ariaLabel={t('components.native-chat.sidePanel.fileViewMode', 'File view mode')}
              options={[
                {
                  value: 'preview',
                  label: <Eye className="size-3.5" />,
                  ariaLabel: isEditableMarkdown
                    ? t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor')
                    : t('components.native-chat.sidePanel.filePreviewMode', 'Preview'),
                  tooltip: isEditableMarkdown
                    ? t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor')
                    : t('components.native-chat.sidePanel.filePreviewMode', 'Preview')
                },
                {
                  value: 'code',
                  label: <Code className="size-3.5" />,
                  ariaLabel: isEditableMarkdown
                    ? t('components.native-chat.sidePanel.markdownSourceMode', 'Source')
                    : t('components.native-chat.sidePanel.fileCodeMode', 'Code'),
                  tooltip: isEditableMarkdown
                    ? t('components.native-chat.sidePanel.markdownSourceMode', 'Source')
                    : t('components.native-chat.sidePanel.fileCodeMode', 'Code')
                }
              ]}
            />
            {isEditableMarkdown ? (
              <ToolbarButton
                label={tocLabel}
                pressed={showTableOfContents && !isTableOfContentsDisabled}
                disabled={isTableOfContentsDisabled}
                onClick={onToggleTableOfContents}
              >
                <ListDashes className="size-3.5" />
              </ToolbarButton>
            ) : null}
            <ToolbarButton label={copyLabel} onClick={onCopy}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </ToolbarButton>
          </>
        ) : null}
        <ToolbarButton label={collapseAllLabel} disabled={!canCollapseAll} onClick={onCollapseAll}>
          <ArrowsInLineVertical className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton label={treeLabel} pressed={treeVisible} onClick={onToggleTree}>
          <ListBullets className="size-3.5" />
        </ToolbarButton>
        <SidePanelFilesActionsMenu
          treeVisible={treeVisible}
          canCollapseAll={canCollapseAll}
          file={file}
          isEditableMarkdown={isEditableMarkdown}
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
