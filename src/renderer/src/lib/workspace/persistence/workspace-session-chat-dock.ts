import type {
  ChatDockLayout,
  PersistedChatDockLayout
} from '../../../../../shared/native-chat/chat-dock-layout'

export function buildPersistedChatDockLayouts(
  layouts: Record<string, ChatDockLayout>
): Record<string, PersistedChatDockLayout> | undefined {
  const entries = Object.entries(layouts).filter(([sessionKey]) => sessionKey !== 'new-session')
  if (entries.length === 0) {
    return undefined
  }
  return Object.fromEntries(
    entries.map(([sessionKey, layout]) => [sessionKey, { ...layout, version: 1 as const }])
  )
}

export function runtimeChatDockLayouts(
  layouts: Record<string, PersistedChatDockLayout> | undefined
): Record<string, ChatDockLayout> {
  return Object.fromEntries(
    Object.entries(layouts ?? {}).map(([sessionKey, persisted]) => {
      const { version: _version, ...layout } = persisted
      return [sessionKey, layout]
    })
  )
}
