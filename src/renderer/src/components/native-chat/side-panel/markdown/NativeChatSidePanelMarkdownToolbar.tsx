import {
  SidePanelDocumentActions,
  SidePanelDocumentPath,
  SidePanelTreeActions,
  UnsavedChangesDot
} from '../SidePanelToolbarControls'
import {
  Check,
  CaretDown as ChevronDown,
  Code,
  Eye,
  FilePlus,
  FileText,
  FolderOpen,
  ListBullets as LayoutList
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useTranslate } from '@/i18n/use-translate'
import type { MarkdownDocument } from '../../../../../../shared/file-listing/file-document'
import type { SidePanelMarkdownViewMode } from './NativeChatSidePanelMarkdownEditor'

const MAX_DROPDOWN_DOCS = 30

export function NativeChatSidePanelMarkdownToolbar({
  title,
  relativeDir,
  activeWorkspaceFilePath,
  hasWorkspace,
  isFileBacked,
  isDirty,
  saving,
  justSaved,
  creating,
  copied,
  viewMode,
  showTableOfContents,
  isTableOfContentsDisabled,
  showFileTree = false,
  canCollapseAllFolders = false,
  workspaceDocs,
  onViewModeChange,
  onToggleTableOfContents,
  onToggleFileTree,
  onCollapseAllFolders,
  onSave,
  onCopy,
  onNewDocument,
  onOpenLocalFile,
  onShowAllDocuments,
  onOpenWorkspaceDoc,
  actionsMenu
}: {
  title: string
  relativeDir: string
  activeWorkspaceFilePath: string | null
  hasWorkspace: boolean
  isFileBacked: boolean
  isDirty: boolean
  saving: boolean
  justSaved: boolean
  creating: boolean
  copied: boolean
  viewMode: SidePanelMarkdownViewMode
  showTableOfContents: boolean
  isTableOfContentsDisabled: boolean
  showFileTree?: boolean
  canCollapseAllFolders?: boolean
  workspaceDocs: readonly MarkdownDocument[]
  onViewModeChange: (mode: SidePanelMarkdownViewMode) => void
  onToggleTableOfContents: () => void
  onToggleFileTree?: () => void
  onCollapseAllFolders?: () => void
  onSave: () => void
  onCopy: () => void
  onNewDocument: () => void
  onOpenLocalFile: () => void
  onShowAllDocuments: () => void
  onOpenWorkspaceDoc: (doc: MarkdownDocument) => void
  actionsMenu?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const richLabel = t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor')
  const sourceLabel = t('components.native-chat.sidePanel.markdownSourceMode', 'Source')

  return (
    <div
      role="toolbar"
      aria-label={t('components.native-chat.sidePanel.markdownControls', 'Markdown controls')}
      className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-3"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm" className="min-w-0 max-w-full">
              <FileText className="size-3.5 shrink-0 text-chat-hint" />
              <span
                className="flex min-w-0 items-center"
                title={relativeDir ? `${relativeDir} / ${title}` : title}
              >
                <SidePanelDocumentPath relativeDir={relativeDir} title={title} />
              </span>
              {isFileBacked && isDirty ? <UnsavedChangesDot /> : null}
              <ChevronDown className="size-3 shrink-0 text-chat-hint" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={4} className="w-64">
            <DropdownMenuItem disabled={creating} onSelect={onNewDocument}>
              <FilePlus className="size-3.5" />
              {hasWorkspace
                ? t('components.native-chat.sidePanel.newMarkdown', 'New Markdown')
                : t('components.native-chat.sidePanel.newScratchpad', 'New note')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenLocalFile}>
              <FolderOpen className="size-3.5" />
              {t('components.native-chat.sidePanel.openLocalMarkdown', 'Open local file…')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onShowAllDocuments}>
              <LayoutList className="size-3.5" />
              {t('components.native-chat.sidePanel.allMarkdownDocuments', 'All documents')}
            </DropdownMenuItem>
            {workspaceDocs.length > 0 ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>
                  {t(
                    'components.native-chat.sidePanel.workspaceMarkdownFiles',
                    'Workspace Markdown'
                  )}
                </DropdownMenuLabel>
                {workspaceDocs.slice(0, MAX_DROPDOWN_DOCS).map((doc) => {
                  const selected = activeWorkspaceFilePath === doc.filePath
                  return (
                    <DropdownMenuItem key={doc.filePath} onSelect={() => onOpenWorkspaceDoc(doc)}>
                      <FileText className="size-3.5 shrink-0" />
                      <span className="truncate">{doc.relativePath}</span>
                      {selected ? <Check className="ml-auto size-3.5 shrink-0" /> : null}
                    </DropdownMenuItem>
                  )
                })}
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <SidePanelDocumentActions
          isDirty={isDirty}
          saving={saving}
          justSaved={justSaved}
          onSave={isFileBacked ? onSave : undefined}
          showTableOfContents={showTableOfContents}
          isTableOfContentsDisabled={isTableOfContentsDisabled}
          onToggleTableOfContents={onToggleTableOfContents}
          copied={copied}
          onCopy={onCopy}
        >
          <SegmentedControl<SidePanelMarkdownViewMode>
            value={viewMode}
            onChange={onViewModeChange}
            size="icon"
            ariaLabel={t('components.native-chat.sidePanel.fileViewMode', 'File view mode')}
            options={[
              {
                value: 'rich',
                label: <Eye className="size-3.5" />,
                ariaLabel: richLabel,
                tooltip: richLabel
              },
              {
                value: 'source',
                label: <Code className="size-3.5" />,
                ariaLabel: sourceLabel,
                tooltip: sourceLabel
              }
            ]}
          />
        </SidePanelDocumentActions>
        {hasWorkspace ? (
          <SidePanelTreeActions
            canCollapseAllFolders={canCollapseAllFolders}
            onCollapseAllFolders={onCollapseAllFolders}
            showFileTree={showFileTree}
            onToggleFileTree={onToggleFileTree}
          />
        ) : null}
        {actionsMenu}
      </div>
    </div>
  )
}
