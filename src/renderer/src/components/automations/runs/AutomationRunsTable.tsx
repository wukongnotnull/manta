import { RailPageScroll } from '@/components/rail-page/RailPage'
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Spinner as Loader2 } from '@phosphor-icons/react'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { Worktree } from '../../../../../shared/worktree/types'
import { getAutomationRunListedAt } from '../../../../../shared/automations/history/automation-run'
import type { AutomationRunsDashboardEntry } from './automation-runs-dashboard-model'
import { getAutomationRunWorkspaceDisplay } from './automation-run-workspace-display'
import { formatAutomationDateTime } from '../automation-page-parts'
import { formatAutomationCost } from './automation-usage-model'
import { AutomationRunStatusLabel } from './AutomationRunStatusDot'
import { useRevealAutomationRun } from './use-reveal-automation-run'
import { automationRunFocusKey } from './automations-reveal-run'

const RUN_ROW_HEIGHT_PX = 68
const RUN_ROW_OVERSCAN = 10
const RUNS_VIEWPORT_INITIAL_RECT = { width: 1024, height: 600 }

function AutomationRunCard({
  entry,
  worktree,
  onOpenRun
}: {
  entry: AutomationRunsDashboardEntry
  worktree: Worktree | null
  onOpenRun: (entry: AutomationRunsDashboardEntry) => void
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const workspace = getAutomationRunWorkspaceDisplay(
    { run: entry.run, worktree: entry.run.workspaceId ? worktree : null },
    t
  )
  const description = [
    formatAutomationDateTime(getAutomationRunListedAt(entry.run), t, intlLocale),
    workspace.muted ? null : workspace.rowLabel
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    // oxlint-disable-next-line manta/shared-controls -- run rows are full-width composite cards (status, title, timing), not shared button treatments.
    <button
      type="button"
      data-testid="automation-runs-row"
      data-automation-run-id={entry.run.id}
      data-automation-run-key={automationRunFocusKey(entry.row.key, entry.run.id)}
      className="flex w-full min-w-0 items-center gap-3 rounded-[10px] border border-border bg-card px-3.5 py-3 text-left transition-colors hover:border-foreground/20 focus-visible:outline-none focus-visible:shadow-control-focus"
      onClick={() => onOpenRun(entry)}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[13.5px] font-medium">{entry.row.automation.name}</span>
        <span className="truncate text-xs text-muted-foreground">{description}</span>
      </span>
      {entry.run.estimatedCostUsd != null ? (
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
          {formatAutomationCost(entry.run.estimatedCostUsd, t)}
        </span>
      ) : null}
      <AutomationRunStatusLabel status={entry.run.status} className="shrink-0" />
    </button>
  )
}

export function AutomationRunsTable({
  entries,
  loading,
  hasMore,
  onLoadMore,
  onOpenRun,
  worktreeForRun
}: {
  entries: readonly AutomationRunsDashboardEntry[]
  loading: boolean
  hasMore: boolean
  onLoadMore: () => void
  onOpenRun: (entry: AutomationRunsDashboardEntry) => void
  /** The live workspace a run launched, if it still exists. */
  worktreeForRun: (entry: AutomationRunsDashboardEntry) => Worktree | null
}): React.JSX.Element {
  const t = useTranslate()
  const scrollRef = useRef<HTMLDivElement>(null)
  const rowsRef = useRef<HTMLDivElement>(null)
  const [scrollMargin, setScrollMargin] = useState(0)
  const loadMoreRequestedRef = useRef(false)
  useEffect(() => {
    if (!loading) {
      loadMoreRequestedRef.current = false
    }
  }, [loading])
  const hasEntries = entries.length > 0
  useLayoutEffect(() => {
    const rows = rowsRef.current
    const scrollElement = scrollRef.current
    if (!hasEntries || !rows || !scrollElement) {
      return
    }
    const next = Math.round(
      rows.getBoundingClientRect().top -
        scrollElement.getBoundingClientRect().top +
        scrollElement.scrollTop
    )
    setScrollMargin((current) => (current === next ? current : next))
  }, [hasEntries])
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => RUN_ROW_HEIGHT_PX,
    overscan: RUN_ROW_OVERSCAN,
    initialRect: RUNS_VIEWPORT_INITIAL_RECT,
    getItemKey: useCallback((index: number) => entries[index]?.key ?? index, [entries]),
    scrollMargin,
    scrollPaddingStart: scrollMargin,
    useFlushSync: false
  })
  useRevealAutomationRun(
    // Why: the same run id can appear under two hosts; the qualified key picks the right row.
    (runId, runKey) =>
      entries.findIndex((entry) =>
        runKey
          ? automationRunFocusKey(entry.row.key, entry.run.id) === runKey
          : entry.run.id === runId
      ),
    (index) => virtualizer.scrollToIndex(index, { align: 'auto' })
  )

  return (
    <div className="flex min-h-[15rem] flex-1 flex-col overflow-hidden">
      <RailPageScroll
        ref={scrollRef}
        className="scrollbar-sleek flex min-h-0 flex-1 flex-col overflow-auto pt-2.5"
        onScroll={(event) => {
          const { clientHeight, scrollHeight, scrollTop } = event.currentTarget
          const nearEnd = scrollHeight - scrollTop - clientHeight < RUN_ROW_HEIGHT_PX * 10
          if (hasMore && !loading && nearEnd && !loadMoreRequestedRef.current) {
            loadMoreRequestedRef.current = true
            onLoadMore()
          }
        }}
      >
        {loading && entries.length === 0 ? (
          <div className="flex min-h-0 flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {t('auto.components.automations.AutomationRunsDashboard.loading', 'Loading runs…')}
          </div>
        ) : entries.length === 0 ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 px-6 text-center">
            <div className="text-sm font-medium">
              {t('auto.components.automations.AutomationRunsDashboard.noRuns', 'No runs yet')}
            </div>
            <div className="text-xs text-muted-foreground">
              {t(
                'auto.components.automations.AutomationRunsDashboard.emptyDescription',
                'Runs appear here after an automation is triggered.'
              )}
            </div>
          </div>
        ) : (
          <div
            ref={rowsRef}
            className="relative w-full shrink-0"
            style={{ height: virtualizer.getTotalSize() }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const entry = entries[virtualRow.index]
              if (!entry) {
                return null
              }
              return (
                <div
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  ref={virtualizer.measureElement}
                  className="absolute left-0 top-0 w-full pb-2.5"
                  style={{ transform: `translateY(${virtualRow.start - scrollMargin}px)` }}
                >
                  <AutomationRunCard
                    entry={entry}
                    worktree={worktreeForRun(entry)}
                    onOpenRun={onOpenRun}
                  />
                </div>
              )
            })}
          </div>
        )}
      </RailPageScroll>
    </div>
  )
}
