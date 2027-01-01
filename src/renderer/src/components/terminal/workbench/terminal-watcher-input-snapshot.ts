import type { TerminalColdActivationController } from '../workspace-mounting/terminal-cold-activation'

export type TerminalWatcherInputSnapshot = Pick<
  TerminalColdActivationController,
  | 'activeTabId'
  | 'activeView'
  | 'anyMountedWorktreeHasLayout'
  | 'backgroundMountRevision'
  | 'effectiveParkedTerminalWorktreeIds'
  | 'evictionExemptTerminalTabIds'
  | 'renderedActiveWorktreeId'
  | 'startupTerminalTabHold'
  | 'visibleWorktreeIds'
  | 'workspaceSurfaceIds'
>
