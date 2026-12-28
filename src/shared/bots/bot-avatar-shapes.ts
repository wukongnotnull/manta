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

export type BotAvatarEyeSpec = {
  x: number
  y: number
  rotate: number
  scale?: number
}

export type BotAvatarShapeDef = {
  id: BotAvatarShapeId
  labelKey: string
  fallbackLabel: string
  /** Single closed silhouette path in a 128×128 viewBox, or undefined for stroke-based shapes (snowflake). */
  path?: string
  /** Optional SVG transform applied to the silhouette path. */
  transform?: string
  /** Stroke-only geometry (used by snowflake). */
  strokePaths?: readonly { d: string; width: number }[]
  /** Two tilted pill eyes placed over the silhouette; null for purely geometric icons like snowflake. */
  eyes: BotAvatarEyeSpec | null
}

const SNOWFLAKE_STROKES: readonly { d: string; width: number }[] = [
  // Three crossed main axes (0°, 60°, 120°) centered at (64, 64), radius 39.
  { d: 'M 64 25 L 64 103', width: 12 },
  { d: 'M 30.2 44.5 L 97.8 83.5', width: 12 },
  { d: 'M 97.8 44.5 L 30.2 83.5', width: 12 },
  // Six outer chevron branches.
  { d: 'M 52 34 L 64 43 L 76 34', width: 9.5 },
  { d: 'M 52 94 L 64 85 L 76 94', width: 9.5 },
  { d: 'M 32.5 59.5 L 45.8 53.5 L 44.5 39', width: 9.5 },
  { d: 'M 95.5 68.5 L 82.2 74.5 L 83.5 89', width: 9.5 },
  { d: 'M 83.5 39 L 82.2 53.5 L 95.5 59.5', width: 9.5 },
  { d: 'M 44.5 89 L 45.8 74.5 L 32.5 68.5', width: 9.5 }
]

export const BOT_AVATAR_SHAPES: Record<BotAvatarShapeId, BotAvatarShapeDef> = {
  orb: {
    id: 'orb',
    labelKey: 'bots.new.shapeOrb',
    fallbackLabel: 'Orb',
    path: 'M 64 21 A 43 43 0 1 1 63.99 21 Z',
    eyes: { x: 72, y: 52, rotate: -21, scale: 0.94 }
  },
  cloud: {
    id: 'cloud',
    labelKey: 'bots.new.shapeCloud',
    fallbackLabel: 'Cloud',
    path: 'M 33 43 C 36 27 54 22 68 27 C 80 22 95 30 98 44 C 110 49 113 67 105 80 C 98 91 84 96 72 94 C 62 102 44 104 32 97 C 20 90 16 76 22 65 C 16 54 22 44 33 43 Z',
    eyes: { x: 73, y: 54, rotate: -22, scale: 0.94 }
  },
  square: {
    id: 'square',
    labelKey: 'bots.new.shapeSquare',
    fallbackLabel: 'Square',
    path: 'M 42 26 H 86 A 16 16 0 0 1 102 42 V 86 A 16 16 0 0 1 86 102 H 42 A 16 16 0 0 1 26 86 V 42 A 16 16 0 0 1 42 26 Z',
    transform: 'rotate(-20 64 64)',
    eyes: { x: 69, y: 59, rotate: -21, scale: 0.86 }
  },
  sparkle: {
    id: 'sparkle',
    labelKey: 'bots.new.shapeSparkle',
    fallbackLabel: 'Sparkle',
    path: 'M 64 18 C 73 18 77 35 83 41 C 89 47 110 53 110 64 C 110 75 89 81 83 87 C 77 93 73 110 64 110 C 55 110 51 93 45 87 C 39 81 18 75 18 64 C 18 53 39 47 45 41 C 51 35 55 18 64 18 Z',
    transform: 'rotate(-8 64 64)',
    eyes: { x: 71, y: 57, rotate: -22, scale: 0.84 }
  },
  clover: {
    id: 'clover',
    labelKey: 'bots.new.shapeClover',
    fallbackLabel: 'Clover',
    path: 'M 64 31 C 74 17 98 22 100 39 C 101 48 97 56 91 61 C 104 68 103 91 88 99 C 77 104 66 99 61 92 C 53 105 31 103 25 87 C 21 76 26 66 34 61 C 21 53 23 30 39 24 C 50 19 59 24 64 31 Z',
    eyes: { x: 70, y: 57, rotate: -22, scale: 0.84 }
  },
  heart: {
    id: 'heart',
    labelKey: 'bots.new.shapeHeart',
    fallbackLabel: 'Heart',
    path: 'M 64 103 C 58 103 21 80 21 50 C 21 33 34 22 48 24 C 56 25 61 31 64 36 C 67 31 72 25 80 24 C 94 22 107 33 107 50 C 107 80 70 103 64 103 Z',
    transform: 'rotate(-18 64 64)',
    eyes: { x: 72, y: 53, rotate: -22, scale: 0.85 }
  },
  flower: {
    id: 'flower',
    labelKey: 'bots.new.shapeFlower',
    fallbackLabel: 'Flower',
    path: 'M 89.4 42.9 C 91.7 45.6 103.5 44.6 105.7 53.6 C 108 62.6 97 67.2 96.3 70.7 C 95.6 74.2 103.8 82.8 98.1 90.1 C 92.5 97.5 82.1 91.8 78.9 93.4 C 75.7 95 74.1 106.8 64.9 107 C 55.6 107.2 53.5 95.5 50.3 94 C 47 92.5 36.8 98.6 30.9 91.5 C 25 84.3 32.8 75.4 32 72 C 31.1 68.5 20 64.3 21.9 55.3 C 23.8 46.2 35.6 46.8 37.8 43.9 C 40 41.1 36.3 29.8 44.6 25.6 C 52.8 21.5 59.8 31.1 63.3 31 C 66.9 30.9 73.5 21 81.9 24.9 C 90.3 28.7 87.1 40.2 89.4 42.9 Z',
    eyes: { x: 72, y: 56, rotate: -22, scale: 0.83 }
  },
  droplet: {
    id: 'droplet',
    labelKey: 'bots.new.shapeDroplet',
    fallbackLabel: 'Droplet',
    path: 'M 64 20 C 71 20 103 55 103 75 C 103 95 86 108 64 108 C 42 108 25 95 25 75 C 25 55 57 20 64 20 Z',
    transform: 'rotate(-14 64 64)',
    eyes: { x: 74, y: 59, rotate: -22, scale: 0.85 }
  },
  bean: {
    id: 'bean',
    labelKey: 'bots.new.shapeBean',
    fallbackLabel: 'Bean',
    path: 'M 49 34 H 79 A 30 30 0 0 1 79 94 H 49 A 30 30 0 0 1 49 34 Z',
    transform: 'rotate(-14 64 64)',
    eyes: { x: 76, y: 53, rotate: -22, scale: 0.86 }
  },
  triangle: {
    id: 'triangle',
    labelKey: 'bots.new.shapeTriangle',
    fallbackLabel: 'Triangle',
    path: 'M 51 29 C 57 19 71 19 77 29 L 104 77 C 110 87 103 100 91 100 L 37 100 C 25 100 18 87 24 77 Z',
    transform: 'rotate(-16 64 64)',
    eyes: { x: 71, y: 57, rotate: -22, scale: 0.8 }
  },
  arch: {
    id: 'arch',
    labelKey: 'bots.new.shapeArch',
    fallbackLabel: 'House',
    path: 'M 54 25 C 60 20 68 20 74 25 L 98 45 C 104 50 106 57 104 65 L 98 92 C 96 99 90 104 82 104 L 46 104 C 38 104 32 99 30 92 L 24 65 C 22 57 24 50 30 45 Z',
    transform: 'rotate(-18 64 64)',
    eyes: { x: 69, y: 59, rotate: -22, scale: 0.84 }
  },
  splash: {
    id: 'splash',
    labelKey: 'bots.new.shapeSplash',
    fallbackLabel: 'Splash',
    path: 'M 83.4 42.4 C 86.6 45.3 104.2 38.8 107.7 49.8 C 111.3 60.8 93.3 65.9 92.4 70 C 91.5 74.2 105.9 86.2 98.2 94.8 C 90.4 103.4 77 90.3 73 91.6 C 68.9 92.9 65.7 111.4 54.4 109 C 43.1 106.6 47.8 88.4 44.6 85.6 C 41.4 82.7 23.8 89.2 20.3 78.2 C 16.7 67.2 34.7 62.1 35.6 58 C 36.5 53.8 22.1 41.8 29.8 33.2 C 37.6 24.6 51 37.7 55 36.4 C 59.1 35.1 62.3 16.6 73.6 19 C 84.9 21.4 80.2 39.6 83.4 42.4 Z',
    eyes: { x: 67, y: 59, rotate: -22, scale: 0.78 }
  },
  hexagon: {
    id: 'hexagon',
    labelKey: 'bots.new.shapeHexagon',
    fallbackLabel: 'Hexagon',
    path: 'M 61 24 Q 73.4 20 83 28.7 L 97.1 41.4 Q 106.8 50.1 104.1 62.8 L 100.1 81.4 Q 97.4 94.1 85.1 98.1 L 67 104 Q 54.6 108 45 99.3 L 30.9 86.6 Q 21.2 77.9 23.9 65.2 L 27.9 46.6 Q 30.6 33.9 42.9 29.9 Z',
    eyes: { x: 70, y: 58, rotate: -22, scale: 0.85 }
  },
  snowflake: {
    id: 'snowflake',
    labelKey: 'bots.new.shapeSnowflake',
    fallbackLabel: 'Snowflake',
    strokePaths: SNOWFLAKE_STROKES,
    transform: 'rotate(-12 64 64)',
    eyes: null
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
  // Legacy/retired ids map cleanly so existing bots and templates stay crisp.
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

/** Soft warm parchment backdrop behind a colored silhouette for standalone SVG/PNG renders. */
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
  const defs =
    '<defs><linearGradient id="manta-matte" x1="15%" y1="10%" x2="85%" y2="90%">' +
    '<stop offset="0%" stop-color="#fffaf0" stop-opacity="0.14"/>' +
    '<stop offset="55%" stop-color="#ffffff" stop-opacity="0"/>' +
    '<stop offset="100%" stop-color="#141413" stop-opacity="0.1"/>' +
    '</linearGradient></defs>'
  const bg = withBackdrop
    ? `<rect width="128" height="128" fill="${resolveSvgTileBackground(fill)}"/>` +
      `<rect width="128" height="128" fill="${fill}" fill-opacity="${isDarkBotAvatarColor(fill) || isLightBotAvatarColor(fill) ? '0.05' : '0.1'}"/>`
    : ''
  const transformAttr = shape.transform ? ` transform="${shape.transform}"` : ''
  const body = shape.path
    ? `<path d="${shape.path}" fill="${fill}"${isLightBotAvatarColor(fill) ? ' stroke="#141413" stroke-opacity="0.16" stroke-width="2.5"' : ''}/>` +
      `<path d="${shape.path}" fill="url(#manta-matte)"/>`
    : (shape.strokePaths ?? [])
        .map(
          (segment) =>
            `<path d="${segment.d}" fill="none" stroke="${fill}" stroke-width="${segment.width}" stroke-linecap="round" stroke-linejoin="round"/>`
        )
        .join('')
  const eyes = shape.eyes
    ? `<g transform="translate(${shape.eyes.x} ${shape.eyes.y}) rotate(${shape.eyes.rotate}) scale(${shape.eyes.scale ?? 1})">` +
      `<rect x="-14.5" y="-10.5" width="9.5" height="21" rx="4.75" fill="${eyeColor}"/>` +
      `<rect x="5" y="-10.5" width="9.5" height="21" rx="4.75" fill="${eyeColor}"/>` +
      `</g>`
    : ''
  const content = `<g transform="translate(64 64) scale(${withBackdrop ? 0.84 : 0.94}) translate(-64 -64)"><g${transformAttr}>${body}</g>${eyes}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${defs}${bg}${content}</svg>`
}
