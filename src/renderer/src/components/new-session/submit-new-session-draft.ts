import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { agentPickerLaunchInputs } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import {
  AGENT_CHAT_PERMISSION_MODE_OPTION_ID,
  isAgentChatPermissionMode
} from '../../../../shared/agent-launch/permissions/agent-chat-permission-mode'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import type { SessionOptionDescriptor } from '../../../../shared/native-chat/input/native-chat-session-options'
import type { StructuredAgentSessionAttachment } from '../../../../shared/agent-session/requests/structured-agent-session-send-mutation'
import type { AgentJournalSkillRef } from '../../../../shared/agent-session/journal/agent-session-journal-types'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { resolveEffectiveAgentSurface } from '@/lib/agent-session/launch/native-chat-provider-choice'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import {
  activateAndRevealFolderWorkspaceWithOutcome,
  activateAndRevealWorktree
} from '@/lib/workspace/activation/worktree-activation'
import { getWorkspaceSeedName } from '@/lib/workspace/creation/new-workspace'
import { runBackgroundWorktreeCreation } from '@/lib/workspace/creation/worktree-creation-flow'
import { getSuggestedCreatureName } from '@/components/sidebar/workspace-creation/naming/worktree-name-suggestions'
import type { NativeChatComposerImageAttachment } from '../native-chat/attachments/chips/native-chat-image-attachment'
import {
  readNativeChatComposerDraft,
  updateNativeChatComposerDraft
} from '../native-chat/drafts/native-chat-composer-draft-store'
import { projectNativeChatPastedText } from '../native-chat/paste/native-chat-composer-pasted-text-references'
import { promptSkillRefs } from '../native-chat/composer/editor/native-chat-prompt-document'
import {
  buildTerminalFallbackStartupForNewWorktree,
  resolveExistingWorktreeForNewSession,
  resolveNewSessionWorktreeLaunchRoute,
  resolvePrimaryWorktreeForNewSession
} from './resolve-new-session-submit-target'
import {
  NEW_SESSION_DRAFT_SCOPE_KEY,
  resetNewSessionDraftSelection
} from './new-session-draft-store'
import type { NewSessionProjectOption, NewSessionWorktreeMode } from './new-session-selector-types'
import {
  handoffNewSessionSidePanelState,
  resetNewSessionSidePanelState
} from './new-session-side-panel-state'
import { clearNativeChatSidePanelHandoff } from '@/components/native-chat/side-panel/native-chat-side-panel-handoff'

function readSnapshotSelectOption(
  snapshot: readonly SessionOptionDescriptor[],
  id: string
): string | undefined {
  const entry = snapshot.find((item) => item.id === id)
  return entry?.kind.type === 'select' ? entry.kind.currentValue : undefined
}

function resolveLaunchInputs(
  agent: TuiAgent,
  selectedOptions: Readonly<Record<string, string>>,
  snapshot: readonly SessionOptionDescriptor[]
) {
  const model =
    selectedOptions.model ??
    readSnapshotSelectOption(snapshot, 'model') ??
    snapshot.find((item) => item.category === 'model' && item.kind.type === 'select')?.kind
      .currentValue
  const effort = selectedOptions.effort ?? readSnapshotSelectOption(snapshot, 'effort')
  const rawPermission =
    selectedOptions[AGENT_CHAT_PERMISSION_MODE_OPTION_ID] ??
    readSnapshotSelectOption(snapshot, AGENT_CHAT_PERMISSION_MODE_OPTION_ID)
  const permissionMode =
    rawPermission && isAgentChatPermissionMode(rawPermission) ? rawPermission : undefined

  return agentPickerLaunchInputs({
    agent,
    surface: 'chat',
    choices: {
      ...(model && typeof model === 'string' ? { model } : {}),
      ...(permissionMode ? { permissionMode } : {}),
      options: effort && typeof effort === 'string' ? { effort } : {}
    }
  })
}

function clearDraftAfterSubmit(): void {
  updateNativeChatComposerDraft(
    NEW_SESSION_DRAFT_SCOPE_KEY,
    { text: '', document: undefined, images: [] },
    'immediate'
  )
  resetNewSessionDraftSelection()
  resetNewSessionSidePanelState()
}

function toStructuredAttachments(
  attachments: readonly NativeChatComposerImageAttachment[]
): StructuredAgentSessionAttachment[] {
  return attachments.map(({ path, connectionId }) => ({
    path,
    previewUri: '',
    ...(connectionId ? { connectionId } : {})
  }))
}

function launchInExistingWorkspace(args: {
  agent: TuiAgent
  worktreeId: string
  hostId: ExecutionHostId
  surface: ReturnType<typeof resolveEffectiveAgentSurface>
  launchInputs: ReturnType<typeof resolveLaunchInputs>
  prompt: string
  attachments?: StructuredAgentSessionAttachment[]
  skills: readonly AgentJournalSkillRef[]
}): boolean {
  if (args.surface === 'chat') {
    handoffNewSessionSidePanelState()
  }
  const outcome = launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    agent: args.agent,
    worktreeId: args.worktreeId,
    selectedExecutionHostId: args.hostId,
    workspaceExecutionHostId: args.hostId,
    ...(args.surface === 'terminal'
      ? { requestedSurface: 'terminal' as const }
      : { preferredSurface: 'chat' as const }),
    ...(args.launchInputs.sessionOptions
      ? { sessionOptions: args.launchInputs.sessionOptions }
      : {}),
    ...(args.launchInputs.chatSessionOptions
      ? { chatSessionOptions: args.launchInputs.chatSessionOptions }
      : {}),
    ...(args.launchInputs.agentArgs ? { agentArgs: args.launchInputs.agentArgs } : {}),
    prompt: args.prompt,
    ...(args.attachments?.length ? { promptAttachments: args.attachments } : {}),
    ...(args.skills.length > 0 ? { promptSkills: args.skills } : {}),
    promptDelivery: 'auto-submit'
  })
  if (!outcome || 'refused' in outcome) {
    clearNativeChatSidePanelHandoff()
    return false
  }
  if (!outcome.structuredSettlement) {
    clearNativeChatSidePanelHandoff()
  } else {
    void outcome.structuredSettlement.then((settlement) => {
      if (settlement.kind !== 'structured' && settlement.kind !== 'visibility-unknown') {
        clearNativeChatSidePanelHandoff()
      }
    }, clearNativeChatSidePanelHandoff)
  }
  clearDraftAfterSubmit()
  return true
}

export async function submitNewSessionDraft(args: {
  rawText: string
  attachments: readonly NativeChatComposerImageAttachment[]
  requestSkills?: readonly AgentJournalSkillRef[]
  hostId: ExecutionHostId
  projectOption: NewSessionProjectOption
  worktreeMode: NewSessionWorktreeMode
  baseBranch: string | null
  agent: TuiAgent
  selectedOptions: Readonly<Record<string, string>>
  sessionOptionsSnapshot: readonly SessionOptionDescriptor[]
}): Promise<boolean> {
  const {
    rawText,
    attachments,
    requestSkills,
    hostId,
    projectOption,
    worktreeMode,
    baseBranch,
    agent,
    selectedOptions,
    sessionOptionsSnapshot
  } = args

  if (
    (rawText.trim() === '' && attachments.length === 0) ||
    attachments.some((item) => item.pending)
  ) {
    return false
  }

  const storedDraft = readNativeChatComposerDraft(NEW_SESSION_DRAFT_SCOPE_KEY)
  const projectedText = projectNativeChatPastedText(rawText, storedDraft.pastedTextFiles)
  const skillRefs =
    requestSkills && requestSkills.length > 0
      ? requestSkills
      : promptSkillRefs(storedDraft.document)
  const structuredAttachments =
    attachments.length > 0 ? toStructuredAttachments(attachments) : undefined
  const draftImages =
    attachments.length > 0
      ? attachments.map(({ id, path, connectionId }) => ({
          id,
          path,
          ...(connectionId ? { connectionId } : {})
        }))
      : storedDraft.images.length > 0
        ? [...storedDraft.images]
        : undefined
  const launchInputs = resolveLaunchInputs(agent, selectedOptions, sessionOptionsSnapshot)
  const state = useAppStore.getState()
  const surface = resolveEffectiveAgentSurface(state.settings)

  if (projectOption.selection.kind === 'folder-workspace') {
    const folderWorkspaceId = projectOption.selection.folderWorkspaceId
    state.setActiveView('terminal')
    activateAndRevealFolderWorkspaceWithOutcome(folderWorkspaceId, { providesInitialSurface: true })
    return launchInExistingWorkspace({
      agent,
      worktreeId: folderWorkspaceKey(folderWorkspaceId),
      hostId,
      surface,
      launchInputs,
      prompt: projectedText,
      attachments: structuredAttachments,
      skills: skillRefs
    })
  }

  const repoId = projectOption.selection.repoId

  if (projectOption.isGit && worktreeMode.kind === 'new-worktree') {
    const fallbackName = getSuggestedCreatureName(selectWorktreesByRepo(state))
    const workspaceName = getWorkspaceSeedName({
      explicitName: '',
      prompt: projectedText,
      linkedIssueNumber: null,
      linkedPR: null,
      fallbackName
    })
    const agentLaunchRoute = await resolveNewSessionWorktreeLaunchRoute({
      getStore: () => useAppStore.getState(),
      agent,
      repoId,
      hostId,
      prompt: projectedText
    })
    const terminalFallback = buildTerminalFallbackStartupForNewWorktree({
      agent,
      repo: projectOption.repo,
      hostId,
      prompt: projectedText,
      launchInputs,
      route: agentLaunchRoute
    })

    if (agentLaunchRoute === 'structured-native-chat') {
      handoffNewSessionSidePanelState()
    }
    useAppStore.getState().setActiveView('terminal')
    const creationId = runBackgroundWorktreeCreation({
      repoId,
      executionHostId: hostId,
      name: workspaceName,
      nameWasGenerated: workspaceName === fallbackName,
      ...(baseBranch ? { baseBranch } : {}),
      setupDecision: 'inherit',
      telemetrySource: 'sidebar',
      agent,
      agentLaunchRoute,
      launchInputs,
      pendingFirstAgentMessageRename: true,
      note: '',
      ...terminalFallback,
      quickPrompt: projectedText,
      promptDelivery: 'auto-submit',
      quickTelemetry: null
    })

    if ((draftImages && draftImages.length > 0) || skillRefs.length > 0) {
      useAppStore.getState().updatePendingWorktreeCreation(creationId, {
        ...(draftImages && draftImages.length > 0 ? { heldChatAttachments: draftImages } : {}),
        ...(skillRefs.length > 0 ? { heldChatSkills: skillRefs } : {})
      })
    }

    clearDraftAfterSubmit()
    return true
  }

  const targetWorktree =
    projectOption.isGit && worktreeMode.kind === 'existing-worktree'
      ? await resolveExistingWorktreeForNewSession(repoId, hostId, worktreeMode.worktreeId)
      : await resolvePrimaryWorktreeForNewSession(repoId, hostId)

  if (!targetWorktree) {
    toast.error(
      translate(
        'components.newSession.submit.workspaceUnavailable',
        'Could not locate a checkout for this project on the selected host.'
      )
    )
    return false
  }

  useAppStore.getState().setActiveView('terminal')
  activateAndRevealWorktree(targetWorktree.id, {
    providesInitialSurface: true,
    executionHostId: hostId
  })
  return launchInExistingWorkspace({
    agent,
    worktreeId: targetWorktree.id,
    hostId,
    surface,
    launchInputs,
    prompt: projectedText,
    attachments: structuredAttachments,
    skills: skillRefs
  })
}
