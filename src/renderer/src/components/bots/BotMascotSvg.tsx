import { useId } from 'react'
import type React from 'react'
import { cn } from '@/lib/class-names'
import type { BotMascotId } from '../../../../shared/bot-avatar'
import {
  isDarkBotAvatarColor,
  isLightBotAvatarColor
} from '../../../../shared/bots/bot-avatar-color'
import {
  resolveBotAvatarEyeColor,
  resolveBotAvatarFill,
  resolveBotAvatarShape
} from '../../../../shared/bots/bot-avatar-shapes'

/** Pure vector Grok-inspired bot character styled in Manta UI's warm matte editorial aesthetic. */
export function BotMascotSvg({
  id,
  color,
  variant = 'bare',
  selected = false,
  className,
  style
}: {
  id: BotMascotId
  color: string | null | undefined
  /** `bare` floats cleanly in pickers; `tile` sits centered inside a softly tinted warm paper badge. */
  variant?: 'bare' | 'tile'
  /** Draws a contour-hugging sticker halo around the silhouette (for `bare` picker tiles). */
  selected?: boolean
  className?: string
  style?: React.CSSProperties
}): React.JSX.Element {
  const sheenId = useId()
  const shape = resolveBotAvatarShape(id)
  const fill = resolveBotAvatarFill(color)
  const eyeColor = resolveBotAvatarEyeColor(fill)
  const lightFill = isLightBotAvatarColor(fill)
  const darkFill = isDarkBotAvatarColor(fill)
  const contentScale = variant === 'tile' ? 0.84 : selected ? 0.87 : 0.94

  const renderShapeLayer = (stroke?: { color: string; widthAdd: number }): React.JSX.Element => {
    if (shape.path) {
      if (stroke) {
        return (
          <path
            d={shape.path}
            fill="none"
            stroke={stroke.color}
            strokeWidth={stroke.widthAdd}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )
      }
      return (
        <>
          <path
            d={shape.path}
            fill={fill}
            stroke={
              lightFill
                ? 'rgba(20, 20, 19, 0.15)'
                : darkFill
                  ? 'rgba(250, 249, 245, 0.14)'
                  : undefined
            }
            strokeWidth={lightFill || darkFill ? 2.2 : undefined}
            strokeLinejoin="round"
          />
          {/* Subtle matte gouache paper sheen for Manta UI editorial depth. */}
          <path d={shape.path} fill={`url(#${sheenId})`} />
        </>
      )
    }
    return (
      <>
        {(shape.strokePaths ?? []).map((segment) => (
          <path
            key={segment.d}
            d={segment.d}
            fill="none"
            stroke={stroke ? stroke.color : fill}
            strokeWidth={stroke ? segment.width + stroke.widthAdd : segment.width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </>
    )
  }

  return (
    <svg
      viewBox="0 0 128 128"
      aria-hidden
      focusable="false"
      style={style}
      className={cn(
        'block size-full overflow-visible',
        selected && variant === 'bare' && 'drop-shadow-[0_1px_2px_rgba(20,20,19,0.08)]',
        className
      )}
    >
      {shape.path ? (
        <defs>
          <linearGradient id={sheenId} x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#fffaf0" stopOpacity="0.14" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#141413" stopOpacity="0.1" />
          </linearGradient>
        </defs>
      ) : null}
      <g transform={`translate(64 64) scale(${contentScale}) translate(-64 -64)`}>
        {selected && variant === 'bare' ? (
          <>
            <g transform={shape.transform}>
              {renderShapeLayer({ color: 'var(--border)', widthAdd: 17 })}
            </g>
            <g transform={shape.transform}>
              {renderShapeLayer({ color: 'var(--popover)', widthAdd: 13.5 })}
            </g>
          </>
        ) : null}
        <g transform={shape.transform}>{renderShapeLayer()}</g>
        {shape.eyes ? (
          <g
            transform={`translate(${shape.eyes.x} ${shape.eyes.y}) rotate(${shape.eyes.rotate}) scale(${shape.eyes.scale ?? 1})`}
          >
            <rect x="-14.5" y="-10.5" width="9.5" height="21" rx="4.75" fill={eyeColor} />
            <rect x="5" y="-10.5" width="9.5" height="21" rx="4.75" fill={eyeColor} />
          </g>
        ) : null}
      </g>
    </svg>
  )
}
