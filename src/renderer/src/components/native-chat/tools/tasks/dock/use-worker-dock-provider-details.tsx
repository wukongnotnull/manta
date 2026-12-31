import { Suspense, useState } from 'react'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import type { RuntimeClientTarget } from '../../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { structuredReadOwnerKey } from '../../../session/structured/read/structured-agent-session-read-owner-registry'
import { workerDockOpenerPane } from './worker-dock-focus-return'
import type { WorkerDockRowView } from './WorkerDockRow'

const WorkerDockProviderDetailsDialog = lazyWithRetry(
  () =>
    import('./WorkerDockProviderDetailsDialog').then((module) => ({
      default: module.WorkerDockProviderDetailsDialog
    })),
  { reloadKey: 'worker-dock-provider-details-dialog' }
)

export function useWorkerDockProviderDetails(
  source: { sessionId: string; target: RuntimeClientTarget } | null
) {
  const [details, setDetails] = useState<{
    row: WorkerDockRowView
    opener: HTMLElement
    owner: string
    pane: Element | null
  } | null>(null)
  const owner = source && structuredReadOwnerKey(source.sessionId, source.target)
  // Close during render so another session or host never shows the previous command.
  if (details && details.owner !== owner) {
    setDetails(null)
  }
  return {
    open: (row: WorkerDockRowView, opener: HTMLElement) => {
      if (owner) {
        setDetails({ row, opener, owner, pane: workerDockOpenerPane(opener) })
      }
    },
    dialog:
      source && details && details.owner === owner ? (
        <Suspense fallback={null}>
          <WorkerDockProviderDetailsDialog
            row={details.row}
            opener={details.opener}
            openerPane={details.pane}
            sessionId={source.sessionId}
            target={source.target}
            onClose={() => setDetails(null)}
          />
        </Suspense>
      ) : null
  }
}
