import { expect, it } from 'vitest'
import { applyCodexConfiguredLaunchDefaults } from '../../../../../../../main/codex/structured/launch/codex-configured-launch-defaults'
import type { AgentPickerEntry } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'
import { nativeChatHarnessSwitchPick } from './native-chat-harness-switch-pick'

const models = applyCodexConfiguredLaunchDefaults(
  [
    {
      id: 'gpt-6.1-sol',
      label: 'GPT-6.1-Sol',
      isDefault: true,
      defaultEffort: 'medium',
      declaredDefaultEffort: 'medium',
      serviceTiers: [{ value: 'fast', label: 'Fast' }],
      supportsFastMode: true,
      efforts: [
        { value: 'low', label: 'Low' },
        { value: 'medium', label: 'Medium' },
        { value: 'high', label: 'High' }
      ]
    },
    {
      id: 'gpt-6.3-astra',
      label: 'GPT-6.3-Astra',
      isDefault: false,
      defaultEffort: 'medium',
      declaredDefaultEffort: 'medium',
      serviceTiers: [{ value: 'fast', label: 'Fast' }],
      supportsFastMode: true,
      efforts: [
        { value: 'low', label: 'Low' },
        { value: 'medium', label: 'Medium' },
        { value: 'high', label: 'High' }
      ]
    }
  ],
  { model: 'gpt-6.1-sol', effort: 'xhigh', serviceTier: 'fast' }
)

const entry: AgentPickerEntry = {
  agent: 'codex',
  label: 'Codex',
  rows: [{ kind: 'chat', agent: 'codex' }],
  surfaces: ['chat'],
  defaultSurface: 'chat',
  terminal: {},
  structured: { model: 'gpt-6.1-sol', options: { effort: 'xhigh', serviceTier: 'fast' } },
  catalog: {
    origin: 'probe',
    fetchedAt: 1,
    listingNamesConfiguredModel: true,
    models
  },
  catalogRead: 'settled'
}

it('carries the displayed effort and Standard speed into an explicit Codex model switch', () => {
  const picked = nativeChatHarnessSwitchPick(entry, {
    agent: 'codex',
    surface: 'chat',
    choices: { model: 'gpt-6.3-astra' }
  })
  expect(picked.options).toEqual({
    model: 'gpt-6.3-astra',
    effort: 'medium',
    serviceTier: 'default'
  })
  expect(picked.modelLabel).toBe('GPT-6.3-Astra')
})
