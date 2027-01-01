import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { getOverlayFocusOwners } from '@/lib/overlay-interaction/overlay-focus-ownership'
import { hasVisibleOverlayAboveSettings } from '@/lib/overlay-interaction/visible-overlay'
import { watchForSettingsDeepLinkTarget } from './settings-deep-link-target-watcher'

const SETTINGS_MODAL = '[data-settings-modal]'
const TABBABLE =
  'a[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable="true"]'

function isFocusLost(): boolean {
  const active = document.activeElement
  return !active || active === document.body || !active.isConnected
}

function isTabbable(element: HTMLElement): boolean {
  return (
    element.tabIndex >= 0 &&
    !element.matches(':disabled') &&
    element.closest('[inert]') === null &&
    element.checkVisibility({ visibilityProperty: true })
  )
}

function edgeTabbable(modal: HTMLElement, fromEnd: boolean): HTMLElement | undefined {
  const items = Array.from(modal.querySelectorAll<HTMLElement>(TABBABLE))
  return fromEnd ? items.findLast(isTabbable) : items.find(isTabbable)
}

function trapTab(event: KeyboardEvent): void {
  if (
    event.key !== 'Tab' ||
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  ) {
    return
  }
  const modal = document.querySelector<HTMLElement>(SETTINGS_MODAL)
  const active = document.activeElement
  if (!modal || !active) {
    return
  }
  const inside = modal.contains(active)
  // Portaled menus, dialogs and toasts keep their own Tab order.
  if (!inside && !isFocusLost() && !active.closest('#root')) {
    return
  }
  if (hasVisibleOverlayAboveSettings({ ignoreDismissed: true })) {
    return
  }
  const target = edgeTabbable(modal, event.shiftKey)
  if (!target) {
    return
  }
  if (inside) {
    const edge = edgeTabbable(modal, !event.shiftKey)
    const beyond =
      edge &&
      edge.compareDocumentPosition(active) &
        (event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING)
    if (active !== edge && !beyond) {
      return
    }
  }
  event.preventDefault()
  target.focus()
}

function controlLabel(element: Element): string {
  return element.getAttribute('aria-label') ?? element.textContent?.trim() ?? ''
}

function findHeading(content: HTMLElement): HTMLElement | undefined {
  return Array.from(content.querySelectorAll<HTMLElement>('h2')).find(
    (node) => node.checkVisibility() && !node.classList.contains('sr-only')
  )
}

function focusHeading(content: HTMLElement): void {
  const heading = findHeading(content)
  if (!heading) {
    content.focus({ preventScroll: true })
    return
  }
  heading.tabIndex = -1
  heading.classList.add('outline-none')
  heading.focus({ preventScroll: true })
}

/** Keeps Tab inside the Settings modal, returns focus on close, and re-homes it across sub-pages. */
export function useSettingsModalFocus(
  contentRef: RefObject<HTMLDivElement | null>,
  sectionId: string,
  subPage: string | null
): void {
  // Read during the first render, before the search field's autoFocus moves it.
  const [invoker] = useState(() => document.activeElement)

  useLayoutEffect(() => {
    const frame = document.querySelector<HTMLElement>('.app-shell-frame')
    if (!frame || frame.inert) {
      return
    }
    frame.inert = true
    return () => {
      frame.inert = false
    }
  }, [])

  useEffect(() => {
    document.addEventListener('keydown', trapTab)
    return () => {
      document.removeEventListener('keydown', trapTab)
      // Let the revealed surface claim focus first; this also skips StrictMode's replayed cleanup.
      requestAnimationFrame(() => {
        if (
          isFocusLost() &&
          !document.querySelector(SETTINGS_MODAL) &&
          invoker instanceof HTMLElement &&
          invoker.isConnected &&
          !invoker.closest('[inert]') &&
          getOverlayFocusOwners(invoker).length === 0
        ) {
          invoker.focus({ preventScroll: true })
        }
      })
    }
  }, [invoker])

  const lastFocused = useRef<HTMLElement | null>(null)
  const opener = useRef<string | null>(null)
  const previous = useRef({ sectionId, subPage })

  useEffect(() => {
    const remember = (event: FocusEvent): void => {
      if (event.target instanceof HTMLElement && contentRef.current?.contains(event.target)) {
        lastFocused.current = event.target
      }
    }
    document.addEventListener('focusin', remember)
    return () => document.removeEventListener('focusin', remember)
  }, [contentRef])

  useLayoutEffect(() => {
    const before = previous.current
    previous.current = { sectionId, subPage }
    const content = contentRef.current
    if (!content || (before.sectionId === sectionId && before.subPage === subPage)) {
      return
    }
    const sameSection = before.sectionId === sectionId
    const returning = sameSection && subPage === null ? opener.current : null
    if (!sameSection || subPage === null) {
      opener.current = null
    } else if (before.subPage === null) {
      opener.current = lastFocused.current ? controlLabel(lastFocused.current) : null
    }
    lastFocused.current = null
    if (!isFocusLost()) {
      return
    }
    const findTarget = (): HTMLElement | undefined =>
      returning
        ? Array.from(content.querySelectorAll<HTMLElement>(TABBABLE)).find(
            (node) => controlLabel(node) === returning && isTabbable(node)
          )
        : findHeading(content)
    const settle = (): void => {
      if (!isFocusLost()) {
        return
      }
      const row = returning ? findTarget() : undefined
      if (row) {
        row.focus()
      } else {
        focusHeading(content)
      }
    }
    // Lazy sections and async lists can mount the target after this commit.
    return watchForSettingsDeepLinkTarget({
      root: content,
      timeoutMs: 1000,
      cancelOnUserInput: true,
      isTargetPresent: () => !isFocusLost() || findTarget() !== undefined,
      onTargetPresent: settle,
      onTimeout: settle
    }).cancel
  }, [contentRef, sectionId, subPage])
}
