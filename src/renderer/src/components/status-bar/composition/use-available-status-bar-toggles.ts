import { useMemo } from 'react'
import { isWebClientLocation } from '../../../app-shell/platform/web-client-location'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { isRuntimeHostContactRevoked } from '../../../../../shared/remote-runtime/host-status/runtime-host-status'
import type { StatusBarItem } from '../../../../../shared/ui-chrome/ui-chrome-types'
import {
  isAntigravityStatusBarItemAvailable,
  isStatusBarItemAvailable,
  isZcodeStatusBarItemAvailable
} from './status-bar-agent-gating'

/** Keep CLI toggles visible until detection proves their agent missing; remote hosts have their own PATH. */
export function useAvailableStatusBarToggles<T extends { id: StatusBarItem }>(
  toggles: readonly T[]
): T[] {
  const detectedAgentIds = useAppStoreKey('detectedAgentIds')
  const antigravity = useAppStoreKey('rateLimits', (rateLimits) => rateLimits.antigravity)
  const antigravityTarget = useAppStoreKey(
    'rateLimits',
    (rateLimits) => rateLimits.antigravityTarget
  )
  const hasAntigravityAccounts = useAppStoreKey(
    'rateLimits',
    (rateLimits) => (rateLimits.antigravityAccounts?.length ?? 0) > 0
  )
  const zcodePlanApiKeyConfigured = useAppStoreKey(
    'rateLimits',
    (rateLimits) => rateLimits.zcodePlanApiKeyConfigured
  )
  const webClient = isWebClientLocation()
  const hasRemoteEnvironments = useAppStoreFields(
    ['runtimeEnvironments', 'runtimeStatusByEnvironmentId'],
    (s) =>
      !webClient &&
      (s.runtimeEnvironments ?? []).some(
        (env) => !isRuntimeHostContactRevoked(s.runtimeStatusByEnvironmentId?.get(env.id))
      )
  )
  const effectiveDetectedAgentIds = hasRemoteEnvironments ? null : detectedAgentIds
  const antigravityAvailable = isAntigravityStatusBarItemAvailable(
    effectiveDetectedAgentIds,
    antigravity,
    antigravityTarget,
    hasAntigravityAccounts
  )
  const zcodeAvailable = isZcodeStatusBarItemAvailable(
    effectiveDetectedAgentIds,
    zcodePlanApiKeyConfigured
  )
  return useMemo(
    () =>
      toggles.filter(({ id }) => {
        if (id === 'antigravity') {
          return antigravityAvailable
        }
        if (id === 'zcode') {
          return zcodeAvailable
        }
        return isStatusBarItemAvailable(id, effectiveDetectedAgentIds)
      }),
    [toggles, effectiveDetectedAgentIds, antigravityAvailable, zcodeAvailable]
  )
}
