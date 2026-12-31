import {
  currentWorkerDockOpener,
  returnWorkerDockFocus,
  workerDockOpenerPane
} from './worker-dock-focus-return'
import { useState } from 'react'
import { restoreFocusOnClose } from '@/lib/overlay-interaction/overlay-focus-ownership'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import type { RuntimeClientTarget } from '../../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { WorkerDockRowView } from './WorkerDockRow'
import { WorkerDockProviderOutput } from './WorkerDockProviderOutput'

export function WorkerDockProviderDetailsDialog({
  row,
  opener,
  openerPane,
  sessionId,
  target,
  onClose
}: {
  row: WorkerDockRowView
  opener: HTMLElement
  /** The opener's chat pane, found when it was clicked. */
  openerPane?: Element | null
  sessionId: string
  target: RuntimeClientTarget
  onClose: () => void
}) {
  // The pane as of the click: a dialog shown again after a crew left has a detached opener.
  const [pane] = useState(() => openerPane ?? workerDockOpenerPane(opener))
  // The held row as opened: output lookup and exact text never retarget while the dialog is up.
  const [held] = useState(row)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent
        scrollable
        onCloseAutoFocus={(event) =>
          restoreFocusOnClose(event, () =>
            returnWorkerDockFocus(currentWorkerDockOpener(opener, pane, held.id), pane)
          )
        }
      >
        <DialogHeader>
          <DialogTitle>{row.name}</DialogTitle>
          {held.kind === 'command' ? null : <DialogDescription>{row.title}</DialogDescription>}
        </DialogHeader>
        <WorkerDockProviderOutput row={held} sessionId={sessionId} target={target} inDialog />
      </DialogContent>
    </Dialog>
  )
}
