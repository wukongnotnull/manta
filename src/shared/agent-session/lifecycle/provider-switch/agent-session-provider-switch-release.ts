// Release gate for in-chat agent switching.
const PROVIDER_SWITCH_RELEASED = true

export function isAgentSessionProviderSwitchReleased(): boolean {
  return PROVIDER_SWITCH_RELEASED
}
