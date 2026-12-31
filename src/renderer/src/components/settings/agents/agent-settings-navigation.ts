import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'

export const AGENT_DEFAULT_SECTION_ID = 'agents-default-agent'
export const AGENT_DEFAULT_SURFACE_SECTION_ID = 'agents-default-surface'
export const AGENT_PERMISSIONS_SECTION_ID = 'agents-permissions'
export const AGENT_CLI_UPDATES_SECTION_ID = 'agents-cli-updates'
export const AGENTS_INSTALLED_SECTION_ID = 'agents-installed'
const AGENT_SETTINGS_ROW_PREFIX = 'settings-agent-'
export const AGENT_SETTINGS_TARGET_WAIT_MS = 30_000

export function getAgentSettingsRowId(agent: TuiAgent): string {
  return `${AGENT_SETTINGS_ROW_PREFIX}${agent}`
}

export function isAgentSettingsRowId(target: string): boolean {
  return target.startsWith(AGENT_SETTINGS_ROW_PREFIX)
}

export function isAgentCatalogTarget(id: string): boolean {
  return (
    isAgentSettingsRowId(id) ||
    [
      AGENT_DEFAULT_SECTION_ID,
      AGENT_DEFAULT_SURFACE_SECTION_ID,
      AGENT_PERMISSIONS_SECTION_ID,
      AGENT_CLI_UPDATES_SECTION_ID,
      AGENTS_INSTALLED_SECTION_ID
    ].includes(id)
  )
}

export function agentSettingsInventoryState(root: ParentNode): 'pending' | 'ready' | 'failed' {
  const inventory = root.querySelector<HTMLElement>('[data-agent-inventory-state]')?.dataset
    .agentInventoryState
  if (inventory === 'ready' || inventory === 'failed') {
    return inventory
  }
  const settings = root.querySelector<HTMLElement>('[data-agent-settings-state]')?.dataset
    .agentSettingsState
  return settings === 'failed' || settings === 'unsupported' ? 'failed' : 'pending'
}

export function isAgentSettingsLayoutPending(root: ParentNode): boolean {
  const inventory = root.querySelector<HTMLElement>('[data-agent-inventory-state]')?.dataset
    .agentInventoryState
  if (inventory !== undefined) {
    return inventory === 'pending'
  }
  const settings = root.querySelector<HTMLElement>('[data-agent-settings-state]')?.dataset
    .agentSettingsState
  return settings === 'pending'
}
