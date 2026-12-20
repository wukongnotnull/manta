import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { encodeStructuredAgentSessionOptionValue } from '../../../../shared/agent-session/options/selection/structured-agent-session-option-codec'
import {
  structuredAgentSessionOptionView,
  structuredAgentSessionShownSnapshot
} from '../../../../shared/agent-session/options/view/structured-agent-session-option-view'
import type {
  SessionOptionDescriptor,
  SessionOptionsSurface
} from '../../../../shared/native-chat/input/native-chat-session-options'
import { structuredLaunchSeedOptions } from '../../../../shared/native-chat/input/session-options/native-chat-session-option-defaults'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { toRuntimeWorktreeSelector } from '@/runtime/rpc/targets/runtime-worktree-selector'
import { firstFrameOptionState } from '@/components/native-chat/session/options/structured/structured-agent-session-option-first-frame'
import type { NativeChatHarnessSwitchControl } from '@/components/native-chat/session/options/structured/use-native-chat-harness-switch'
import { resolvePreferredChatAgent } from '@/lib/workspace/creation/open-project-chat-session'
import { useAgentsOfferedForLaunch } from '@/lib/agent-session/launch/inventory/host-chat-program-acquisition'
import {
  loadDetectedAgentsForWorktree,
  readDetectedAgentsForWorktree
} from '@/lib/agent-session/launch/inventory/agent-detection-target-inventory'
import { worktreeLaunchWorkspace } from '@/lib/agent-session/launch/routing/agent-launch-route-input'
import { setNewSessionDraftOptionValue } from './new-session-draft-store'
import { useNewSessionHarnessSwitch } from './use-new-session-harness-switch'
import { useNewSessionModelCatalog } from './use-new-session-model-catalog'

function readPreferredChatAgentForNewSession(
  worktreeId: string | undefined,
  _hostId: ExecutionHostId,
  _settings: AppState['settings']
): TuiAgent {
  return resolvePreferredChatAgent(useAppStore.getState(), worktreeId)
}

export function useNewSessionComposerOptions({
  hostId,
  worktreeId,
  selectedAgent,
  selectedOptions,
  selectedModelLabel,
  hostConnected
}: {
  hostId: ExecutionHostId
  worktreeId: string | undefined
  selectedAgent: TuiAgent | null
  selectedOptions: Readonly<Record<string, string>>
  selectedModelLabel?: string
  hostConnected: boolean
}): {
  agent: TuiAgent
  surface: SessionOptionsSurface
  snapshot: SessionOptionDescriptor[]
  harnessSwitch: NativeChatHarnessSwitchControl | null
} {
  const settings = useAppStoreKey('settings')
  const globalDetectedAgents = useAppStoreKey('detectedAgentIds')
  const [detectedForWorkspace, setDetectedForWorkspace] = useState<readonly TuiAgent[] | null>(null)
  const [demand, setDemand] = useState(0)

  useEffect(() => {
    if (!worktreeId || !hostConnected) {
      setDetectedForWorkspace(null)
      return
    }
    const cached = readDetectedAgentsForWorktree(useAppStore.getState(), worktreeId)
    if (cached) {
      setDetectedForWorkspace(cached)
    }
    let cancelled = false
    void loadDetectedAgentsForWorktree(useAppStore.getState(), worktreeId)
      .then((list) => {
        if (!cancelled && list) {
          setDetectedForWorkspace(list)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [hostConnected, worktreeId])

  const launchWorkspace = useMemo(
    () =>
      worktreeId
        ? worktreeLaunchWorkspace(worktreeId)
        : ({ kind: 'git-worktree', executionHostId: hostId } as const),
    [hostId, worktreeId]
  )
  const detectedSet = useMemo(
    () =>
      detectedForWorkspace
        ? new Set(detectedForWorkspace)
        : globalDetectedAgents
          ? new Set(globalDetectedAgents)
          : null,
    [detectedForWorkspace, globalDetectedAgents]
  )
  const offeredAgentIds = useAgentsOfferedForLaunch(launchWorkspace, detectedSet)

  const fallbackAgent = useMemo(
    () => readPreferredChatAgentForNewSession(worktreeId, hostId, settings),
    [hostId, settings, worktreeId]
  )

  const agent: TuiAgent = useMemo(() => {
    if (
      selectedAgent &&
      (!offeredAgentIds || offeredAgentIds.size === 0 || offeredAgentIds.has(selectedAgent))
    ) {
      return selectedAgent
    }
    return fallbackAgent
  }, [fallbackAgent, offeredAgentIds, selectedAgent])

  const target = useMemo(
    () => (hostConnected ? structuredAgentSessionTargetForHost(hostId) : null),
    [hostConnected, hostId]
  )
  const cacheKey = JSON.stringify([hostId, agent, worktreeId ?? null])
  const launchSeed = useMemo(
    () => (target?.kind === 'local' ? structuredLaunchSeedOptions(settings, agent) : undefined),
    [agent, settings, target?.kind]
  )
  const seed = useMemo(
    () =>
      target
        ? firstFrameOptionState(agent, target, {
            newLaunch: true,
            ...(worktreeId ? { worktree: toRuntimeWorktreeSelector(worktreeId) } : {}),
            seedsModel: launchSeed?.model !== undefined
          })
        : null,
    [agent, launchSeed?.model, target, worktreeId]
  )
  const state = useNewSessionModelCatalog({
    agent,
    target,
    seed,
    worktreeId,
    selectedModelOption: selectedOptions.model ?? launchSeed?.model,
    cacheKey,
    demand
  })
  const snapshot = useMemo(
    () =>
      state
        ? structuredAgentSessionShownSnapshot(
            structuredAgentSessionOptionView(state, launchSeed, selectedOptions)
          )
        : [],
    [launchSeed, selectedOptions, state]
  )
  const surface = useMemo<SessionOptionsSurface>(
    () => ({
      getSnapshot: () => snapshot,
      demandModelCatalog: () => setDemand((count) => count + 1),
      setOption: async (id, value) => {
        const encoded = encodeStructuredAgentSessionOptionValue(id, value)
        if (encoded !== null && snapshot.some((option) => option.id === id && option.settable)) {
          setNewSessionDraftOptionValue(id, encoded)
        }
        return { snapshot }
      },
      invokeAction: async () => ({ snapshot }),
      subscribe: () => () => {}
    }),
    [snapshot]
  )
  const harnessSwitch = useNewSessionHarnessSwitch({
    agent,
    target,
    worktreeId,
    selectedModelLabel
  })

  return { agent, surface, snapshot, harnessSwitch }
}
