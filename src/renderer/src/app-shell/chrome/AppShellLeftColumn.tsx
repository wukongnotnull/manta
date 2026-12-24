import { Fragment } from 'react'
import type React from 'react'
import type { AppChromeLayout } from './use-app-chrome-layout'

type LeftColumnLayout = Pick<
  AppChromeLayout,
  'showSidebar' | 'sidebarOpen' | 'leftTitlebarChromeLayout' | 'leftSidebarStyle'
>

/**
 * The left titlebar and the workspace list. Why one keyed slot when the header mounts: the list (its focus, local
 * state, and dialogs such as Workspace details with an unsaved draft, plus the Workspace Board) must survive view
 * changes, so it sits in the column's keyed viewport. With no header the list renders directly, which remounts it
 * once across the transition.
 */
export function AppShellLeftColumn({
  layout,
  titlebarLeftControls,
  list
}: {
  layout: LeftColumnLayout
  titlebarLeftControls: React.ReactNode
  list: React.ReactNode
}): React.JSX.Element {
  const { shouldMount, isFloating } = layout.leftTitlebarChromeLayout
  const listInColumn = layout.showSidebar && shouldMount
  const listDirect = layout.showSidebar && !shouldMount
  const header = listInColumn ? (
    <div
      key="titlebar-left"
      // The floating header covers the center border; restore the seam and size to its own controls.
      className={`titlebar-left${
        isFloating
          ? ' titlebar-left-floating absolute top-0 left-0 z-10 w-max border-r border-border'
          : ''
      }`}
      style={{
        // Why: custom sidebar appearances are scoped to the sidebar root; mirror those vars onto the header in the same left-column panel.
        ...(layout.sidebarOpen ? layout.leftSidebarStyle : undefined),
        // Why: size from the wrapper's live width so the header tracks in-flight drag resizes (persisted to Zustand only on mouseup).
        width: layout.sidebarOpen ? '100%' : undefined
      }}
    >
      {titlebarLeftControls}
    </div>
  ) : null
  const column = listInColumn ? (
    // Remove the collapsed header from flex layout so panes reclaim the left edge.
    <div
      key="left-column"
      data-sidebar-tinted={layout.sidebarOpen && layout.leftSidebarStyle ? '' : undefined}
      className={`flex min-h-0 flex-col shrink-0${layout.sidebarOpen ? '' : ' relative w-0 overflow-visible'}`}
    >
      {header}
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
