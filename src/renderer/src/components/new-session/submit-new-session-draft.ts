import {
  rememberExtensionTabDraft,
  transferExtensionTabDraft
} from '../native-chat/dock-zones/extension-tab-handoff'
import { confirmDiscardSessionChanges } from '../native-chat/dock-zones/extension-tab-actions'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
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
  resolveNewSessionLaunchInputs,
  resolveNewSessionWorktreeLaunchRoute,
  resolvePrimaryWorktreeForNewSession
} from './resolve-new-session-submit-target'
import { focusTerminalTabSurface } from '@/components/terminal-pane/input/focus/focus-terminal-tab-surface'
import {
  NEW_SESSION_DRAFT_SCOPE_KEY,
  resetNewSessionDraftSelection
} from './new-session-draft-store'
import {
  extractLastSentNewSessionModel,
  recordLastSentNewSessionModel,
  type LastSentNewSessionModel
} from './new-session-last-sent-model'
import type {
  NewSessionLaunchSurface,
  NewSessionProjectOption,
  NewSessionWorktreeMode
} from './new-session-selector-types'

function finalizeSubmittedDraft(sentModel: LastSentNewSessionModel): void {
  recordLastSentNewSessionModel(sentModel)
  updateNativeChatComposerDraft(
    NEW_SESSION_DRAFT_SCOPE_KEY,
    { text: '', document: undefined, images: [] },
    'immediate'
  )
  resetNewSessionDraftSelection()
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
  launchInputs: ReturnType<typeof resolveNewSessionLaunchInputs>
  sentModel: LastSentNewSessionModel
  prompt: string
  attachments?: StructuredAgentSessionAttachment[]
  skills: readonly AgentJournalSkillRef[]
}): boolean {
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
    return false
  }
  if (args.surface === 'terminal' && outcome.surface.kind === 'local-terminal') {
    focusTerminalTabSurface(outcome.surface.tabId)
  }
  const id = createNonSecureContextUuid()
  rememberExtensionTabDraft(id)
  const { surface, structuredSettlement } = outcome
  if (structuredSettlement) {
    void structuredSettlement.then((result) => {
      if (result.kind === 'structured') {
        transferExtensionTabDraft(id, args.worktreeId, result.sessionId)
      }
    })
  } else if (surface.kind !== 'host-published') {
    transferExtensionTabDraft(id, args.worktreeId, surface.tabId)
  }
  finalizeSubmittedDraft(args.sentModel)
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
  launchSurface?: NewSessionLaunchSurface
  agent: TuiAgent
  selectedOptions: Readonly<Record<string, string>>
  selectedModelLabel?: string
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
    launchSurface = 'default',
    agent,
    selectedOptions,
    selectedModelLabel,
    sessionOptionsSnapshot
  } = args

  if (
    (rawText.trim() === '' && attachments.length === 0) ||
    attachments.some((item) => item.pending)
  ) {
    return false
  }

  const discard = confirmDiscardSessionChanges('new-session')
  if (discard && !(await discard)) {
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
  const state = useAppStore.getState()
  const surface: 'chat' | 'terminal' =
    launchSurface !== 'default' ? launchSurface : resolveEffectiveAgentSurface(state.settings)
  const launchInputs = resolveNewSessionLaunchInputs(
    agent,
    selectedOptions,
    sessionOptionsSnapshot,
    surface
  )
  const sentModel = extractLastSentNewSessionModel({
    agent,
    selectedOptions,
    sessionOptionsSnapshot,
    selectedModelLabel
  })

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
      sentModel,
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
      prompt: projectedText,
      ...(surface === 'terminal' ? { requestedSurface: 'terminal' as const } : {})
    })
    const terminalFallback = buildTerminalFallbackStartupForNewWorktree({
      agent,
      repo: projectOption.repo,
      hostId,
      prompt: projectedText,
      launchInputs,
      route: agentLaunchRoute
    })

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

    rememberExtensionTabDraft(creationId)
    finalizeSubmittedDraft(sentModel)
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
    sentModel,
    prompt: projectedText,
    attachments: structuredAttachments,
    skills: skillRefs
  })
}
