import { useCallback } from 'react'
import type { TaskPageComposerActionsModel as Model } from '../../use-task-page-composer-actions'
export function useCommitQuery(model: Model) {
  const {
    setTaskSearchInput,
    setAppliedTaskSearch,
    setActiveTaskPreset,
    setTaskResumeState,
    setTasksFiltering,
    setTaskRefreshNonce,
    filteredDraftResumeRef
  } = model
  return useCallback(
    (query: string): void => {
      filteredDraftResumeRef.current = null
      setTaskSearchInput(query)
      setAppliedTaskSearch(query)
      setActiveTaskPreset(null)
      setTaskResumeState({ githubItemsPreset: null, githubItemsQuery: query })
      setTasksFiltering(true)
      setTaskRefreshNonce((current: number) => current + 1)
    },
    [
      filteredDraftResumeRef,
      setTaskSearchInput,
      setAppliedTaskSearch,
      setActiveTaskPreset,
      setTaskResumeState,
      setTasksFiltering,
      setTaskRefreshNonce
    ]
  )
}
