import { ensureNumber } from '../usage/source-input/usage-record-coercion'
import { extractString } from '../../shared/text/trimmed-string'
import type { DevinUsageRow } from './devin-usage-row-queries'
import type { DevinUsageDimensionTotal, DevinUsageParsedEvent } from './types'

// Token dimensions are counted in dedicated columns; other CumulativeMetric uids pass through
// untouched so server-reported credits/ACUs surface without Orca-side pricing.
const TOKEN_DIMENSION_UIDS = new Set(['input_tokens', 'output_tokens', 'cached_input_tokens'])

function parseJsonObject(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'string') {
    return null
  }
  try {
    const parsed = JSON.parse(value) as unknown
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

function asObject(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function extractTimestamp(metadata: Record<string, unknown>, row: DevinUsageRow): string | null {
  const iso = extractString(metadata.created_at)
  if (iso) {
    const millis = Date.parse(iso)
    if (Number.isFinite(millis)) {
      return new Date(millis).toISOString()
    }
  }
  const seconds = ensureNumber(row.node_created_at)
  return seconds > 0 ? new Date(seconds * 1000).toISOString() : null
}

function extractDimensions(metadata: Record<string, unknown>): DevinUsageDimensionTotal[] {
  const raw = metadata.response_dimensions
  if (!Array.isArray(raw)) {
    return []
  }
  const dimensions: DevinUsageDimensionTotal[] = []
  for (const entry of raw) {
    const dimension = asObject(entry)
    const cumulative = asObject(asObject(dimension?.kind)?.CumulativeMetric)
    const uid = extractString(dimension?.uid)
    if (!dimension || !cumulative || !uid || TOKEN_DIMENSION_UIDS.has(uid)) {
      continue
    }
    const value = ensureNumber(cumulative.value)
    if (!Number.isFinite(value)) {
      continue
    }
    dimensions.push({
      uid,
      groupTitle: extractString(dimension.group_title) ?? 'Usage',
      label: extractString(cumulative.label) ?? uid,
      value,
      prefix: typeof cumulative.prefix === 'string' ? cumulative.prefix : '',
      tail: typeof cumulative.tail === 'string' ? cumulative.tail : ''
    })
  }
  return dimensions
}

export function parseDevinUsageRow(row: DevinUsageRow): DevinUsageParsedEvent | null {
  const message = parseJsonObject(row.chat_message)
  const metadata = asObject(message?.metadata)
  if (!metadata) {
    return null
  }

  const metrics = asObject(metadata.metrics)
  const inputTokens = ensureNumber(metrics?.input_tokens)
  const outputTokens = ensureNumber(metrics?.output_tokens)
  const cachedInputTokens = ensureNumber(metrics?.cache_read_tokens)
  const cacheWriteInputTokens = ensureNumber(metrics?.cache_creation_tokens)
  const totalTokens = inputTokens + outputTokens
  const dimensions = extractDimensions(metadata)

  if (
    inputTokens + outputTokens + cachedInputTokens + cacheWriteInputTokens <= 0 &&
    dimensions.length === 0
  ) {
    return null
  }

  const timestamp = extractTimestamp(metadata, row)
  if (!timestamp) {
    return null
  }

  return {
    sessionId: row.session_id,
    timestamp,
    model: extractString(metadata.generation_model) ?? extractString(row.session_model),
    cwd: extractString(row.working_directory),
    inputTokens,
    cachedInputTokens,
    cacheWriteInputTokens,
    outputTokens,
    reasoningOutputTokens: 0,
    totalTokens,
    dimensions
  }
}
