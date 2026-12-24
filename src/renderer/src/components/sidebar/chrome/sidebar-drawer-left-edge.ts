/** Where a drawer that opens beside the workspace list starts: right of the list when it is open. */
export function resolveSidebarDrawerLeftEdge({
  sidebarOpen,
  sidebarWidth
}: {
  sidebarOpen: boolean
  sidebarWidth: number
}): { left: number; leftCss: string } {
  const listLeftCss = `var(--workspace-sidebar-live-width, ${sidebarWidth}px)`
  if (!sidebarOpen) {
    return { left: 0, leftCss: '0px' }
  }
  return {
    left: sidebarWidth,
    leftCss: listLeftCss
  }
}
