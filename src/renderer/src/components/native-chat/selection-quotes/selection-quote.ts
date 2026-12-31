import { formatNativeChatQuote } from '../../../../../shared/native-chat/input/quotes/native-chat-quote-selection'

export const QUOTE_NODE = 'nativeChatSelectionQuote'
export type SelectionQuote = { messageId: string; text: string; token: string }

export function quoteToken(messageId: string, text: string): string {
  const id = encodeURIComponent(messageId).replaceAll(')', '%29').replaceAll('(', '%28')
  return `> [Quote](#manta-quote-${id})\n${formatNativeChatQuote(text)}`
}

// The Markdown link preserves the source through plain-text transports and draft restores.
export function splitQuotes(value: string): (string | SelectionQuote)[] {
  if (!value.includes('#manta-quote-')) {
    return [value]
  }
  const parts: (string | SelectionQuote)[] = []
  const pattern = /^> \[Quote\]\(#manta-quote-([^()\s]+)\)((?:\r?\n>(?: [^\r\n]*)?)+)(?=\r?$)/gm
  let offset = 0
  for (const match of value.matchAll(pattern)) {
    let messageId
    try {
      messageId = decodeURIComponent(match[1])
    } catch {
      continue
    }
    const text = match[2].slice(1).replace(/^> ?/gm, '').replaceAll('\r', '')
    if (!text.trim()) {
      continue
    }
    if (offset < match.index) {
      parts.push(value.slice(offset, match.index))
    }
    parts.push({ messageId, text, token: match[0] })
    offset = match.index + match[0].length
  }
  if (offset < value.length) {
    parts.push(value.slice(offset))
  }
  return parts
}
