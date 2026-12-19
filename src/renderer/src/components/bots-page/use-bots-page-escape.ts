import { useEffect } from 'react'
import { useAppStore } from '@/store/index'
import { hasVisibleOverlay } from '@/lib/overlay-interaction/visible-overlay'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { addAppKeyListener, removeAppKeyListener } from '@/lib/keyboard/app-keyboard-router'
import { isBotsHistoryEntry } from '@/store/slices/ui/bots-page-location'

/** Whether a position inside the page (the sentinel or a selection) sits behind the cursor. */
function hasEarlierBotsPageEntry(): boolean {
  const state = useAppStore.getState()
  for (let i = state.worktreeNavHistoryIndex - 1; i >= 0; i -= 1) {
    if (isBotsHistoryEntry(state.worktreeNavHistory[i])) {
      return true
    }
  }
  return false
}

/** The page's Escape contract, matching the Automations/Tasks pages: a field's own Escape
 *  behaviors win first, then Escape blurs the field, then it steps back inside the page —
 *  narrow detail to its list first — and only leaves when no in-page position is left. */
export function useBotsPageEscape({
  narrow,
  detailEntered,
  leaveDetail
}: {
  narrow: boolean
  detailEntered: boolean
  leaveDetail: () => void
}): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || event.defaultPrevented || isImeOwnedKeyboardEvent(event)) {
        return
      }
      // Dialogs, popovers and menus own their Escape; the composer consumes its own first.
      if (hasVisibleOverlay() || useAppStore.getState().activeModal !== 'none') {
        return
      }
      const target = event.target
      if (target instanceof Element) {
        if (target.getAttribute('data-escape-clears-value') === 'true') {
          return
        }
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          (target instanceof HTMLElement && target.isContentEditable) ||
          target.matches('[contenteditable="true"], [contenteditable=""]')
        ) {
          event.preventDefault()
          if (target instanceof HTMLElement) {
            target.blur()
          }
          return
        }
      }
      event.preventDefault()
      if (narrow && detailEntered) {
        leaveDetail()
        return
      }
      const state = useAppStore.getState()
      if (hasEarlierBotsPageEntry()) {
        state.goBackWorktree()
      } else {
        state.closeBotsPage()
      }
    }

    addAppKeyListener('keydown', onKeyDown)
    return () => removeAppKeyListener('keydown', onKeyDown)
  }, [narrow, detailEntered, leaveDetail])
}
