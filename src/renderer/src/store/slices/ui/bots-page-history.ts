import { appendHistoryEntry, type WorktreeNavHistoryEntry } from './workspace-navigation-history'
import {
  botsPageLocationKey,
  type BotsPageLocation,
  type BotsPageVisitMode
} from './bots-page-location'

type HistoryState = {
  worktreeNavHistory: WorktreeNavHistoryEntry[]
  worktreeNavHistoryIndex: number
}

function isPreviousEntry(s: HistoryState, location: BotsPageLocation): boolean {
  const previous = s.worktreeNavHistory[s.worktreeNavHistoryIndex - 1]
  return (
    typeof previous === 'object' &&
    previous.kind === 'bots-page' &&
    botsPageLocationKey(previous.location) === botsPageLocationKey(location)
  )
}

function replaceCurrentEntry(s: HistoryState, entry: WorktreeNavHistoryEntry): HistoryState {
  const next = s.worktreeNavHistory.slice()
  next[s.worktreeNavHistoryIndex] = entry
  return { worktreeNavHistory: next, worktreeNavHistoryIndex: s.worktreeNavHistoryIndex }
}

/**
 * Record a Bots page selection. The plain 'bots' sentinel that opening the page recorded is
 * replaced in place, so Back never lands on a duplicate of the same page. 'return' steps the
 * index back when the destination is the previous entry (Escape to it), so Forward still
 * reaches the selection that was left.
 */
export function appendBotsPageEntry(
  s: HistoryState,
  location: BotsPageLocation,
  mode: BotsPageVisitMode = 'push'
): HistoryState {
  const entry: WorktreeNavHistoryEntry = { kind: 'bots-page', location }
  if (s.worktreeNavHistory[s.worktreeNavHistoryIndex] === 'bots') {
    // Why: reopening the page over a selection it already shows must not duplicate that entry:
    // the sentinel is the page again, so the earlier entry is this position.
    if (isPreviousEntry(s, location)) {
      const next = s.worktreeNavHistory.slice(0, s.worktreeNavHistoryIndex)
      return { worktreeNavHistory: next, worktreeNavHistoryIndex: s.worktreeNavHistoryIndex - 1 }
    }
    return replaceCurrentEntry(s, entry)
  }
  if (mode === 'return' && isPreviousEntry(s, location)) {
    const next = s.worktreeNavHistory.slice()
    next[s.worktreeNavHistoryIndex - 1] = entry
    return { worktreeNavHistory: next, worktreeNavHistoryIndex: s.worktreeNavHistoryIndex - 1 }
  }
  return appendHistoryEntry(s, entry)
}
