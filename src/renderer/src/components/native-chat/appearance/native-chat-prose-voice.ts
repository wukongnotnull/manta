import { DEFAULT_APP_FONT_FAMILY } from '../../../../../shared/app-lifecycle/appearance/app-font-family'
import {
  DEFAULT_NATIVE_CHAT_LINE_HEIGHT,
  resolveNativeChatAppearanceSettings
} from '../../../../../shared/native-chat/settings/native-chat-appearance-settings'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'

/** manta-ui sets a serif reply at 16px on 1.68 where the chat's own text is 15px on 1.62. */
export const SERIF_PROSE_SIZE_RATIO = 16 / 15
const SERIF_PROSE_LINE_HEIGHT = 1.68

export function usesNativeChatSystemFont(
  settings: Partial<GlobalSettings> | null | undefined
): boolean {
  const appFont = settings?.appFontFamily?.trim() ?? ''
  return !appFont || appFont.toLowerCase() === DEFAULT_APP_FONT_FAMILY.toLowerCase()
}

/** Replies read in serif until a chat font, a custom interface font or the terminal sets the face. */
export function usesNativeChatSerifVoice(
  settings: Partial<GlobalSettings> | null | undefined
): boolean {
  const { fontFamily, matchTerminalInterface } = resolveNativeChatAppearanceSettings(
    settings?.nativeChatAppearance
  )
  return !matchTerminalInterface && !fontFamily && usesNativeChatSystemFont(settings)
}

/** The leading of a reply while Line height is unset. */
export function nativeChatProseLineHeightDefault(
  settings: Partial<GlobalSettings> | null | undefined
): number {
  return usesNativeChatSerifVoice(settings)
    ? SERIF_PROSE_LINE_HEIGHT
    : DEFAULT_NATIVE_CHAT_LINE_HEIGHT
}
