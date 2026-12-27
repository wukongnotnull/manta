import { createContext, useContext } from 'react'
import { CollapsedSidebarHeaderSpacer } from '@/app-shell/chrome/CollapsedSidebarHeaderSpacer'
import type { ChatDockLayout, DockZoneId } from './chat-dock-layout-state'

/** True while a dock zone, not the chat header, sits under the collapsed sidebar's floating controls. */
export const ChatDockCoversLeadingCornerContext = createContext(false)

/** The zone drawn in the surface's top-left corner, where the collapsed sidebar's controls float. */
export function dockLeadingCornerZone(
  layout: ChatDockLayout,
  expandedZone: DockZoneId | null
): DockZoneId | null {
  if (!layout.visible) {
    return null
  }
  return expandedZone ?? (layout.zones.top ? 'top' : layout.zones.left ? 'left' : null)
}

/** The chat header's clearance for the collapsed sidebar controls, dropped while a dock zone holds that corner. */
export function ChatHeaderSidebarSpacer({
  reserve,
  className
}: {
  reserve: boolean
  className?: string
}): React.JSX.Element | null {
  const covered = useContext(ChatDockCoversLeadingCornerContext)
  return reserve && !covered ? <CollapsedSidebarHeaderSpacer className={className} /> : null
}
