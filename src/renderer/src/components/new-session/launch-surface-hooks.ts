import { useAppStoreKey } from '@/store/use-app-store-keys'
import { resolveEffectiveAgentSurface } from '@/lib/agent-session/launch/native-chat-provider-choice'

/** The surface agents launch into when the user hasn't overridden it. */
export function useEffectiveLaunchSurface(): 'chat' | 'terminal' {
  return useAppStoreKey('settings', (settings) => resolveEffectiveAgentSurface(settings))
}

/** The surface opposite the agent default: quick escape offered by launchers and menus. */
export function useCounterLaunchSurface(): 'chat' | 'terminal' {
  const effective = useEffectiveLaunchSurface()
  return effective === 'terminal' ? 'chat' : 'terminal'
}
