import React, { Suspense } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useMediaQuery } from '@/hooks/use-media-query'
import type { Repo } from '../../../../../shared/repository/repo-types'

const ProjectPeek = lazy(() =>
  import('./ProjectPeek').then((module) => ({ default: module.ProjectPeek }))
)

const ICON_FOCUS_TARGET = 'button[aria-pressed][tabindex="0"]'

// The first open may finish loading after Radix has focused the empty popover.
function FocusIconAfterLateMount({
  contentRef
}: {
  contentRef: React.RefObject<HTMLDivElement | null>
}): null {
  React.useEffect(() => {
    const content = contentRef.current
    if (!content || document.activeElement !== content) {
      return
    }
    content.querySelector<HTMLElement>(ICON_FOCUS_TARGET)?.focus({ preventScroll: true })
  }, [contentRef])
  return null
}

// Why: the content portals out of the DOM but React still bubbles its events to the card underneath,
// which would select, drag, or rename the workspace on every edit click.
const stopPropagation = (event: React.SyntheticEvent): void => event.stopPropagation()

// Why: the popover portals to the end of the document, so native Tab order would leave it for the
// app chrome; keep keyboard focus cycling through the popover's own controls.
function cycleFocus(event: React.KeyboardEvent, root: HTMLElement | null): void {
  const focusables = root
    ? Array.from(
        root.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), [href]')
      )
    : []
  if (focusables.length === 0) {
    return
  }
  event.preventDefault()
  const active = document.activeElement
  const index = active instanceof HTMLElement ? focusables.indexOf(active) : -1
  const step = event.shiftKey ? -1 : 1
  const next = focusables[(index + step + focusables.length) % focusables.length]
  // Why: Radix's focus loop runs after this on the same keydown; moving first made it skip the last control.
  queueMicrotask(() => next?.focus())
}

/** Clicking a project's mark opens its card to change the icon. */
export function ProjectPeekPopover({
  repo,
  children,
  onOpenChange
}: {
  repo: Repo
  children: React.ReactElement
  onOpenChange?: (open: boolean) => void
}): React.JSX.Element {
  const narrow = useMediaQuery('(max-width: 639px)')
  const short = useMediaQuery('(max-height: 560px)')
  const [open, setOpenState] = React.useState(false)
  const setOpen = React.useCallback(
    (next: boolean) => {
      setOpenState(next)
      onOpenChange?.(next)
    },
    [onOpenChange]
  )

  const contentRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  // Why: some panes (terminals) stop pointerdown before Radix's outside-press listener sees it,
  // which would strand the popover; capture at the window so any outside press closes it.
  React.useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (
        target instanceof Node &&
        (contentRef.current?.contains(target) || triggerRef.current?.contains(target))
      ) {
        return
      }
      // Icon tooltips portal out of the card.
      if (target instanceof Element && target.closest('[data-radix-popper-content-wrapper]')) {
        return
      }
      setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    return () => window.removeEventListener('pointerdown', onPointerDown, true)
  }, [open, setOpen])

  const requestClose = React.useCallback(() => setOpen(false), [setOpen])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={triggerRef}
        asChild
        // Opening the card must not also select the workspace underneath.
        onClick={stopPropagation}
      >
        {children}
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        side={narrow ? 'bottom' : 'right'}
        align="start"
        sideOffset={8}
        scrollable={short}
        className="w-[296px] max-w-[calc(100vw-2rem)]"
        // Why: marks the popover as a row control so a host card's details hover stands down while it's used.
        data-activity-thread-control=""
        onOpenAutoFocus={(event) => {
          const icon = contentRef.current?.querySelector<HTMLElement>(ICON_FOCUS_TARGET)
          if (icon) {
            event.preventDefault()
            icon.focus({ preventScroll: true })
          }
        }}
        onPointerDown={stopPropagation}
        onPointerUp={stopPropagation}
        onMouseDown={stopPropagation}
        onMouseUp={stopPropagation}
        onClick={stopPropagation}
        onDoubleClick={stopPropagation}
        onContextMenu={stopPropagation}
        onKeyDown={(event) => {
          event.stopPropagation()
          if (event.key === 'Tab') {
            cycleFocus(event, contentRef.current)
          }
        }}
        onDragStart={stopPropagation}
      >
        {open ? (
          <Suspense fallback={null}>
            <ProjectPeek repo={repo} onRequestClose={requestClose} />
            <FocusIconAfterLateMount contentRef={contentRef} />
          </Suspense>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
