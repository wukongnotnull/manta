import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import {
  collectTabPtyIds,
  RUNNING_CLOSE_PROBE_TIMEOUT_MS
} from '@/components/terminal/tab-lifecycle/terminal-close-ptys'
import { probePtyRunningWork } from '@/components/terminal/tab-lifecycle/pty-running-work-probe'
import { closeMountedTerminalLeaf } from '@/components/terminal-pane/layout/close/mounted-terminal-leaf-close-registry'
import {
  closeUnmountedTerminalSplitPane,
  collectTerminalTabLeafIds
} from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-unmounted-split-close'
import { createTerminalPtyOwnershipIndex } from '@/store/terminals/retirement/terminal-pty-ownership-index'
import { useAppStore } from '@/store'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { getResolvedExecutionHostIdForWorktree } from '@/lib/workspace/ownership/resolved-worktree-execution-host'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { activateTabAndFocusPane } from '@/lib/workspace/tabs/activate-tab-and-focus-pane'
import {
  awaitAgentLaunchPaneStart,
  settleAgentLaunchPaneStart
} from '../launch/pane/agent-launch-pane-start'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import { parsePaneKey } from '../../../../../shared/workspace-layout/stable-pane-id'
import { buildAgentResumeStartupPlan } from '../../../../../shared/agent-launch/startup/tui-agent-resume-startup'
import {
  isResumableTuiAgent,
  normalizeAgentProviderSession
} from '../../../../../shared/agent-session/lifecycle/agent-session-resume'
import { agentProviderSessionsEqual } from '../../../../../shared/agent-session/lifecycle/resume/agent-provider-session-equality'
import { collectAgentPaneConversations } from '../identity/pane-agent-conversations'
import { getResumeLaunchTarget } from '../resume/sleeping-agent-session-launch'
import { launchResumedTerminal } from '../resume/history/launch-ai-vault-session'
import type { ArchivedSession, ArchivedTerminal } from './session-archive-store'

type TerminalEntry = ArchivedSession & ArchivedTerminal

function resumePlan(entry: TerminalEntry) {
  const state = useAppStore.getState()
  if (getResolvedExecutionHostIdForWorktree(state, entry.worktreeId) !== entry.hostId) {
    return null
  }
  return buildAgentResumeStartupPlan({
    agent: entry.agent,
    providerSession: entry.providerSession,
    cmdOverrides: state.settings?.agentCmdOverrides ?? {},
    ...getResumeLaunchTarget(entry.worktreeId),
    launchCwd: state.getKnownWorktreeById(entry.worktreeId, entry.hostId)?.path
  })
}

export function captureTerminalArchive(worktreeId: string, paneKey: string) {
  const state = useAppStore.getState()
  const pane = parsePaneKey(paneKey)
  const live = state.agentStatusByPaneKey.get(paneKey)
  if (
    !pane ||
    live?.resumeRetired ||
    live?.terminalResumeEligible === false ||
    live?.executionHost === 'shared' ||
    state.paneForegroundAgentByPaneKey[paneKey]?.shellForeground ||
    (live && !live.restoredUnconfirmed && !live.providerSession)
  ) {
    return null
  }
  const [session] = collectAgentPaneConversations(state, isResumableTuiAgent, {
    pane: { worktreeId, paneKey }
  })
  const provider = normalizeAgentProviderSession(session?.providerSession)
  const layout = state.terminalLayoutsByTabId[pane.tabId]
  const leaves = collectTerminalTabLeafIds(layout)
  if (
    !session ||
    !provider ||
    !leaves.has(pane.leafId) ||
    (live?.agentType && live.agentType !== session.agent)
  ) {
    return null
  }
  const { key, id, transcriptPath, cwd } = provider
  const identity = {
    kind: 'terminal' as const,
    hostId: session.executionHostId,
    agent: session.agent,
    providerSession: { key, id, transcriptPath, cwd }
  }
  return {
    identity,
    pane: { ...pane, paneKey, worktreeId },
    split: leaves.size > 1,
    ptyId: layout.ptyIdsByLeafId?.[pane.leafId],
    busy: live?.state !== 'done' || live.restoredUnconfirmed === true
  }
}

type TerminalCapture = NonNullable<ReturnType<typeof captureTerminalArchive>>

export async function terminalArchiveNeedsConfirmation(capture: TerminalCapture): Promise<boolean> {
  if (capture.busy) {
    return true
  }
  const ids = capture.split
    ? capture.ptyId
      ? [capture.ptyId]
      : []
    : collectTabPtyIds(useAppStore.getState(), capture.pane.tabId)
  if (!ids.length) {
    return true
  }
  const probes = await probePtyRunningWork(ids, { timeoutMs: RUNNING_CLOSE_PROBE_TIMEOUT_MS })
  return probes.some((probe) => probe.timedOut || probe.verdict !== 'exited')
}

export function canResumeTerminal(entry: TerminalEntry): boolean {
  return resumePlan(entry) !== null
}

export async function closeArchivedTerminal(
  capture: TerminalCapture,
  beforeClose: () => boolean
): Promise<boolean> {
  const { pane } = capture
  if (capture.split) {
    if (!beforeClose()) {
      return false
    }
    return (
      closeMountedTerminalLeaf(pane.tabId, pane.leafId) ||
      closeUnmountedTerminalSplitPane(pane, createTerminalPtyOwnershipIndex(useAppStore.getState()))
    )
  }
  return new Promise((resolve) => {
    closeTerminalTab(pane.tabId, {
      reason: 'user',
      force: true,
      skipRunningProcessConfirm: true,
      captureRecentlyClosed: false,
      beforeClose,
      onCancel: () => resolve(false),
      onHostClose: resolve
    })
  })
}

export async function reopenTerminal(entry: TerminalEntry): Promise<string | null> {
  const { agent, providerSession, worktreeId, hostId } = entry
  const plan = resumePlan(entry)
  if (!plan) {
    return null
  }
  const existing = collectAgentPaneConversations(useAppStore.getState(), isResumableTuiAgent, {
    worktreeId,
    runningAgentsOnly: true
  }).find(
    (item) =>
      item.executionHostId === hostId &&
      item.agent === agent &&
      agentProviderSessionsEqual(agent, item.providerSession, providerSession)
  )
  if (
    activateAndRevealWorkspace(worktreeId, {
      executionHostId: hostId,
      providesInitialSurface: true
    }) === false
  ) {
    return null
  }
  if (existing) {
    activateTabAndFocusPane(existing.tabId, parsePaneKey(existing.paneKey)?.leafId ?? null)
    return existing.tabId
  }
  const leafId = createNonSecureContextUuid()
  const launch = launchResumedTerminal({
    savedResumeLeafId: leafId,
    agent,
    worktreeId,
    providerSession,
    command: plan.launchCommand,
    env: plan.env,
    startupCommandDelivery: plan.startupCommandDelivery,
    launchConfig: plan.launchConfig
  })
  if (launch.tabId === null) {
    const result = await launch.runtimeLaunch
    return result.status === 'created' ? (result.mirroredTabId ?? null) : null
  }
  // An empty tab can survive a refused resume. Keep the archive until its pane actually starts.
  const { tabId } = launch
  const started = awaitAgentLaunchPaneStart(tabId, leafId)
  const cancel = () => settleAgentLaunchPaneStart(tabId, leafId, null)
  const stillOpen = () =>
    useAppStore.getState().tabsByWorktree[worktreeId]?.some((tab) => tab.id === tabId)
  const unsubscribe = subscribeAppStoreKeys(['tabsByWorktree'], () => {
    if (!stillOpen()) {
      cancel()
    }
  })
  const timeout = window.setTimeout(cancel, 30_000)
  try {
    return (await started) && stillOpen() ? tabId : null
  } finally {
    unsubscribe()
    window.clearTimeout(timeout)
  }
}
