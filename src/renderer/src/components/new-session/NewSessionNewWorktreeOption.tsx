import { useEffect, useRef, useState } from 'react'
import { CaretRight, Check } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { WorktreeSplitIcon } from '@/components/icons/WorktreeSplitIcon'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import {
  NewWorktreeBaseBranchListbox,
  useNewWorktreeBaseBranchOptions
} from './NewWorktreeBaseBranchOptions'
import { usePickerListboxNavigation } from './use-picker-listbox-navigation'

// Why: a pointer crossing the row on its way elsewhere must not flash the submenu or drop it mid-travel.
const HOVER_OPEN_DELAY_MS = 100
const HOVER_CLOSE_DELAY_MS = 200

/** "New worktree" row whose submenu picks the base branch. */
export function NewSessionNewWorktreeOption({
  repo,
  hostId,
  worktrees,
  baseBranch,
  selected,
  onSelectDefaultBase,
  onSelectBaseBranch
}: {
  repo: Repo
  hostId: ExecutionHostId
  worktrees: readonly Worktree[]
  baseBranch: string | null
  selected: boolean
  onSelectDefaultBase: () => void
  onSelectBaseBranch: (branch: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const rowRef = useRef<HTMLButtonElement | null>(null)
  const hoverTimerRef = useRef<number | null>(null)
  const branches = useNewWorktreeBaseBranchOptions({ repo, hostId, worktrees, baseBranch, open })
  const { query, setQuery, options } = branches
  const { containerRef, onKeyDown, onPointerMove } = usePickerListboxNavigation({
    open,
    query,
    optionCount: options.length
  })

  const cancelHoverTimer = (): void => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
  }
  useEffect(() => cancelHoverTimer, [])

  const setSubmenuOpen = (next: boolean): void => {
    cancelHoverTimer()
    setOpen(next)
    if (!next) {
      setQuery('')
    }
  }
  const scheduleSubmenu = (next: boolean): void => {
    cancelHoverTimer()
    hoverTimerRef.current = window.setTimeout(
      () => setSubmenuOpen(next),
      next ? HOVER_OPEN_DELAY_MS : HOVER_CLOSE_DELAY_MS
    )
  }
  const label = t('components.newSession.worktree.newWorktree', 'New worktree')

  return (
    <Popover open={open} onOpenChange={setSubmenuOpen}>
      <PopoverAnchor asChild>
        <Button
          ref={rowRef}
          type="button"
          variant="picker-item"
          size="picker-item"
          role="option"
          aria-selected={selected}
          aria-pressed={selected}
          aria-haspopup="listbox"
          aria-expanded={open}
          data-new-session-new-worktree-option=""
          onClick={onSelectDefaultBase}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') {
              scheduleSubmenu(true)
            }
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') {
              scheduleSubmenu(false)
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') {
              event.preventDefault()
              setSubmenuOpen(true)
            }
          }}
        >
          <WorktreeSplitIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {selected ? <Check className="size-3.5 shrink-0 text-foreground" aria-hidden /> : null}
          <CaretRight className="size-3 shrink-0 text-muted-foreground" aria-hidden />
        </Button>
      </PopoverAnchor>
      <PopoverContent
        tone="menu"
        side="right"
        align="start"
        sideOffset={6}
        alignOffset={-4}
        wheelScroll
        aria-label={label}
        className="w-64 max-w-[calc(100vw-24px)]"
        onPointerEnter={cancelHoverTimer}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') {
            scheduleSubmenu(false)
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          rowRef.current?.focus()
        }}
      >
        <div
          ref={containerRef}
          className="p-1"
          onPointerMove={onPointerMove}
          onKeyDown={(event) => {
            const typing = event.target instanceof HTMLInputElement && event.target.value !== ''
            if (event.key === 'ArrowLeft' && !typing) {
              event.preventDefault()
              setSubmenuOpen(false)
            } else {
              onKeyDown(event)
            }
            // Why: portaled content still bubbles through React to the parent listbox's key handler.
            event.stopPropagation()
          }}
        >
          <NewWorktreeBaseBranchListbox
            branches={branches}
            showSelection={selected}
            onSelect={onSelectBaseBranch}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}
