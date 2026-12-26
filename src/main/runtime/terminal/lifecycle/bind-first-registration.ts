// Bind panes before registration so main can resolve them immediately; unbound registration throws in tests/dev and ships without a pane.

import { parseExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { WorkspaceSessionPartitionId } from '../../../../shared/workspace-session/teammate-homes-session-partition'

export function assertPaneBoundAtRegistration(
  pty: { ptyId: string; embeddedBacking?: true },
  claimedPaneKey: string,
  boundPaneKey: string | null
): void {
  if (import.meta.env.MODE !== 'test' && import.meta.env.MODE !== 'development') {
    return
  }
  // A chat dock's backing terminal is held by its dock, never by a layout pane.
  if (boundPaneKey !== null || pty.embeddedBacking) {
    return
  }
  const message = `pane_unbound_at_registration: ${pty.ptyId} registered for ${claimedPaneKey} before main's layout bound it`
  if (import.meta.env.MODE === 'test') {
    throw new Error(message)
  }
  console.error(`[layout] ${message}`)
}

/** A paired server's workspace: main's index leaves it out, as that server owns its layout. */
export function isRuntimeHostedWorkspace(hostId: WorkspaceSessionPartitionId | null): boolean {
  return hostId !== null && parseExecutionHostId(hostId)?.kind === 'runtime'
}
