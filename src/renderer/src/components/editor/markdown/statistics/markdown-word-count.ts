import { extractFrontMatter } from '../../../../../../shared/markdown/markdown-front-matter'

export type MarkdownWordCountStats = {
  words: number
  cjkCharacters: number
  latinWords: number
  characters: number
  charactersWithSpaces: number
  lines: number
  readingMinutes: number
}

const READING_WORDS_PER_MINUTE = 300

const CJK_CHAR_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu
const LATIN_WORD_RE = /[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*/g
const FENCE_LINE_RE = /^[ \t]*(`{3,}|~{3,}).*$/gm
const IMAGE_SYNTAX_RE = /!\[([^\]]*)\]\([^)]*\)/g
const LINK_SYNTAX_RE = /\[([^\]]*)\]\([^)]*\)/g
const REF_LINK_DEF_RE = /^[ \t]*\[[^\]]+\]:[ \t]*\S.*$/gm
const HTML_TAG_RE = /<\/?[A-Za-z][^>]*>/g
const BLOCK_PREFIX_RE =
  /^[ \t]*(?:#{1,6}[ \t]+|>[ \t]?|(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?)/gm
const INLINE_MARKUP_RE = /[`*_~]/g

function stripMarkdownSyntax(body: string): string {
  return body
    .replace(FENCE_LINE_RE, '')
    .replace(REF_LINK_DEF_RE, '')
    .replace(IMAGE_SYNTAX_RE, '$1')
    .replace(LINK_SYNTAX_RE, '$1')
    .replace(HTML_TAG_RE, ' ')
    .replace(BLOCK_PREFIX_RE, '')
    .replace(INLINE_MARKUP_RE, '')
}

export function countMarkdownStats(content: string): MarkdownWordCountStats {
  const frontMatter = extractFrontMatter(content)
  const body = (frontMatter ? frontMatter.body : content).replace(/\r\n?/g, '\n')

  if (body.length === 0) {
    return {
      words: 0,
      cjkCharacters: 0,
      latinWords: 0,
      characters: 0,
      charactersWithSpaces: 0,
      lines: 0,
      readingMinutes: 0
    }
  }

  const plainText = stripMarkdownSyntax(body)
  const cjkCharacters = plainText.match(CJK_CHAR_RE)?.length ?? 0
  const latinWords = plainText.replace(CJK_CHAR_RE, ' ').match(LATIN_WORD_RE)?.length ?? 0
  const words = cjkCharacters + latinWords
  const charactersWithSpaces = body.length
  const characters = body.replace(/\s/g, '').length
  const lines = body.split('\n').length
  const readingMinutes = words > 0 ? Math.max(1, Math.ceil(words / READING_WORDS_PER_MINUTE)) : 0

  return {
    words,
    cjkCharacters,
    latinWords,
    characters,
    charactersWithSpaces,
    lines,
    readingMinutes
  }
}
