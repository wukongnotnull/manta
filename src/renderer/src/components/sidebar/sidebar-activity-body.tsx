import React, { useMemo, useState } from 'react'
import { RecoverableRenderErrorBoundary } from '@/components/error-boundaries/RecoverableRenderErrorBoundary'
import { ActivityThreadCollapseContext } from '@/components/activity/thread-list/activity-thread-collapse-context'
import { LoadingMarker, SidebarLoadingBoundary } from './SidebarLoadingStatus'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import type { SidebarAgentsListProps } from '../activity/sidebar/SidebarAgentsList'

// Load the shared Activity badge/list pipeline after the sidebar shell.
const SidebarAgentsList = lazyWithPreload(() => import('../activity/sidebar/SidebarAgentsList'))

// The list also supplies the bell badge.
export function SidebarActivityBody(props: SidebarAgentsListProps): React.JSX.Element | null {
  const visible = props.active
  // Retain collapse state across Agents-list unmounts.
  const [collapsedGroupKeys, setCollapsedGroupKeys] = useState<ReadonlySet<string>>(() => new Set())
  const collapseState = useMemo(
    () => ({
      collapsedGroupKeys,
      onToggleGroupCollapse: (groupKey: string) =>
        setCollapsedGroupKeys((prev) => {
          const next = new Set(prev)
          if (next.has(groupKey)) {
            next.delete(groupKey)
          } else {
            next.add(groupKey)
          }
          return next
        })
    }),
    [collapsedGroupKeys]
  )
  return (
    <ActivityThreadCollapseContext.Provider value={collapseState}>
      <RecoverableRenderErrorBoundary
        boundaryId="sidebar.activity"
        surface="sidebar"
        resetKey={visible}
        reportAsCrash={visible}
        fallback={visible ? undefined : () => null}
      >
        <SidebarLoadingBoundary section="activity">
          <SidebarAgentsList.WithFallback
            {...props}
            visible={visible}
            recoveryEnabled={visible}
            fallback={visible ? <LoadingMarker /> : null}
          />
        </SidebarLoadingBoundary>
      </RecoverableRenderErrorBoundary>
    </ActivityThreadCollapseContext.Provider>
  )
}
