import type { BrowserWorkspace } from './browser-workspace-types'

export function isEmbeddedBrowserWorkspace(
  workspace: Pick<BrowserWorkspace, 'embeddedIn'>
): boolean {
  return workspace.embeddedIn !== undefined
}
