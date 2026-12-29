import { useCallback } from 'react'
import type { TerminalPaneContextController } from '../controller/use-terminal-pane-context-actions'

export function useTerminalPaneHeaderActions({
  managerRef
}: Pick<TerminalPaneContextController, 'managerRef'>) {
  const activatePaneTitleInteraction = useCallback(
    (paneId: number): void => {
      managerRef.current?.setActivePane(paneId, { focus: false, interaction: 'user' })
    },
    [managerRef]
  )
  const beginPaneDragFromHeader = useCallback(
    (paneId: number, handle: HTMLElement, event: PointerEvent) => {
      managerRef.current?.beginPaneDragFromPointerDown(paneId, handle, event)
    },
    [managerRef]
  )
  return { activatePaneTitleInteraction, beginPaneDragFromHeader }
}
