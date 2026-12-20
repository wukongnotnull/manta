import { useAppStore } from '@/store'
import { isTuiAgent } from '../../../../../../shared/agent-launch/catalog/tui-agent-config'
import { agentPickerLaunchInputs } from '../../../../../../shared/agent-launch/picker/agent-launch-picker'
import {
  AGENT_CHAT_PERMISSION_MODE_OPTION_ID,
  isAgentChatPermissionMode
} from '../../../../../../shared/agent-launch/permissions/agent-chat-permission-mode'
import type { SessionOptionDescriptor } from '../../../../../../shared/native-chat/input/native-chat-session-options'
import type { AgentType } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import type { NativeChatMessage } from '../../../../../../shared/native-chat/native-chat-types'
import { buildAgentSessionHandoffContext } from '../../../../../../shared/native-chat/transcript/agent-session-handoff-context'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import { createNonSecureContextUuid } from '../../../../../../shared/identifiers/non-secure-context-uuid'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { workspaceTabs } from '@/lib/agent-session/tab-identity/structured-chat-tab-index'
import { resolveEffectiveAgentSurface } from '@/lib/agent-session/launch/native-chat-provider-choice'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { resolveAgentSessionLaunchRoute } from '@/lib/agent-session/launch/routing/agent-session-launch-plan'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { getWorkspaceSeedName } from '@/lib/workspace/creation/new-workspace'
import { runBackgroundWorktreeCreation } from '@/lib/workspace/creation/worktree-creation-flow'
import { resolvePreferredChatAgent } from '@/lib/workspace/creation/open-project-chat-session'
import { getSuggestedCreatureName } from '@/components/sidebar/workspace-creation/naming/worktree-name-suggestions'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import {
  readNativeChatComposerDraft,
  updateNativeChatComposerDraft
} from '../../drafts/native-chat-composer-draft-store'
import { projectNativeChatPastedText } from '../../paste/native-chat-composer-pasted-text-references'
import { promptSkillRefs } from '../editor/native-chat-prompt-document'
import type { NativeChatStructuredComposerTransport } from '../submit/native-chat-structured-composer-transport'
import { setNativeChatWorktreeSpawn } from './native-chat-worktree-spawn-store'

export type NativeChatWorktreeSessionBridge = {
  agent?: AgentType
  sessionOptionsSnapshot?: readonly SessionOptionDescriptor[]
  structuredTransport?: NativeChatStructuredComposerTransport
  messages?: readonly NativeChatMessage[]
  hasHistory: boolean
}

function readSnapshotSelectOption(
  snapshot: readonly SessionOptionDescriptor[],
  id: string
): string | undefined {
  const entry = snapshot.find((item) => item.id === id)
  return entry?.kind.type === 'select' ? entry.kind.currentValue : undefined
}

function resolveComposerLaunchConfig(
  bridge: NativeChatWorktreeSessionBridge | undefined,
  worktreeId?: string
) {
  const state = useAppStore.getState()
  const snapshot = bridge?.sessionOptionsSnapshot ?? []
  const candidateAgent = bridge?.structuredTransport?.harnessSwitch?.selectedAgent ?? bridge?.agent
  const targetAgent =
    candidateAgent && isTuiAgent(candidateAgent)
      ? candidateAgent
      : resolvePreferredChatAgent(state, worktreeId)

  const pickedOptions = bridge?.structuredTransport?.harnessSwitch?.pickedTargetSelection?.options
  const model =
    pickedOptions?.model ??
    readSnapshotSelectOption(snapshot, 'model') ??
    snapshot.find((item) => item.category === 'model' && item.kind.type === 'select')?.kind
      .currentValue
  const effort = pickedOptions?.effort ?? readSnapshotSelectOption(snapshot, 'effort')
  const rawPermission =
    pickedOptions?.[AGENT_CHAT_PERMISSION_MODE_OPTION_ID] ??
    readSnapshotSelectOption(snapshot, AGENT_CHAT_PERMISSION_MODE_OPTION_ID)
  const permissionMode =
    rawPermission && isAgentChatPermissionMode(rawPermission) ? rawPermission : undefined

  const launchInputs = agentPickerLaunchInputs({
    agent: targetAgent,
    surface: 'chat',
    choices: {
      ...(model && typeof model === 'string' ? { model } : {}),
      ...(permissionMode ? { permissionMode } : {}),
      options: effort && typeof effort === 'string' ? { effort } : {}
    }
  })

  return { targetAgent, launchInputs }
}

function composeTransferredDraft(args: {
  draftScopeKey: string
  hasHistory: boolean
  carryContext: boolean
  messages: readonly NativeChatMessage[]
}): {
  combinedText: string
  draftImages: ReturnType<typeof readNativeChatComposerDraft>['images']
  skillRefs: ReturnType<typeof promptSkillRefs>
  hadLocalDraft: boolean
} {
  const storedDraft = readNativeChatComposerDraft(args.draftScopeKey)
  const rawDraft = projectNativeChatPastedText(storedDraft.text, storedDraft.pastedTextFiles).trim()
  const contextExcerpt =
    args.hasHistory && args.carryContext
      ? buildAgentSessionHandoffContext(args.messages).trim()
      : ''
  const combinedText =
    contextExcerpt && rawDraft
      ? `<previous_session_context>\n${contextExcerpt}\n</previous_session_context>\n\n${rawDraft}`
      : contextExcerpt
        ? `<previous_session_context>\n${contextExcerpt}\n</previous_session_context>\n\n`
        : rawDraft
  return {
    combinedText,
    draftImages: [...storedDraft.images],
    skillRefs: promptSkillRefs(storedDraft.document),
    hadLocalDraft: storedDraft.text.length > 0 || storedDraft.images.length > 0
  }
}

function clearSourceComposerDraft(draftScopeKey: string): void {
  setNativeChatWorktreeSpawn(draftScopeKey, false)
  updateNativeChatComposerDraft(
    draftScopeKey,
    { text: '', document: undefined, images: [] },
    'immediate'
  )
}

function closeBlankSourceTab(
  sourceWorktreeId: string | undefined,
  terminalTabId: string,
  isStructured: boolean
): void {
  if (!sourceWorktreeId) {
    return
  }
  const state = useAppStore.getState()
  const tabs = workspaceTabs(state.unifiedTabsByWorktree, sourceWorktreeId) ?? []
  const matching = tabs.find((tab) => tab.id === terminalTabId || tab.entityId === terminalTabId)
  if (isStructured) {
    if (matching) {
      state.closeUnifiedTab(matching.id, { recordInteraction: false })
    }
    return
  }
  closeTerminalTab(matching?.entityId ?? terminalTabId, {
    reason: 'user',
    skipRunningProcessConfirm: true
  })
}

export function switchChatSessionToWorktree(args: {
  terminalTabId: string
  draftScopeKey: string
  sourceWorktreeId: string | undefined
  targetWorktree: Worktree
  executionHostId?: ExecutionHostId
  isWorking: boolean
  carryContext: boolean
  bridge?: NativeChatWorktreeSessionBridge
}): void {
  const {
    terminalTabId,
    draftScopeKey,
    sourceWorktreeId,
    targetWorktree,
    executionHostId,
    isWorking,
    carryContext,
    bridge
  } = args
  if (sourceWorktreeId === targetWorktree.id) {
    setNativeChatWorktreeSpawn(draftScopeKey, false)
    return
  }

  const hasHistory = Boolean(bridge?.hasHistory)
  const replaceBlankTab = !hasHistory && !isWorking
  const { targetAgent, launchInputs } = resolveComposerLaunchConfig(bridge, targetWorktree.id)
  const { combinedText, hadLocalDraft } = composeTransferredDraft({
    draftScopeKey,
    hasHistory,
    carryContext,
    messages: bridge?.messages ?? []
  })

  if (hadLocalDraft) {
    clearSourceComposerDraft(draftScopeKey)
  } else {
    setNativeChatWorktreeSpawn(draftScopeKey, false)
  }

  const state = useAppStore.getState()
  const surface = bridge?.structuredTransport
    ? 'chat'
    : resolveEffectiveAgentSurface(state.settings)
  const hostId = executionHostId ?? targetWorktree.hostId
  state.setActiveView('terminal')
  activateAndRevealWorktree(targetWorktree.id, {
    providesInitialSurface: true,
    ...(hostId ? { executionHostId: hostId } : {})
  })

  const outcome = launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    agent: targetAgent,
    worktreeId: targetWorktree.id,
    ...(hostId ? { selectedExecutionHostId: hostId, workspaceExecutionHostId: hostId } : {}),
    ...(surface === 'terminal'
      ? { requestedSurface: 'terminal' as const }
      : { preferredSurface: 'chat' as const }),
    ...(launchInputs.sessionOptions ? { sessionOptions: launchInputs.sessionOptions } : {}),
    ...(launchInputs.chatSessionOptions
      ? { chatSessionOptions: launchInputs.chatSessionOptions }
      : {}),
    ...(launchInputs.agentArgs ? { agentArgs: launchInputs.agentArgs } : {}),
    ...(combinedText ? { prompt: combinedText, promptDelivery: 'draft' as const } : {})
  })

  if (replaceBlankTab && outcome && !('refused' in outcome)) {
    closeBlankSourceTab(sourceWorktreeId, terminalTabId, Boolean(bridge?.structuredTransport))
  }
}

export function createWorktreeAndSwitchSession(args: {
  repoId: string
  executionHostId?: ExecutionHostId
  explicitName: string
  baseBranch?: string
  terminalTabId: string
  draftScopeKey: string
  sourceWorktreeId: string | undefined
  isWorking: boolean
  carryContext: boolean
  bridge?: NativeChatWorktreeSessionBridge
}): void {
  const {
    repoId,
    executionHostId,
    explicitName,
    baseBranch,
    terminalTabId,
    draftScopeKey,
    sourceWorktreeId,
    isWorking,
    carryContext,
    bridge
  } = args
  const state = useAppStore.getState()
  const hasHistory = Boolean(bridge?.hasHistory)
  const replaceBlankTab = !hasHistory && !isWorking
  const { targetAgent, launchInputs } = resolveComposerLaunchConfig(bridge, sourceWorktreeId)
  const { combinedText, draftImages, skillRefs, hadLocalDraft } = composeTransferredDraft({
    draftScopeKey,
    hasHistory,
    carryContext,
    messages: bridge?.messages ?? []
  })

  const fallbackName = getSuggestedCreatureName(selectWorktreesByRepo(state))
  const trimmedName = explicitName.trim()
  const workspaceName = getWorkspaceSeedName({
    explicitName: trimmedName,
    prompt: '',
    linkedIssueNumber: null,
    linkedPR: null,
    fallbackName
  })

  const agentLaunchRoute = resolveAgentSessionLaunchRoute(state, {
    agent: targetAgent,
    workspace: {
      kind: 'git-worktree',
      repoId,
      ...(executionHostId ? { executionHostId } : {})
    },
    ...(combinedText ? { prompt: combinedText, promptDelivery: 'draft' as const } : {})
  })

  if (hadLocalDraft) {
    clearSourceComposerDraft(draftScopeKey)
  } else {
    setNativeChatWorktreeSpawn(draftScopeKey, false)
  }

  const creationId = runBackgroundWorktreeCreation({
    repoId,
    ...(executionHostId ? { executionHostId } : {}),
    name: workspaceName,
    nameWasGenerated: trimmedName === '',
    ...(baseBranch ? { baseBranch } : {}),
    setupDecision: 'inherit',
    telemetrySource: 'sidebar',
    agent: targetAgent,
    agentLaunchRoute,
    launchInputs,
    pendingFirstAgentMessageRename: trimmedName === '',
    note: '',
    startupPlan: null,
    quickPrompt: '',
    quickTelemetry: null,
    ...(combinedText ? { launchDraftPrompt: combinedText, promptDelivery: 'draft' as const } : {})
  })

  if (draftImages.length > 0 || skillRefs.length > 0) {
    useAppStore.getState().updatePendingWorktreeCreation(creationId, {
      ...(draftImages.length > 0 ? { heldChatAttachments: draftImages } : {}),
      ...(skillRefs.length > 0 ? { heldChatSkills: skillRefs } : {})
    })
  }

  if (replaceBlankTab) {
    closeBlankSourceTab(sourceWorktreeId, terminalTabId, Boolean(bridge?.structuredTransport))
  }
}
