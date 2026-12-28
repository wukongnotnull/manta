import type { Theme } from '@pierre/highlights/core'

type SyntaxRole =
  | 'plain'
  | 'comment'
  | 'keyword'
  | 'string'
  | 'number'
  | 'func'
  | 'type'
  | 'attr'
  | 'punct'

type SyntaxPalette = Record<SyntaxRole, string> & { background: string }

// manta-ui's warm syntax palette (--manta-syn-* in its prose stylesheet).
const LIGHT: SyntaxPalette = {
  background: '#f5f4ed',
  plain: '#262624',
  comment: '#87867f',
  keyword: '#b54d2b',
  string: '#506c3b',
  number: '#9a5b13',
  func: '#255b99',
  type: '#7d416a',
  attr: '#8a5628',
  punct: '#73726c'
}

const DARK: SyntaxPalette = {
  background: '#141413',
  plain: '#e8e6dc',
  comment: '#87867f',
  keyword: '#e88966',
  string: '#9cb87c',
  number: '#dfb06c',
  func: '#7eb0e0',
  type: '#d28ab5',
  attr: '#d9a06c',
  punct: '#9c9a92'
}

// The palette has nine roles; the grammars capture many more names, so each one takes the nearest role.
const CAPTURES_OF_ROLE: Readonly<Record<SyntaxRole, readonly string[]>> = {
  comment: ['comment', 'comment.doc', 'hint', 'predictive'],
  string: ['string', 'string.regex', 'string.special', 'link_text', 'text.literal', 'diff.plus'],
  number: ['number', 'boolean', 'constant.builtin', 'string.escape', 'string.special.symbol'],
  keyword: [
    'keyword',
    'keyword.control',
    'keyword.import',
    'variable.special',
    'preproc',
    'tag',
    'punctuation.special',
    'title',
    'diff.minus'
  ],
  func: ['function', 'function.builtin', 'constructor', 'link_uri'],
  type: [
    'type',
    'type.builtin',
    'enum',
    'namespace',
    'variant',
    'selector',
    'selector.pseudo',
    'tag.component.jsx'
  ],
  attr: ['attribute', 'property.json_key', 'label'],
  punct: [
    'operator',
    'punctuation',
    'punctuation.bracket',
    'punctuation.delimiter',
    'punctuation.list_marker',
    'punctuation.markup',
    'punctuation.bracket.html',
    'punctuation.bracket.jsx',
    'punctuation.delimiter.html',
    'punctuation.delimiter.jsx',
    'tag.doctype'
  ],
  plain: [
    'variable',
    'variable.parameter',
    'constant',
    'property',
    'embedded',
    'primary',
    'emphasis',
    'emphasis.strong'
  ]
}
const SYNTAX_ROLES: readonly SyntaxRole[] = [
  'plain',
  'comment',
  'keyword',
  'string',
  'number',
  'func',
  'type',
  'attr',
  'punct'
]
const ITALIC_CAPTURES = new Set(['comment', 'comment.doc', 'emphasis'])
const BOLD_CAPTURES = new Set(['emphasis.strong', 'title'])

function mantaSyntaxTheme(appearance: 'light' | 'dark', palette: SyntaxPalette): Theme {
  const syntax = Object.fromEntries(
    SYNTAX_ROLES.flatMap((role) =>
      CAPTURES_OF_ROLE[role].map((capture) => [
        capture,
        {
          color: palette[role],
          ...(ITALIC_CAPTURES.has(capture) ? { font_style: 'italic' as const } : {}),
          // manta-ui sets keywords at weight 500; bold captures win over it.
          ...(role === 'keyword' ? { font_weight: 500 } : {}),
          ...(BOLD_CAPTURES.has(capture) ? { font_weight: 700 } : {})
        }
      ])
    )
  )
  return {
    id: `manta-${appearance}`,
    name: `Manta ${appearance}`,
    appearance,
    style: {
      background: palette.background,
      text: palette.plain,
      'editor.background': palette.background,
      'editor.foreground': palette.plain,
      syntax
    }
  }
}

export const MANTA_LIGHT_SYNTAX_THEME = mantaSyntaxTheme('light', LIGHT)
export const MANTA_DARK_SYNTAX_THEME = mantaSyntaxTheme('dark', DARK)
