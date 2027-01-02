import type { PrecomputedTerminalCloseState } from './terminal-close-target'
import type {
  TerminalTabRetirementPlan,
  TerminalTabCloseReason
} from '@/store/terminals/retirement/terminal-tab-retirement'
import type { RuntimeSessionTabCloseReason } from '../../../../../shared/remote-runtime/session-graph/runtime-session-contracts'

/**
 * Who declared a terminal tab close, so only real intent reaches a host's destructive close (#37245).
 * - user: this window's user gesture (X, menu, shortcut, confirmed dialog).
 * - requested: an authorized actor outside this window (CLI, RPC, paired phone) asked main to close it.
 * - cleanup: the window's own housekeeping; a paired host keeps a live terminal.
 * - pty-exit: the tab's process ended.
 */
export type TerminalTabCloseIntent = TerminalTabCloseReason | 'requested'

/** The local store records an explicit close for both user and requested closes. */
export function terminalTabCloseStoreReason(
  intent: TerminalTabCloseIntent
): TerminalTabCloseReason {
  return intent === 'requested' ? 'user' : intent
}

/** session.tabs.close's 'user' is every host version's only destructive close; other intents need lifecycle evidence. */
export function terminalTabCloseWireReason(
  intent: TerminalTabCloseIntent
): RuntimeSessionTabCloseReason {
  return intent === 'requested' ? 'user' : intent
}

export type CloseTerminalTabOptions = {
  force?: boolean
  rejectPinned?: boolean
  /** PTY whose lifecycle event initiated the host close. */
  lifecyclePtyId?: string
  /** Skip modals for unattended/bulk/CLI/RPC paths and confirmed re-entry. */
  skipRunningProcessConfirm?: boolean
  confirmedExtensionSession?: string
  captureRecentlyClosed?: boolean
  localPtyTeardownOwnedExternally?: boolean
  precomputedRetirementPlan?: TerminalTabRetirementPlan
  precomputedCloseState?: PrecomputedTerminalCloseState
  /** The PTY the caller's own action already agreed to stop; only the tab's other work asks. */
  consentedPtyId?: string
  /** Keep the worktree selected when this empties it, for a caller about to open its replacement. */
  preserveWorktreeSelection?: boolean
  beforeClose?: () => boolean
  onClosed?: () => void
  onHostClose?: (closed: boolean) => void
  onCancel?: () => void
} & (
  | { reason: TerminalTabCloseIntent; hostCloseReason?: never }
  /** Host-only lifecycle reason; local pin guards see no reason, so this must not bypass them. */
  | { reason?: never; hostCloseReason: TerminalTabCloseReason }
)
