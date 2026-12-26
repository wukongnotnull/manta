import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import { singlePaneLayoutSnapshot } from '../../layout/terminal-single-pane-layout'
import { replaceTabBuckets } from '../../../record-transitions/keyed-record-transitions'
import { applyRecordOperations } from './terminal-companion-record-operations'
import { buildTerminalTabDraft } from './terminal-tab-draft'
import { settlePaneStartOwner } from './pane-start-owner'
import { makePaneKey } from '../../../../../../shared/workspace-layout/stable-pane-id'
import type { TerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-types'
import type { TerminalSlice, TerminalStoreSet } from '../../terminal-state'

export function createEmbeddedTerminalTabActions(
  set: TerminalStoreSet
): Pick<TerminalSlice, 'createEmbeddedTerminalTab' | 'claimEmbeddedTerminalTabOwner'> {
  return {
    createEmbeddedTerminalTab: (worktreeId, options) => {
      let tab!: TerminalTab
      set((current) => {
        const draft = buildTerminalTabDraft(current, worktreeId, undefined, {
          activate: false,
          recordInteraction: false,
          ...(options?.startupCwd ? { startupCwd: options.startupCwd } : {})
        })
        tab = {
          ...draft.tab,
          title: 'Terminal',
          embeddedIn: 'native-chat-side-panel',
          ...(options?.ownerTabId ? { embeddedOwnerTabId: options.ownerTabId } : {}),
          ...(options?.ownerSessionKey ? { embeddedOwnerSessionKey: options.ownerSessionKey } : {})
        }
        settlePaneStartOwner(makePaneKey(tab.id, draft.initialLeafId), 'window')
        return {
          tabsByWorktree: replaceTabBuckets(current.tabsByWorktree, [
            [worktreeId, [...(current.tabsByWorktree[worktreeId] ?? []), tab]]
          ]),
          ptyIdsByTabId: applyRecordOperations(current.ptyIdsByTabId, [[tab.id, []]]),
          terminalLayoutsByTabId: applyRecordOperations(current.terminalLayoutsByTabId, [
            [tab.id, singlePaneLayoutSnapshot(draft.initialLeafId)]
          ])
        }
      })
      return tab
    },
    claimEmbeddedTerminalTabOwner: (tabId, ownerTabId, ownerSessionKey) => {
      set((current) => {
        for (const [worktreeId, tabs] of ownWorkspaceEntries(current.tabsByWorktree)) {
          const index = tabs.findIndex(
            (tab) =>
              tab.id === tabId &&
              tab.embeddedIn === 'native-chat-side-panel' &&
              (tab.embeddedOwnerSessionKey !== ownerSessionKey ||
                (ownerTabId !== null && tab.embeddedOwnerTabId !== ownerTabId))
          )
          if (index === -1) {
            continue
          }
          const nextTabs = [...tabs]
          nextTabs[index] = {
            ...tabs[index],
            ...(ownerTabId ? { embeddedOwnerTabId: ownerTabId } : {}),
            embeddedOwnerSessionKey: ownerSessionKey
          }
          return {
            tabsByWorktree: replaceTabBuckets(current.tabsByWorktree, [[worktreeId, nextTabs]])
          }
        }
        return current
      })
    }
  }
}
