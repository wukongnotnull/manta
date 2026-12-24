import { useEffect, useRef, useState } from 'react'
import { Check, Code, Copy, Eye, FolderOpen, ListTree, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { basename, dirname } from '@/lib/path'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { relativePathInsideRoot } from '../../../../../../shared/file-access/cross-platform-path'
import { NativeChatSidePanelFileTree } from './NativeChatSidePanelFileTree'
import { NativeChatSidePanelFilePreview } from './NativeChatSidePanelFilePreview'
import { readSidePanelFile } from './native-chat-side-panel-files'
import type { RendererRuntimeFilePreviewResult } from '@/runtime/files/reads/runtime-paged-file-read'

export type SidePanelFileView = 'preview' | 'code'

type FileLoad =
  | { path: string; status: 'loading' }
  | { path: string; status: 'ready'; file: RendererRuntimeFilePreviewResult }
  | { path: string; status: 'error'; message: string }

function ToolbarButton({
  label,
  pressed,
  onClick,
  children
}: {
  label: string
  pressed?: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="chat-tool"
          size="icon-sm"
          aria-label={label}
          aria-pressed={pressed}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

/** The session's workspace files: the open file on the left, the tree on the right. */
export function NativeChatSidePanelFiles({
  worktreeId,
  previewPath,
  onOpenFile
}: {
  worktreeId: string | null
  previewPath: string | null
  onOpenFile: (path: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const root = workspaceFileRoot(worktree)
  const [view, setView] = useState<SidePanelFileView>('preview')
  const [showTree, setShowTree] = useState(true)
  const [load, setLoad] = useState<FileLoad | null>(null)
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<number | null>(null)

  useEffect(() => {
    if (!worktreeId || !root || !previewPath) {
      setLoad(null)
      return
    }
    let live = true
    setLoad({ path: previewPath, status: 'loading' })
    readSidePanelFile(worktreeId, root, previewPath).then(
      (file) => live && setLoad({ path: previewPath, status: 'ready', file }),
      (error: unknown) =>
        live &&
        setLoad({
          path: previewPath,
          status: 'error',
          message: error instanceof Error ? error.message : String(error)
        })
    )
    return () => {
      live = false
    }
  }, [previewPath, root, worktreeId])

  useEffect(
    () => () => {
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current)
      }
    },
    []
  )

  if (!worktreeId || !root) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
        <FolderOpen className="mb-1.5 size-5 text-chat-hint" />
        <div className="text-sm font-medium text-chat-foreground-strong">
          {t('components.native-chat.sidePanel.noWorkspaceTitle', 'No workspace folder')}
        </div>
        <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">
          {t(
            'components.native-chat.sidePanel.noWorkspaceBody',
            'Choose a workspace for this chat to browse its files.'
          )}
        </p>
      </div>
    )
  }

  const relative = previewPath ? (relativePathInsideRoot(root, previewPath) ?? previewPath) : ''
  const fileDir = relative.includes('/') ? dirname(relative) : ''
  const textContent =
    load?.status === 'ready' && !load.file.isBinary && load.path === previewPath
      ? load.file.content
      : null
  const copyContents = async (): Promise<void> => {
    if (textContent === null) {
      return
    }
    try {
      await window.api.ui.writeClipboardText(textContent)
      setCopied(true)
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current)
      }
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // The clipboard can refuse while the window is unfocused.
    }
  }
  const copyLabel = copied
    ? t('components.native-chat.copyMessage.copied', 'Copied')
    : t('components.native-chat.sidePanel.copyFileContents', 'Copy file contents')
  const treeLabel = t('components.native-chat.sidePanel.showFileTree', 'Show file tree')

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {previewPath ? (
        <div
          role="toolbar"
          aria-label={t('components.native-chat.sidePanel.filesControls', 'Files controls')}
          className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-3"
        >
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            {fileDir ? <span className="truncate text-chat-hint">{fileDir}</span> : null}
            <span className="truncate font-medium text-chat-foreground-strong">
              {basename(previewPath)}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <div
              role="radiogroup"
              aria-label={t('components.native-chat.sidePanel.fileViewMode', 'File view mode')}
              className="mr-1 inline-flex items-center gap-0.5 rounded-full bg-chat-composer-border/30 p-0.5"
            >
              {(['preview', 'code'] as const).map((mode) => {
                const label =
                  mode === 'preview'
                    ? t('components.native-chat.sidePanel.filePreviewMode', 'Preview')
                    : t('components.native-chat.sidePanel.fileCodeMode', 'Code')
                const Icon = mode === 'preview' ? Eye : Code
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={view === mode}
                    aria-label={label}
                    title={label}
                    className={cn(
                      'inline-flex h-6 items-center rounded-full px-2 transition-colors',
                      view === mode
                        ? 'bg-chat-composer-surface text-chat-foreground-strong shadow-xs'
                        : 'text-chat-hint hover:text-chat-foreground-strong'
                    )}
                    onClick={() => setView(mode)}
                  >
                    <Icon className="size-3.5" />
                  </button>
                )
              })}
            </div>
            <ToolbarButton label={copyLabel} onClick={() => void copyContents()}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </ToolbarButton>
            <ToolbarButton
              label={treeLabel}
              pressed={showTree}
              onClick={() => setShowTree((current) => !current)}
            >
              <ListTree className="size-3.5" />
            </ToolbarButton>
          </div>
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1">
        {previewPath ? (
          load?.status === 'ready' && load.path === previewPath ? (
            <NativeChatSidePanelFilePreview path={previewPath} file={load.file} view={view} />
          ) : load?.status === 'error' && load.path === previewPath ? (
            <p className="m-0 flex-1 p-4 text-xs text-chat-hint">{load.message}</p>
          ) : (
            <div className="flex-1 p-4">
              <LoaderCircle className="size-4 animate-spin text-chat-hint" />
            </div>
          )
        ) : (
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
            <FolderOpen className="mb-1.5 size-5 text-chat-hint" />
            <div className="text-sm font-medium text-chat-foreground-strong">
              {t('components.native-chat.sidePanel.filesEmptyTitle', 'Open files appear here')}
            </div>
            <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">
              {t('components.native-chat.sidePanel.filesEmptyBody', 'Pick a file in the tree.')}
            </p>
          </div>
        )}
        {showTree || !previewPath ? (
          <NativeChatSidePanelFileTree
            worktreeId={worktreeId}
            root={root}
            selectedPath={previewPath}
            onOpenFile={onOpenFile}
          />
        ) : null}
      </div>
    </div>
  )
}
