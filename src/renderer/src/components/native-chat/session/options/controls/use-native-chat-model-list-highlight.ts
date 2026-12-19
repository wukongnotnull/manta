import { useEffect, useRef, useState } from 'react'

/**
 * cmdk-style row highlight for the multi-column model lists: arrows move (wrapping),
 * Enter picks, hover syncs, a query change resets to the first row.
 * Attach `onKeyDown` to the search input; rows read `highlightedIndex` and report hover.
 */
export function useNativeChatModelListHighlight({
  rowCount,
  preferredIndex = -1,
  query,
  onPick
}: {
  rowCount: number
  /** Initially highlighted row, e.g. the current model; out-of-range falls back to the first row. */
  preferredIndex?: number
  /** Highlight resets to the first row when this text changes. */
  query: string
  onPick: (index: number) => void
}): {
  highlightedIndex: number | null
  highlightRow: (index: number) => void
  onKeyDown: (event: React.KeyboardEvent) => void
} {
  // null highlight means "auto": the preferred row, else the first one.
  const [highlight, setHighlight] = useState<number | null>(null)
  const [seenQuery, setSeenQuery] = useState(query)
  if (query !== seenQuery) {
    setSeenQuery(query)
    setHighlight(rowCount === 0 ? null : 0)
  }
  const fallback = rowCount === 0 ? null : Math.min(Math.max(preferredIndex, 0), rowCount - 1)
  const highlightedIndex =
    rowCount === 0 ? null : Math.min(highlight ?? fallback ?? 0, rowCount - 1)

  const onPickRef = useRef(onPick)
  useEffect(() => {
    onPickRef.current = onPick
  })

  useEffect(() => {
    if (highlightedIndex === null) {
      return
    }
    // Hover-synced rows are already visible, so a nearest scroll only acts on keyboard moves.
    document
      .querySelector('[data-agent-launch-picker] [data-model-row][data-highlighted="true"]')
      ?.scrollIntoView({ block: 'nearest' })
  }, [highlightedIndex])

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.nativeEvent.isComposing) {
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (rowCount === 0) {
        return
      }
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = ((highlightedIndex ?? 0) + step + rowCount) % rowCount
      setHighlight(next)
    } else if (event.key === 'Enter') {
      if (highlightedIndex === null) {
        return
      }
      event.preventDefault()
      onPickRef.current(highlightedIndex)
    }
  }

  return { highlightedIndex, highlightRow: setHighlight, onKeyDown }
}
