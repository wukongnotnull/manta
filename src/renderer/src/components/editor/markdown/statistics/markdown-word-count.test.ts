import { describe, expect, it } from 'vitest'
import { countMarkdownStats } from './markdown-word-count'

describe('countMarkdownStats', () => {
  it('returns zeros for empty content', () => {
    expect(countMarkdownStats('')).toEqual({
      words: 0,
      cjkCharacters: 0,
      latinWords: 0,
      characters: 0,
      charactersWithSpaces: 0,
      lines: 0,
      readingMinutes: 0
    })
  })

  it('counts mixed CJK characters and Latin words while stripping Markdown syntax', () => {
    const md = [
      '# Hello **世界**',
      '',
      '- Check [Manta docs](https://example.com/path) and ![架构图](./arch.png)',
      '- It’s `v0.1.0` ready!'
    ].join('\n')

    const stats = countMarkdownStats(md)
    expect(stats.cjkCharacters).toBe(5)
    expect(stats.latinWords).toBe(8)
    expect(stats.words).toBe(13)
    expect(stats.lines).toBe(4)
    expect(stats.readingMinutes).toBe(1)
  })

  it('excludes YAML frontmatter from counts', () => {
    const md = ['---', 'title: Secret Frontmatter', 'tags: [a, b]', '---', '你好 world'].join('\n')
    const stats = countMarkdownStats(md)
    expect(stats.cjkCharacters).toBe(2)
    expect(stats.latinWords).toBe(1)
    expect(stats.words).toBe(3)
    expect(stats.lines).toBe(1)
  })
})
