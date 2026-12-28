import type { BotMascotId } from '../bot-avatar'
import {
  DEFAULT_BOT_AVATAR_COLOR,
  isDarkBotAvatarColor,
  isLightBotAvatarColor
} from './bot-avatar-color'

export type BotAvatarShapeId =
  | 'orb'
  | 'cloud'
  | 'square'
  | 'sparkle'
  | 'clover'
  | 'heart'
  | 'flower'
  | 'droplet'
  | 'bean'
  | 'triangle'
  | 'arch'
  | 'splash'
  | 'hexagon'
  | 'snowflake'

export type BotAvatarFaceSpec = {
  x: number
  y: number
  rotate: number
  scale?: number
}

export type BotAvatarShapeDef = {
  id: BotAvatarShapeId
  labelKey: string
  fallbackLabel: string
  /** Single closed silhouette path in a 128×128 viewBox, or undefined for stroke-based shapes. */
  path?: string
  /** Optional SVG transform applied to the silhouette path. */
  transform?: string
  /** Stroke-only geometry (used by snowflake). */
  strokePaths?: readonly { d: string; width: number }[]
  /** Optional filled center core (gives snowflake a cute mochi body for its face). */
  coreCircle?: { cx: number; cy: number; r: number }
  /** Expressive tilted pill eyes, soft blush cheeks, and tiny sweet smile. */
  face: BotAvatarFaceSpec
}

const SNOWFLAKE_STROKES: readonly { d: string; width: number }[] = [
  { d: 'M 64 21 L 64 107', width: 13.5 },
  { d: 'M 26.8 42.5 L 101.2 85.5', width: 13.5 },
  { d: 'M 101.2 42.5 L 26.8 85.5', width: 13.5 },
  { d: 'M 51 31 L 64 41 L 77 31', width: 10 },
  { d: 'M 51 97 L 64 87 L 77 97', width: 10 },
  { d: 'M 29.5 59 L 44 52.5 L 42.5 37', width: 10 },
  { d: 'M 98.5 69 L 84 75.5 L 85.5 91', width: 10 },
  { d: 'M 85.5 37 L 84 52.5 L 98.5 59', width: 10 },
  { d: 'M 42.5 91 L 44 75.5 L 29.5 69', width: 10 }
]

export const BOT_AVATAR_SHAPES: Record<BotAvatarShapeId, BotAvatarShapeDef> = {
  orb: {
    id: 'orb',
    labelKey: 'bots.new.shapeOrb',
    fallbackLabel: 'Orb',
    path: 'M 64 17 A 47 47 0 1 1 63.99 17 Z',
    face: { x: 71, y: 55, rotate: -18, scale: 1.04 }
  },
  cloud: {
    id: 'cloud',
    labelKey: 'bots.new.shapeCloud',
    fallbackLabel: 'Cloud',
    path: 'M 30 42 C 33 24 53 18 69 24 C 82 19 98 28 101 43 C 114 49 117 69 108 83 C 101 95 85 100 72 98 C 61 107 42 108 29 100 C 16 92 12 77 19 65 C 12 53 19 43 30 42 Z',
    face: { x: 72, y: 56, rotate: -19, scale: 1.04 }
  },
  square: {
    id: 'square',
    labelKey: 'bots.new.shapeSquare',
    fallbackLabel: 'Square',
    path: 'M 44 22 H 84 A 22 22 0 0 1 106 44 V 84 A 22 22 0 0 1 84 106 H 44 A 22 22 0 0 1 22 84 V 44 A 22 22 0 0 1 44 22 Z',
    transform: 'rotate(-16 64 64)',
    face: { x: 68, y: 59, rotate: -17, scale: 0.98 }
  },
  sparkle: {
    id: 'sparkle',
    labelKey: 'bots.new.shapeSparkle',
    fallbackLabel: 'Sparkle',
    path: 'M 64 14 C 75 14 79 34 86 41 C 93 48 114 52 114 64 C 114 76 93 80 86 87 C 79 94 75 114 64 114 C 53 114 49 94 42 87 C 35 80 14 76 14 64 C 14 52 35 48 42 41 C 49 34 53 14 64 14 Z',
    transform: 'rotate(-6 64 64)',
    face: { x: 69, y: 59, rotate: -18, scale: 0.94 }
  },
  clover: {
    id: 'clover',
    labelKey: 'bots.new.shapeClover',
    fallbackLabel: 'Clover',
    path: 'M 64 28 C 75 13 102 18 104 37 C 105 47 101 56 94 61 C 108 69 107 94 91 103 C 79 108 67 103 61 95 C 52 109 28 107 21 90 C 17 78 22 67 31 61 C 17 52 19 27 37 20 C 49 15 59 20 64 28 Z',
    face: { x: 69, y: 59, rotate: -18, scale: 0.96 }
  },
  heart: {
    id: 'heart',
    labelKey: 'bots.new.shapeHeart',
    fallbackLabel: 'Heart',
    path: 'M 64 108 C 57 108 17 83 17 49 C 17 30 31 18 47 20 C 55 21 61 28 64 33 C 67 28 73 21 81 20 C 97 18 111 30 111 49 C 111 83 71 108 64 108 Z',
    transform: 'rotate(-14 64 64)',
    face: { x: 70, y: 55, rotate: -17, scale: 0.96 }
  },
  flower: {
    id: 'flower',
    labelKey: 'bots.new.shapeFlower',
    fallbackLabel: 'Flower',
    path: 'M 89.4 42.9 C 91.7 45.6 103.5 44.6 105.7 53.6 C 108 62.6 97 67.2 96.3 70.7 C 95.6 74.2 103.8 82.8 98.1 90.1 C 92.5 97.5 82.1 91.8 78.9 93.4 C 75.7 95 74.1 106.8 64.9 107 C 55.6 107.2 53.5 95.5 50.3 94 C 47 92.5 36.8 98.6 30.9 91.5 C 25 84.3 32.8 75.4 32 72 C 31.1 68.5 20 64.3 21.9 55.3 C 23.8 46.2 35.6 46.8 37.8 43.9 C 40 41.1 36.3 29.8 44.6 25.6 C 52.8 21.5 59.8 31.1 63.3 31 C 66.9 30.9 73.5 21 81.9 24.9 C 90.3 28.7 87.1 40.2 89.4 42.9 Z',
    transform: 'translate(64 64) scale(1.08) translate(-64 -64)',
    face: { x: 69, y: 58, rotate: -18, scale: 0.96 }
  },
  droplet: {
    id: 'droplet',
    labelKey: 'bots.new.shapeDroplet',
    fallbackLabel: 'Droplet',
    path: 'M 64 16 C 72 16 107 54 107 76 C 107 98 88 112 64 112 C 40 112 21 98 21 76 C 21 54 56 16 64 16 Z',
    transform: 'rotate(-12 64 64)',
    face: { x: 71, y: 63, rotate: -17, scale: 0.96 }
  },
  bean: {
    id: 'bean',
    labelKey: 'bots.new.shapeBean',
    fallbackLabel: 'Bean',
    path: 'M 48 30 H 80 A 34 34 0 0 1 80 98 H 48 A 34 34 0 0 1 48 30 Z',
    transform: 'rotate(-13 64 64)',
    face: { x: 73, y: 56, rotate: -18, scale: 1 }
  },
  triangle: {
    id: 'triangle',
    labelKey: 'bots.new.shapeTriangle',
    fallbackLabel: 'Triangle',
    path: 'M 49 26 C 56 14 72 14 79 26 L 108 77 C 115 89 106 104 92 104 L 36 104 C 22 104 13 89 20 77 Z',
    transform: 'rotate(-13 64 64)',
    face: { x: 69, y: 62, rotate: -17, scale: 0.92 }
  },
  arch: {
    id: 'arch',
    labelKey: 'bots.new.shapeArch',
    fallbackLabel: 'House',
    path: 'M 52 21 C 59 15 69 15 76 21 L 102 43 C 109 49 111 57 109 66 L 102 94 C 100 102 93 108 84 108 L 44 108 C 35 108 28 102 26 94 L 19 66 C 17 57 19 49 26 43 Z',
    transform: 'rotate(-15 64 64)',
    face: { x: 68, y: 61, rotate: -18, scale: 0.96 }
  },
  splash: {
    id: 'splash',
    labelKey: 'bots.new.shapeSplash',
    fallbackLabel: 'Splash',
    path: 'M 83.4 42.4 C 86.6 45.3 104.2 38.8 107.7 49.8 C 111.3 60.8 93.3 65.9 92.4 70 C 91.5 74.2 105.9 86.2 98.2 94.8 C 90.4 103.4 77 90.3 73 91.6 C 68.9 92.9 65.7 111.4 54.4 109 C 43.1 106.6 47.8 88.4 44.6 85.6 C 41.4 82.7 23.8 89.2 20.3 78.2 C 16.7 67.2 34.7 62.1 35.6 58 C 36.5 53.8 22.1 41.8 29.8 33.2 C 37.6 24.6 51 37.7 55 36.4 C 59.1 35.1 62.3 16.6 73.6 19 C 84.9 21.4 80.2 39.6 83.4 42.4 Z',
    transform: 'translate(64 64) scale(1.08) translate(-64 -64)',
    face: { x: 66, y: 61, rotate: -18, scale: 0.88 }
  },
  hexagon: {
    id: 'hexagon',
    labelKey: 'bots.new.shapeHexagon',
    fallbackLabel: 'Hexagon',
    path: 'M 61 24 Q 73.4 20 83 28.7 L 97.1 41.4 Q 106.8 50.1 104.1 62.8 L 100.1 81.4 Q 97.4 94.1 85.1 98.1 L 67 104 Q 54.6 108 45 99.3 L 30.9 86.6 Q 21.2 77.9 23.9 65.2 L 27.9 46.6 Q 30.6 33.9 42.9 29.9 Z',
    transform: 'translate(64 64) scale(1.09) translate(-64 -64)',
    face: { x: 68, y: 59, rotate: -18, scale: 0.98 }
  },
  snowflake: {
    id: 'snowflake',
    labelKey: 'bots.new.shapeSnowflake',
    fallbackLabel: 'Snowflake',
    strokePaths: SNOWFLAKE_STROKES,
    coreCircle: { cx: 64, cy: 64, r: 23 },
    transform: 'rotate(-10 64 64)',
    face: { x: 65, y: 62, rotate: -14, scale: 0.72 }
  }
}

/** Stable mapping from all 20 persisted BotMascotIds to the 14 geometric/organic Grok-style shapes. */
export const BOT_MASCOT_SHAPE_BY_ID: Record<BotMascotId, BotAvatarShapeId> = {
  A1: 'orb',
  B1: 'cloud',
  D1: 'square',
  E1: 'sparkle',
  F1: 'clover',
  G1: 'heart',
  H1: 'flower',
  H2: 'droplet',
  I1: 'bean',
  J1: 'triangle',
  K2: 'arch',
  L2: 'splash',
  M1: 'hexagon',
  N1: 'snowflake',
  O1: 'cloud',
  P3: 'orb',
  Q1: 'sparkle',
  R3: 'clover',
  S2: 'flower',
  T1: 'droplet'
}

export function resolveBotAvatarShape(id: BotMascotId): BotAvatarShapeDef {
  return BOT_AVATAR_SHAPES[BOT_MASCOT_SHAPE_BY_ID[id]]
}

export function resolveBotAvatarFill(color: string | null | undefined): string {
  return color ?? DEFAULT_BOT_AVATAR_COLOR
}

export function resolveBotAvatarEyeColor(fill: string): string {
  return isLightBotAvatarColor(fill) ? '#1f1e1d' : '#faf9f5'
}

export function resolveBotAvatarBlushStyle(fill: string): { color: string; opacity: number } {
  if (isLightBotAvatarColor(fill)) {
    return { color: '#d97757', opacity: 0.28 }
  }
  if (isDarkBotAvatarColor(fill)) {
    return { color: '#e68c6e', opacity: 0.45 }
  }
  return { color: '#fff1e8', opacity: 0.3 }
}

function resolveSvgTileBackground(fill: string): string {
  if (isLightBotAvatarColor(fill)) {
    return '#efede6'
  }
  if (isDarkBotAvatarColor(fill)) {
    return '#f0eee6'
  }
  return '#f7f5ee'
}

/** Standalone SVG markup for data URLs and 512px Slack icon rasterization. */
export function buildBotAvatarSvgMarkup(
  id: BotMascotId,
  color: string | null | undefined,
  { withBackdrop = true }: { withBackdrop?: boolean } = {}
): string {
  const shape = resolveBotAvatarShape(id)
  const fill = resolveBotAvatarFill(color)
  const eyeColor = resolveBotAvatarEyeColor(fill)
  const blush = resolveBotAvatarBlushStyle(fill)
  const defs =
    '<defs><linearGradient id="manta-matte" x1="15%" y1="10%" x2="85%" y2="90%">' +
    '<stop offset="0%" stop-color="#fffaf0" stop-opacity="0.16"/>' +
    '<stop offset="55%" stop-color="#ffffff" stop-opacity="0"/>' +
    '<stop offset="100%" stop-color="#141413" stop-opacity="0.1"/>' +
    '</linearGradient></defs>'
  const bg = withBackdrop
    ? `<rect width="128" height="128" fill="${resolveSvgTileBackground(fill)}"/>` +
      `<rect width="128" height="128" fill="${fill}" fill-opacity="${isDarkBotAvatarColor(fill) || isLightBotAvatarColor(fill) ? '0.05' : '0.1'}"/>`
    : ''
  const transformAttr = shape.transform ? ` transform="${shape.transform}"` : ''
  const core = shape.coreCircle
    ? `<circle cx="${shape.coreCircle.cx}" cy="${shape.coreCircle.cy}" r="${shape.coreCircle.r}" fill="${fill}"/>`
    : ''
  const body = shape.path
    ? `<path d="${shape.path}" fill="${fill}"${isLightBotAvatarColor(fill) ? ' stroke="#141413" stroke-opacity="0.16" stroke-width="2.5"' : ''}/>` +
      `<path d="${shape.path}" fill="url(#manta-matte)"/>`
    : (shape.strokePaths ?? [])
        .map(
          (segment) =>
            `<path d="${segment.d}" fill="none" stroke="${fill}" stroke-width="${segment.width}" stroke-linecap="round" stroke-linejoin="round"/>`
        )
        .join('') + core
  const face =
    `<g transform="translate(${shape.face.x} ${shape.face.y}) rotate(${shape.face.rotate}) scale(${shape.face.scale ?? 1})">` +
    `<ellipse cx="-16" cy="9.5" rx="5.2" ry="3.1" fill="${blush.color}" fill-opacity="${blush.opacity}"/>` +
    `<ellipse cx="16" cy="9.5" rx="5.2" ry="3.1" fill="${blush.color}" fill-opacity="${blush.opacity}"/>` +
    `<rect x="-14" y="-11" width="11" height="19.5" rx="5.5" fill="${eyeColor}"/>` +
    `<rect x="3" y="-11" width="11" height="19.5" rx="5.5" fill="${eyeColor}"/>` +
    `<path d="M -4.2 11.8 Q 0 16.2 4.2 11.8" fill="none" stroke="${eyeColor}" stroke-width="3.4" stroke-linecap="round"/>` +
    `</g>`
  const content = `<g transform="translate(64 64) scale(${withBackdrop ? 0.96 : 1.02}) translate(-64 -64)"><g${transformAttr}>${body}</g>${face}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${defs}${bg}${content}</svg>`
}
