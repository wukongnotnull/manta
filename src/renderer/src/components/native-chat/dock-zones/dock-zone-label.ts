import type { DockZoneId } from './chat-dock-layout-state'

export function dockZoneLabel(
  t: (key: string, fallback: string) => string,
  zone: DockZoneId
): string {
  switch (zone) {
    case 'left':
      return t('components.native-chat.dockZones.zone.left', 'Left')
    case 'right':
      return t('components.native-chat.dockZones.zone.right', 'Right')
    case 'top':
      return t('components.native-chat.dockZones.zone.top', 'Top')
    case 'bottom':
      return t('components.native-chat.dockZones.zone.bottom', 'Bottom')
    case 'side':
      return t('components.native-chat.dockZones.zone.side', 'Side panel')
  }
}
