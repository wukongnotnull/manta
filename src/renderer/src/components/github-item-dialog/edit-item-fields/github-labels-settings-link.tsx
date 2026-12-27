import { Button } from '@/components/ui/button'
import React from 'react'
import { ArrowSquareOut as ExternalLink, Gear as Settings } from '@phosphor-icons/react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'

export function GitHubLabelsSettingsLink({
  url,
  separated,
  onOpen
}: {
  url: string | null
  separated?: boolean
  onOpen?: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!url) {
    return null
  }

  return (
    <div className={cn(separated && 'mt-1 border-t border-border/60 pt-1')}>
      <Button
        type="button"
        onClick={(event) => {
          onOpen?.()
          openAppHttpLink(url, { event })
        }}
        variant="picker-item"
        size="picker-item"
      >
        <Settings className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 text-left">
          {t('auto.components.GitHubItemDialog.2aa9acdf34', 'Edit labels on GitHub')}
        </span>
        <ExternalLink className="size-3 shrink-0 opacity-70" />
      </Button>
    </div>
  )
}
