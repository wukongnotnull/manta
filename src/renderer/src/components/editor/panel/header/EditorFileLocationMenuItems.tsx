import { FileLocationMenuItems } from '@/components/file-actions/FileLocationMenuItems'
import { getOpenFileRevealOwner } from '@/lib/files/os-open/reveal-in-file-manager'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import type { OpenFile } from '@/store/slices/editor/types/open-file'

export function EditorFileLocationMenuItems({
  file,
  onCopyPath
}: {
  file: OpenFile
  onCopyPath: () => void
}): React.JSX.Element {
  const revealOwner = useAppStoreFields(workspaceOwnerKeys, (state) =>
    getOpenFileRevealOwner(state, file)
  )
  return <FileLocationMenuItems file={file} revealOwner={revealOwner} onCopyPath={onCopyPath} />
}
