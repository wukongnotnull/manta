import { Fragment } from 'react'
import type React from 'react'
import { hasMacTrafficLights } from './app-window-chrome'
import type { AppChromeLayout } from './use-app-chrome-layout'

type LeftColumnLayout = Pick<
  AppChromeLayout,
  'showSidebar' | 'sidebarOpen' | 'leftTitlebarChromeLayout' | 'leftSidebarStyle' | 'isFullScreen'
>

/**
 * The workspace list column. Why one keyed slot when the header mounts: the list (its focus, local
 * state, and dialogs such as Workspace details with an unsaved draft, plus the Workspace Board) must survive view
 * changes, so it sits in the column's keyed viewport. With no header the list renders directly, which remounts it
 * once across the transition.
 */
export function AppShellLeftColumn({
  layout,
  list
}: {
  layout: LeftColumnLayout
  list: React.ReactNode
}): React.JSX.Element {
  const { shouldMount } = layout.leftTitlebarChromeLayout
  const listInColumn = layout.showSidebar && shouldMount
  const listDirect = layout.showSidebar && !shouldMount
  // macOS traffic lights overlay the column's top corner; the transparent pad keeps them off the list and doubles as a drag handle.
  const trafficLightPad =
    hasMacTrafficLights && !layout.isFullScreen && layout.sidebarOpen ? (
      <div key="traffic-light-pad" className="sidebar-traffic-light-pad" aria-hidden="true" />
    ) : null
  const column = listInColumn ? (
    // Remove the collapsed header from flex layout so panes reclaim the left edge.
    <div
      key="left-column"
      data-sidebar-tinted={layout.sidebarOpen && layout.leftSidebarStyle ? '' : undefined}
      className={`flex min-h-0 flex-col shrink-0${layout.sidebarOpen ? '' : ' relative w-0 overflow-visible'}`}
    >
      {trafficLightPad}
      {/* Keep a shrinkable flex viewport below the fixed header so the sidebar can scroll. */}
      <div key="worktree-list" className="flex min-h-0 flex-1">
        {list}
      </div>
    </div>
  ) : null
  return (
    <>
      {column}
      {listDirect ? <Fragment key="worktree-list-direct">{list}</Fragment> : null}
    </>
  )
}
