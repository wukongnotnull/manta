export type LeftTitlebarChromeLayoutInput = {
  showSidebar: boolean
  workspaceChromeActive: boolean
  stackedSidebarOpen: boolean
  creationLayoutActive: boolean
  sidebarOpen: boolean
}

export type LeftTitlebarChromeLayout = {
  shouldMount: boolean
  isFloating: boolean
}

export function resolveLeftTitlebarChromeLayout({
  showSidebar,
  workspaceChromeActive,
  stackedSidebarOpen,
  creationLayoutActive,
  sidebarOpen
}: LeftTitlebarChromeLayoutInput): LeftTitlebarChromeLayout {
  // With no full-width fallback titlebar, every sidebar-hosting view mounts the left header so a collapsed sidebar stays reopenable.
  const shouldMount =
    showSidebar || workspaceChromeActive || stackedSidebarOpen || creationLayoutActive
  return {
    shouldMount,
    isFloating: shouldMount && !sidebarOpen && !stackedSidebarOpen
  }
}
