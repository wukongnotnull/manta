import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import {
  commitFileExplorerOp,
  getFileExplorerHistoryMark
} from '@/components/right-sidebar/file-explorer/mutations/fileExplorerUndoRedo'
import type { InlineInput } from '@/components/right-sidebar/file-explorer/mutations/file-explorer-inline-input-row'
import { captureFileExplorerOperationGuard } from '@/components/right-sidebar/file-explorer/navigation/file-explorer-operation-owner'
import type {
  FileExplorerOperationOwner,
  TreeNode
} from '@/components/right-sidebar/file-explorer/tree/file-explorer-types'
import { translate } from '@/i18n/i18n'
import { extractIpcErrorMessage, renameFileOnDisk } from '@/lib/editor/file-operations/rename-file'
import { dirname, joinPath } from '@/lib/path'
import { runtimePathExists } from '@/runtime/files/metadata/runtime-file-metadata-client'
import {
  createRuntimePath,
  deleteRuntimePath
} from '@/runtime/files/mutations/runtime-file-mutation-client'
import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import { renamedFileName } from '../../../../../../shared/file-names/renamed-file-name'

export function useSidePanelFileTreeInlineInput({
  worktreeId,
  root,
  operationOwner,
  writesBlocked,
  refreshDir,
  ensureExpanded,
  rebaseExpandedPaths,
  onOpenFile,
  onPathRenamed
}: {
  worktreeId: string
  root: string
  operationOwner: FileExplorerOperationOwner
  writesBlocked: boolean
  refreshDir: (dirPath: string) => Promise<void>
  ensureExpanded: (dirPath: string) => void
  rebaseExpandedPaths: (oldPath: string, newPath: string) => void
  onOpenFile: (path: string) => void
  onPathRenamed?: (oldPath: string, newPath: string) => void
}) {
  const scopeKey = `${worktreeId}\0${root}`
  const [inlineState, setInlineState] = useState<{
    scopeKey: string
    input: InlineInput
  } | null>(null)
  const inlineInput = inlineState?.scopeKey === scopeKey ? inlineState.input : null

  const startNew = useCallback(
    (type: 'file' | 'folder', parentPath: string, depth: number) => {
      if (writesBlocked) {
        return
      }
      if (parentPath !== root) {
        ensureExpanded(parentPath)
      }
      setInlineState({ scopeKey, input: { parentPath, type, depth, operationOwner } })
    },
    [ensureExpanded, operationOwner, root, scopeKey, writesBlocked]
  )

  const startRename = useCallback(
    (node: TreeNode) => {
      if (writesBlocked) {
        return
      }
      setInlineState({
        scopeKey,
        input: {
          parentPath: dirname(node.path),
          type: 'rename',
          depth: node.depth,
          existingName: node.name,
          existingPath: node.path,
          operationOwner: node.operationOwner
        }
      })
    },
    [scopeKey, writesBlocked]
  )

  const dismissInlineInput = useCallback(() => setInlineState(null), [])

  const handleInlineSubmit = useCallback(
    (value: string) => {
      const currentInput = inlineInput
      const name =
        currentInput?.type === 'rename'
          ? renamedFileName(value, currentInput.existingName ?? '')
          : value.trim()
      setInlineState(null)
      if (!currentInput || !name) {
        return
      }
      const run = async (): Promise<void> => {
        if (currentInput.type === 'rename' && currentInput.existingPath) {
          const oldPath = currentInput.existingPath
          const newPath = joinPath(dirname(oldPath), name)
          const owner = currentInput.operationOwner ?? operationOwner
          await renameFileOnDisk({
            oldPath,
            newName: name,
            worktreeId,
            worktreePath: root,
            operationOwner: owner,
            refreshDir
          })
          try {
            const guard = captureFileExplorerOperationGuard(worktreeId, owner)
            const context: RuntimeFileOperationArgs = {
              target: guard.route.target,
              worktreeId,
              worktreePath: root,
              connectionId: guard.route.connectionId
            }
            if (await runtimePathExists(context, newPath)) {
              rebaseExpandedPaths(oldPath, newPath)
              onPathRenamed?.(oldPath, newPath)
            }
          } catch {
            // Rename errors were already surfaced by renameFileOnDisk.
          }
          return
        }

        const fullPath = joinPath(currentInput.parentPath, name)
        const historyMark = getFileExplorerHistoryMark()
        try {
          const guard = captureFileExplorerOperationGuard(
            worktreeId,
            currentInput.operationOwner ?? operationOwner
          )
          const route = guard.route
          const fileContext: RuntimeFileOperationArgs = {
            target: route.target,
            worktreeId,
            worktreePath: root,
            connectionId: route.connectionId,
            expectedExecutionHostId: route.expectedExecutionHostId,
            expectedSshTargetId: route.expectedSshTargetId,
            expectedSshConnectionGeneration: route.expectedSshConnectionGeneration
          }
          const kind = currentInput.type === 'folder' ? 'directory' : 'file'
          guard.assertCurrent()
          await createRuntimePath(fileContext, fullPath, kind)
          const parentForRefresh = currentInput.parentPath
          commitFileExplorerOp(historyMark, {
            undo: async () => {
              const currentRoute = guard.assertCurrent()
              await deleteRuntimePath(
                {
                  ...fileContext,
                  target: currentRoute.target,
                  connectionId: currentRoute.connectionId
                },
                fullPath,
                kind === 'directory'
              )
              await refreshDir(parentForRefresh)
            },
            redo: async () => {
              const currentRoute = guard.assertCurrent()
              await createRuntimePath(
                {
                  ...fileContext,
                  target: currentRoute.target,
                  connectionId: currentRoute.connectionId
                },
                fullPath,
                kind
              )
              await refreshDir(parentForRefresh)
            }
          })
          await refreshDir(currentInput.parentPath)
          if (currentInput.type === 'file') {
            onOpenFile(fullPath)
          }
        } catch (err) {
          await refreshDir(currentInput.parentPath)
          toast.error(
            extractIpcErrorMessage(
              err,
              translate(
                'components.toastFallbacks.fileCreateFailed',
                "Failed to create '{{name}}'.",
                { name }
              )
            )
          )
        }
      }
      void run()
    },
    [
      inlineInput,
      onOpenFile,
      onPathRenamed,
      operationOwner,
      rebaseExpandedPaths,
      refreshDir,
      root,
      worktreeId
    ]
  )

  return {
    inlineInput,
    startNew,
    startRename,
    dismissInlineInput,
    handleInlineSubmit
  }
}
