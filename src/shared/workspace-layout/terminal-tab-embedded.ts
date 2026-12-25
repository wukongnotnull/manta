import type { TerminalTab } from './terminal-tab-types'

export function isEmbeddedTerminalTab(
  tab: { embeddedIn?: TerminalTab['embeddedIn'] } | null | undefined
): boolean {
  return tab?.embeddedIn === 'native-chat-side-panel'
}
