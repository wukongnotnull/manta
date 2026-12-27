type ChatDockFileOpener = (filePath: string, worktreeId: string) => boolean

const openersByTabId = new Map<string, ChatDockFileOpener>()

/** A mounted chat dock offers its Files tab to links clicked in that chat tab. */
export function registerChatDockFileOpener(tabId: string, open: ChatDockFileOpener): () => void {
  openersByTabId.set(tabId, open)
  return () => {
    if (openersByTabId.get(tabId) === open) {
      openersByTabId.delete(tabId)
    }
  }
}

/** True when the chat tab's dock took the file; false leaves the caller's own route in place. */
export function openFileInChatDock(tabId: string, filePath: string, worktreeId: string): boolean {
  return openersByTabId.get(tabId)?.(filePath, worktreeId) ?? false
}
