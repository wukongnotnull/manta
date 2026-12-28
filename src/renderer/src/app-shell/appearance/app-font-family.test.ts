import { describe, expect, it } from 'vitest'
import { buildAppFontFamily } from './app-font-family'

describe('buildAppFontFamily', () => {
  it('leaves a keyword bare and lists each fallback the setting does not name', () => {
    const tail =
      '"Roboto", "Helvetica", "Arial", "PingFang SC", "PingFang TC", "Hiragino Sans", "Apple SD Gothic Neo", "Microsoft YaHei", sans-serif'
    expect(buildAppFontFamily('')).toBe(`system-ui, "Segoe UI", ${tail}`)
    expect(buildAppFontFamily('system-ui')).toBe(`system-ui, "Segoe UI", ${tail}`)
    expect(buildAppFontFamily('segoe ui')).toBe(`"segoe ui", system-ui, ${tail}`)
  })
})
