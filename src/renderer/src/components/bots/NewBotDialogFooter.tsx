// @protected-copy scope=file
// New bot's footer: Template, share-back and Create.
import React from 'react'
import { Layout as LayoutTemplate } from '@phosphor-icons/react'
import { DEFAULT_BOT_AVATAR_COLOR } from '../../../../shared/bots/bot-avatar-color'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import { BotCreateButton } from './BotCreateButton'
import type { NewBotShareSource } from './sharing/new-bot-from-share'
import { NewBotShareBack } from './sharing/NewBotFromShareParts'

export function NewBotTopBand({ band }: { band: string | null }): React.JSX.Element | null {
  if (band === null) {
    return null
  }
  const style: React.CSSProperties & { '--new-bot-band': string } = {
    '--new-bot-band': band ?? DEFAULT_BOT_AVATAR_COLOR
  }
  return (
    <div
      aria-hidden
      style={style}
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[84px] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--new-bot-band)_22%,transparent),transparent)] dark:bg-[linear-gradient(180deg,color-mix(in_srgb,var(--new-bot-band)_18%,transparent),transparent)]"
    />
  )
}

export function NewBotDialogFooter({
  onTemplate,
  shareSource,
  onShareBack,
  creating,
  hostBusy
}: {
  /** Offered only before anything is typed, since it closes the dialog. */
  onTemplate?: () => void
  shareSource?: NewBotShareSource
  onShareBack?: () => void
  creating: boolean
  hostBusy: boolean
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <DialogFooter
      className="-mx-5 mt-0 shrink-0 border-t border-border px-5 pt-3.5"
      start={
        onTemplate ? (
          <Button type="button" variant="ghost" size="sm" disabled={creating} onClick={onTemplate}>
            <LayoutTemplate aria-hidden />
            {t('bots.new.fromTemplate', 'Template')}
          </Button>
        ) : undefined
      }
    >
      {shareSource ? (
        <NewBotShareBack source={shareSource} onBack={onShareBack} disabled={creating} />
      ) : null}
      <BotCreateButton type="submit" busy={creating} disabled={creating || hostBusy}>
        {t('bots.new.create', 'Create')}
      </BotCreateButton>
    </DialogFooter>
  )
}
