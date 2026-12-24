import { useNativeChatViewState } from '../pane/ownership/native-chat-view-memory'

/** The chat's Outputs/Changes column toggle, kept with the tab across parking. */
export function useNativeChatActivityOpen(): ReturnType<typeof useNativeChatViewState<boolean>> {
  return useNativeChatViewState('activity-panel-open', false)
}
