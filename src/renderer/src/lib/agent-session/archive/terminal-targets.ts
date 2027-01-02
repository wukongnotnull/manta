import type { CloseTerminalTabOptions } from '@/components/terminal/tab-lifecycle/terminal-tab-close-intent'
import { useAppStore } from '@/store'
import { collectTerminalTabLeafIds } from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-unmounted-split-close'
import { makePaneKey } from '../../../../../shared/workspace-layout/stable-pane-id'
import { isResumableTuiAgent } from '../../../../../shared/agent-session/lifecycle/agent-session-resume'
import { collectAgentPaneConversations } from '../identity/pane-agent-conversations'
import type { ArchiveTarget } from './archive-session'

export function terminalTargets(
  worktreeId: string,
  tabId: string,
  leafId?: string
): ArchiveTarget[] {
  const state = useAppStore.getState()
  const targets: ArchiveTarget[] = []
  const leaves = collectTerminalTabLeafIds(state.terminalLayoutsByTabId[tabId])
  for (const id of leaves) {
    if (leafId && id !== leafId) {
      continue
    }
    const paneKey = makePaneKey(tabId, id)
    const current = state.agentStatusByPaneKey.get(paneKey)
    if (
      state.paneForegroundAgentByPaneKey[paneKey]?.shellForeground ||
      current?.resumeRetired ||
      current?.terminalResumeEligible === false ||
      current?.executionHost === 'shared'
    ) {
      continue
    }
    const [session] = collectAgentPaneConversations(state, isResumableTuiAgent, {
      pane: { worktreeId, paneKey }
    })
    if (session?.providerSession) {
      targets.push({ tabId, worktreeId, paneKey })
    }
  }
  return targets
}

export function requestTerminalArchive(
  owningWorktreeId: string,
  terminalTabId: string,
  options: CloseTerminalTabOptions
) {
  if (
    options.reason === 'user' &&
    options.captureRecentlyClosed !== false &&
    !options.beforeClose &&
    !options.consentedPtyId &&
    !options.preserveWorktreeSelection &&
    terminalTargets(owningWorktreeId, terminalTabId).length
  ) {
    void import('@/lib/agent-session/archive/whole-terminal').then(
      async ({ archiveWholeTerminal }) => {
        const entries = await archiveWholeTerminal(owningWorktreeId, terminalTabId)
        if (entries.length) {
          options.onClosed?.()
        } else {
          options.onCancel?.()
        }
        options.onHostClose?.(!!entries.length)
      }
    )
    return true
  }
  return false
}
