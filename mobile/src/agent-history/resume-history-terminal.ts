import { prepareMobileHistoryResumeTarget } from './mobile-history-resume-target-preparation'
import {
  buildMobileAiVaultResumeLaunch,
  readMobileAiVaultResumeHost,
  readMobileRuntimeTerminalWindowsShell,
  resumeAiVaultSessionInTerminal,
  type MobileAiVaultResumeMutationRegistry
} from './ai-vault-resume-launch'
import { prepareMobileAiVaultSessionResume } from './ai-vault-resume-preparation'
import { hostViewModeForNewAgentTab } from '../storage/session-view-preferences'
import type { AiVaultSession } from '../../../src/shared/ai-vault/contracts/ai-vault-types'
import { agentHistoryHostStatusRead } from './mobile-agent-history-operations'
import { interpretOrThrowRefusalMessage } from '../transport/rpc/rpc-refusal-message'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import type { Worktree } from '../worktree/workspace-list/workspace-list-types'
import { translate as t } from '../i18n/mobile-i18n'
export async function resumeHistoryTerminal(
  client: RpcClient,
  session: AiVaultSession,
  worktreeId: string,
  worktrees: readonly Worktree[],
  assertCurrentOwner: () => void,
  registry: MobileAiVaultResumeMutationRegistry
) {
  // Read at resume, not on open: the Windows shell setting can change while connected.
  const statusReply = await agentHistoryHostStatusRead.request(client)
  assertCurrentOwner()
  const hostStatus = interpretOrThrowRefusalMessage(
    () => agentHistoryHostStatusRead.interpret(statusReply),
    t('agentHistory.useAgentHistoryState.hostUnreachable', 'Unable to reach host')
  )
  const resumeHost = readMobileAiVaultResumeHost(hostStatus)
  const preparedTarget = await prepareMobileHistoryResumeTarget({
    client,
    session,
    worktreeId,
    worktrees,
    hostPlatform: resumeHost.platform,
    assertCurrentOwner,
    unknownPlatformMessage: () =>
      t('agentHistory.panel.unknownHostPlatform', 'Unable to determine host platform.')
  })
  if (preparedTarget.status !== 'ready') {
    throw new Error(preparedTarget.message)
  }
  const { target, platform, settings } = preparedTarget

  const preparedSession = await prepareMobileAiVaultSessionResume(client, session)
  assertCurrentOwner()
  const launch = buildMobileAiVaultResumeLaunch({
    session: preparedSession,
    workspacePlatform: platform,
    hostTerminalWindowsShell: readMobileRuntimeTerminalWindowsShell(hostStatus),
    settings
  })
  const resumed = await resumeAiVaultSessionInTerminal(
    client,
    target.worktreeId,
    {
      ...launch,
      hostCapabilities: resumeHost.capabilities,
      clientMutationId: registry.claim(session.id),
      viewMode: await hostViewModeForNewAgentTab(launch.launchAgent)
    },
    assertCurrentOwner
  )

  registry.releaseOnSuccess(session.id)
  return { resumed, target }
}

export function createMobileAiVaultResumeMutationId(sessionId: string): string {
  const sessionPart = sessionId.replace(/[^a-zA-Z0-9_.:-]/g, '_').slice(0, 64) || 'session'
  const randomPart = Math.random().toString(36).slice(2, 10)
  return `ai-vault-resume:${sessionPart}:${Date.now().toString(36)}:${randomPart}`
}
