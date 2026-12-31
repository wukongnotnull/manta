import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { appStoreActions } from '@/store/actions'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { useAppStore } from '@/store'
import { setWebRuntimeTabProps } from '@/runtime/hosted-terminals/actions/web-runtime-tab-properties'
import { openDesktopStructuredSession } from '../open/activate-ai-vault-structured-session'
import { reopenTerminal } from './archived-terminal'
import {
  withArchiveLock,
  isCurrentArchive,
  removeArchivedSession,
  type ArchivedSession
} from './session-archive-store'

async function reopen(entry: ArchivedSession): Promise<string | null> {
  if (entry.kind === 'terminal') {
    return reopenTerminal(entry)
  }
  const target = structuredAgentSessionTargetForHost(entry.hostId)
  if (!target) {
    reportRestoreFailure()
    return null
  }
  const result = await openDesktopStructuredSession(
    {
      kind: 'history',
      structuredSession: { workspaceId: entry.worktreeId, sessionId: entry.sessionId }
    },
    { target, allowPairedRedirect: false, retry: () => restoreArchivedSession(entry) }
  )
  return result.kind === 'opened' ? result.tab.id : null
}

function reportRestoreFailure(): void {
  toast.error(
    translate(
      'sidebar.sessionArchive.restoreFailed',
      'Could not reopen this session. It remains archived.'
    )
  )
}

async function restoreCurrent(entry: ArchivedSession): Promise<boolean> {
  if (!isCurrentArchive(entry)) {
    return false
  }
  const tabId = await reopen(entry)
  if (!tabId) {
    if (entry.kind === 'terminal') {
      reportRestoreFailure()
    }
    return false
  }
  if (entry.pinned) {
    const tabs = useAppStore.getState().unifiedTabsByWorktree[entry.worktreeId]
    if (tabs?.some((tab) => tab.id === tabId)) {
      appStoreActions.pinTab(tabId)
    } else if (entry.kind === 'terminal') {
      // A paired host can acknowledge its new tab before the local mirror appears.
      setWebRuntimeTabProps({ worktreeId: entry.worktreeId, tabId, isPinned: true })
    }
  }
  removeArchivedSession(entry)
  return true
}

export async function restoreArchivedSession(entry: ArchivedSession): Promise<boolean> {
  try {
    return (await withArchiveLock(entry, () => restoreCurrent(entry))) ?? false
  } catch {
    reportRestoreFailure()
    return false
  }
}
