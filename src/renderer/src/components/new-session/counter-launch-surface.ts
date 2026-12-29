import { useAppStoreKey } from '@/store/use-app-store-keys'
import { resolveEffectiveAgentSurface } from '@/lib/agent-session/launch/native-chat-provider-choice'

/** The surface opposite the agent default: quick escape offered by launchers and menus. */
export function useCounterLaunchSurface(): 'chat' | 'terminal' {
  return useAppStoreKey('settings', (settings) =>
    resolveEffectiveAgentSurface(settings) === 'terminal' ? 'chat' : 'terminal'
  )
}
