import { createContext, useContext } from 'react'

export type TerminalSessionDockInfo = {
  sessionKey: string
  groupId: string | undefined
  inSplit: boolean
  reserveCollapsedSidebarHeaderSpace: boolean
  windowTopHeader: boolean
}

/** Provided only by top-level terminal sessions, so embedded terminals never draw session dock chrome. */
export const TerminalSessionDockContext = createContext<TerminalSessionDockInfo | null>(null)

export function useTerminalSessionDock(): TerminalSessionDockInfo | null {
  return useContext(TerminalSessionDockContext)
}
