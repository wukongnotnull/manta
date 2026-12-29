import { useMemo } from 'react'
import {
  getProjectGroupHeaderKey,
  isProjectSectionGroupKey
} from '../../../../../../shared/sidebar-list/sections/group-keys'

/** Distinct project sections across worktree occurrence sections and explicit project groups. */
export function useProjectSectionCount(
  occurrenceSections: readonly { key: string }[],
  projectGroups: readonly { id: string }[]
): number {
  return useMemo(
    () =>
      new Set([
        ...occurrenceSections.map(({ key }) => key).filter(isProjectSectionGroupKey),
        ...projectGroups.map(({ id }) => getProjectGroupHeaderKey(id))
      ]).size,
    [occurrenceSections, projectGroups]
  )
}
