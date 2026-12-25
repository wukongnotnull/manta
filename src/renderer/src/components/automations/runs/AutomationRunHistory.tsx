import React, { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { cn } from '@/lib/class-names'
import type { AutomationRun } from '../../../../../shared/automations/history/automation-run'
import type { Worktree } from '../../../../../shared/worktree/types'
import { getAutomationUsageStatusLabel } from './automation-usage-model'
import { AutomationRunStatusLabel } from './AutomationRunStatusDot'
import { formatAutomationCost } from './automation-usage-model'
import { formatAutomationRunLabel } from './automation-run-identity-label'
import { formatAutomationDateTime } from '../automation-page-parts'
import { getAutomationRunListedAt } from '../../../../../shared/automations/history/automation-run'
import { automationRunOccurrenceLabel, isAutomationRunFolded } from './automation-run-occurrences'
import { getAutomationRunWorkspaceDisplay } from './automation-run-workspace-display'
import { useRevealAutomationRun } from './use-reveal-automation-run'
import { AutomationOwnerConflictNotice } from '../hosts/AutomationOwnerConflictNotice'
import type { AutomationActionNotice } from '../hosts/automation-row-action-dispatch'
import type { AutomationHostRecoveryAction } from '../hosts/automation-host-status-descriptors'
import {
  getAutomationRunHistoryArrowTarget,
  isAutomationRunHistoryArrowKey,
  shouldHandleAutomationRunHistoryKey
} from './automation-run-history-keyboard-navigation'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'

// Card height plus its gap; only folded occurrence text adds a line.
const RUN_ROW_HEIGHT_PX = 76
const RUN_ROW_OCCURRENCE_LINE_PX = 20
const RUN_ROW_OVERSCAN = 10
// Seed viewport geometry because first paint and happy-dom report zero height, which would mount no rows.
const RUNS_VIEWPORT_INITIAL_RECT = { width: 1024, height: 600 }

type AutomationRunHistoryProps = {
  runs: AutomationRun[]
  automationId: string
  worktreeMap: ReadonlyMap<string, Worktree>
  /** Set when the history read failed; the runs below are unknown, not zero. */
  notice?: AutomationActionNotice | null
  onRecoverHistory?: (action: AutomationHostRecoveryAction) => void
  onOpenRun: (run: AutomationRun) => void
}

/** "16 runs · 12 completed": the summary under an automation's Runs title. */
export function formatAutomationRunCountSummary(
  runs: readonly Pick<AutomationRun, 'status'>[],
  t: ReturnType<typeof useTranslate>
): string {
  const completed = runs.filter((run) => run.status === 'completed').length
  return t(
    'auto.components.automations.runHistory.runCountSummary',
    '{{count}} runs · {{completed}} completed',
    { count: runs.length, completed, defaultValue_one: '{{count}} run · {{completed}} completed' }
  )
}

export function AutomationRunHistory({
  runs,
  automationId,
  worktreeMap,
  notice,
  onRecoverHistory,
  onOpenRun
}: AutomationRunHistoryProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const containerRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const rowsRef = useRef<HTMLDivElement>(null)
  // Offset virtual coordinates/scrollToIndex by the sticky header height.
  const [scrollMargin, setScrollMargin] = useState(0)
  const [selectedRunState, setSelectedRunState] = useState<{
    automationId: string
    runId: string | null
  }>(() => ({
    automationId,
    runId: null
  }))

  const selectedRunId =
    selectedRunState.automationId === automationId ? selectedRunState.runId : null
  const selectedIndex = selectedRunId ? runs.findIndex((run) => run.id === selectedRunId) : -1
  const selectedRun = (selectedIndex >= 0 ? runs[selectedIndex] : undefined) ?? runs[0] ?? null

  // Keep both callbacks stable: virtual-core memoizes measurements via getItemKey, and inline estimates rewalk uncached history each render.
  const estimateRunRowSize = useCallback(
    (index: number): number => {
      const run = runs[index]
      // Check folding without formatting labels/dates for every unmounted run.
      return run && isAutomationRunFolded(run)
        ? RUN_ROW_HEIGHT_PX + RUN_ROW_OCCURRENCE_LINE_PX
        : RUN_ROW_HEIGHT_PX
    },
    [runs]
  )
  const getRunRowKey = useCallback(
    (index: number): string | number => runs[index]?.id ?? index,
    [runs]
  )

  const virtualizer = useVirtualizer({
    count: runs.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: estimateRunRowSize,
    overscan: RUN_ROW_OVERSCAN,
    initialRect: RUNS_VIEWPORT_INITIAL_RECT,
    getItemKey: getRunRowKey,
    scrollMargin,
    // Inset top-aligned rows below the sticky header.
    scrollPaddingStart: scrollMargin,
    useFlushSync: false
  })

  useRevealAutomationRun(
    (runId) => runs.findIndex((run) => run.id === runId),
    (index) => {
      // The returned-to run becomes the current row, so arrow keys continue from it.
      const run = runs[index]
      if (run) {
        setSelectedRunState((current) =>
          current.automationId === automationId && current.runId === run.id
            ? current
            : { automationId, runId: run.id }
        )
      }
      virtualizer.scrollToIndex(index, { align: 'auto' })
    }
  )

  // Track the rows’ header offset across zoom/font changes.
  useLayoutEffect(() => {
    const rows = rowsRef.current
    const scrollElement = scrollRef.current
    if (!rows || !scrollElement) {
      return
    }
    const measure = (): void => {
      const next = Math.round(
        rows.getBoundingClientRect().top -
          scrollElement.getBoundingClientRect().top +
          scrollElement.scrollTop
      )
      setScrollMargin((current) => (current === next ? current : next))
    }
    measure()
  }, [])

  const findRunRow = React.useCallback(
    (runId: string): HTMLElement | null =>
      containerRef.current?.querySelector<HTMLElement>(`[data-automation-run-id="${runId}"]`) ??
      null,
    []
  )

  // Keep one window listener; refs supply current runs/selection across page renders.
  const keyboardInputRef = useRef({ runs, selectedRun, automationId, notice, onOpenRun })
  React.useEffect(() => {
    keyboardInputRef.current = { runs, selectedRun, automationId, notice, onOpenRun }
  })
  const pendingFocusRunIdRef = useRef<string | null>(null)

  // Drop pending focus for removed runs so their later reappearance cannot steal focus.
  React.useEffect(() => {
    const pendingRunId = pendingFocusRunIdRef.current
    if (pendingRunId && !runs.some((run) => run.id === pendingRunId)) {
      pendingFocusRunIdRef.current = null
    }
  }, [runs])

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const input = keyboardInputRef.current
      if (input.runs.length === 0 || input.notice || !shouldHandleAutomationRunHistoryKey(event)) {
        return
      }

      if (event.key === 'Enter') {
        if (input.selectedRun) {
          event.preventDefault()
          input.onOpenRun(input.selectedRun)
        }
        return
      }

      if (isAutomationRunHistoryArrowKey(event.key)) {
        const targetRun = getAutomationRunHistoryArrowTarget({
          runs: input.runs,
          selectedRunId: input.selectedRun?.id ?? null,
          key: event.key
        })
        if (targetRun) {
          event.preventDefault()
          setSelectedRunState({ automationId: input.automationId, runId: targetRun.id })
          // Enter follows focused controls; defer focus until scrolling mounts the selected row.
          pendingFocusRunIdRef.current = targetRun.id
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  React.useEffect(() => {
    if (selectedIndex >= 0) {
      virtualizer.scrollToIndex(selectedIndex, { align: 'auto' })
    }
  }, [selectedIndex, virtualizer])

  // Check every render because scrolling may mount the pending focus target on a later pass.
  React.useEffect(() => {
    const pendingRunId = pendingFocusRunIdRef.current
    if (!pendingRunId) {
      return
    }
    const element = findRunRow(pendingRunId)
    if (element) {
      pendingFocusRunIdRef.current = null
      element.focus?.({ preventScroll: true })
    }
  })

  return (
    <div ref={containerRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div ref={scrollRef} className="scrollbar-sleek min-h-0 flex-1 overflow-auto pt-2.5">
          <div
            ref={rowsRef}
            className="relative w-full"
            style={{ height: virtualizer.getTotalSize() }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const run = runs[virtualRow.index]
              if (!run) {
                return null
              }
              const runWorktree = run.workspaceId ? (worktreeMap.get(run.id) ?? null) : null
              const workspaceLabel = getAutomationRunWorkspaceDisplay(
                {
                  run,
                  worktree: runWorktree
                },
                t
              )
              const usageLabel = getAutomationUsageStatusLabel(run.usage, t, intlLocale)
              const occurrenceLabel = automationRunOccurrenceLabel(run, t, intlLocale)
              return (
                <div
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  ref={virtualizer.measureElement}
                  className="absolute left-0 top-0 w-full pb-2.5"
                  style={{ transform: `translateY(${virtualRow.start - scrollMargin}px)` }}
                >
                  {/* oxlint-disable-next-line manta/shared-controls -- run rows are full-width composite cards (status, title, timing) in a virtualized list, not shared button treatments. */}
                  <button
                    type="button"
                    data-automation-run-id={run.id}
                    data-current={selectedRun?.id === run.id}
                    aria-current={selectedRun?.id === run.id || undefined}
                    className={cn(
                      'flex w-full min-w-0 items-center gap-3 rounded-[10px] border border-border bg-card px-3.5 py-3 text-left transition-colors hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      selectedRun?.id === run.id && 'border-foreground/30'
                    )}
                    onClick={() => {
                      setSelectedRunState({ automationId, runId: run.id })
                      onOpenRun(run)
                    }}
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[13.5px] font-medium">
                        {formatAutomationRunLabel(run, t, intlLocale)}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {[
                          formatAutomationDateTime(getAutomationRunListedAt(run), t, intlLocale),
                          workspaceLabel.muted ? null : workspaceLabel.rowLabel
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      {occurrenceLabel ? (
                        <span
                          data-testid="automation-run-occurrences"
                          className="truncate text-xs text-foreground"
                        >
                          {occurrenceLabel}
                        </span>
                      ) : null}
                    </span>
                    {run.usage?.estimatedCostUsd != null ? (
                      <span
                        className="shrink-0 text-xs tabular-nums text-muted-foreground"
                        title={usageLabel}
                      >
                        {formatAutomationCost(run.usage.estimatedCostUsd, t)}
                      </span>
                    ) : null}
                    <AutomationRunStatusLabel status={run.status} className="shrink-0" />
                  </button>
                </div>
              )
            })}
          </div>
          {notice ? (
            <div className="grid gap-2 px-3 py-6" data-testid="automation-run-history-failure">
              <p className="text-center text-sm text-foreground">
                {t(
                  'auto.components.automations.AutomationRunHistory.historyUnavailable',
                  'Run history is unavailable from this host. This does not mean the automation failed or has no runs.'
                )}
              </p>
              <AutomationOwnerConflictNotice notice={notice} onRecover={onRecoverHistory} />
            </div>
          ) : runs.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-muted-foreground">
              {t('auto.components.automations.AutomationRunHistory.402651bfb6', 'No runs yet.')}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
