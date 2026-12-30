import type React from 'react'
import { useEffect } from 'react'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { OpenInContextSubmenu } from '@/components/file-actions/OpenInContextSubmenu'
import {
  shouldShowCollapseFolderAction,
  shouldShowCopyFileAction,
  shouldShowFindInFolderAction,
  shouldShowOpenInTerminalAction,
  shouldShowRemoteDownloadAction,
  shouldShowViewFileAction
} from '@/components/right-sidebar/file-explorer/panel/file-explorer-row-action-visibility'
import {
  copyFileToOsClipboard,
  downloadRemoteFile
} from '@/components/right-sidebar/file-explorer/panel/file-explorer-row-file-transfer'
import type { TreeNode } from '@/components/right-sidebar/file-explorer/tree/file-explorer-types'
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { LocalOnlyMenuHint } from '@/components/ui/local-only-menu-hint'
import { preventSecondaryMenuSelection } from '@/components/ui/prevent-secondary-menu-selection'
import { useTranslate } from '@/i18n/use-translate'
import { isRevealOrEditorOpenBlocked } from '@/lib/files/os-open/local-path-open-guard'
import {
  getRevealInFileManagerLabel,
  revealInFileManager
} from '@/lib/files/os-open/reveal-in-file-manager'
import { CLOSE_ALL_CONTEXT_MENUS_EVENT } from '@/lib/overlay-interaction/close-all-context-menus'
import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import { detectLanguage } from '../../../../../../shared/editor-language/editor-language-detect'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

export type SidePanelFileTreeContextMenuProps = {
  node: TreeNode
  worktreeId: string
  isExpanded: boolean
  targetDir: string
  targetDepth: number
  writesBlocked: boolean
  revealOwner: ExecutionHostId | 'unresolved'
  connectionId: string | null
  runtimeDownloadContext: RuntimeFileOperationArgs | null
  canAddAsProject: boolean
  canOpenInOrcaBrowser: boolean
  copyPathShortcutLabel: string
  copyRelativePathShortcutLabel: string
  findInFolderShortcutLabel: string
  deleteShortcutLabel: string
  onStartNew: (type: 'file' | 'folder', dir: string, depth: number) => void
  onCopyPath: (node: TreeNode) => void
  onCopyRelativePath: (node: TreeNode) => void
  onDuplicate: (node: TreeNode) => void
  onAddFolderAsProject: (node: TreeNode) => void
  onOpenInTerminal: (node: TreeNode) => void
  onViewFile: (node: TreeNode) => void
  onOpenInOrcaBrowser: (node: TreeNode) => void
  onOpenMarkdownPreview: (node: TreeNode) => void
  onCollapseFolderSubtree: (node: TreeNode) => void
  onFindInFolder: (node: TreeNode) => void
  onStartRename: (node: TreeNode) => void
  onRequestDelete: (node: TreeNode) => void
}

/** Text-only right-click menu for side-panel File Explorer rows, aligned with the desktop explorer actions. */
export function SidePanelFileTreeContextMenu({
  node,
  worktreeId,
  isExpanded,
  targetDir,
  targetDepth,
  writesBlocked,
  revealOwner,
  connectionId,
  runtimeDownloadContext,
  canAddAsProject,
  canOpenInOrcaBrowser,
  copyPathShortcutLabel,
  copyRelativePathShortcutLabel,
  findInFolderShortcutLabel,
  deleteShortcutLabel,
  onStartNew,
  onCopyPath,
  onCopyRelativePath,
  onDuplicate,
  onAddFolderAsProject,
  onOpenInTerminal,
  onViewFile,
  onOpenInOrcaBrowser,
  onOpenMarkdownPreview,
  onCollapseFolderSubtree,
  onFindInFolder,
  onStartRename,
  onRequestDelete
}: SidePanelFileTreeContextMenuProps): React.JSX.Element {
  const t = useTranslate()
  const isMac = getRendererAppPlatform() === 'darwin'
  const revealBlocked = isRevealOrEditorOpenBlocked(revealOwner)
  const showCopyFileAction = shouldShowCopyFileAction(node, connectionId, 1)
  const showRemoteDownloadAction = shouldShowRemoteDownloadAction(
    node,
    connectionId,
    runtimeDownloadContext
  )

  return (
    <ContextMenuContent
      className="min-w-60"
      onPointerUpCapture={preventSecondaryMenuSelection}
      onCloseAutoFocus={(event) => event.preventDefault()}
    >
      <ContextMenuItem
        disabled={writesBlocked}
        onSelect={() => onStartNew('file', targetDir, targetDepth)}
      >
        {t('auto.components.right.sidebar.FileExplorerRow.37c875d827', 'New File')}
      </ContextMenuItem>
      <ContextMenuItem
        disabled={writesBlocked}
        onSelect={() => onStartNew('folder', targetDir, targetDepth)}
      >
        {t('auto.components.right.sidebar.FileExplorerRow.f61af83316', 'New Folder')}
      </ContextMenuItem>
      <ContextMenuSeparator />
      {showCopyFileAction ? (
        <ContextMenuItem onSelect={() => void copyFileToOsClipboard(node, connectionId)}>
          {t('auto.components.right.sidebar.FileExplorerRow.98a79948b3', 'Copy')}
        </ContextMenuItem>
      ) : null}
      <ContextMenuItem onSelect={() => onCopyPath(node)}>
        {t('auto.components.right.sidebar.FileExplorerRow.b5d436aa30', 'Copy Path')}
        {copyPathShortcutLabel !== 'Unassigned' ? (
          <ContextMenuShortcut>{copyPathShortcutLabel}</ContextMenuShortcut>
        ) : null}
      </ContextMenuItem>
      <ContextMenuItem onSelect={() => onCopyRelativePath(node)}>
        {t('auto.components.right.sidebar.FileExplorerRow.66a29dde82', 'Copy Relative Path')}
        {copyRelativePathShortcutLabel !== 'Unassigned' ? (
          <ContextMenuShortcut>{copyRelativePathShortcutLabel}</ContextMenuShortcut>
        ) : null}
      </ContextMenuItem>
      {!node.isDirectory ? (
        <ContextMenuItem disabled={writesBlocked} onSelect={() => onDuplicate(node)}>
          {t('auto.components.right.sidebar.FileExplorerRow.0fec99bfd7', 'Duplicate')}
        </ContextMenuItem>
      ) : null}
      {canAddAsProject ? (
        <ContextMenuItem onSelect={() => onAddFolderAsProject(node)}>
          {t('auto.components.right.sidebar.FileExplorerRow.1bb9be455c', 'Add as Project...')}
        </ContextMenuItem>
      ) : null}
      {shouldShowOpenInTerminalAction(node) ? (
        <ContextMenuItem onSelect={() => onOpenInTerminal(node)}>
          {t('auto.components.right.sidebar.FileExplorerRow.e887fa4b2e', 'Open in Terminal')}
        </ContextMenuItem>
      ) : null}
      {shouldShowViewFileAction(node) ? (
        <ContextMenuItem onSelect={() => onViewFile(node)}>
          {t('auto.components.right.sidebar.FileExplorerRow.1d8e182c32', 'View File')}
        </ContextMenuItem>
      ) : null}
      {!node.isDirectory && canOpenInOrcaBrowser ? (
        <ContextMenuItem onSelect={() => onOpenInOrcaBrowser(node)}>
          {t('auto.components.right.sidebar.FileExplorerRow.dd112c81d2', 'Open in Orca Browser')}
        </ContextMenuItem>
      ) : null}
      {!node.isDirectory && detectLanguage(node.path) === 'markdown' ? (
        <ContextMenuItem onSelect={() => onOpenMarkdownPreview(node)}>
          {t('auto.components.right.sidebar.FileExplorerRow.d87a4c42e1', 'Open Markdown Preview')}
        </ContextMenuItem>
      ) : null}
      {showRemoteDownloadAction ? (
        <ContextMenuItem
          onSelect={() => {
            const downloadTarget = runtimeDownloadContext ?? connectionId
            if (downloadTarget) {
              void downloadRemoteFile(node, downloadTarget)
            }
          }}
        >
          {node.isDirectory
            ? t('auto.components.right.sidebar.FileExplorerRow.7ac885bd2f', 'Download Folder')
            : t('auto.components.right.sidebar.FileExplorerRow.c2112579f6', 'Download')}
        </ContextMenuItem>
      ) : null}
      {shouldShowCollapseFolderAction(node, isExpanded) ? (
        <ContextMenuItem onSelect={() => onCollapseFolderSubtree(node)}>
          {t('auto.components.right.sidebar.FileExplorerRow.d6a25618aa', 'Collapse Folder')}
        </ContextMenuItem>
      ) : null}
      {shouldShowFindInFolderAction(node) ? (
        <ContextMenuItem onSelect={() => onFindInFolder(node)}>
          {t('auto.components.right.sidebar.FileExplorerRow.0df0e5abac', 'Find in Folder')}
          {findInFolderShortcutLabel !== 'Unassigned' ? (
            <ContextMenuShortcut>{findInFolderShortcutLabel}</ContextMenuShortcut>
          ) : null}
        </ContextMenuItem>
      ) : null}
      <OpenInContextSubmenu
        path={node.path}
        workspaceId={worktreeId}
        owner={revealOwner}
        hideIcons
      />
      <ContextMenuItem
        disabled={revealBlocked}
        onSelect={() => void revealInFileManager(node.path, revealOwner)}
      >
        {getRevealInFileManagerLabel(t)}
        {revealBlocked ? <LocalOnlyMenuHint /> : null}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem disabled={writesBlocked} onSelect={() => onStartRename(node)}>
        {t('auto.components.right.sidebar.FileExplorerRow.fc747429bf', 'Rename')}
        <ContextMenuShortcut>
          {isMac ? '↩' : t('auto.components.right.sidebar.FileExplorerRow.a06551beee', 'Enter')}
        </ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem
        variant="destructive"
        disabled={writesBlocked}
        onSelect={() => onRequestDelete(node)}
      >
        {t('auto.components.right.sidebar.FileExplorerRow.addc01145f', 'Delete')}
        {deleteShortcutLabel !== 'Unassigned' ? (
          <ContextMenuShortcut>{deleteShortcutLabel}</ContextMenuShortcut>
        ) : null}
      </ContextMenuItem>
    </ContextMenuContent>
  )
}

/** Text-only background right-click menu for empty space in the side-panel File Explorer tree. */
export function SidePanelFileTreeBackgroundMenu({
  open,
  onOpenChange,
  point,
  root,
  disabled,
  onStartNew
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  point: { x: number; y: number }
  root: string
  disabled: boolean
  onStartNew: (type: 'file' | 'folder', dir: string, depth: number) => void
}): React.JSX.Element {
  const t = useTranslate()

  useEffect(() => {
    if (!open) {
      return
    }
    const close = (): void => onOpenChange(false)
    window.addEventListener(CLOSE_ALL_CONTEXT_MENUS_EVENT, close)
    return () => window.removeEventListener(CLOSE_ALL_CONTEXT_MENUS_EVENT, close)
  }, [onOpenChange, open])

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenuTrigger asChild>
        <span
          aria-hidden="true"
          className="pointer-events-none fixed size-px opacity-0"
          style={{ left: point.x, top: point.y }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-48"
        sideOffset={0}
        align="start"
        onPointerUpCapture={preventSecondaryMenuSelection}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <DropdownMenuItem disabled={disabled} onSelect={() => onStartNew('file', root, 0)}>
          {t('auto.components.right.sidebar.FileExplorerBackgroundMenu.21fe46ed36', 'New File')}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={disabled} onSelect={() => onStartNew('folder', root, 0)}>
          {t('auto.components.right.sidebar.FileExplorerBackgroundMenu.3b5e2dcb8d', 'New Folder')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
