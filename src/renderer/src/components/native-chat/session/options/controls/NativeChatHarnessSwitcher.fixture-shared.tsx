import { useState } from 'react'
import type { AgentPickerEntry } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'
import type {
  SessionOptionDescriptor,
  SessionOptionsSurface
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import { NativeChatSessionOptionPickers } from './NativeChatSessionOptionPickers'
import type { NativeChatHarnessSwitchControl } from '../structured/use-native-chat-harness-switch'

export const noopSwitch = async (): Promise<boolean> => true

export function makeEntry(
  agent: AgentPickerEntry['agent'],
  label: string,
  models: { id: string; name: string }[],
  defaultModel: string
): AgentPickerEntry {
  return {
    agent,
    label,
    rows: [],
    surfaces: ['chat'],
    defaultSurface: 'chat',
    terminal: {},
    structured: { model: defaultModel },
    catalog: {
      origin: 'probe',
      fetchedAt: 1,
      models: models.map((model) => ({
        id: model.id,
        label: model.name,
        isDefault: model.id === defaultModel,
        efforts: [
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' },
          { value: 'xhigh', label: 'XHigh' }
        ]
      }))
    },
    catalogRead: 'settled'
  }
}

export const sampleEntries: AgentPickerEntry[] = [
  makeEntry(
    'claude',
    'Claude',
    [
      { id: 'claude-sonnet-4-6', name: 'Sonnet 4.6' },
      { id: 'claude-opus-4-6', name: 'Opus 4.6' },
      { id: 'claude-haiku-4-5', name: 'Haiku 4.5' }
    ],
    'claude-sonnet-4-6'
  ),
  makeEntry(
    'codex',
    'Codex',
    [
      { id: 'gpt-6.2-sol', name: 'GPT-6.2-Sol' },
      { id: 'gpt-6.1-sol', name: 'GPT-6.1-Sol' },
      { id: 'gpt-6.1-terra', name: 'GPT-6.1-Terra' }
    ],
    'gpt-6.2-sol'
  ),
  makeEntry('hermes', 'Hermes', [], ''),
  makeEntry(
    'antigravity',
    'Antigravity',
    [{ id: 'gemini-4-neon-medium', name: 'Gemini 4 Neon' }],
    'gemini-4-neon-medium'
  ),
  makeEntry(
    'opencode',
    'OpenCode',
    [{ id: 'opencode-default', name: 'Default' }],
    'opencode-default'
  ),
  makeEntry('cursor', 'Cursor', [{ id: 'cursor-default', name: 'Default' }], 'cursor-default')
]

export const claudeSnapshot: SessionOptionDescriptor[] = [
  {
    id: 'model',
    category: 'model',
    label: 'Model',
    transport: 'agent-session',
    settable: true,
    valueSource: 'reported',
    kind: {
      type: 'select',
      currentValue: 'claude-sonnet-4-6',
      choices: [
        { value: 'claude-sonnet-4-6', label: 'Sonnet 4.6', shortLabel: 'Sonnet' },
        { value: 'claude-opus-4-6', label: 'Opus 4.6', shortLabel: 'Opus' },
        { value: 'claude-haiku-4-5', label: 'Haiku 4.5', shortLabel: 'Haiku' }
      ]
    }
  },
  {
    id: 'effort',
    category: 'thought_level',
    label: 'Effort',
    transport: 'agent-session',
    settable: true,
    valueSource: 'reported',
    kind: {
      type: 'select',
      currentValue: 'low',
      choices: [
        { value: 'default', label: 'Default' },
        { value: 'low', label: 'Low' },
        { value: 'medium', label: 'Medium', shortLabel: 'Med' },
        { value: 'high', label: 'High' },
        { value: 'xhigh', label: 'XHigh' },
        { value: 'max', label: 'Max' }
      ]
    }
  }
]

export const noopOption = async () => ({ ok: true as const, snapshot: claudeSnapshot })

export async function openAgentModels(agentLabel: string): Promise<void> {
  const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 140))
  const row = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (item) => item.textContent?.trim() === agentLabel
  )
  row?.focus()
  row?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  await settle()
}

export async function openCascade(agentLabel: string, modelLabel: string): Promise<void> {
  const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 140))
  await openAgentModels(agentLabel)
  const row = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (item) => item.textContent?.trim() === modelLabel
  )
  row?.focus()
  row?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  await settle()
}

export async function searchAgentModels(agentLabel: string, query: string): Promise<void> {
  await openAgentModels(agentLabel)
  const input = document.querySelector<HTMLInputElement>(
    '[data-slot="dropdown-menu-sub-content"] input'
  )
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  if (!input || !setter) {
    return
  }
  setter.call(input, query)
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 140))
}

export async function pickCascadeEffort(
  agentLabel: string,
  modelLabel: string,
  effortLabel: string
): Promise<void> {
  await openCascade(agentLabel, modelLabel)
  const row = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (item) => item.textContent?.trim() === effortLabel
  )
  row?.click()
  await new Promise((resolve) => setTimeout(resolve, 180))
}

export async function clickTrigger(): Promise<void> {
  const button = document.querySelector('[data-composer-label]')?.closest('button')
  button?.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      button: 0,
      isPrimary: true,
      pointerType: 'mouse'
    })
  )
  button?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
  button?.dispatchEvent(
    new PointerEvent('pointerup', {
      bubbles: true,
      button: 0,
      isPrimary: true,
      pointerType: 'mouse'
    })
  )
  button?.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
  button?.click()
  await new Promise((resolve) => setTimeout(resolve, 180))
}

export async function keyTrigger(key: string): Promise<void> {
  const button = document.querySelector('[data-composer-label]')?.closest('button')
  button?.focus()
  button?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 180))
}

export async function escapeClosesMenu(): Promise<void> {
  await keyTrigger('Enter')
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
  active?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 180))
}

export function StatefulSwitcherFrame(): React.JSX.Element {
  const [picked, setPicked] = useState<{
    agent: 'claude' | 'codex'
    options?: Record<string, string>
    modelLabel?: string
  } | null>(null)
  const switchTo: NativeChatHarnessSwitchControl['switchTo'] = async (
    agent,
    options,
    modelLabel
  ) => {
    setPicked({
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the fixture double only receives the agents the fixture drives.
      agent: agent as 'claude' | 'codex',
      options: options ? { ...options } : undefined,
      modelLabel
    })
    return true
  }
  const other = picked?.agent === 'codex' ? picked : null
  return (
    <SwitcherFrame
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: other
          ? {
              agent: 'codex',
              model: other.options?.model,
              effort: other.options?.effort
            }
          : null,
        pickedTargetSelection: other ? { agent: 'codex', options: other.options } : undefined,
        targetModelLabel: other?.modelLabel,
        selectedAgent: picked?.agent ?? 'claude',
        switching: false,
        entries: sampleEntries,
        switchTo
      }}
    />
  )
}

export const surface: SessionOptionsSurface = {
  getSnapshot: () => claudeSnapshot,
  subscribe: () => () => {},
  setOption: noopOption,
  invokeAction: noopOption
}

export function SwitcherFrame({
  harnessSwitch,
  initiallyOpen = true
}: {
  harnessSwitch: NativeChatHarnessSwitchControl
  initiallyOpen?: boolean
}): React.JSX.Element {
  return (
    <div className="native-chat-appearance flex min-h-[340px] flex-col justify-end bg-chat-pane p-4">
      <div className="flex items-center justify-end rounded-xl border border-chat-composer-border bg-chat-composer-surface px-2.5 py-2 shadow-xs">
        <NativeChatSessionOptionPickers
          surface={surface}
          snapshot={claudeSnapshot}
          isWorking={Boolean(harnessSwitch.pendingSwitch)}
          harnessSwitch={harnessSwitch}
          defaultOpen={initiallyOpen}
        />
      </div>
    </div>
  )
}
