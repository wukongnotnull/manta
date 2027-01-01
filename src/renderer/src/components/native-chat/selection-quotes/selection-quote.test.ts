import { expect, it } from 'vitest'
import {
  appendPromptDocumentText,
  openingPromptContent,
  promptTextContent,
  promptLeafString
} from '../composer/editor/native-chat-prompt-document-text'
import { quoteToken, splitQuotes } from './selection-quote'

it('round-trips interleaved selections as atomic quotes without consuming the replies', () => {
  const draft = `草稿\n\n${quoteToken('a/1', 'first\n\n  > nested')}回应\n\n${quoteToken('b', 'second')}done`
  const blocks = promptTextContent(draft).content ?? []
  expect(blocks.map((block) => block.content?.map((node) => node.type))).toEqual([
    ['text'],
    [],
    ['nativeChatSelectionQuote'],
    ['text'],
    [],
    ['nativeChatSelectionQuote'],
    ['text']
  ])
  const restored = blocks
    .map((block) =>
      block.content?.map((node) => promptLeafString(node.type, node.attrs, node.text)).join('')
    )
    .join('\n')
  expect(restored).toBe(
    '草稿\n\n> [Quote](#manta-quote-a%2F1)\n> first\n>\n>   > nested\n\n回应\n\n> [Quote](#manta-quote-b)\n> second\n\ndone'
  )
  expect(splitQuotes(restored)).toMatchObject([
    '草稿\n\n',
    { messageId: 'a/1', text: 'first\n\n  > nested' },
    '\n\n回应\n\n',
    { messageId: 'b', text: 'second' },
    '\n\ndone'
  ])
})

it('keeps one editable line after a quote across draft appends and restores', () => {
  const first = quoteToken('a', 'one')
  const draft = first + quoteToken('b', 'two')
  const document = appendPromptDocumentText(promptTextContent(first), first, draft)
  expect(
    openingPromptContent(document, '').content?.map((block) =>
      block.content?.map((node) => promptLeafString(node.type, node.attrs, node.text)).join('')
    )
  ).toEqual(['> [Quote](#manta-quote-a)\n> one\n', '> [Quote](#manta-quote-b)\n> two\n', ''])
})
