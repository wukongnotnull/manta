// Pure vector Grok-inspired mascot tile; renders instantaneously at any size without bitmap decode lag.
import type React from 'react'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { cn } from '@/lib/class-names'
import type { BotMascotTileLook, BotOutfitArt, BotPictureSize } from './bot-mascot-look'
import type { MascotImageSlot } from './bot-mascot-look-stage-state'
import type { BotOutfitSprite } from './bot-outfit-art'
import type { BotMascotId } from '../../../../shared/bot-avatar'
import type { BotAvatarOutfit } from '../../../../shared/bots/bot-avatar-outfit'
import {
  DEFAULT_BOT_AVATAR_COLOR,
  isDarkBotAvatarColor,
  isLightBotAvatarColor
} from '../../../../shared/bots/bot-avatar-color'
import { BotMascotSvg } from './BotMascotSvg'

/** Over a picture being replaced by one still being made. */
export function BotPictureGeneratingVeil(): React.JSX.Element {
  return (
    <span className="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-black/40 text-white">
      <LoadingSpinner className="size-1/2 max-h-4 max-w-4" />
    </span>
  )
}

/** Draws one sprite slice from an outfit WebP sheet filling its clipped parent box. */
function OutfitSprite({
  sprite,
  slot,
  onLoad,
  onError
}: {
  sprite: BotOutfitSprite
  slot?: MascotImageSlot
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement>) => void
  onError?: () => void
}): React.JSX.Element {
  const [sheetW, sheetH] = sprite.sheetSize
  const [sx, sy, sw, sh] = sprite.rect
  return (
    <img
      src={sprite.sheet}
      alt=""
      data-mascot-slot={slot}
      decoding="async"
      draggable={false}
      onLoad={onLoad}
      onError={onError}
      style={{
        width: `${(sheetW / sw) * 100}%`,
        height: `${(sheetH / sh) * 100}%`,
        transform: `translate(${-(sx / sheetW) * 100}%, ${-(sy / sheetH) * 100}%)`
      }}
      className="pointer-events-none block max-w-none"
    />
  )
}

export function OutfitArt({
  art,
  slot,
  onLoad,
  onError
}: {
  art: BotOutfitArt
  slot?: MascotImageSlot
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement>) => void
  onError?: () => void
}): React.JSX.Element {
  const [x, y, width, height] = art.at.map((v) => `${(v / 128) * 100}%`)
  return (
    <span
      style={{ left: x, top: y, width, height }}
      className="pointer-events-none absolute overflow-hidden"
    >
      <OutfitSprite sprite={art.sprite} slot={slot} onLoad={onLoad} onError={onError} />
    </span>
  )
}

function tileSurfaceStyle(fill: string): React.CSSProperties {
  if (isLightBotAvatarColor(fill)) {
    return {
      backgroundColor: 'color-mix(in srgb, var(--foreground) 6%, var(--background))',
      boxShadow: 'inset 0 0 0 0.5px color-mix(in srgb, var(--foreground) 12%, transparent)'
    }
  }
  if (isDarkBotAvatarColor(fill)) {
    return {
      backgroundColor: 'color-mix(in srgb, var(--foreground) 8%, var(--background))',
      boxShadow: 'inset 0 0 0 0.5px color-mix(in srgb, var(--foreground) 12%, transparent)'
    }
  }
  return {
    backgroundColor: `color-mix(in srgb, ${fill} 10%, var(--background))`,
    boxShadow: `inset 0 0 0 0.5px color-mix(in srgb, ${fill} 20%, transparent)`
  }
}

export function BotMascotBitmapTile({
  ref,
  id,
  color,
  className,
  style,
  generating = false
}: {
  ref?: React.Ref<HTMLSpanElement>
  id: BotMascotId
  color: string | null | undefined
  outfitKey?: BotAvatarOutfit | null
  cacheKey?: string | null
  face?: BotOutfitSprite | null
  outfit?: BotOutfitArt | null
  fallbackLook?: BotMascotTileLook | null
  className?: string
  style?: React.CSSProperties
  /** A new picture is being made: a light veil with a spinner, the current face still showing. */
  generating?: boolean
}): React.JSX.Element {
  const fill = color ?? DEFAULT_BOT_AVATAR_COLOR
  return (
    <span
      ref={ref}
      aria-hidden
      style={{ ...tileSurfaceStyle(fill), ...style, forcedColorAdjust: 'none' }}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden',
        className
      )}
    >
      <BotMascotSvg id={id} color={fill} variant="tile" />
      {generating ? <BotPictureGeneratingVeil /> : null}
    </span>
  )
}

/** Alias kept for existing BotAvatar callers; vector shapes scale sharply to any DPI without sheet swaps. */
export function DressedBotMascotTile({
  id,
  color,
  className,
  style,
  generating = false
}: {
  id: BotMascotId
  color: string | null | undefined
  outfit?: BotAvatarOutfit | null
  size?: BotPictureSize
  className?: string
  style?: React.CSSProperties
  generating?: boolean
}): React.JSX.Element {
  return (
    <BotMascotBitmapTile
      id={id}
      color={color}
      className={className}
      style={style}
      generating={generating}
    />
  )
}
