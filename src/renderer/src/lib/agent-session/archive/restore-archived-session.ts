import { relocateArchivedChat, forgetArchive, isCurrentOnHost } from './host-archive-client'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { appStoreActions } from '@/store/actions'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { useAppStore } from '@/store'
import { setWebRuntimeTabProps } from '@/runtime/hosted-terminals/actions/web-runtime-tab-properties'
import { openDesktopStructuredSession } from '../open/activate-ai-vault-structured-session'
import { reopenTerminal } from './archived-terminal'
import { withArchiveLock, type ArchivedSession } from './session-archive-store'

type Missing = (reason: 'gone' | 'workspace-missing') => void
async function reopen(entry: ArchivedSession, missing?: Missing): Promise<string | null> {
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
    {
      target,
      allowPairedRedirect: false,
      restoringArchive: true,
      retry: () => restoreArchivedSession(entry)
    }
  )
  if (
    result.kind === 'failed' &&
    (result.failure.reason === 'gone' || result.failure.reason === 'workspace-missing')
  ) {
    missing?.(result.failure.reason)
  }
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

async function restoreCurrent(
  entry: ArchivedSession,
  workspace?: string,
  missing?: Missing
): Promise<boolean> {
  if (!(await isCurrentOnHost(entry))) {
    return false
  }
  if (workspace && entry.kind === 'chat' && !(await relocateArchivedChat(entry, workspace))) {
    reportRestoreFailure()
    return false
  }
  const target = workspace ? { ...entry, worktreeId: workspace } : entry
  const tabId = await reopen(target, missing)
  if (!tabId) {
    if (entry.kind === 'terminal') {
      if (!useAppStore.getState().getKnownWorktreeById(entry.worktreeId, entry.hostId)) {
        missing?.('workspace-missing')
      }
      reportRestoreFailure()
    }
    return false
  }
  if (entry.pinned) {
    const tabs = useAppStore.getState().unifiedTabsByWorktree[target.worktreeId]
    if (tabs?.some((tab) => tab.id === tabId)) {
      appStoreActions.pinTab(tabId)
    } else if (entry.kind === 'terminal') {
      // A paired host can acknowledge its new tab before the local mirror appears.
      setWebRuntimeTabProps({ worktreeId: target.worktreeId, tabId, isPinned: true })
    }
  }
  await forgetArchive(entry)
  return true
}

export async function restoreArchivedSession(
  entry: ArchivedSession,
  workspace?: string,
  missing?: Missing
): Promise<boolean> {
  try {
    return (await withArchiveLock(entry, () => restoreCurrent(entry, workspace, missing))) ?? false
  } catch {
    reportRestoreFailure()
    return false
  }
}
