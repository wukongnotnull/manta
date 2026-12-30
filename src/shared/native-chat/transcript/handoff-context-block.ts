export type HandoffContextBlock = {
  readonly sourceName: string | null
  readonly messageCount: number | null
  readonly excerpt: string
}

export type ParsedHandoffContextBlock = HandoffContextBlock & {
  /** The user's own message text after the handoff context block. */
  readonly rest: string
}

export type HandoffExcerptEntry = {
  readonly key: string
  readonly role: 'user' | 'assistant' | 'tool' | 'note'
  readonly label: string | null
  readonly text: string
}

const HANDOFF_OPEN_PREFIX = '<previous_session_context'
const HANDOFF_BLOCK_RE =
  /^<previous_session_context((?:\s+[a-z]+="[^"]*")*)>\r?\n?([\s\S]*?)\r?\n?<\/previous_session_context>(?:\r?\n\r?\n|\r?\n)?/
const ATTR_RE = /\s+([a-z]+)="([^"]*)"/g
const ROLE_PREFIX_RE = /^\[(user|assistant|tool(?:\s+[^\]]+)?)(?:\s+(?:queued|unsent))?\]\s*/

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/[\r\n]+/g, ' ')
}

function unescapeXmlAttr(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

export function formatHandoffContextBlock(block: HandoffContextBlock): string {
  const excerpt = block.excerpt.trim()
  if (!excerpt) {
    return ''
  }
  const attrs: string[] = []
  const source = block.sourceName?.trim()
  if (source) {
    attrs.push(`source="${escapeXmlAttr(source)}"`)
  }
  if (
    typeof block.messageCount === 'number' &&
    Number.isFinite(block.messageCount) &&
    block.messageCount > 0
  ) {
    attrs.push(`messages="${Math.floor(block.messageCount)}"`)
  }
  const attrText = attrs.length > 0 ? ` ${attrs.join(' ')}` : ''
  return `<previous_session_context${attrText}>\n${excerpt}\n</previous_session_context>`
}

export function withHandoffContextBlock(text: string, block: HandoffContextBlock | null): string {
  if (!block) {
    return text
  }
  const header = formatHandoffContextBlock(block)
  if (!header) {
    return text
  }
  return text.trim() ? `${header}\n\n${text}` : header
}

export function parseHandoffContextBlock(text: string): ParsedHandoffContextBlock | null {
  if (!text.startsWith(HANDOFF_OPEN_PREFIX)) {
    return null
  }
  const match = HANDOFF_BLOCK_RE.exec(text)
  if (!match) {
    return null
  }
  const excerpt = match[2].trim()
  if (!excerpt) {
    return null
  }
  let sourceName: string | null = null
  let messageCount: number | null = null
  const rawAttrs = match[1] ?? ''
  ATTR_RE.lastIndex = 0
  for (let attr = ATTR_RE.exec(rawAttrs); attr !== null; attr = ATTR_RE.exec(rawAttrs)) {
    const [, name, value] = attr
    if (name === 'source') {
      const decoded = unescapeXmlAttr(value).trim()
      sourceName = decoded || null
    } else if (name === 'messages') {
      const parsed = Number.parseInt(value, 10)
      if (Number.isFinite(parsed) && parsed > 0) {
        messageCount = parsed
      }
    }
  }
  return {
    sourceName,
    messageCount,
    excerpt,
    rest: text.slice(match[0].length)
  }
}

export function parseHandoffExcerptEntries(excerpt: string): HandoffExcerptEntry[] {
  const chunks: { start: number; text: string }[] = []
  let start = 0
  const separator = /\r?\n\r?\n/g
  for (let match = separator.exec(excerpt); match !== null; match = separator.exec(excerpt)) {
    chunks.push({ start, text: excerpt.slice(start, match.index) })
    start = match.index + match[0].length
  }
  chunks.push({ start, text: excerpt.slice(start) })

  return chunks
    .map((chunk) => ({ ...chunk, text: chunk.text.trim() }))
    .filter((chunk) => chunk.text)
    .map((chunk) => {
      const key = `excerpt-${chunk.start}`
      const match = ROLE_PREFIX_RE.exec(chunk.text)
      if (!match) {
        return { key, role: 'note', label: null, text: chunk.text }
      }
      const rawRole = match[1]
      const body = chunk.text.slice(match[0].length).trim()
      if (rawRole === 'user') {
        return { key, role: 'user', label: 'user', text: body }
      }
      if (rawRole === 'assistant') {
        return { key, role: 'assistant', label: 'assistant', text: body }
      }
      return { key, role: 'tool', label: 'tool', text: body }
    })
}
