import { useCallback, useMemo } from 'react'
import { isTuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent-config'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { useHarnessSwitchAvailability } from '@/components/native-chat/session/options/structured/use-harness-switch-availability'
import type { NativeChatHarnessSwitchControl } from '@/components/native-chat/session/options/structured/use-native-chat-harness-switch'
import { setNewSessionDraftAgentChoice } from './new-session-draft-store'

export function useNewSessionHarnessSwitch({
  agent,
  target,
  worktreeId,
  selectedModelLabel
}: {
  agent: TuiAgent
  target: RuntimeClientTarget | null
  worktreeId: string | undefined
  selectedModelLabel?: string
}): NativeChatHarnessSwitchControl | null {
  const { released, supported, unavailable } = useHarnessSwitchAvailability(target)
  const switchTo = useCallback(
    async (
      nextAgent: string,
      nextOptions?: Readonly<Record<string, string>>,
      modelLabel?: string
    ): Promise<boolean> => {
      if (!released || !isTuiAgent(nextAgent)) {
        return false
      }
      if (unavailable) {
        return nextAgent === agent
      }
      if (!supported) {
        return false
      }
      setNewSessionDraftAgentChoice(nextAgent, nextOptions, modelLabel)
      return true
    },
    [agent, released, supported, unavailable]
  )

  return useMemo<NativeChatHarnessSwitchControl | null>(() => {
    if (!target || !released || (!unavailable && !supported)) {
      return null
    }
    return {
      activeAgent: agent,
      pendingSwitch: null,
      selectedAgent: agent,
      switching: false,
      target,
      ...(worktreeId ? { worktreeId } : {}),
      ...(selectedModelLabel ? { targetModelLabel: selectedModelLabel } : {}),
      ...(unavailable ? { unavailable } : {}),
      hidePendingSwitchNotice: true,
      switchTo
    }
  }, [agent, released, selectedModelLabel, supported, switchTo, target, unavailable, worktreeId])
}
