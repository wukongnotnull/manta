import { FileLocationMenuItems } from '@/components/file-actions/FileLocationMenuItems'
import { getWorkspaceFileRevealOwner } from '@/lib/files/os-open/reveal-in-file-manager'
import { getConnectionIdFromState } from '@/lib/workspace/ownership/connection-owner-resolution'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { useAppStoreFieldsWhen } from '@/store/use-app-store-keys'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'

export function SidePanelFileLocationMenuItems({
  file,
  worktreeId
}: {
  file: { filePath: string; relativePath: string }
  worktreeId: string | null
}): React.JSX.Element {
  const revealOwner = useAppStoreFieldsWhen(
    worktreeId !== null,
    workspaceOwnerKeys,
    (state) =>
      getWorkspaceFileRevealOwner(state, worktreeId, {
        connectionId: getConnectionIdFromState(state, worktreeId)
      }),
    LOCAL_EXECUTION_HOST_ID
  )
  return <FileLocationMenuItems file={file} revealOwner={revealOwner} />
}
