import { useEffect, useRef, useState } from 'react'
import { acquireWebviewsDragPassthrough } from '@/components/browser-pane/host-guest/drag/webview-drag-passthrough'
import { PanelDragHandleBand } from '@/components/pane-resize/PaneSplitResizeHandle'
import { useTranslate } from '@/i18n/use-translate'
import { SYNC_FIT_PANES_EVENT } from '@/constants/terminal'
import {
  equalizeSplitColumns,
  moveSplitSeam,
  type WorkspaceSplit
} from '@/lib/workspace/split-view/workspace-split-state'
import { appStoreActions } from '@/store/actions'
import {
  MIN_SPLIT_PANE_WIDTH_PX,
  splitColumnVariables,
  splitSeamStyle
} from './workspace-split-geometry'

const DRAG_DEADZONE_PX = 4
const KEY_STEP_PX = 16

/** The draggable line left of column `index`. */
export function WorkspaceSplitSeam({
  split,
  index,
  paneCounts
}: {
  split: WorkspaceSplit
  index: number
  /** Side-by-side panes in each column. */
  paneCounts: readonly number[]
}): React.JSX.Element {
  const t = useTranslate()
  const [dragging, setDragging] = useState(false)
  const endDrag = useRef<(() => void) | null>(null)
  useEffect(() => () => endDrag.current?.(), [])

  const commit = (next: WorkspaceSplit): void => {
    appStoreActions.updateWorkspaceSplit((current) =>
      current.columns === split.columns ? { ...current, columns: next.columns } : current
    )
    requestAnimationFrame(() => window.dispatchEvent(new Event(SYNC_FIT_PANES_EVENT)))
  }
  const movedBy = (deltaPx: number, row: HTMLElement): WorkspaceSplit => {
    const width = row.getBoundingClientRect().width || 1
    const minShare = (column: number): number =>
      ((paneCounts[column] ?? 1) * MIN_SPLIT_PANE_WIDTH_PX) / width
    return moveSplitSeam(split, index - 1, deltaPx / width, minShare(index - 1), minShare(index))
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    const handle = event.currentTarget
    const row = handle.parentElement
    if (event.button !== 0 || !row || endDrag.current) {
      return
    }
    event.preventDefault()
    const { pointerId, clientX: startX } = event
    let next: WorkspaceSplit | null = null
    handle.setPointerCapture(pointerId)
    const releaseWebviews = acquireWebviewsDragPassthrough()
    const handleMove = (move: PointerEvent): void => {
      if (move.pointerId !== pointerId) {
        return
      }
      // A release outside the window can arrive as a buttonless move.
      if (move.buttons === 0) {
        end()
        return
      }
      const delta = move.clientX - startX
      if (!next && Math.abs(delta) <= DRAG_DEADZONE_PX) {
        return
      }
      setDragging(true)
      next = movedBy(delta, row)
      for (const [name, value] of Object.entries(splitColumnVariables(next.columns))) {
        row.style.setProperty(name, value)
      }
    }
    const end = (): void => {
      endDrag.current = null
      handle.removeEventListener('pointermove', handleMove)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('lostpointercapture', end)
      window.removeEventListener('blur', end)
      releaseWebviews()
      setDragging(false)
      if (next) {
        commit(next)
      }
    }
    endDrag.current = end
    handle.addEventListener('pointermove', handleMove)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('lostpointercapture', end)
    window.addEventListener('blur', end)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const row = event.currentTarget.parentElement
    if (!row || event.metaKey || event.ctrlKey || event.altKey) {
      return
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      commit(movedBy(event.key === 'ArrowRight' ? KEY_STEP_PX : -KEY_STEP_PX, row))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      commit(equalizeSplitColumns(split, paneCounts))
    }
  }

  const share = Math.round((split.columns[index - 1]?.fraction ?? 0) * 100)
  return (
    <div
      className={`tab-group-split-resize-handle is-vertical is-gutter panel-drag-handle${dragging ? ' is-dragging' : ''}`}
      style={splitSeamStyle(index)}
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={t('components.paneResize.resizeSplit', 'Resize split')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={share}
      onPointerDown={handlePointerDown}
      onDoubleClick={() => commit(equalizeSplitColumns(split, paneCounts))}
      onKeyDown={handleKeyDown}
    >
      <div className="tab-group-split-grab" />
      <PanelDragHandleBand />
    </div>
  )
}
