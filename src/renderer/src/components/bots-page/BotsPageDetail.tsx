import React, { useCallback } from 'react'
import { ArrowLeft, ArrowUpRight, MonitorDown } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { DelayedLoadingStatus } from '@/components/ui/DelayedLoadingStatus'
import { activateAndRevealFolderWorkspaceWithOutcome } from '@/lib/workspace/activation/folder-workspace-activation'
import { focusWindowByKey } from '@/lib/workspace/ownership/window-ownership-rpc'
import { BotsPageChatProjection } from './BotsPageChatProjection'
import { useBotsPageDisplay, type BotsPageDisplay } from './bots-page-display'
import type { BotsPageDetailState } from '@/store/slices/ui/bots-page-detail-state'

function displayName(display: BotsPageDisplay): string | null {
  switch (display.kind) {
    case 'chat':
    case 'non-chat':
      return display.bot?.name ?? display.group?.name ?? null
    case 'opening':
    case 'failed':
    case 'owned':
      return display.name
    case 'empty':
      return null
  }
}

function DetailState({
  display,
  onRetry
}: {
  display: BotsPageDisplay
  onRetry: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  if (display.kind === 'opening') {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <DelayedLoadingStatus label={t('bots.page.loading', 'Loading chat…')} />
      </div>
    )
  }
  if (display.kind === 'failed') {
    return (
      <InlineState
        title={t('bots.page.openFailed', 'This chat could not be opened.')}
        action={
          <Button size="sm" variant="outline" onClick={onRetry}>
            {t('bots.page.retry', 'Retry')}
          </Button>
        }
      />
    )
  }
  if (display.kind === 'owned') {
    const windowKey = display.windowKey
    return (
      <InlineState
        title={t('bots.page.ownedElsewhere', 'This chat is open in another window.')}
        action={
          windowKey ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void focusWindowByKey(windowKey)
              }}
            >
              <MonitorDown className="size-3.5" />
              {t('bots.page.goToWindow', 'Go to that window')}
            </Button>
          ) : null
        }
      />
    )
  }
  if (display.kind === 'non-chat') {
    return (
      <InlineState
        title={t('bots.page.frontNotChat', 'The front tab of this workspace is not a chat.')}
      />
    )
  }
  return null
}

function InlineState({
  title,
  action
}: {
  title: string
  action?: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-sm text-muted-foreground">{title}</p>
      {action}
    </div>
  )
}

/** The detail half of the page: a compact context header over the projected chat or an inline state. */
export function BotsPageDetail({
  detail,
  narrow,
  onBack,
  onRetry
}: {
  detail: BotsPageDetailState
  narrow: boolean
  onBack: () => void
  onRetry: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const display = useBotsPageDisplay(detail)
  const name = displayName(display)

  const openWorkspace = useCallback((): void => {
    if (display.kind !== 'chat' && display.kind !== 'non-chat') {
      return
    }
    const owner = display.bot ?? display.group
    if (!owner) {
      return
    }
    activateAndRevealFolderWorkspaceWithOutcome(owner.folderWorkspaceId, {
      executionHostId: owner.hostId
    })
  }, [display])

  return (
    <div data-bots-page-detail="" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex h-13 shrink-0 items-center gap-2 border-b border-border/60 px-4">
        {narrow ? (
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onBack}
            aria-label={t('bots.page.back', 'Back')}
          >
            <ArrowLeft className="size-4" />
          </Button>
        ) : null}
        <div className="min-w-0 flex-1 truncate text-sm font-medium">
          {name ?? t('bots.page.noSelection', 'Select a bot or chat')}
        </div>
        {display.kind === 'chat' || display.kind === 'non-chat' ? (
          <Button size="sm" variant="outline" onClick={openWorkspace}>
            <ArrowUpRight className="size-3.5" />
            {t('bots.page.openWorkspace', 'Open workspace')}
          </Button>
        ) : null}
      </div>
      {display.kind === 'chat' ? (
        <BotsPageChatProjection tab={display.tab} />
      ) : display.kind === 'empty' ? (
        <InlineState title={t('bots.page.selectPrompt', 'Select a bot or chat to start.')} />
      ) : (
        <DetailState display={display} onRetry={onRetry} />
      )}
    </div>
  )
}
