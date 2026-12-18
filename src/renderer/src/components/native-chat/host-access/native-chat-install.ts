import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { useAppStateViewActive } from '@/store/retained-views/app-state-view'
import { useRuntimeHostStatusSelector } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { readAgentInventoryForTarget } from '@/lib/agent-session/launch/inventory/agent-detection-target-inventory'
import { agentSessionInstallCommand } from '../../../../../shared/agent-session/lifecycle/launch/agent-session-setup-commands'
import { lastVerifiedRuntimeStatus } from '../../../../../shared/remote-runtime/host-status/runtime-host-status'
import { relayedWslHostPlatform } from '../../../../../shared/remote-runtime/relay/relayed-wsl-host-id'
import type { NativeChatHostCommandTerminal } from './native-chat-host-command-terminal'
import type { NativeChatHostSetupInput } from './native-chat-host-setup'

export type NativeChatInstall = {
  /** `recheck` after the installer opened: re-reads the host's agents instead of opening another. */
  phase: 'install' | 'recheck'
  busy: boolean
  run: () => void
}

export function useNativeChatInstall(
  input: NativeChatHostSetupInput,
  terminal: NativeChatHostCommandTerminal | null
): NativeChatInstall | null {
  const { worktreeId, onRechecked, agent } = input
  const environmentId = input.target.kind === 'environment' ? input.target.environmentId : null
  const hostPlatform = useRuntimeHostStatusSelector(environmentId, (entry) =>
    environmentId
      ? (lastVerifiedRuntimeStatus(entry)?.hostPlatform ?? relayedWslHostPlatform(environmentId))
      : getRendererAppPlatform()
  )
  const command = agentSessionInstallCommand(input.agent, hostPlatform)
  const [opened, setOpened] = useState(false)
  const [rechecking, setRechecking] = useState(false)
  const recheck = useCallback(() => {
    const state = useAppStore.getState()
    const reportFailure = () =>
      toast.error(
        translate(
          'components.native-chat.install.cliRecheckFailed',
          'Could not check installed agents on this host. Try again.'
        )
      )
    setRechecking(true)
    void (
      environmentId
        ? state.refreshRuntimeDetectedAgents(environmentId, worktreeId, { userInitiated: true })
        : state.refreshDetectedAgents(worktreeId, { wakeWslDistro: true, userInitiated: true })
    )
      .then(() => {
        // Refreshes can resolve with cached agents after failure; check their explicit outcome.
        const inventory = readAgentInventoryForTarget(
          useAppStore.getState(),
          environmentId
            ? { kind: 'runtime', environmentId, worktreeId }
            : { kind: 'local', worktreeId }
        )
        if (inventory.state === 'successful') {
          setOpened(false)
          onRechecked()
        } else {
          reportFailure()
        }
      })
      .catch(reportFailure)
      .finally(() => setRechecking(false))
  }, [environmentId, worktreeId, onRechecked])
  // The installer runs in its own terminal tab, so coming back to the chat re-reads the host.
  const viewActive = useAppStateViewActive()
  useEffect(() => {
    if (!opened || !viewActive) {
      return
    }
    const target = environmentId
      ? ({ kind: 'runtime', environmentId, worktreeId } as const)
      : ({ kind: 'local', worktreeId } as const)
    const check = (): void => {
      const state = useAppStore.getState()
      void (
        environmentId
          ? state.refreshRuntimeDetectedAgents(environmentId, worktreeId)
          : state.refreshDetectedAgents(worktreeId)
      )
        .then(() => {
          const { ids } = readAgentInventoryForTarget(useAppStore.getState(), target)
          if (ids?.some((id) => id === agent)) {
            setOpened(false)
            onRechecked()
          }
        })
        .catch(() => {})
    }
    check()
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [opened, viewActive, environmentId, worktreeId, agent, onRechecked])
  return useMemo(
    () =>
      command && terminal
        ? {
            phase: opened ? ('recheck' as const) : ('install' as const),
            busy: terminal.opening || rechecking,
            run: opened
              ? recheck
              : () => {
                  void terminal.open(command).then((didOpen) => {
                    if (didOpen) {
                      setOpened(true)
                    }
                  })
                }
          }
        : null,
    [command, terminal, opened, rechecking, recheck]
  )
}
