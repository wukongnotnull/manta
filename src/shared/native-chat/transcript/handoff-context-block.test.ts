import { describe, expect, it } from 'vitest'
import {
  formatHandoffContextBlock,
  parseHandoffContextBlock,
  parseHandoffExcerptEntries,
  withHandoffContextBlock
} from './handoff-context-block'

describe('handoff-context-block', () => {
  it('round-trips metadata, special characters, and user body text', () => {
    const wrapped = withHandoffContextBlock('请继续补全导出脚本', {
      sourceName: 'feat/"a&b" <1>',
      messageCount: 6,
      excerpt: '[user] 总结进度\n\n[assistant] 已完成 92 个镜头'
    })

    const parsed = parseHandoffContextBlock(wrapped)
    expect(parsed).toEqual({
      sourceName: 'feat/"a&b" <1>',
      messageCount: 6,
      excerpt: '[user] 总结进度\n\n[assistant] 已完成 92 个镜头',
      rest: '请继续补全导出脚本'
    })
  })

  it('parses legacy blocks without attributes and handles empty body text', () => {
    const raw = '<previous_session_context>\n[user] Hello\n</previous_session_context>\n\n'
    expect(parseHandoffContextBlock(raw)).toEqual({
      sourceName: null,
      messageCount: null,
      excerpt: '[user] Hello',
      rest: ''
    })
  })

  it('ignores plain text or non-leading tags', () => {
    expect(parseHandoffContextBlock('Normal message')).toBeNull()
    expect(
      parseHandoffContextBlock('Intro\n<previous_session_context>\nhi\n</previous_session_context>')
    ).toBeNull()
    expect(
      formatHandoffContextBlock({ sourceName: 'mussel', messageCount: 2, excerpt: '   ' })
    ).toBe('')
  })

  it('splits excerpt entries by role prefix with stable keys', () => {
    const entries = parseHandoffExcerptEntries(
      '[user] First\n\n[assistant] Second\n\n[tool read_file input preview] call=1 film.json\n\n[Orca: omitted]'
    )
    expect(
      entries.map((entry) => ({ role: entry.role, label: entry.label, text: entry.text }))
    ).toEqual([
      { role: 'user', label: 'user', text: 'First' },
      { role: 'assistant', label: 'assistant', text: 'Second' },
      { role: 'tool', label: 'tool', text: 'call=1 film.json' },
      { role: 'note', label: null, text: '[Orca: omitted]' }
    ])
    expect(new Set(entries.map((entry) => entry.key)).size).toBe(entries.length)
  })
})
