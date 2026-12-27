import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'

const EDGE_REVEAL_WIDTH_PX = 14
const CLOSE_DELAY_MS = 350
const CLOSE_ANIMATION_MS = 220

export type SidebarHoverRevealState = 'closed' | 'open' | 'closing'

/** Transient edge-hover reveal for the collapsed left sidebar; the persisted open state stays untouched. */
export function useSidebarHoverReveal({
  sidebarOpen,
  targetRef
}: {
  sidebarOpen: boolean
  targetRef: MutableRefObject<HTMLDivElement | null>
}): {
  state: SidebarHoverRevealState
  open: () => void
  scheduleClose: () => void
} {
  const [state, setState] = useState<SidebarHoverRevealState>('closed')
  const stateRef = useRef<SidebarHoverRevealState>('closed')
  const closeTimerRef = useRef<number | null>(null)
  const unmountTimerRef = useRef<number | null>(null)

  const clearCloseTimers = useCallback((): void => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current)
      unmountTimerRef.current = null
    }
  }, [])

  const open = useCallback((): void => {
    clearCloseTimers()
    if (!sidebarOpen) {
      stateRef.current = 'open'
      setState('open')
    }
  }, [clearCloseTimers, sidebarOpen])

  const scheduleClose = useCallback((): void => {
    if (stateRef.current !== 'open' || closeTimerRef.current !== null) {
      return
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      if (stateRef.current !== 'closed') {
        stateRef.current = 'closing'
        setState('closing')
      }
      unmountTimerRef.current = window.setTimeout(() => {
        unmountTimerRef.current = null
        if (stateRef.current === 'closing') {
          stateRef.current = 'closed'
          setState('closed')
        }
      }, CLOSE_ANIMATION_MS)
    }, CLOSE_DELAY_MS)
  }, [])

  useEffect(() => {
    if (!sidebarOpen) {
      return
    }
    clearCloseTimers()
    stateRef.current = 'closed'
    // oxlint-disable-next-line react-doctor/no-adjust-state-on-prop-change -- pinning replaces the transient hover session; the extra render ends it immediately.
    setState('closed')
  }, [clearCloseTimers, sidebarOpen])

  useEffect(() => clearCloseTimers, [clearCloseTimers])

  useEffect(() => {
    if (sidebarOpen) {
      return
    }

    const insideTarget = (event: PointerEvent): boolean => {
      const target = targetRef.current
      if (!target) {
        return false
      }
      const rect = target.getBoundingClientRect()
      return (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      )
    }

    const handlePointerMove = (event: PointerEvent): void => {
      const overFloatingControls =
        event.target instanceof Element &&
        event.target.closest('[data-sidebar-hover-hold]') !== null
      if (event.clientX <= EDGE_REVEAL_WIDTH_PX || insideTarget(event)) {
        open()
      } else if (overFloatingControls && stateRef.current !== 'closed') {
        open()
      } else {
        scheduleClose()
      }
    }

    document.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('blur', scheduleClose)
    return () => {
      document.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('blur', scheduleClose)
    }
  }, [open, scheduleClose, sidebarOpen, targetRef])

  return { state, open, scheduleClose }
}
