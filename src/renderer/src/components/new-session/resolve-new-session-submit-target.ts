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
import type { SessionOptionDescriptor } from '../../../../shared/native-chat/input/native-chat-session-options'
import type { Worktree } from '../../../../shared/worktree/types'
import {
  selectDetectedWorktreesByRepo,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import {
  awaitStructuredRouteHostAnswer,
  resolveAgentSessionLaunchRoute,
  type AgentLaunchSurface
} from '@/lib/agent-session/launch/routing/agent-session-launch-plan'
import type { AgentLaunchRouteStore } from '@/lib/agent-session/launch/routing/agent-launch-route-input'
import type { AgentLaunchRoute } from '@/lib/agent-session/launch/routing/agent-launch-routing'
import {
  buildNativeChatWorktreeMenuItems,
  importExternalWorktreeForMenu
} from '../native-chat/composer/controls/native-chat-worktree-menu-items'
import { buildQuickComposerStartup } from '@/hooks/composer-state/submission/quick-startup-plan'
import { resolveRepoExecutionHostPlatform } from '@/runtime/hosts/platform/execution-host-facts'
import { readRuntimeStatuses } from '@/store/slices/runtime-status/views/runtime-status-owner'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { WorktreeCreationRequest } from '@/lib/workspace/creation/pending-worktree-creation'

const WORKTREE_ROUTE_HOST_ANSWER_WAIT_MS = 3_000

function readSnapshotSelectOption(
  snapshot: readonly SessionOptionDescriptor[],
  id: string
): string | undefined {
  const entry = snapshot.find((item) => item.id === id)
  return entry?.kind.type === 'select' ? entry.kind.currentValue : undefined
}

export function resolveNewSessionLaunchInputs(
  agent: TuiAgent,
  selectedOptions: Readonly<Record<string, string>>,
  snapshot: readonly SessionOptionDescriptor[],
  surface: 'chat' | 'terminal'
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
    surface,
    choices: {
      ...(model && typeof model === 'string' ? { model } : {}),
      ...(permissionMode ? { permissionMode } : {}),
      options: effort && typeof effort === 'string' ? { effort } : {}
    }
  })
}

export async function resolveNewSessionWorktreeLaunchRoute(args: {
  getStore: () => AgentLaunchRouteStore
  agent: TuiAgent
  repoId: string
  hostId: ExecutionHostId
  prompt: string
  requestedSurface?: AgentLaunchSurface
}): Promise<AgentLaunchRoute> {
  if (args.requestedSurface === 'terminal') {
    return 'terminal-tui'
  }
  const request = {
    agent: args.agent,
    preferredSurface: 'chat' as const,
    workspace: { kind: 'git-worktree' as const, repoId: args.repoId, executionHostId: args.hostId },
    prompt: args.prompt,
    promptDelivery: 'auto-submit' as const
  }
  const wait = awaitStructuredRouteHostAnswer(
    args.getStore(),
    request,
    WORKTREE_ROUTE_HOST_ANSWER_WAIT_MS
  )
  if (wait) {
    await wait
  }
  return resolveAgentSessionLaunchRoute(args.getStore(), request)
}

export function buildTerminalFallbackStartupForNewWorktree(args: {
  agent: TuiAgent
  repo: Repo | undefined
  hostId: ExecutionHostId
  prompt: string
  launchInputs: WorktreeCreationRequest['launchInputs']
  route: AgentLaunchRoute
}): Pick<WorktreeCreationRequest, 'startupPlan' | 'startup'> {
  if (args.route === 'structured-native-chat' || !args.repo) {
    return { startupPlan: null }
  }
  try {
    const state = useAppStore.getState()
    const launchHost = resolveRepoExecutionHostPlatform(
      state,
      readRuntimeStatuses(),
      args.repo,
      () => undefined
    )
    const quickStartup = buildQuickComposerStartup({
      agent: args.agent,
      prompt: args.prompt,
      draftPrompt: null,
      settings: state.settings,
      launchHost,
      shell: undefined,
      isRemote: args.hostId !== 'local',
      telemetrySource: 'sidebar',
      launchInputs: args.launchInputs,
      route: args.route
    })
    return {
      startupPlan: quickStartup.startupPlan,
      ...(quickStartup.backendStartup ? { startup: quickStartup.backendStartup } : {})
    }
  } catch {
    return { startupPlan: null }
  }
}

export async function resolvePrimaryWorktreeForNewSession(
  repoId: string,
  hostId: ExecutionHostId
): Promise<Worktree | null> {
  const findPrimary = (): Worktree | null => {
    const state = useAppStore.getState()
    const items = buildNativeChatWorktreeMenuItems(
      selectWorktreesByRepo(state)[repoId] ?? [],
      selectDetectedWorktreesByRepo(state)[repoId]?.worktrees,
      hostId
    )
    return (
      items.find((item) => item.worktree.isMainWorktree)?.worktree ?? items[0]?.worktree ?? null
    )
  }
  const existing = findPrimary()
  if (existing) {
    return existing
  }
  try {
    await useAppStore.getState().fetchWorktrees(repoId, { executionHostId: hostId })
  } catch {
    // Recheck cache below.
  }
  return findPrimary()
}

export async function resolveExistingWorktreeForNewSession(
  repoId: string,
  hostId: ExecutionHostId,
  worktreeId: string
): Promise<Worktree | null> {
  const state = useAppStore.getState()
  const items = buildNativeChatWorktreeMenuItems(
    selectWorktreesByRepo(state)[repoId] ?? [],
    selectDetectedWorktreesByRepo(state)[repoId]?.worktrees,
    hostId
  )
  const matched = items.find((item) => item.worktree.id === worktreeId)
  if (!matched) {
    return null
  }
  if (!matched.needsImport) {
    return matched.worktree
  }
  const imported = await importExternalWorktreeForMenu({
    repoId,
    hostId,
    worktree: matched.worktree
  })
  if (!imported.ok) {
    toast.error(
      translate(
        'components.native-chat.worktreeMenu.importFailed',
        'Could not open external worktree'
      )
    )
    return null
  }
  return imported.worktree
}
