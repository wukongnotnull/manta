import { expect, it } from 'vitest'
import { agentLaunchSetupCatalogState } from './agent-launch-setup-option-rows'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'

const REFUSED: AgentPickerEntry = {
  agent: 'codex',
  label: 'Codex',
  rows: [],
  surfaces: ['chat', 'terminal'],
  defaultSurface: 'chat',
  terminal: { options: {} },
  structured: { options: {} },
  catalog: { origin: 'unknown', unavailable: { reason: 'agentCommandNotRunnable' } },
  catalogRead: 'settled'
}

it('a non-runnable command blocks catalog retries only for chat', () => {
  const chat = agentLaunchSetupCatalogState(REFUSED, [], undefined, 'chat')
  expect(chat.catalogRetryable).toBe(false)
  const terminal = agentLaunchSetupCatalogState(REFUSED, [], undefined, 'terminal')
  expect(terminal.catalogRetryable).toBe(true)
})
