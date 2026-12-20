import { useCallback, useEffect, useId, useRef, type KeyboardEvent, type RefObject } from 'react'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'

const ENABLED_OPTION_SELECTOR = '[role="option"]:not(:disabled):not([aria-disabled="true"])'
const FILTERED_OPTION_SELECTOR = `[data-picker-filtered-options] ${ENABLED_OPTION_SELECTOR}`
const HIGHLIGHT_ATTR = 'data-picker-highlighted'

function getOptions(container: HTMLElement, preferFiltered: boolean): HTMLButtonElement[] {
  if (preferFiltered) {
    const filtered = Array.from(
      container.querySelectorAll<HTMLButtonElement>(FILTERED_OPTION_SELECTOR)
    )
    if (filtered.length > 0 || container.querySelector('[data-picker-filtered-options]')) {
      return filtered
    }
  }
  return Array.from(container.querySelectorAll<HTMLButtonElement>(ENABLED_OPTION_SELECTOR))
}

function clearHighlights(container: HTMLElement): void {
  for (const el of container.querySelectorAll<HTMLElement>(`[${HIGHLIGHT_ATTR}]`)) {
    el.removeAttribute(HIGHLIGHT_ATTR)
  }
}

function resolveNextIndex(
  key: string,
  currentIndex: number,
  count: number,
  allowHomeEnd: boolean
): number | null {
  if (count === 0) {
    return null
  }
  switch (key) {
    case 'ArrowDown':
      return currentIndex < 0 ? 0 : Math.min(count - 1, currentIndex + 1)
    case 'ArrowUp':
      return currentIndex < 0 ? count - 1 : Math.max(0, currentIndex - 1)
    case 'Home':
      return allowHomeEnd ? 0 : null
    case 'End':
      return allowHomeEnd ? count - 1 : null
    default:
      return null
  }
}

/** Keyboard navigation for popover picker listboxes (searchable or plain). */
export function usePickerListboxNavigation({
  open = true,
  query = '',
  optionCount
}: {
  open?: boolean
  query?: string
  optionCount?: number
} = {}): {
  containerRef: RefObject<HTMLDivElement | null>
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void
  onPointerMove: () => void
} {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const idPrefix = useId()
  const highlightedIndexRef = useRef<number>(-1)

  const applyHighlight = useCallback(
    (container: HTMLElement, options: readonly HTMLButtonElement[], index: number): void => {
      clearHighlights(container)
      const target = index >= 0 ? options[index] : undefined
      const input = container.querySelector<HTMLInputElement>('input')
      if (!target) {
        highlightedIndexRef.current = -1
        input?.removeAttribute('aria-activedescendant')
        return
      }
      if (!target.id) {
        target.id = `${idPrefix}-opt-${index}`
      }
      target.setAttribute(HIGHLIGHT_ATTR, 'true')
      highlightedIndexRef.current = index
      if (input) {
        input.setAttribute('aria-activedescendant', target.id)
      }
      target.scrollIntoView({ block: 'nearest' })
    },
    [idPrefix]
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }
    if (!open) {
      clearHighlights(container)
      highlightedIndexRef.current = -1
      return
    }
    const trimmed = query.trim()
    if (trimmed.length > 0) {
      const options = getOptions(container, true)
      applyHighlight(container, options, options.length > 0 ? 0 : -1)
    } else {
      applyHighlight(container, [], -1)
    }
  }, [applyHighlight, open, optionCount, query])

  const onPointerMove = useCallback(() => {
    const container = containerRef.current
    if (!container || highlightedIndexRef.current < 0) {
      return
    }
    applyHighlight(container, [], -1)
  }, [applyHighlight])

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return
      }
      if (isImeOwnedKeyboardEvent(event)) {
        return
      }
      const container = containerRef.current
      if (!container) {
        return
      }
      const isInput = event.target instanceof HTMLInputElement
      const preferFiltered = isInput && query.trim().length > 0
      const options = getOptions(container, preferFiltered)

      if (isInput && event.key === 'Enter') {
        if (options.length === 0) {
          return
        }
        event.preventDefault()
        const active =
          highlightedIndexRef.current >= 0 ? options[highlightedIndexRef.current] : undefined
        const selected = options.find((el) => el.getAttribute('aria-selected') === 'true')
        const target = active ?? (preferFiltered ? options[0] : (selected ?? options[0]))
        target?.click()
        return
      }

      if (isInput) {
        const nextIndex = resolveNextIndex(
          event.key,
          highlightedIndexRef.current,
          options.length,
          false
        )
        if (nextIndex === null) {
          return
        }
        event.preventDefault()
        applyHighlight(container, options, nextIndex)
        return
      }

      const activeElement = document.activeElement
      const focusedIndex =
        activeElement instanceof HTMLButtonElement ? options.indexOf(activeElement) : -1
      const currentIndex =
        focusedIndex >= 0
          ? focusedIndex
          : options.findIndex((el) => el.getAttribute('aria-selected') === 'true')
      const nextIndex = resolveNextIndex(event.key, currentIndex, options.length, true)
      if (nextIndex === null) {
        return
      }
      event.preventDefault()
      clearHighlights(container)
      highlightedIndexRef.current = nextIndex
      const target = options[nextIndex]
      target?.focus()
      target?.scrollIntoView({ block: 'nearest' })
    },
    [applyHighlight, query]
  )

  return { containerRef, onKeyDown, onPointerMove }
}
