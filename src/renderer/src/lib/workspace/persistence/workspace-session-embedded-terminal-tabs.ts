import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { isEmbeddedTerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-embedded'
import type { WorkspaceSessionSnapshot } from './workspace-session'

export function embeddedTerminalTabIds(
  tabsByWorktree: WorkspaceSessionSnapshot['tabsByWorktree']
): ReadonlySet<string> {
  const ids = new Set<string>()
  for (const tabs of ownWorkspaceValues(tabsByWorktree)) {
    for (const tab of tabs) {
      if (isEmbeddedTerminalTab(tab)) {
        ids.add(tab.id)
      }
    }
  }
  return ids
}

export function withoutRecordKeys<T>(
  record: Record<string, T>,
  drop: ReadonlySet<string>
): Record<string, T>
export function withoutRecordKeys<T>(
  record: Record<string, T> | undefined,
  drop: ReadonlySet<string>
): Record<string, T> | undefined
export function withoutRecordKeys<T>(
  record: Record<string, T> | undefined,
  drop: ReadonlySet<string>
): Record<string, T> | undefined {
  if (
    record === undefined ||
    drop.size === 0 ||
    !Object.keys(record).some((key) => drop.has(key))
  ) {
    return record
  }
  return Object.fromEntries(Object.entries(record).filter(([key]) => !drop.has(key)))
}

export function withoutEmbeddedTerminalSessionRecords(
  snapshot: WorkspaceSessionSnapshot
): Pick<WorkspaceSessionSnapshot, 'terminalLayoutsByTabId' | 'localOnlyScrollbackByTabId'> {
  const ids = embeddedTerminalTabIds(snapshot.tabsByWorktree)
  const terminalLayoutsByTabId = withoutRecordKeys(snapshot.terminalLayoutsByTabId, ids)
  const localOnlyScrollbackByTabId = withoutRecordKeys(snapshot.localOnlyScrollbackByTabId, ids)
  return { terminalLayoutsByTabId, localOnlyScrollbackByTabId }
}
