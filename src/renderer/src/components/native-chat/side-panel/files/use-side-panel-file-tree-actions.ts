import { useCallback, useMemo, useRef } from 'react'
import { toast } from 'sonner'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { folderRelativePathToIncludeGlob } from '@/components/right-sidebar/file-explorer/content-search/file-search-include-pattern'
import { useFileDeletion } from '@/components/right-sidebar/file-explorer/mutations/useFileDeletion'
import { useFileDuplicate } from '@/components/right-sidebar/file-explorer/mutations/useFileDuplicate'
import {
  buildAddProjectFromFolderModalData,
  canShowAddAsProjectAction
} from '@/components/right-sidebar/file-explorer/navigation/file-explorer-add-project-action'
import { useFileListOperationOwner } from '@/components/right-sidebar/file-explorer/navigation/file-explorer-operation-owner'
import { isPathEqualOrDescendant } from '@/components/right-sidebar/file-explorer/navigation/file-explorer-paths'
import {
  fileExplorerOwnerReadOnly,
  type TreeNode
} from '@/components/right-sidebar/file-explorer/tree/file-explorer-types'
import { createNewTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-create'
import {
  openFileInBrowserTab,
  useWorkspaceFileBrowserActionPredicate
} from '@/lib/browser/documents/file-preview'
import { getWorkspaceFileRevealOwner } from '@/lib/files/os-open/reveal-in-file-manager'
import { useShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { getConnectionIdFromState } from '@/lib/workspace/ownership/connection-owner-resolution'
import { runtimeEnvironmentIdOrLocalUnlessTwin } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import { appStoreActions } from '@/store/actions'
import { useRepoById } from '@/store/repos/use-repository-catalog'
import { useAppStoreFieldsWhen } from '@/store/use-app-store-keys'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../../shared/execution-host/execution-host'
import { relativePathInsideRoot } from '../../../../../../shared/file-access/cross-platform-path'
import { rebaseSidePanelPath, type SidePanelFileRow } from './native-chat-side-panel-files'
import { useSidePanelFileTreeInlineInput } from './use-side-panel-file-tree-inline-input'

export function useSidePanelFileTreeActions({
  worktreeId,
  root,
  refreshDir,
  ensureExpanded,
  collapseSubtree,
  rebaseExpandedPaths,
  removeExpandedSubtree,
  onOpenFile,
  onPathRenamed,
  onPathDeleted
}: {
  worktreeId: string
  root: string
  refreshDir: (dirPath: string) => Promise<void>
  ensureExpanded: (dirPath: string) => void
  collapseSubtree: (dirPath: string) => void
  rebaseExpandedPaths: (oldPath: string, newPath: string) => void
  removeExpandedSubtree: (deletedPath: string) => void
  onOpenFile: (path: string) => void
  onPathRenamed?: (oldPath: string, newPath: string) => void
  onPathDeleted?: (deletedPath: string) => void
}) {
  const worktree = useWorktreeById(worktreeId)
  const activeRepo = useRepoById(worktree?.repoId ?? null)
  const operationOwner = useFileListOperationOwner(worktreeId)
  const revealOwner = useAppStoreFieldsWhen(
    true,
    workspaceOwnerKeys,
    (state) =>
      getWorkspaceFileRevealOwner(state, worktreeId, {
        connectionId: getConnectionIdFromState(state, worktreeId),
        runtimeEnvironmentId: runtimeEnvironmentIdOrLocalUnlessTwin(state, worktreeId)
      }),
    LOCAL_EXECUTION_HOST_ID
  )
  const writesBlocked =
    fileExplorerOwnerReadOnly(operationOwner) || operationOwner.kind === 'unresolved'
  const connectionId = operationOwner.kind === 'ssh' ? operationOwner.connectionId : null
  const runtimeDownloadContext = useMemo<RuntimeFileOperationArgs | null>(
    () =>
      operationOwner.kind === 'runtime'
        ? {
            target: { kind: 'environment', environmentId: operationOwner.environmentId },
            worktreeId,
            worktreePath: root
          }
        : null,
    [operationOwner, root, worktreeId]
  )

  const copyPathShortcutLabel = useShortcutLabel('fileExplorer.copyPath')
  const copyRelativePathShortcutLabel = useShortcutLabel('fileExplorer.copyRelativePath')
  const findInFolderShortcutLabel = useShortcutLabel('sidebar.search.toggle')
  const canOpenInOrcaBrowser = useWorkspaceFileBrowserActionPredicate(worktreeId)
  const isWindows = getRendererAppPlatform() === 'win32'

  const inlineState = useSidePanelFileTreeInlineInput({
    worktreeId,
    root,
    operationOwner,
    writesBlocked,
    refreshDir,
    ensureExpanded,
    rebaseExpandedPaths,
    onOpenFile,
    onPathRenamed
  })

  const toTreeNode = useCallback(
    (row: SidePanelFileRow): TreeNode => ({
      name: row.name,
      path: row.path,
      relativePath: relativePathInsideRoot(root, row.path) ?? row.path,
      isDirectory: row.isDirectory,
      isSymlink: row.isSymlink,
      depth: row.depth,
      operationOwner
    }),
    [operationOwner, root]
  )

  const handleDuplicate = useFileDuplicate({
    activeWorktreeId: worktreeId,
    worktreePath: root,
    refreshDir
  })

  const pendingDeletePathRef = useRef<string | null>(null)
  const handleDeleteSelectionChange = useCallback(
    (paths: Set<string>) => {
      if (paths.size === 1) {
        pendingDeletePathRef.current = paths.values().next().value ?? null
        return
      }
      if (paths.size === 0 && pendingDeletePathRef.current) {
        const deletedPath = pendingDeletePathRef.current
        pendingDeletePathRef.current = null
        removeExpandedSubtree(deletedPath)
        onPathDeleted?.(deletedPath)
      }
    },
    [onPathDeleted, removeExpandedSubtree]
  )

  const { deleteShortcutLabel, requestDelete } = useFileDeletion({
    activeWorktreeId: worktreeId,
    closeFile: appStoreActions.closeFile,
    refreshDir,
    setSelectedPaths: handleDeleteSelectionChange,
    isWindows
  })

  const handleCopyPath = useCallback((node: TreeNode) => {
    void window.api.ui.writeClipboardText(node.path).catch(() => {})
  }, [])

  const handleCopyRelativePath = useCallback((node: TreeNode) => {
    void window.api.ui.writeClipboardText(node.relativePath).catch(() => {})
  }, [])

  const canAddAsProject = useCallback(
    (node: TreeNode) => canShowAddAsProjectAction(node, activeRepo),
    [activeRepo]
  )

  const handleAddFolderAsProject = useCallback(
    (node: TreeNode) => {
      if (!activeRepo || !canShowAddAsProjectAction(node, activeRepo)) {
        return
      }
      appStoreActions.openModal(
        'confirm-add-project-from-folder',
        buildAddProjectFromFolderModalData(node, activeRepo)
      )
    },
    [activeRepo]
  )

  const handleOpenInTerminal = useCallback(
    (node: TreeNode) => {
      if (node.isDirectory) {
        createNewTerminalTab(worktreeId, undefined, { startupCwd: node.path })
      }
    },
    [worktreeId]
  )

  const handleViewFile = useCallback(
    (node: TreeNode) => {
      if (!node.isDirectory) {
        onOpenFile(node.path)
      }
    },
    [onOpenFile]
  )

  const handleOpenInOrcaBrowser = useCallback(
    (node: TreeNode) => {
      const result = openFileInBrowserTab({ filePath: node.path, worktreeId })
      if (result.status === 'unsupported') {
        toast.error(result.message)
      }
    },
    [worktreeId]
  )

  const handleOpenMarkdownPreview = useCallback(
    (node: TreeNode) => {
      appStoreActions.openMarkdownPreview({
        filePath: node.path,
        relativePath: node.relativePath,
        worktreeId,
        language: 'markdown'
      })
    },
    [worktreeId]
  )

  const handleCollapseFolderSubtree = useCallback(
    (node: TreeNode) => {
      if (node.isDirectory) {
        collapseSubtree(node.path)
      }
    },
    [collapseSubtree]
  )

  const handleFindInFolder = useCallback(
    (node: TreeNode) => {
      if (!node.isDirectory) {
        return
      }
      appStoreActions.showRightSidebarSearch({
        includePattern: folderRelativePathToIncludeGlob(node.relativePath, root)
      })
    },
    [root]
  )

  return {
    revealOwner,
    writesBlocked,
    connectionId,
    runtimeDownloadContext,
    copyPathShortcutLabel,
    copyRelativePathShortcutLabel,
    findInFolderShortcutLabel,
    deleteShortcutLabel,
    canAddAsProject,
    canOpenInOrcaBrowser,
    ...inlineState,
    toTreeNode,
    handleCopyPath,
    handleCopyRelativePath,
    handleDuplicate,
    handleAddFolderAsProject,
    handleOpenInTerminal,
    handleViewFile,
    handleOpenInOrcaBrowser,
    handleOpenMarkdownPreview,
    handleCollapseFolderSubtree,
    handleFindInFolder,
    handleRequestDelete: requestDelete
  }
}

export function rebaseExpandedSet(
  current: ReadonlySet<string>,
  oldPath: string,
  newPath: string
): ReadonlySet<string> {
  let changed = false
  const next = new Set<string>()
  for (const dirPath of current) {
    const rebased = rebaseSidePanelPath(dirPath, oldPath, newPath)
    if (rebased !== dirPath) {
      changed = true
    }
    next.add(rebased)
  }
  return changed ? next : current
}

export function removeSubtreeFromExpandedSet(
  current: ReadonlySet<string>,
  deletedPath: string
): ReadonlySet<string> {
  let changed = false
  const next = new Set<string>()
  for (const dirPath of current) {
    if (isPathEqualOrDescendant(dirPath, deletedPath)) {
      changed = true
      continue
    }
    next.add(dirPath)
  }
  return changed ? next : current
}
