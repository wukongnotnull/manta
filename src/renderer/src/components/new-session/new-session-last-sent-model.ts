import { useSyncExternalStore } from 'react'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import { isTuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent-config'
import { isAntigravityLeveledModel } from '../../../../shared/agent-session/options/catalog-providers/agent-session-option-catalog-antigravity'
import type { SessionOptionDescriptor } from '../../../../shared/native-chat/input/native-chat-session-options'

export const LAST_SENT_NEW_SESSION_MODEL_STORAGE_KEY = 'manta:new-session-last-sent-model:v1'

export type LastSentNewSessionModel = {
  agent: TuiAgent
  model?: string
  effort?: string
  modelLabel?: string
}

let memoryFallback: LastSentNewSessionModel | null = null
let cachedRaw: string | null | undefined = undefined
let cachedValue: LastSentNewSessionModel | null = null
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function readNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function parseLastSentNewSessionModel(raw: unknown): LastSentNewSessionModel | null {
  if (!isRecord(raw)) {
    return null
  }
  const record = raw
  if (!isTuiAgent(record.agent)) {
    return null
  }
  const model = readNonEmptyString(record.model)
  const effort = readNonEmptyString(record.effort)
  const modelLabel = readNonEmptyString(record.modelLabel)
  return {
    agent: record.agent,
    ...(model ? { model } : {}),
    ...(effort ? { effort } : {}),
    ...(modelLabel ? { modelLabel } : {})
  }
}

export function readLastSentNewSessionModel(): LastSentNewSessionModel | null {
  if (typeof localStorage === 'undefined') {
    return memoryFallback
  }
  let raw: string | null
  try {
    raw = localStorage.getItem(LAST_SENT_NEW_SESSION_MODEL_STORAGE_KEY)
  } catch {
    return memoryFallback
  }
  if (raw === cachedRaw) {
    return cachedValue
  }
  cachedRaw = raw
  if (!raw) {
    cachedValue = null
    return null
  }
  try {
    cachedValue = parseLastSentNewSessionModel(JSON.parse(raw))
  } catch {
    cachedValue = null
  }
  return cachedValue
}

export function recordLastSentNewSessionModel(choice: LastSentNewSessionModel): void {
  const sanitized = parseLastSentNewSessionModel(choice)
  if (!sanitized) {
    return
  }
  const serialized = JSON.stringify(sanitized)
  memoryFallback = sanitized
  cachedRaw = serialized
  cachedValue = sanitized
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(LAST_SENT_NEW_SESSION_MODEL_STORAGE_KEY, serialized)
    } catch {
      // Fall back to in-memory cache when storage is unavailable or full.
    }
  }
  emit()
}

export function subscribeLastSentNewSessionModel(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLastSentNewSessionModel(): LastSentNewSessionModel | null {
  return useSyncExternalStore(
    subscribeLastSentNewSessionModel,
    readLastSentNewSessionModel,
    readLastSentNewSessionModel
  )
}

function findModelDescriptor(
  snapshot: readonly SessionOptionDescriptor[]
): SessionOptionDescriptor | undefined {
  return (
    snapshot.find((item) => item.id === 'model' && item.kind.type === 'select') ??
    snapshot.find((item) => item.category === 'model' && item.kind.type === 'select')
  )
}

function readKnownSelectValue(descriptor: SessionOptionDescriptor | undefined): string | undefined {
  if (!descriptor || descriptor.valueSource === 'unknown' || descriptor.kind.type !== 'select') {
    return undefined
  }
  return readNonEmptyString(descriptor.kind.currentValue)
}

export function extractLastSentNewSessionModel(args: {
  agent: TuiAgent
  selectedOptions: Readonly<Record<string, string>>
  sessionOptionsSnapshot: readonly SessionOptionDescriptor[]
  selectedModelLabel?: string
}): LastSentNewSessionModel {
  const { agent, selectedOptions, sessionOptionsSnapshot, selectedModelLabel } = args
  const modelDescriptor = findModelDescriptor(sessionOptionsSnapshot)
  const model = readNonEmptyString(selectedOptions.model) ?? readKnownSelectValue(modelDescriptor)

  const effortDescriptor = sessionOptionsSnapshot.find(
    (item) => item.id === 'effort' && item.kind.type === 'select'
  )
  const explicitEffort = readNonEmptyString(selectedOptions.effort)
  const effort =
    explicitEffort ??
    (model && isAntigravityLeveledModel(agent, model)
      ? undefined
      : readKnownSelectValue(effortDescriptor))

  const choiceLabel =
    model && modelDescriptor?.kind.type === 'select'
      ? readNonEmptyString(
          modelDescriptor.kind.choices.find((choice) => choice.value === model)?.label
        )
      : undefined
  const modelLabel = model ? (choiceLabel ?? readNonEmptyString(selectedModelLabel)) : undefined

  return {
    agent,
    ...(model ? { model } : {}),
    ...(effort ? { effort } : {}),
    ...(modelLabel ? { modelLabel } : {})
  }
}

function isAgentOffered(agent: TuiAgent, offeredAgentIds: ReadonlySet<TuiAgent> | null): boolean {
  return !offeredAgentIds || offeredAgentIds.size === 0 || offeredAgentIds.has(agent)
}

function omitModelAndEffort(options: Readonly<Record<string, string>>): Record<string, string> {
  const next: Record<string, string> = {}
  for (const [key, value] of Object.entries(options)) {
    if (key !== 'model' && key !== 'effort') {
      next[key] = value
    }
  }
  return next
}

export function resolveNewSessionModelDefaults(args: {
  selectedAgent: TuiAgent | null
  selectedOptions: Readonly<Record<string, string>>
  selectedModelLabel?: string
  lastSent: LastSentNewSessionModel | null
  offeredAgentIds: ReadonlySet<TuiAgent> | null
  fallbackAgent: TuiAgent
}): {
  agent: TuiAgent
  selectedOptions: Readonly<Record<string, string>>
  modelLabel?: string
} {
  const {
    selectedAgent,
    selectedOptions,
    selectedModelLabel,
    lastSent,
    offeredAgentIds,
    fallbackAgent
  } = args

  if (selectedAgent && isAgentOffered(selectedAgent, offeredAgentIds)) {
    return {
      agent: selectedAgent,
      selectedOptions,
      modelLabel: selectedModelLabel
    }
  }

  const baseOptions = selectedAgent ? omitModelAndEffort(selectedOptions) : selectedOptions
  const baseModelLabel = selectedAgent ? undefined : selectedModelLabel

  if (lastSent && isAgentOffered(lastSent.agent, offeredAgentIds)) {
    if (baseOptions.model !== undefined && baseOptions.model !== lastSent.model) {
      return {
        agent: lastSent.agent,
        selectedOptions: baseOptions,
        modelLabel: baseModelLabel
      }
    }
    const mergedOptions: Record<string, string> = {
      ...(lastSent.model ? { model: lastSent.model } : {}),
      ...(lastSent.effort ? { effort: lastSent.effort } : {}),
      ...baseOptions
    }
    return {
      agent: lastSent.agent,
      selectedOptions: mergedOptions,
      modelLabel:
        baseOptions.model !== undefined ? baseModelLabel : (baseModelLabel ?? lastSent.modelLabel)
    }
  }

  return {
    agent: fallbackAgent,
    selectedOptions: baseOptions,
    modelLabel: baseModelLabel
  }
}
