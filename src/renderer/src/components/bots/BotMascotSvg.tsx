import { useId } from 'react'
import type React from 'react'
import { cn } from '@/lib/class-names'
import type { BotMascotId } from '../../../../shared/bot-avatar'
import {
  isDarkBotAvatarColor,
  isLightBotAvatarColor
} from '../../../../shared/bots/bot-avatar-color'
import {
  resolveBotAvatarBlushStyle,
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
  const blush = resolveBotAvatarBlushStyle(fill)
  const lightFill = isLightBotAvatarColor(fill)
  const darkFill = isDarkBotAvatarColor(fill)
  // Fill the slot generously since characters now float transparently with no background box.
  const contentScale = variant === 'tile' ? 1.06 : selected ? 0.96 : 1.04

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
        {shape.coreCircle ? (
          stroke ? (
            <circle
              cx={shape.coreCircle.cx}
              cy={shape.coreCircle.cy}
              r={shape.coreCircle.r + stroke.widthAdd * 0.5}
              fill={stroke.color}
            />
          ) : (
            <circle
              cx={shape.coreCircle.cx}
              cy={shape.coreCircle.cy}
              r={shape.coreCircle.r}
              fill={fill}
            />
          )
        ) : null}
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
            <stop offset="0%" stopColor="var(--color-tooltip-foreground)" stopOpacity="0.16" />
            <stop offset="55%" stopColor="var(--cds-control-ink)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--color-tooltip)" stopOpacity="0.1" />
          </linearGradient>
        </defs>
      ) : null}
      <g transform={`translate(64 64) scale(${contentScale}) translate(-64 -64)`}>
        {selected && variant === 'bare' ? (
          <>
            <g transform={shape.transform}>
              {renderShapeLayer({ color: 'var(--border)', widthAdd: 16 })}
            </g>
            <g transform={shape.transform}>
              {renderShapeLayer({ color: 'var(--popover)', widthAdd: 12.5 })}
            </g>
          </>
        ) : null}
        <g transform={shape.transform}>{renderShapeLayer()}</g>
        <g
          transform={`translate(${shape.face.x} ${shape.face.y}) rotate(${shape.face.rotate}) scale(${shape.face.scale ?? 1})`}
        >
          <ellipse
            cx="-16"
            cy="9.5"
            rx="5.2"
            ry="3.1"
            fill={blush.color}
            fillOpacity={blush.opacity}
          />
          <ellipse
            cx="16"
            cy="9.5"
            rx="5.2"
            ry="3.1"
            fill={blush.color}
            fillOpacity={blush.opacity}
          />
          <rect x="-14" y="-11" width="11" height="19.5" rx="5.5" fill={eyeColor} />
          <rect x="3" y="-11" width="11" height="19.5" rx="5.5" fill={eyeColor} />
          <path
            d="M -4.2 11.8 Q 0 16.2 4.2 11.8"
            fill="none"
            stroke={eyeColor}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  )
}
