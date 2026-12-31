import { worktreeIdentityKey } from '../../../shared/worktree/id'
import { normalizePairedServerRow } from '../../../shared/sidebar-list/feed-facts/paired-server-rows'
import {
  isPendingVmCheckout,
  type PendingVmCheckoutIndex
} from '../../../shared/remote-runtime/ephemeral-vm-store/pending-vm-checkouts'
import { newerServerRows } from './on-demand-server-worktree-rows'
import type { ServerWorktreeRows, PairedWorkspaceContext } from './mobile-relay-host-catalog'
import { AGENT_STATUS_STATES } from '../../../shared/agent-status/contracts/agent-status-types'
import type { PairedExtensionAgent } from '../terminal/wait/active-worktree-context-fallback'
import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'
import {
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../shared/execution-host/execution-host'
import {
  PLUGIN_TERMINAL_ID_MAX_LENGTH,
  PLUGIN_WORKSPACE_TERMINAL_LIMIT
} from '../../../shared/plugins/workers/plugin-host-api-workspace-context'
import type {
  MobileDesktopRelayHosts,
  MobileDesktopRelayListing
} from './mobile-desktop-relay-hosts'
import { describeRelayHost, relayHostFence } from './mobile-relay-host-descriptions'

const terminalRows = lazyZodSchema(() =>
  z.object({
    terminals: z
      .array(
        z.object({
          worktreeId: z.string(),
          handle: z.string().min(1).max(PLUGIN_TERMINAL_ID_MAX_LENGTH),
          title: z.string().nullish(),
          paneTitle: z.string().nullish(),
          verdict: z.string().optional()
        })
      )
      .max(PLUGIN_WORKSPACE_TERMINAL_LIMIT)
  })
)

export async function readPairedExtensionTerminals(
  hosts: Pick<MobileDesktopRelayHosts, 'list' | 'call'>,
  hostId: string,
  worktreeId: string,
  timeoutMs: number
): Promise<{ handle: string; title: string | null }[]> {
  const parsed = parseExecutionHostId(hostId)
  if (parsed?.kind !== 'runtime' || !worktreeId) {
    throw new Error('Extension workspace unavailable')
  }
  const { environmentId } = parsed
  const host = describeRelayHost(await hosts.list(), environmentId)
  if (host?.health !== 'available') {
    throw new Error('Extension workspace unavailable')
  }
  const result = await hosts.call(
    { environmentId },
    'terminal.list',
    {
      worktree: `id:${worktreeId}`,
      limit: PLUGIN_WORKSPACE_TERMINAL_LIMIT,
      includePreview: false,
      includeVisualLayouts: false
    },
    { expected: host.identity, timeoutMs, background: true }
  )
  if (!result.ok) {
    throw new Error('Extension workspace unavailable')
  }
  // A reply can outlive the pairing that authorized its read.
  const current = describeRelayHost(await hosts.list(), environmentId)
  if (
    current?.health !== 'available' ||
    relayHostFence(current.identity) !== relayHostFence(host.identity)
  ) {
    throw new Error('Extension workspace unavailable')
  }
  const rows = terminalRows.safeParse(result.result)
  if (!rows.success) {
    throw new Error('Extension workspace unavailable')
  }
  return rows.data.terminals
    .filter((row) => row.worktreeId === worktreeId && row.verdict !== 'unverifiable')
    .map((row) => ({ handle: row.handle, title: row.paneTitle ?? row.title ?? null }))
}

const agentRow = lazyZodSchema(() =>
  z.object({
    paneKey: z.string().min(1).max(2048),
    address: z.string().max(PLUGIN_TERMINAL_ID_MAX_LENGTH).optional(),
    state: z.enum(AGENT_STATUS_STATES),
    stateStartedAt: z.number().finite(),
    agentType: z.string().max(128).nullish(),
    restoredUnconfirmed: z.boolean().optional()
  })
)

export function pairedExtensionAgents(rows: unknown): PairedExtensionAgent[] {
  if (!Array.isArray(rows)) {
    return []
  }
  return rows.flatMap((row) => {
    const parsed = agentRow.safeParse(row)
    return parsed.success ? [parsed.data] : []
  })
}

/** undefined: no rows under the current pairing; null: rows hold no such workspace. */
export function cachedExtensionWorkspace(
  options: { serverRows: ServerWorktreeRows; pendingVmCheckouts?: () => PendingVmCheckoutIndex },
  listing: MobileDesktopRelayListing,
  hostId: ExecutionHostId,
  environmentId: string,
  worktreeId: string
): { context: PairedWorkspaceContext; agents: () => PairedExtensionAgent[] } | null | undefined {
  const current = listing.environments.find((environment) => environment.id === environmentId)
  const fence = current ? relayHostFence(current) : null
  const { serverRows } = options
  // Path, branch and name are never coarsened, so either mode's rows answer; the newer fetch wins.
  const rows = fence !== null ? newerServerRows(serverRows, environmentId, fence) : null
  if (!rows) {
    return undefined
  }
  const key = worktreeIdentityKey(worktreeId)
  const pending = options.pendingVmCheckouts?.()
  for (const raw of rows) {
    if (raw.removing === true || (pending && isPendingVmCheckout(pending, raw))) {
      continue
    }
    const row = normalizePairedServerRow(hostId, raw)
    if (row && (row.worktreeId === worktreeId || worktreeIdentityKey(row.worktreeId) === key)) {
      const displayName = [row.displayName, row.path].find((label) => label.trim().length > 0)
      return {
        agents: () => pairedExtensionAgents(raw.agents),
        context: {
          worktreeId: row.worktreeId,
          path: row.path,
          branch: row.branch,
          displayName: displayName?.trim() ?? ''
        }
      }
    }
  }
  return null
}
