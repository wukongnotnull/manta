import React from 'react'
import { RecoverableRenderErrorBoundary } from '@/components/error-boundaries/RecoverableRenderErrorBoundary'
import { LoadingMarker, SidebarLoadingBoundary } from './SidebarLoadingStatus'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import type { SidebarAgentsListProps } from '../activity/sidebar/SidebarAgentsList'

// Load the shared Activity badge/list pipeline after the sidebar shell.
const SidebarAgentsList = lazyWithPreload(() => import('../activity/sidebar/SidebarAgentsList'))

// The list also supplies the bell badge.
export function SidebarActivityBody(props: SidebarAgentsListProps): React.JSX.Element | null {
  const visible = props.active
  return (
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
  )
}
