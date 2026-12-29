import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { resolveNativeChatFontSizes } from '../../../../../shared/native-chat/settings/native-chat-appearance-settings'
import {
  DEFAULT_TERMINAL_FONT_WEIGHT,
  resolveTerminalFontWeights
} from '../../../../../shared/terminal/appearance/terminal-fonts'
import {
  MIN_TERMINAL_LINE_HEIGHT,
  normalizeTerminalLineHeight
} from '../../../../../shared/terminal/appearance/terminal-line-height-settings'
import { usesNativeChatSerifVoice } from '../../native-chat/appearance/native-chat-prose-voice'

const LEGACY_DEFAULT_TERMINAL_FONT_SIZE = 14
const CHAT_MATCHED_TERMINAL_FONT_WEIGHT = 400
const CHAT_MATCHED_TERMINAL_LINE_HEIGHT = 1.35

const CHAT_SERIF_CJK_FALLBACKS = [
  '"Noto Serif SC"',
  '"Source Han Serif SC"',
  '"Noto Serif CJK SC"',
  '"Songti SC"',
  '"STSong"',
  '"Microsoft YaHei"'
] as const

const CHAT_SANS_CJK_FALLBACKS = [
  '"PingFang SC"',
  '"PingFang TC"',
  '"Hiragino Sans"',
  '"Apple SD Gothic Neo"',
  '"Microsoft YaHei"',
  '"Noto Sans CJK SC"'
] as const

/** Keeps Latin and box-drawing glyphs in the monospace stack while aligning CJK glyphs with the chat voice. */
export function appendChatCjkFallbacks(
  monospaceStack: string,
  settings: Partial<GlobalSettings>
): string {
  const cjkFallbacks = usesNativeChatSerifVoice(settings)
    ? CHAT_SERIF_CJK_FALLBACKS
    : CHAT_SANS_CJK_FALLBACKS
  const lower = monospaceStack.toLowerCase()
  const missing = cjkFallbacks.filter(
    (font) => !lower.includes(font.replaceAll('"', '').toLowerCase())
  )
  if (missing.length === 0) {
    return monospaceStack
  }
  const cjkSegment = missing.join(', ')
  const trailingMonospace = /,\s*monospace\s*$/i
  if (trailingMonospace.test(monospaceStack)) {
    return monospaceStack.replace(trailingMonospace, `, ${cjkSegment}, monospace`)
  }
  return monospaceStack ? `${monospaceStack}, ${cjkSegment}` : cjkSegment
}

/** Matches untouched terminal typography defaults to the chat stream while honoring explicit terminal overrides. */
export function resolveChatMatchedTerminalMetrics(
  settings: Pick<
    GlobalSettings,
    | 'terminalFontSize'
    | 'terminalFontWeight'
    | 'terminalFontWeightBold'
    | 'terminalLineHeight'
    | 'nativeChatAppearance'
  >,
  paneFontSizeOverride?: number
): {
  fontSize: number
  fontWeight: number
  fontWeightBold: number
  lineHeight: number
} {
  const chatFontSize = resolveNativeChatFontSizes(settings).fontSize
  const fontSize =
    paneFontSizeOverride ??
    (settings.terminalFontSize === LEGACY_DEFAULT_TERMINAL_FONT_SIZE
      ? chatFontSize
      : settings.terminalFontSize)
  const weights = resolveTerminalFontWeights(
    settings.terminalFontWeight,
    settings.terminalFontWeightBold
  )
  const fontWeight =
    weights.fontWeight === DEFAULT_TERMINAL_FONT_WEIGHT
      ? CHAT_MATCHED_TERMINAL_FONT_WEIGHT
      : weights.fontWeight
  const configuredLineHeight = normalizeTerminalLineHeight(settings.terminalLineHeight)
  const lineHeight =
    configuredLineHeight === MIN_TERMINAL_LINE_HEIGHT
      ? CHAT_MATCHED_TERMINAL_LINE_HEIGHT
      : configuredLineHeight
  return {
    fontSize,
    fontWeight,
    fontWeightBold: weights.fontWeightBold,
    lineHeight
  }
}
