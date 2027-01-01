import { useCallback } from 'react'
import { useAppStore } from '@/store'
import { isTuiAgent } from '../../../../../../shared/agent-launch/catalog/tui-agent-config'
import { agentPickerLaunchInputs } from '../../../../../../shared/agent-launch/picker/agent-launch-picker'
import {
  AGENT_CHAT_PERMISSION_MODE_OPTION_ID,
  isAgentChatPermissionMode
} from '../../../../../../shared/agent-launch/permissions/agent-chat-permission-mode'
import type { SessionOptionDescriptor } from '../../../../../../shared/native-chat/input/native-chat-session-options'
import type { NativeChatMessage } from '../../../../../../shared/native-chat/native-chat-types'
import { isStructuredAgentSessionHostCommand } from '../../../../../../shared/agent-session/view/structured-agent-session-composer'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { resolveAgentSessionLaunchRoute } from '@/lib/agent-session/launch/routing/agent-session-launch-plan'
import { getWorkspaceSeedName } from '@/lib/workspace/creation/new-workspace'
import { runBackgroundWorktreeCreation } from '@/lib/workspace/creation/worktree-creation-flow'
import { resolvePreferredChatAgent } from '@/lib/workspace/creation/open-project-chat-session'
import { getSuggestedCreatureName } from '@/components/sidebar/workspace-creation/naming/worktree-name-suggestions'
import { createNativeChatComposerWorkspaceSelector } from '../controls/native-chat-composer-workspace'
import {
  readNativeChatWorktreeCarryContext,
  readNativeChatWorktreeSpawn,
  readNativeChatWorktreeSpawnBaseBranch,
  setNativeChatWorktreeSpawn
} from '../controls/native-chat-worktree-spawn-store'
import { promptSkillRefs } from '../editor/native-chat-prompt-document'
import { buildWorktreeHandoffDraftText } from '../handoff/native-chat-handoff-draft-transfer'
import {
  readNativeChatComposerDraft,
  updateNativeChatComposerDraft
} from '../../drafts/native-chat-composer-draft-store'
import { projectNativeChatPastedText } from '../../paste/native-chat-composer-pasted-text-references'
import type { NativeChatComposerImageAttachment } from '../../attachments/chips/native-chat-image-attachment'
import {
  useNativeChatStructuredComposerSend,
  type NativeChatStructuredComposerSend,
  type UseNativeChatStructuredComposerSendArgs
} from './use-native-chat-structured-composer-send'
import { useNativeChatPtyComposerSend } from './use-native-chat-pty-composer-send'

function readSnapshotSelectOption(
  snapshot: readonly SessionOptionDescriptor[],
  id: string
): string | undefined {
  const entry = snapshot.find((item) => item.id === id)
  return entry?.kind.type === 'select' ? entry.kind.currentValue : undefined
}

export function useNativeChatWorktreeSpawnSend(
  args: UseNativeChatStructuredComposerSendArgs &
    Parameters<typeof useNativeChatPtyComposerSend>[0] & {
      messages: readonly NativeChatMessage[] | undefined
      sessionOptionsSnapshot: readonly SessionOptionDescriptor[]
    }
): {
  sendStructured: NativeChatStructuredComposerSend
  sendPty: ReturnType<typeof useNativeChatPtyComposerSend>
} {
  const baseSendStructured = useNativeChatStructuredComposerSend(args)
  const baseSendPty = useNativeChatPtyComposerSend(args)
  const {
    agent,
    draftScopeKey,
    imageAttachments,
    messages,
    structuredTransport,
    classifySend,
    clearSkillOrigin,
    setDraft,
    setCaret,
    terminalTabId,
    draft,
    clearImageAttachments,
    sessionOptionsSnapshot
  } = args

  const trySpawn = useCallback(
    (rawText: string, attachments: readonly NativeChatComposerImageAttachment[]): boolean => {
      if (!readNativeChatWorktreeSpawn(draftScopeKey)) {
        return false
      }
      if (rawText.trim() === '' && attachments.length === 0) {
        return false
      }
      if (attachments.some((item) => item.pending)) {
        return false
      }

      const state = useAppStore.getState()
      const workspace = createNativeChatComposerWorkspaceSelector(
        terminalTabId,
        structuredTransport
          ? {
              worktreeId: structuredTransport.worktreeId,
              runtimeEnvironmentId: structuredTransport.runtimeEnvironmentId ?? null
            }
          : undefined,
        structuredTransport?.pendingCreationId
      )(state)

      if ((workspace.kind !== 'main' && workspace.kind !== 'worktree') || !workspace.repoId) {
        return false
      }

      const storedDraft = readNativeChatComposerDraft(draftScopeKey)
      const projectedText = projectNativeChatPastedText(rawText, storedDraft.pastedTextFiles)
      if (
        classifySend(projectedText) === 'command' ||
        (structuredTransport &&
          isStructuredAgentSessionHostCommand(
            projectedText,
            structuredTransport.threadGoal !== undefined,
            agent,
            structuredTransport.optionSnapshot,
            structuredTransport.mcpPanel !== undefined
          ))
      ) {
        return false
      }

      const candidateAgent = structuredTransport?.harnessSwitch?.selectedAgent ?? agent
      const targetAgent = isTuiAgent(candidateAgent)
        ? candidateAgent
        : resolvePreferredChatAgent(state, structuredTransport?.worktreeId)

      const pickedOptions = structuredTransport?.harnessSwitch?.pickedTargetSelection?.options
      const model =
        pickedOptions?.model ??
        readSnapshotSelectOption(sessionOptionsSnapshot, 'model') ??
        sessionOptionsSnapshot.find(
          (item) => item.category === 'model' && item.kind.type === 'select'
        )?.kind.currentValue
      const effort =
        pickedOptions?.effort ?? readSnapshotSelectOption(sessionOptionsSnapshot, 'effort')
      const rawPermission =
        pickedOptions?.[AGENT_CHAT_PERMISSION_MODE_OPTION_ID] ??
        readSnapshotSelectOption(sessionOptionsSnapshot, AGENT_CHAT_PERMISSION_MODE_OPTION_ID)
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

      const fallbackName = getSuggestedCreatureName(selectWorktreesByRepo(state))
      const workspaceName = getWorkspaceSeedName({
        explicitName: '',
        prompt: projectedText,
        linkedIssueNumber: null,
        linkedPR: null,
        fallbackName
      })
      const quickPrompt = buildWorktreeHandoffDraftText({
        rawDraft: projectedText,
        sourceWorktreeId: workspace.worktreeId,
        hasHistory: Boolean(messages?.length),
        carryContext: readNativeChatWorktreeCarryContext(),
        messages: messages ?? []
      })
      const executionHostId = workspace.hostId
      const agentLaunchRoute = resolveAgentSessionLaunchRoute(state, {
        agent: targetAgent,
        preferredSurface: 'chat',
        workspace: {
          kind: 'git-worktree',
          repoId: workspace.repoId,
          ...(executionHostId ? { executionHostId } : {})
        },
        prompt: quickPrompt,
        promptDelivery: 'auto-submit'
      })

      const skillRefs = promptSkillRefs(storedDraft.document)
      const draftImages = storedDraft.images ? [...storedDraft.images] : undefined
      const selectedBaseBranch = readNativeChatWorktreeSpawnBaseBranch(draftScopeKey)

      setNativeChatWorktreeSpawn(draftScopeKey, false)
      updateNativeChatComposerDraft(
        draftScopeKey,
        { text: '', document: undefined, images: [] },
        'immediate'
      )
      setDraft('')
      setCaret(0)
      clearSkillOrigin()
      clearImageAttachments()

      const creationId = runBackgroundWorktreeCreation({
        repoId: workspace.repoId,
        ...(executionHostId ? { executionHostId } : {}),
        name: workspaceName,
        nameWasGenerated: workspaceName === fallbackName,
        ...(selectedBaseBranch ? { baseBranch: selectedBaseBranch } : {}),
        setupDecision: 'inherit',
        telemetrySource: 'sidebar',
        agent: targetAgent,
        agentLaunchRoute,
        launchInputs,
        pendingFirstAgentMessageRename: true,
        note: '',
        startupPlan: null,
        quickPrompt,
        promptDelivery: 'auto-submit',
        quickTelemetry: null
      })

      if ((draftImages && draftImages.length > 0) || skillRefs.length > 0) {
        useAppStore.getState().updatePendingWorktreeCreation(creationId, {
          ...(draftImages && draftImages.length > 0 ? { heldChatAttachments: draftImages } : {}),
          ...(skillRefs.length > 0 ? { heldChatSkills: skillRefs } : {})
        })
      }

      return true
    },
    [
      agent,
      classifySend,
      clearImageAttachments,
      clearSkillOrigin,
      draftScopeKey,
      messages,
      sessionOptionsSnapshot,
      setCaret,
      setDraft,
      structuredTransport,
      terminalTabId
    ]
  )

  const sendStructured = useCallback<NativeChatStructuredComposerSend>(
    async (text, attachments = imageAttachments, intent) => {
      if (trySpawn(text, attachments)) {
        return true
      }
      return baseSendStructured(text, attachments, intent)
    },
    [baseSendStructured, imageAttachments, trySpawn]
  )

  const sendPty = useCallback<ReturnType<typeof useNativeChatPtyComposerSend>>(
    (override) => {
      if (trySpawn(override?.text ?? draft, imageAttachments)) {
        return true
      }
      return baseSendPty(override)
    },
    [baseSendPty, draft, imageAttachments, trySpawn]
  )

  return { sendStructured, sendPty }
}
