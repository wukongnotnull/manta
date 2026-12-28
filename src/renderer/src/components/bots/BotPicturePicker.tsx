import React, { useEffect, useRef, useState } from 'react'
import { Image as ImageUp } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { isMacUserAgent } from '@/app-shell/platform/user-agent-platform'
import { PICKABLE_BOT_MASCOT_IDS, type BotMascotId } from '../../../../shared/bot-avatar'
import type { BotAvatarOutfit } from '../../../../shared/bots/bot-avatar-outfit'
import { resolveBotAvatarShape } from '../../../../shared/bots/bot-avatar-shapes'
import { BOT_AVATAR_ACCEPT } from './bot-avatar-intake'
import { BotAvatarTile } from './BotAvatar'
import { BotMascotSvg } from './BotMascotSvg'
import { BotPictureColors } from './BotPictureLook'
import { BotPictureIntakeLine } from './BotPictureIntakeLine'
import {
  useBotAvatarIntakeHost,
  useBotAvatarIntakeState,
  type BotAvatarIntake
} from './use-bot-avatar-intake'
import {
  GenerateField,
  GenerateFaceTile,
  useGenerateFace,
  type GenerateFace,
  type GenerateFaceDraft
} from './AvatarGenerateFace'
import {
  avatarGenerationApi,
  readAvatarCapability,
  refreshAvatarCapability
} from './avatar-generation-capability-store'

/** For the popover's content around a picker: outlined while a picture is dragged over it. */
export const BOT_PICTURE_DROP_OUTLINE =
  'rounded-md in-data-[bot-picture-drop]:ring-[1.5px] in-data-[bot-picture-drop]:ring-foreground/35 in-data-[bot-picture-drop]:ring-inset'

/** Which picture is chosen: a shape by its place in PICKABLE_BOT_MASCOT_IDS, or the custom one. */
export type BotPictureValue = { kind: 'mascot'; index: number } | { kind: 'custom' }

/** A picture that is not a preset shape (an upload, retired mascot, or older emoji). */
export type BotPictureCustom = {
  src: string | null
  fallback: string
  after: number
  description: string
  /** A mascot id retired from the picker: kept and rendered as its mapped shape. */
  mascot?: BotMascotId
}

type PickerTab = 'bot' | 'generate' | 'upload'

/** Default shape index (`B1` Cloud, index 1) when resetting to the signature Grok cloud. */
const DEFAULT_SHAPE_INDEX = Math.max(0, PICKABLE_BOT_MASCOT_IDS.indexOf('B1'))

const SHAPE_ROWS: readonly (readonly BotMascotId[])[] = [
  PICKABLE_BOT_MASCOT_IDS.slice(0, 5),
  PICKABLE_BOT_MASCOT_IDS.slice(5, 10),
  PICKABLE_BOT_MASCOT_IDS.slice(10)
]

/** The shape index a value stands on; a custom picture stands on the shape before it. */
export function pictureMascotIndex(
  value: BotPictureValue,
  custom: BotPictureCustom | null
): number {
  return value.kind === 'mascot' ? value.index : Math.max(0, custom?.after ?? 0)
}

/** Whether the avatar color applies: preset & retired shapes take color; uploaded images do not. */
export function pictureTakesLook(value: BotPictureValue, custom: BotPictureCustom | null): boolean {
  return value.kind === 'mascot' || custom === null || Boolean(custom.mascot)
}

/** Grok-inspired bot picture picker: tabbed header (Bot / Generate / Upload + Reset), 5+5+4 vector
 *  shape grid with contour-hugging selection halo, and 6+5 color swatches. */
export function BotPicturePicker({
  value,
  custom,
  onChange,
  onUpload,
  onUndo,
  color = null,
  onColorChange,
  descriptionDraft,
  intake: sharedIntake,
  footer,
  generate: sharedFace,
  onIntakeStart,
  onOpenSignIn,
  onDone
}: {
  value: BotPictureValue
  custom: BotPictureCustom | null
  onChange: (value: BotPictureValue) => void
  onUpload: (png: string, after: number) => void
  onUndo?: () => void
  color?: string | null
  onColorChange?: (color: string | null) => void
  /** Kept for caller compatibility; vector bot characters do not wear legacy bitmap outfits. */
  outfit?: BotAvatarOutfit | null
  onOutfitChange?: (outfit: BotAvatarOutfit | null) => void
  descriptionDraft?: GenerateFaceDraft
  intake?: BotAvatarIntake
  footer?: (generating: boolean) => React.ReactNode
  generate?: GenerateFace
  onIntakeStart?: () => () => void
  onOpenSignIn?: (open: () => void) => void
  onDone?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const rootRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const showingCustomImage = value.kind === 'custom' && custom !== null && !custom.mascot
  const mascotIndex = pictureMascotIndex(value, custom)
  const withGenerate = avatarGenerationApi() !== null

  const [activeTab, setActiveTab] = useState<PickerTab>(() => {
    if (sharedFace?.run.kind === 'running' || sharedFace?.run.kind === 'error') {
      return 'generate'
    }
    if (showingCustomImage) {
      return 'upload'
    }
    return 'bot'
  })

  const ownIntake = useBotAvatarIntakeState({
    onPicture: (png) => {
      setActiveTab('upload')
      onUpload(png, showingCustomImage && custom ? custom.after : mascotIndex)
    },
    undoable: onUndo !== undefined,
    onTake: onIntakeStart
  })
  const intake = sharedIntake ?? ownIntake
  const outlinePicker = useBotAvatarIntakeHost(rootRef, intake)

  useEffect(() => {
    if (readAvatarCapability()?.some((entry) => entry.status === 'signed-out')) {
      refreshAvatarCapability()
    }
  }, [])

  const generateTurn = useRef<(() => boolean) | null>(null)
  const ownFace = useGenerateFace(
    (made) => {
      const ownTurn = generateTurn.current?.() ?? true
      if (activeTab === 'generate' && ownTurn) {
        onUpload(made.png, -1)
        setActiveTab('upload')
      }
    },
    () => {
      generateTurn.current = intake.claim()
    },
    { draft: descriptionDraft }
  )
  const face = sharedFace ?? ownFace
  const generating = activeTab === 'generate'
  const running = generating && face.run.kind === 'running'

  const [seenTaken, setSeenTaken] = useState(intake.taken)
  if (intake.taken !== seenTaken) {
    setSeenTaken(intake.taken)
    setActiveTab('upload')
  }

  const { line } = intake
  const dropping = line.kind === 'drop'
  const selectedMascotId: BotMascotId | null =
    value.kind === 'mascot'
      ? (PICKABLE_BOT_MASCOT_IDS[mascotIndex] ?? PICKABLE_BOT_MASCOT_IDS[0])
      : (custom?.mascot ?? null)

  const canReset = value.kind !== 'mascot' || mascotIndex !== DEFAULT_SHAPE_INDEX || color !== null

  const handleReset = (): void => {
    intake.dismiss()
    onChange({ kind: 'mascot', index: DEFAULT_SHAPE_INDEX })
    onColorChange?.(null)
    setActiveTab('bot')
  }

  const tabButtonClass = (active: boolean): string =>
    cn(
      'inline-flex h-[26px] cursor-pointer items-center justify-center rounded-full px-2.5 text-xs transition-colors outline-none focus-visible:shadow-control-focus',
      active
        ? 'bg-background font-medium text-foreground shadow-[0_1px_2px_rgba(20,20,19,0.08)] ring-[0.5px] ring-border'
        : 'text-muted-foreground hover:text-foreground'
    )

  return (
    <TooltipProvider skipDelayDuration={300}>
      <div
        ref={rootRef}
        data-dropping={(dropping && outlinePicker) || undefined}
        className="relative before:pointer-events-none before:absolute before:-inset-2 before:hidden before:rounded-[14px] before:border-[1.5px] before:border-dashed before:border-foreground/35 data-dropping:before:block"
      >
        <div className="-mx-3 mb-3 flex items-center justify-between gap-2 border-b border-border px-3 pb-2.5">
          <div
            role="tablist"
            aria-label={t('bots.new.picture', 'Picture')}
            className="inline-flex items-center gap-0.5 rounded-full bg-muted p-0.5"
          >
            {/* oxlint-disable-next-line manta/shared-controls -- compact pill tab inside avatar picker header. */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bot'}
              className={tabButtonClass(activeTab === 'bot')}
              onClick={() => setActiveTab('bot')}
            >
              {t('bots.new.tabBot', 'Bot')}
            </button>
            {withGenerate ? (
              // oxlint-disable-next-line manta/shared-controls -- compact pill tab inside avatar picker header.
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'generate'}
                className={tabButtonClass(activeTab === 'generate')}
                onClick={() => {
                  setActiveTab('generate')
                  face.focusField()
                }}
              >
                {t('bots.avatar.generate.button', 'Generate')}
              </button>
            ) : null}
            {/* oxlint-disable-next-line manta/shared-controls -- compact pill tab inside avatar picker header. */}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'upload'}
              className={tabButtonClass(activeTab === 'upload')}
              onClick={() => setActiveTab('upload')}
            >
              {t('bots.new.upload', 'Upload')}
            </button>
          </div>

          {/* oxlint-disable-next-line manta/shared-controls -- quiet right-aligned reset action matching Grok picker header. */}
          <button
            type="button"
            disabled={!canReset}
            onClick={handleReset}
            className="cursor-pointer rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:shadow-control-focus disabled:cursor-default disabled:opacity-40 disabled:hover:text-muted-foreground"
          >
            {t('bots.new.resetPicture', 'Reset')}
          </button>
        </div>

        {activeTab === 'bot' ? (
          <div className="space-y-4 py-1">
            <div
              role="radiogroup"
              aria-label={t('bots.new.pictureShape', 'Avatar shape')}
              className="flex flex-col items-center gap-2"
            >
              {SHAPE_ROWS.map((row, rowIndex) => (
                <div key={rowIndex} className="flex items-center justify-center gap-1.5">
                  {row.map((id) => {
                    const index = PICKABLE_BOT_MASCOT_IDS.indexOf(id)
                    const selected = value.kind === 'mascot' && selectedMascotId === id
                    const shape = resolveBotAvatarShape(id)
                    const label = t(shape.labelKey, shape.fallbackLabel)
                    return (
                      <Tooltip key={id}>
                        <TooltipTrigger asChild>
                          {/* oxlint-disable-next-line manta/shared-controls -- bare vector silhouette tile inside avatar shape grid. */}
                          <button
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={label}
                            data-bot-shape={id}
                            data-selected={selected ? 'true' : undefined}
                            onClick={() => {
                              intake.dismiss()
                              onChange({ kind: 'mascot', index })
                            }}
                            className="flex size-12 cursor-pointer items-center justify-center rounded-xl transition-transform duration-150 outline-none hover:scale-105 active:scale-95 focus-visible:shadow-control-focus"
                          >
                            <BotMascotSvg
                              id={id}
                              color={color}
                              variant="bare"
                              selected={selected}
                              className="size-12"
                            />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" sideOffset={4}>
                          {label}
                        </TooltipContent>
                      </Tooltip>
                    )
                  })}
                </div>
              ))}
            </div>

            {onColorChange ? <BotPictureColors color={color} onChange={onColorChange} /> : null}
          </div>
        ) : null}

        {activeTab === 'generate' ? (
          <div className="space-y-3 py-1">
            {running ? (
              <div className="flex justify-center">
                <GenerateFaceTile face={face} />
              </div>
            ) : null}
            <GenerateField
              face={face}
              onClose={() => setActiveTab('bot')}
              onOpenSignIn={onOpenSignIn}
            />
          </div>
        ) : null}

        {activeTab === 'upload' ? (
          <div className="space-y-3 py-1">
            {custom && !custom.mascot ? (
              <div className="flex flex-col items-center gap-2.5 py-1">
                {/* oxlint-disable-next-line manta/shared-controls -- selectable avatar artwork with a media-tile ring, not a button treatment. */}
                <button
                  type="button"
                  onClick={() => {
                    intake.dismiss()
                    onChange({ kind: 'custom' })
                    onDone?.()
                  }}
                  className={cn(
                    'cursor-pointer rounded-2xl outline-none focus-visible:shadow-control-focus',
                    showingCustomImage &&
                      'ring-2 ring-foreground/30 ring-offset-2 ring-offset-popover'
                  )}
                >
                  <BotAvatarTile
                    src={custom.src}
                    fallback={custom.fallback}
                    className="size-20 rounded-2xl text-2xl"
                  />
                </button>
                <p className="max-w-full truncate text-xs text-muted-foreground">
                  {custom.description}
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    <ImageUp className="size-3.5" />
                    {t('bots.new.replacePicture', 'Replace image')}
                  </Button>
                </div>
              </div>
            ) : (
              // oxlint-disable-next-line manta/shared-controls -- dashed dropzone card inside Upload tab.
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/35 px-4 py-7 text-center transition-colors outline-none hover:border-foreground/25 hover:bg-muted/55 focus-visible:shadow-control-focus"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-background text-muted-foreground shadow-xs">
                  <ImageUp className="size-4" />
                </span>
                <span className="text-xs font-medium text-foreground">
                  {t('bots.new.uploadPrompt', 'Choose an image or drop it here')}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t('bots.new.pasteHint', 'Paste an image with {{shortcut}}', {
                    shortcut: isMacUserAgent() ? '⌘V' : 'Ctrl+V'
                  })}
                </span>
              </button>
            )}
            {line.kind !== 'hint' ? (
              <BotPictureIntakeLine
                line={line}
                onUndo={() => {
                  intake.dismiss()
                  if (face.run.kind === 'running') {
                    face.cancel()
                  }
                  onUndo?.()
                }}
              >
                {null}
              </BotPictureIntakeLine>
            ) : null}
          </div>
        ) : null}

        <input
          ref={fileRef}
          type="file"
          accept={BOT_AVATAR_ACCEPT}
          className="hidden"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) {
              intake.take(file)
            }
          }}
        />
      </div>
      {footer?.(generating)}
    </TooltipProvider>
  )
}
