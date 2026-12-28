import React from 'react'
import { cn } from '@/lib/class-names'
import { ResizeHandlePill } from '@/components/pane-resize/ResizeHandlePill'

// Why: start on the divider pixel so pointing at the visible seam resizes instead of scrolling the list.
export const WORKTREE_SIDEBAR_RESIZE_HANDLE_CLASS_NAME =
  'group peer absolute -right-[9px] top-0 z-20 h-full w-[9px] cursor-col-resize'
// Why: an open drawer covers the outer side of the seam, so keep the inner overlap wide enough to grab.
const WORKTREE_SIDEBAR_RESIZE_HANDLE_UNDER_DRAWER_CLASS_NAME = '-right-1.5 w-3'

export function SidebarResizeSeam({
  drawerCoversSeam,
  isResizing = false,
  statusBarVisible = false,
  onResizeStart
}: {
  drawerCoversSeam: boolean
  isResizing?: boolean
  statusBarVisible?: boolean
  onResizeStart: (event: React.MouseEvent) => void
}): React.JSX.Element {
  return (
    <div
      data-sidebar-resize-handle=""
      data-dragging={isResizing ? 'true' : undefined}
      className={cn(
        WORKTREE_SIDEBAR_RESIZE_HANDLE_CLASS_NAME,
        drawerCoversSeam && WORKTREE_SIDEBAR_RESIZE_HANDLE_UNDER_DRAWER_CLASS_NAME
      )}
      onMouseDown={onResizeStart}
    >
      <ResizeHandlePill
        orientation="vertical"
        active={isResizing}
        // Center horizontally on the adjacent pane's 1px border-left and vertically on the full window (50vh).
        className={cn(
          drawerCoversSeam ? 'left-[calc(50%+0.5px)]' : 'left-[0.5px]',
          'top-auto translate-y-1/2',
          statusBarVisible ? 'bottom-[calc(50vh-24px)]' : 'bottom-[50vh]'
        )}
      />
    </div>
  )
}
