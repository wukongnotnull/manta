import { useEffect, type RefObject } from 'react'
import { getShortcutPlatform } from '@/lib/keyboard/shortcut-platform'
import { useAppStoreKey } from '@/store/use-app-store-keys'

export function useSidePanelFileTreeShortcut({
  enabled,
  panelRef,
  onToggle
}: {
  enabled: boolean
  panelRef: RefObject<HTMLDivElement | null>
  onToggle: () => void
}): void {
  const activeModal = useAppStoreKey('activeModal')

  useEffect(() => {
    if (!enabled) {
      return
    }
    const isMac = getShortcutPlatform() === 'darwin'
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || activeModal !== null) {
        return
      }
      const modMatch = isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
      if (!modMatch || !event.shiftKey || event.altKey || event.key.toLowerCase() !== 'y') {
        return
      }
      // On Linux/Windows Mod+Shift+Y is bound to view.plugins globally; only intercept when this panel has focus.
      if (!isMac && !panelRef.current?.contains(document.activeElement)) {
        return
      }
      event.preventDefault()
      onToggle()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeModal, enabled, onToggle, panelRef])
}
