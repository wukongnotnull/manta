// A bot avatar's color: Manta UI editorial illustration swatches (warm clay, earth, and prismatic tones).
import * as z from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'

/** Manta UI signature terracotta clay (`--manta-clay`). */
export const DEFAULT_BOT_AVATAR_COLOR = '#d97757'

/** 11 editorial matte swatches harmonized with Manta's warm parchment and charcoal surfaces (6 + 5 layout). */
export const BOT_AVATAR_COLORS = [
  '#262624',
  '#9c6b49',
  '#c2594a',
  '#c6613f',
  DEFAULT_BOT_AVATAR_COLOR,
  '#d19448',
  '#788c5d',
  '#5f9489',
  '#6a9bcc',
  '#8b7fb5',
  '#c46686'
] as const

export const BotAvatarColorSchema = lazyZodSchema(() => z.string().regex(/^#[0-9a-f]{6}$/))

function channel(hex: string): number {
  const c = Number.parseInt(hex, 16) / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(color: string): number {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
    return 0.5
  }
  const [r, g, b] = [1, 3, 5].map((i) => channel(color.slice(i, i + 2)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Dark enough that a silhouette needs a subtle light rim on dark surfaces. */
export function isDarkBotAvatarColor(color: string): boolean {
  return relativeLuminance(color) < 0.18
}

/** Light enough that ivory eyes would lose contrast and switch to warm charcoal. */
export function isLightBotAvatarColor(color: string): boolean {
  return relativeLuminance(color) > 0.72
}
