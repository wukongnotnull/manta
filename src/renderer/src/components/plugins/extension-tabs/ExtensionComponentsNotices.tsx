import React, { useEffect, useState } from 'react'
import { Warning as AlertTriangle, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { ExtensionIssue } from './use-extension-tree'

export const EXTENSION_RELOADED_NOTICE_MS = 2_000

export function ExtensionIssueNotice({
  issue,
  title,
  showingLastGood,
  onDismiss
}: {
  issue: ExtensionIssue
  title: string
  showingLastGood: boolean
  onDismiss: () => void
}): React.JSX.Element {
  const t = useTranslate()
  if (issue.source === 'load') {
    return (
      <div
        role="alert"
        className="mx-3 mt-2 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
      >
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p>
            {showingLastGood
              ? t(
                  'extensionTabs.frame.loadFailedKeptLastGood',
                  '{{value0}} failed to load. Showing the last version that loaded.',
                  { value0: title }
                )
              : t('extensionTabs.frame.loadFailed', '{{value0}} failed to load.', {
                  value0: title
                })}
          </p>
          <p className="mt-1 font-mono break-words whitespace-pre-wrap">{issue.message}</p>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onDismiss}
          aria-label={t('extensionTabs.frame.dismissLoadError', 'Dismiss')}
        >
          <X />
        </Button>
      </div>
    )
  }
  return (
    <div
      role="status"
      className="border-b border-border px-3 py-1.5 text-xs break-words text-muted-foreground"
    >
      {issue.source === 'extension'
        ? t('extensionTabs.frame.message', 'Message from {{value0}}: {{value1}}', {
            value0: title,
            value1: issue.message
          })
        : issue.message}
    </div>
  )
}

export function ExtensionReloadedNotice(): React.JSX.Element | null {
  const t = useTranslate()
  const [shown, setShown] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setShown(false), EXTENSION_RELOADED_NOTICE_MS)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div role="status" className="pointer-events-none absolute top-1.5 right-2 z-10">
      {shown ? (
        <span className="rounded-md border border-border bg-background px-1.5 py-0.5 text-2xs text-muted-foreground">
          {t('extensionTabs.frame.reloaded', 'Reloaded')}
        </span>
      ) : null}
    </div>
  )
}
