type ChatDockWebOpener = (url: string, worktreeId: string) => boolean

const openersByTabId = new Map<string, ChatDockWebOpener>()

/** A mounted chat dock offers its Browser tab to web links clicked in that chat tab. */
export function registerChatDockWebOpener(tabId: string, open: ChatDockWebOpener): () => void {
  openersByTabId.set(tabId, open)
  return () => {
    if (openersByTabId.get(tabId) === open) {
      openersByTabId.delete(tabId)
    }
  }
}

/** True when the chat tab's dock took the URL; false leaves the caller's own route in place. */
export function openUrlInChatDock(tabId: string, url: string, worktreeId: string): boolean {
  return openersByTabId.get(tabId)?.(url, worktreeId) ?? false
}
