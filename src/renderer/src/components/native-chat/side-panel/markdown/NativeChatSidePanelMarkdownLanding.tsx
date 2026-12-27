import { useMemo, useState } from 'react'
import { FilePlus, FileText, FolderOpen, SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { basename, dirname } from '@/lib/path'
import type { MarkdownDocument } from '../../../../../../shared/file-listing/file-document'

export function NativeChatSidePanelMarkdownLanding({
  hasWorkspace,
  creating,
  docsLoading,
  workspaceDocs,
  onNewDocument,
  onOpenLocalFile,
  onOpenWorkspaceDoc
}: {
  hasWorkspace: boolean
  creating: boolean
  docsLoading: boolean
  workspaceDocs: readonly MarkdownDocument[]
  onNewDocument: () => void
  onOpenLocalFile: () => void
  onOpenWorkspaceDoc: (doc: MarkdownDocument) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [filter, setFilter] = useState('')

  const filteredDocs = useMemo(() => {
    const query = filter.trim().toLowerCase()
    if (!query) {
      return workspaceDocs
    }
    return workspaceDocs.filter((doc) => doc.relativePath.toLowerCase().includes(query))
  }, [filter, workspaceDocs])

  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col overflow-auto p-5">
      <div className="mx-auto my-auto flex w-full max-w-[360px] flex-col gap-4">
        <div className="flex flex-col items-center gap-1.5 text-center">
          <FileText className="mb-1 size-5 text-chat-hint" />
          <div className="text-sm font-medium text-chat-foreground-strong">
            {t('components.native-chat.sidePanel.markdownEmptyTitle', 'Markdown documents')}
          </div>
          <p className="m-0 max-w-72 text-xs leading-relaxed text-chat-hint">
            {t(
              'components.native-chat.sidePanel.markdownEmptyBody',
              'Create a new Markdown note or open a workspace or local .md file to edit alongside this chat.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={creating}
            onClick={onNewDocument}
          >
            {creating ? (
              <LoaderCircle className="size-3.5 animate-spin" />
            ) : (
              <FilePlus className="size-3.5" />
            )}
            {hasWorkspace
              ? t('components.native-chat.sidePanel.newMarkdown', 'New Markdown')
              : t('components.native-chat.sidePanel.newScratchpad', 'New note')}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onOpenLocalFile}>
            <FolderOpen className="size-3.5" />
            {t('components.native-chat.sidePanel.openLocalMarkdown', 'Open local file…')}
          </Button>
        </div>
        {hasWorkspace ? (
          <div className="flex flex-col gap-2 border-t border-chat-composer-border pt-3">
            <div className="flex items-center justify-between text-xs text-chat-hint">
              <span>
                {t('components.native-chat.sidePanel.workspaceMarkdownFiles', 'Workspace Markdown')}
              </span>
              {docsLoading ? <LoaderCircle className="size-3 animate-spin" /> : null}
            </div>
            {workspaceDocs.length > 6 ? (
              <Input
                type="text"
                density="compact"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder={t(
                  'components.native-chat.sidePanel.filterMarkdownFiles',
                  'Filter Markdown files'
                )}
                aria-label={t(
                  'components.native-chat.sidePanel.filterMarkdownFiles',
                  'Filter Markdown files'
                )}
              />
            ) : null}
            {filteredDocs.length > 0 ? (
              <div className="scrollbar-sleek flex max-h-60 flex-col gap-0.5 overflow-auto">
                {filteredDocs.map((doc) => {
                  const dir = doc.relativePath.includes('/') ? dirname(doc.relativePath) : ''
                  return (
                    <Button
                      key={doc.filePath}
                      type="button"
                      variant="picker-item"
                      size="picker-item"
                      onClick={() => onOpenWorkspaceDoc(doc)}
                    >
                      <FileText className="size-3.5 shrink-0 text-chat-hint" />
                      <span className="truncate font-medium text-chat-foreground-strong">
                        {basename(doc.filePath)}
                      </span>
                      {dir ? <span className="ml-auto truncate text-chat-hint">{dir}</span> : null}
                    </Button>
                  )
                })}
              </div>
            ) : !docsLoading ? (
              <p className="m-0 py-1 text-center text-xs text-chat-hint">
                {filter.trim()
                  ? t('components.native-chat.sidePanel.noMatchingFiles', 'No matching files')
                  : t(
                      'components.native-chat.sidePanel.noWorkspaceMarkdown',
                      'No Markdown files in this workspace yet.'
                    )}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
