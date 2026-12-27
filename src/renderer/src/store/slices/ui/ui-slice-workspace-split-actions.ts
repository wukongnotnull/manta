import {
  EMPTY_WORKSPACE_SPLIT,
  type WorkspaceSplit
} from '@/lib/workspace/split-view/workspace-split-state'
import type { UISliceSet } from './ui-slice-contract'

export type WorkspaceSplitActions = {
  workspaceSplit: WorkspaceSplit
  updateWorkspaceSplit: (update: (split: WorkspaceSplit) => WorkspaceSplit) => void
}

export function createUiWorkspaceSplitActions(set: UISliceSet): WorkspaceSplitActions {
  return {
    workspaceSplit: EMPTY_WORKSPACE_SPLIT,

    updateWorkspaceSplit: (update) =>
      set((s) => {
        const workspaceSplit = update(s.workspaceSplit)
        return workspaceSplit === s.workspaceSplit ? s : { workspaceSplit }
      })
  }
}
