import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SessionOptionDescriptor } from '../../../../shared/native-chat/input/native-chat-session-options'
import { AGENT_CHAT_PERMISSION_MODE_OPTION_ID } from '../../../../shared/agent-launch/permissions/agent-chat-permission-mode-option-id'
import {
  LAST_SENT_NEW_SESSION_MODEL_STORAGE_KEY,
  extractLastSentNewSessionModel,
  parseLastSentNewSessionModel,
  readLastSentNewSessionModel,
  recordLastSentNewSessionModel,
  resolveNewSessionModelDefaults,
  subscribeLastSentNewSessionModel
} from './new-session-last-sent-model'

function makeSelectDescriptor(
  id: string,
  currentValue: string | undefined,
  choices: { value: string; label: string }[],
  overrides: Partial<SessionOptionDescriptor> = {}
): SessionOptionDescriptor {
  return {
    id,
    label: id,
    category: id === 'model' ? 'model' : id === 'effort' ? 'thought_level' : 'mode',
    settable: true,
    transport: 'agent-session',
    valueSource: 'default',
    kind: {
      type: 'select',
      currentValue,
      choices
    },
    ...overrides
  }
}

function createMemoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear() {
      data.clear()
    },
    getItem(key: string) {
      return data.get(key) ?? null
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null
    },
    removeItem(key: string) {
      data.delete(key)
    },
    setItem(key: string, value: string) {
      data.set(key, value)
    }
  }
}

describe('new-session-last-sent-model', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('round-trips a recorded selection through localStorage and rejects corrupted entries', () => {
    const storage = createMemoryStorage()
    vi.stubGlobal('localStorage', storage)

    const onChange = vi.fn()
    const unsubscribe = subscribeLastSentNewSessionModel(onChange)

    recordLastSentNewSessionModel({
      agent: 'codex',
      model: 'gpt-5.4',
      effort: 'xhigh',
      modelLabel: 'GPT-5.4'
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(readLastSentNewSessionModel()).toEqual({
      agent: 'codex',
      model: 'gpt-5.4',
      effort: 'xhigh',
      modelLabel: 'GPT-5.4'
    })

    storage.setItem(LAST_SENT_NEW_SESSION_MODEL_STORAGE_KEY, '{"agent":"not-a-real-agent"}')
    expect(readLastSentNewSessionModel()).toBeNull()

    storage.setItem(LAST_SENT_NEW_SESSION_MODEL_STORAGE_KEY, '{broken json')
    expect(readLastSentNewSessionModel()).toBeNull()

    expect(parseLastSentNewSessionModel({ agent: 'claude', model: '  ', effort: 'high' })).toEqual({
      agent: 'claude',
      effort: 'high'
    })

    unsubscribe()
  })

  it('extracts sent model, effort, and label while ignoring unknown values and permission modes', () => {
    const snapshot: SessionOptionDescriptor[] = [
      makeSelectDescriptor('model', 'claude-opus-4-7', [
        { value: 'claude-opus-4-7', label: 'Opus 4.7' }
      ]),
      makeSelectDescriptor('effort', 'high', [{ value: 'high', label: 'High' }]),
      makeSelectDescriptor(AGENT_CHAT_PERMISSION_MODE_OPTION_ID, 'plan', [
        { value: 'plan', label: 'Plan' }
      ])
    ]

    expect(
      extractLastSentNewSessionModel({
        agent: 'claude',
        selectedOptions: { [AGENT_CHAT_PERMISSION_MODE_OPTION_ID]: 'plan' },
        sessionOptionsSnapshot: snapshot
      })
    ).toEqual({
      agent: 'claude',
      model: 'claude-opus-4-7',
      effort: 'high',
      modelLabel: 'Opus 4.7'
    })

    const unknownSnapshot: SessionOptionDescriptor[] = [
      makeSelectDescriptor('model', 'stale-id', [], { valueSource: 'unknown' }),
      makeSelectDescriptor('effort', 'low', [], { valueSource: 'unknown' })
    ]

    expect(
      extractLastSentNewSessionModel({
        agent: 'codex',
        selectedOptions: {},
        sessionOptionsSnapshot: unknownSnapshot
      })
    ).toEqual({ agent: 'codex' })

    const leveledAntigravitySnapshot: SessionOptionDescriptor[] = [
      makeSelectDescriptor('model', 'gemini-neon-high', [
        { value: 'gemini-neon-high', label: 'Gemini Neon (High)' }
      ]),
      makeSelectDescriptor('effort', 'high', [{ value: 'high', label: 'High' }])
    ]

    expect(
      extractLastSentNewSessionModel({
        agent: 'antigravity',
        selectedOptions: { model: 'gemini-neon-high' },
        sessionOptionsSnapshot: leveledAntigravitySnapshot
      })
    ).toEqual({
      agent: 'antigravity',
      model: 'gemini-neon-high',
      modelLabel: 'Gemini Neon (High)'
    })
  })

  it('prefers last-sent defaults on untouched drafts and falls back cleanly across hosts and overrides', () => {
    const lastSent = {
      agent: 'codex' as const,
      model: 'gpt-5.4',
      effort: 'xhigh',
      modelLabel: 'GPT-5.4'
    }

    // Untouched draft follows last-sent agent, model, effort, and label.
    expect(
      resolveNewSessionModelDefaults({
        selectedAgent: null,
        selectedOptions: {},
        lastSent,
        offeredAgentIds: new Set(['claude', 'codex']),
        fallbackAgent: 'claude'
      })
    ).toEqual({
      agent: 'codex',
      selectedOptions: { model: 'gpt-5.4', effort: 'xhigh' },
      modelLabel: 'GPT-5.4'
    })

    // Host without remembered agent falls back without leaking cross-agent model or effort.
    expect(
      resolveNewSessionModelDefaults({
        selectedAgent: null,
        selectedOptions: { [AGENT_CHAT_PERMISSION_MODE_OPTION_ID]: 'default' },
        lastSent,
        offeredAgentIds: new Set(['claude']),
        fallbackAgent: 'claude'
      })
    ).toEqual({
      agent: 'claude',
      selectedOptions: { [AGENT_CHAT_PERMISSION_MODE_OPTION_ID]: 'default' },
      modelLabel: undefined
    })

    // Changing only permission mode or effort keeps the remembered model.
    expect(
      resolveNewSessionModelDefaults({
        selectedAgent: null,
        selectedOptions: { [AGENT_CHAT_PERMISSION_MODE_OPTION_ID]: 'plan', effort: 'medium' },
        lastSent,
        offeredAgentIds: new Set(['claude', 'codex']),
        fallbackAgent: 'claude'
      })
    ).toEqual({
      agent: 'codex',
      selectedOptions: {
        model: 'gpt-5.4',
        effort: 'medium',
        [AGENT_CHAT_PERMISSION_MODE_OPTION_ID]: 'plan'
      },
      modelLabel: 'GPT-5.4'
    })

    // Picking a different model on the same agent drops remembered effort and label.
    expect(
      resolveNewSessionModelDefaults({
        selectedAgent: null,
        selectedOptions: { model: 'gpt-5.4-mini' },
        lastSent,
        offeredAgentIds: new Set(['claude', 'codex']),
        fallbackAgent: 'claude'
      })
    ).toEqual({
      agent: 'codex',
      selectedOptions: { model: 'gpt-5.4-mini' },
      modelLabel: undefined
    })

    // Explicitly switching agents in the draft overrides last-sent completely.
    expect(
      resolveNewSessionModelDefaults({
        selectedAgent: 'claude',
        selectedOptions: { model: 'claude-sonnet-4-6' },
        selectedModelLabel: 'Sonnet 4.6',
        lastSent,
        offeredAgentIds: new Set(['claude', 'codex']),
        fallbackAgent: 'claude'
      })
    ).toEqual({
      agent: 'claude',
      selectedOptions: { model: 'claude-sonnet-4-6' },
      modelLabel: 'Sonnet 4.6'
    })

    // Unavailable explicit draft agent drops cross-agent model/effort while keeping permission mode.
    expect(
      resolveNewSessionModelDefaults({
        selectedAgent: 'antigravity',
        selectedOptions: {
          model: 'gemini-neon-high',
          effort: 'high',
          [AGENT_CHAT_PERMISSION_MODE_OPTION_ID]: 'plan'
        },
        selectedModelLabel: 'Gemini Neon (High)',
        lastSent,
        offeredAgentIds: new Set(['claude', 'codex']),
        fallbackAgent: 'claude'
      })
    ).toEqual({
      agent: 'codex',
      selectedOptions: {
        model: 'gpt-5.4',
        effort: 'xhigh',
        [AGENT_CHAT_PERMISSION_MODE_OPTION_ID]: 'plan'
      },
      modelLabel: 'GPT-5.4'
    })
  })
})
