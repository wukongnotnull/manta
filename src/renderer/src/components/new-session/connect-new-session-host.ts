import { useAppStore } from '@/store'
import type { RuntimeStatus } from '../../../../shared/remote-runtime/session-graph/runtime-session-contracts'
import { unwrapRuntimeRpcResult } from '@/runtime/rpc/calls/runtime-rpc-result'
import { isSshConnectInFlight, trackSshConnect } from '@/ssh/ssh-connect-in-flight'
import { withUiConnectTimeout } from '@/ssh/ssh-connect-ui-timeout'
import { toastHostConnectFailure } from '@/components/new-workspace/composer/new-workspace-composer-host-connect-failure'
import type { NewSessionHostOption } from './new-session-selector-types'

export async function connectNewSessionHost(host: NewSessionHostOption): Promise<void> {
  const action = host.connectAction
  if (!action) {
    return
  }
  try {
    if (action.kind === 'ssh') {
      if (isSshConnectInFlight(action.targetId)) {
        return
      }
      await withUiConnectTimeout(
        trackSshConnect(action.targetId, window.api.ssh.connect({ targetId: action.targetId }))
      )
      return
    }
    const response = await window.api.runtimeEnvironments.connect({
      selector: action.environmentId,
      timeoutMs: 15_000
    })
    unwrapRuntimeRpcResult<RuntimeStatus>(response)
    await useAppStore.getState().readRuntimeHostStatusSnapshots()
  } catch (error) {
    if (action.kind === 'runtime') {
      await useAppStore.getState().readRuntimeHostStatusSnapshots()
    }
    toastHostConnectFailure(action, error)
  }
}
