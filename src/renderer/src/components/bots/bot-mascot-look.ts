// A mascot as a standalone SVG data URL (for New bot's hero button, Slack 512 px PNG export, and shared links).
import type { BotMascotId } from '../../../../shared/bot-avatar'
import {
  DEFAULT_BOT_AVATAR_COLOR,
  isDarkBotAvatarColor
} from '../../../../shared/bots/bot-avatar-color'
import type { BotAvatarOutfit } from '../../../../shared/bots/bot-avatar-outfit'
import { buildBotAvatarSvgMarkup } from '../../../../shared/bots/bot-avatar-shapes'
import type { BotOutfitLayer, BotOutfitSprite } from './bot-outfit-art'

/** Legacy helper preserved for unit tests and compatibility. */
export function recolorMascotSvg(svg: string, color: string): string {
  const filled = svg.replace(/var\(--avatar-bg,[^)]+\)/, color)
  return isDarkBotAvatarColor(color) ? filled.replace('var(--avatar-rim,0)', '1') : filled
}

const DEFS_CLOSE = '</defs>'
const FACE_OPEN = '<g id="face">'
const FACE_TAIL = '</g></g></g></svg>'

function redrawBody(svg: string, redraw: BotOutfitLayer['redraw']): string {
  const bodyAt = svg.indexOf(DEFS_CLOSE)
  if (!redraw?.length || bodyAt === -1) {
    return svg
  }
  let body = svg.slice(bodyAt)
  for (const [from, to] of redraw) {
    body = body.replaceAll(`d="${from}"`, `d="${to}"`)
  }
  return svg.slice(0, bodyAt) + body
}

/** Legacy helper preserved for compatibility. */
export function faceMascotSvg(svg: string, outfit: BotOutfitLayer): string {
  const trimmed = svg.trimEnd()
  const faceAt = trimmed.indexOf(FACE_OPEN)
  return outfit.face && faceAt !== -1 && trimmed.endsWith(FACE_TAIL)
    ? `${redrawBody(trimmed.slice(0, faceAt), outfit.redraw)}${FACE_OPEN}${outfit.face}${FACE_TAIL}`
    : trimmed
}

/** Pure vector SVG markup for a bot mascot in `color`, used by Slack icon export. */
export async function readBotMascotSvg(
  id: BotMascotId,
  color: string | null,
  _outfit?: BotOutfitLayer
): Promise<string | null> {
  return buildBotAvatarSvgMarkup(id, color, { withBackdrop: false })
}

export type BotPictureSize = 'small' | 'large'

export type BotOutfitArt = {
  sprite: BotOutfitSprite
  at: readonly [number, number, number, number]
}

export type BotMascotLook = { src: string; outfit: BotOutfitArt | null }

export type BotMascotTileLook = {
  face: BotOutfitSprite | null
  outfit: BotOutfitArt | null
  cacheKey: string | null
}

const NO_TILE_LOOK: BotMascotTileLook = { face: null, outfit: null, cacheKey: null }
const MAX_CACHED = 64
const svgDataUrlCache = new Map<string, string>()

function cachedSvgDataUrl(id: BotMascotId, color: string | null | undefined): string {
  const resolved = color ?? DEFAULT_BOT_AVATAR_COLOR
  const key = `${id}|${resolved}`
  const hit = svgDataUrlCache.get(key)
  if (hit !== undefined) {
    svgDataUrlCache.delete(key)
    svgDataUrlCache.set(key, hit)
    return hit
  }
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    buildBotAvatarSvgMarkup(id, resolved, { withBackdrop: false })
  )}`
  svgDataUrlCache.set(key, url)
  const oldest = svgDataUrlCache.keys().next()
  if (svgDataUrlCache.size > MAX_CACHED && !oldest.done) {
    svgDataUrlCache.delete(oldest.value)
  }
  return url
}

export function useBotMascotTileLooks(
  _outfit: BotAvatarOutfit | null | undefined = null,
  _size: BotPictureSize = 'small'
): (id: BotMascotId) => BotMascotTileLook {
  return () => NO_TILE_LOOK
}

export function useBotMascotTileLook(
  _id: BotMascotId | null,
  _outfit: BotAvatarOutfit | null | undefined = null,
  _size: BotPictureSize | null = 'small',
  _fallbackToSmall = false
): { look: BotMascotTileLook; fallback: BotMascotTileLook | null } {
  return { look: NO_TILE_LOOK, fallback: null }
}

export function useBotMascotLayers(
  id: BotMascotId | null,
  color: string | null | undefined,
  _outfit: BotAvatarOutfit | null | undefined = null,
  _size: BotPictureSize = 'small'
): BotMascotLook | null {
  if (!id) {
    return null
  }
  return { src: cachedSvgDataUrl(id, color), outfit: null }
}

export function useBotMascotLook(
  id: BotMascotId,
  color: string | null | undefined,
  _outfit: BotAvatarOutfit | null | undefined = null,
  _size: BotPictureSize = 'small'
): BotMascotLook {
  return { src: cachedSvgDataUrl(id, color), outfit: null }
}
