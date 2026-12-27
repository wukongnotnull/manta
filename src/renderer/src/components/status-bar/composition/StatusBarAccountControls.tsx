import { Warning as TriangleAlert } from '@phosphor-icons/react'
import React from 'react'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useAppStore } from '../../../store/index'
import { selectCodexRestartStatusSummary } from '../accounts/codex-restart-status-summary'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

export function CodexRestartStatusPrompt({
  standalone = false
}: {
  standalone?: boolean
} = {}): React.JSX.Element | null {
  const t = useTranslate()
  const staleCodexStatus = useAppStore(selectCodexRestartStatusSummary)
  const queuePaneAccountRestarts = appStoreActions.queuePaneAccountRestarts

  if (staleCodexStatus.staleTabCount === 0) {
    return null
  }

  const restartLabel =
    staleCodexStatus.staleSessionCount === 1
      ? t('auto.components.status.bar.StatusBar.6cd6650b4c', 'Restart Session')
      : t('auto.components.status.bar.StatusBar.cd9d7b40ff', 'Restart {{value0}} Sessions', {
          value0: staleCodexStatus.staleSessionCount
        })

  return (
    <div className="mx-1 mb-1 flex items-center gap-2 rounded-md border border-status-warning-border bg-status-warning-background px-2 py-1.5">
      <TriangleAlert aria-hidden className="size-3.5 shrink-0 text-status-warning-text" />
      <div className="min-w-0 flex-1 text-xs font-medium text-status-warning-text">
        {/* Why: notices are per-PTY-session but restart is per-pane; show both counts so split panes don't look wrong. */}
        {t(
          'auto.components.status.bar.StatusBar.staleCodexSessions',
          '{{count}} Codex sessions are still on the old account.',
          {
            count: staleCodexStatus.staleSessionCount,
            defaultValue_one: '{{count}} Codex session is still on the old account.'
          }
        )}
        {staleCodexStatus.staleWorktreeCount > 1 ? (
          <span className="mt-0.5 block text-2xs font-normal text-muted-foreground">
            {t(
              'auto.components.status.bar.StatusBar.59c6e7b4e0',
              'Visible sessions restart now. Others restart when their worktree becomes active.'
            )}
          </span>
        ) : null}
      </div>
      {standalone ? (
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="shrink-0"
          onClick={() => queuePaneAccountRestarts(staleCodexStatus.stalePtyIds, 'codex')}
        >
          {restartLabel}
        </Button>
      ) : (
        <DropdownMenuItem
          asChild
          onSelect={(event) => {
            event.preventDefault()
            queuePaneAccountRestarts(staleCodexStatus.stalePtyIds, 'codex')
          }}
        >
          <Button type="button" variant="outline" size="xs" className="shrink-0">
            {restartLabel}
          </Button>
        </DropdownMenuItem>
      )}
    </div>
  )
}

export function AccountRuntimeToggle<TGroup extends { key: string; label: string }>({
  groups,
  value,
  onChange,
  ariaLabel
}: {
  groups: TGroup[]
  value: string
  onChange: (group: TGroup) => void
  ariaLabel: string
}): React.JSX.Element | null {
  if (groups.length <= 1) {
    return null
  }

  return (
    <div className="px-2 pt-2">
      <SegmentedControl
        ariaLabel={ariaLabel}
        equalWidth
        size="sm"
        value={value}
        options={groups.map((group) => ({
          value: group.key,
          label: <span className="block truncate">{group.label}</span>
        }))}
        onChange={(key) => {
          const group = groups.find((item) => item.key === key)
          if (group) {
            onChange(group)
          }
        }}
      />
    </div>
  )
}
