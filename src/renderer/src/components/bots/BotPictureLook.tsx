// Color swatches for the Grok-inspired bot avatar picker (6 + 5 centered rows plus custom color).
import { Plus } from '@phosphor-icons/react'
import { ColorPicker } from '@/components/ui/color-picker'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  BOT_AVATAR_COLORS,
  DEFAULT_BOT_AVATAR_COLOR
} from '../../../../shared/bots/bot-avatar-color'

const FIRST_ROW_COUNT = 6

export function BotPictureColors({
  color,
  onChange
}: {
  color: string | null
  onChange: (color: string | null) => void
}): React.JSX.Element {
  const t = useTranslate()
  const current = (color ?? DEFAULT_BOT_AVATAR_COLOR).toLowerCase()
  const isCustom = !BOT_AVATAR_COLORS.some((swatch) => swatch === current)
  const names: Record<(typeof BOT_AVATAR_COLORS)[number], string> = {
    '#262624': t('bots.new.colorInk', 'Charcoal'),
    '#9c6b49': t('bots.new.colorWalnut', 'Walnut'),
    '#c2594a': t('bots.new.colorCinnabar', 'Cinnabar'),
    '#c6613f': t('bots.new.colorTerracotta', 'Terracotta'),
    '#d97757': t('bots.new.colorClay', 'Clay'),
    '#d19448': t('bots.new.colorOchre', 'Ochre'),
    '#788c5d': t('bots.new.colorOlive', 'Olive'),
    '#5f9489': t('bots.new.colorCactus', 'Cactus'),
    '#6a9bcc': t('bots.new.colorSky', 'Sky'),
    '#8b7fb5': t('bots.new.colorHeather', 'Heather'),
    '#c46686': t('bots.new.colorFig', 'Fig')
  }

  const firstRow = BOT_AVATAR_COLORS.slice(0, FIRST_ROW_COUNT)
  const secondRow = BOT_AVATAR_COLORS.slice(FIRST_ROW_COUNT)

  const renderSwatch = (swatch: (typeof BOT_AVATAR_COLORS)[number]): React.JSX.Element => {
    const selected = swatch === current
    return (
      <Tooltip key={swatch}>
        <TooltipTrigger asChild>
          {/* oxlint-disable-next-line manta/shared-controls -- circular color swatch button inside palette grid. */}
          <button
            type="button"
            aria-label={names[swatch]}
            aria-pressed={selected}
            style={{ backgroundColor: swatch }}
            onClick={() => onChange(swatch === DEFAULT_BOT_AVATAR_COLOR ? null : swatch)}
            className={cn(
              'size-6 cursor-pointer rounded-full border border-black/10 transition-transform duration-150 outline-none hover:scale-110 active:scale-95 focus-visible:shadow-control-focus dark:border-white/15',
              selected && 'ring-2 ring-foreground/30 ring-offset-2 ring-offset-popover'
            )}
          />
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4}>
          {names[swatch]}
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <div
      role="group"
      aria-label={t('bots.new.pictureColor', 'Avatar color')}
      className="flex flex-col items-center gap-2.5"
    >
      <div className="flex items-center justify-center gap-3">{firstRow.map(renderSwatch)}</div>
      <div className="flex items-center justify-center gap-3">
        {secondRow.map(renderSwatch)}
        {isCustom ? (
          <span
            aria-hidden
            style={{ backgroundColor: current }}
            className="size-6 rounded-full border border-black/10 ring-2 ring-foreground/30 ring-offset-2 ring-offset-popover dark:border-white/15"
          />
        ) : null}
        <Tooltip>
          <ColorPicker
            value={current}
            onChange={(next) => onChange(next.toLowerCase())}
            label={t('bots.new.pictureColorCustom', 'Custom color')}
            selected={isCustom}
            trigger={
              <TooltipTrigger asChild>
                {/* oxlint-disable-next-line manta/shared-controls -- custom circular color-picker trigger matching swatch geometry. */}
                <button
                  type="button"
                  aria-label={t('bots.new.pictureColorCustom', 'Custom color')}
                  className="flex size-6 cursor-pointer items-center justify-center rounded-full border border-border bg-muted text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:shadow-control-focus"
                >
                  <Plus className="size-3.5" />
                </button>
              </TooltipTrigger>
            }
          />
          <TooltipContent side="bottom" sideOffset={4}>
            {t('bots.new.pictureColorCustom', 'Custom color')}
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}
