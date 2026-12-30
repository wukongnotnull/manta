import { describe, expect, it } from 'vitest'
import { resolveMarkdownTocPosition, resolveMarkdownTocSide } from './markdown-toc-position'

describe('markdown table of contents position resolution', () => {
  it('normalizes persisted position values', () => {
    expect(resolveMarkdownTocPosition(undefined)).toBe('auto')
    expect(resolveMarkdownTocPosition('auto')).toBe('auto')
    expect(resolveMarkdownTocPosition('left')).toBe('left')
    expect(resolveMarkdownTocPosition('right')).toBe('right')
    expect(resolveMarkdownTocPosition('other')).toBe('auto')
  })

  it('respects explicit sides and avoids the visible file tree in auto mode', () => {
    expect(resolveMarkdownTocSide('left', { fileTreeVisible: true, fileTreeSide: 'left' })).toBe(
      'left'
    )
    expect(resolveMarkdownTocSide('right', { fileTreeVisible: true, fileTreeSide: 'right' })).toBe(
      'right'
    )
    expect(resolveMarkdownTocSide('auto', { fileTreeVisible: true, fileTreeSide: 'left' })).toBe(
      'right'
    )
    expect(resolveMarkdownTocSide('auto', { fileTreeVisible: true, fileTreeSide: 'right' })).toBe(
      'left'
    )
    expect(resolveMarkdownTocSide('auto', { fileTreeVisible: false, fileTreeSide: 'left' })).toBe(
      'left'
    )
    expect(resolveMarkdownTocSide(undefined)).toBe('left')
  })
})
