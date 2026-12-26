import type { WorkspaceSessionState } from '../../../../../shared/workspace-session/workspace-session-state-types'
import { parseWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import {
  orcadMigrationOwnerMatchesScope,
  type OrcadMigrationSourceScope
} from '../catalog/orcad-source-scope'

export function collectOwnedTerminalTabIds(
  session: WorkspaceSessionState,
  scope: OrcadMigrationSourceScope
): Set<string> {
  const tabIds = new Set(
    Object.entries(session.tabsByWorktree ?? {}).flatMap(([ownerKey, tabs]) =>
      orcadMigrationOwnerMatchesScope(ownerKey, scope) ? tabs.map((tab) => tab.id) : []
    )
  )
  for (const [ownerKey, backing] of Object.entries(session.embeddedBackingByWorktree ?? {})) {
    if (orcadMigrationOwnerMatchesScope(ownerKey, scope)) {
      for (const tab of backing.terminalTabs ?? []) {
        tabIds.add(tab.id)
      }
    }
  }
  for (const [ownerKey, tabs] of Object.entries(session.unifiedTabs ?? {})) {
    if (!orcadMigrationOwnerMatchesScope(ownerKey, scope)) {
      continue
    }
    for (const tab of tabs) {
      if (tab.contentType === 'terminal') {
        tabIds.add(tab.id)
        tabIds.add(tab.entityId)
      }
    }
  }
  return tabIds
}
/** The terminal gate proves exit; move layouts without relay handles so destination shells start fresh. */
function dropTerminalRowBinding(tab: { ptyId: string | null }): void {
  tab.ptyId = null
}

function dropTerminalLayoutBindings(layout: { ptyIdsByLeafId?: Record<string, string> }): void {
  delete layout.ptyIdsByLeafId
}

export function dropOrcadMigrationTerminalBindings(fragment: WorkspaceSessionState): void {
  for (const tabs of Object.values(fragment.tabsByWorktree ?? {})) {
    for (const tab of tabs) {
      dropTerminalRowBinding(tab)
    }
  }
  for (const layout of Object.values(fragment.terminalLayoutsByTabId ?? {})) {
    dropTerminalLayoutBindings(layout)
  }
  for (const backing of Object.values(fragment.embeddedBackingByWorktree ?? {})) {
    for (const tab of backing.terminalTabs ?? []) {
      dropTerminalRowBinding(tab)
    }
    for (const layout of Object.values(backing.terminalLayoutsByTabId ?? {})) {
      dropTerminalLayoutBindings(layout)
    }
  }
  delete fragment.remoteSessionIdsByTabId
  delete fragment.desktopRelayOwnerByTabId
  delete fragment.desktopRelayAdoptionVersion
  delete fragment.terminalPtyIncarnationsByPaneKey
  delete fragment.activeWorktreeIdsOnShutdown
  // Folder fences guarded relay PTYs; only repo fences migrate.
  for (const key of Object.keys(fragment.terminalTopologyRevisionByRepoId ?? {})) {
    if (parseWorkspaceKey(key)?.type === 'folder') {
      delete fragment.terminalTopologyRevisionByRepoId?.[key]
    }
  }
}
