import React from 'react'
import { Kanban } from '@phosphor-icons/react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { Button } from '@/components/ui/button'
import { WorkspaceBoardMovedHint } from './WorkspaceBoardMovedHint'

// A label wider than the sidebar, as a long translation would be, to exercise the left-edge clamp.
const LONG_LABEL = 'The workspace board now lives in the bar along the bottom of the sidebar'

function ShellWithHint({ label }: { label: string }): React.JSX.Element {
  const anchorRef = React.useRef<HTMLButtonElement>(null)
  return (
    <div className="flex h-[140px] items-end">
      <div
        data-sidebar-content-shell=""
        className="relative flex h-full w-[220px] flex-col justify-end overflow-hidden bg-worktree-sidebar"
      >
        <div className="flex justify-end border-t border-worktree-sidebar-border px-2 py-1.5">
          <Button ref={anchorRef} variant="ghost" size="icon-xs" aria-label="Workspace board">
            <Kanban className="size-3.5" />
          </Button>
          <WorkspaceBoardMovedHint id="fixture-moved-hint" open anchorRef={anchorRef}>
            {label}
          </WorkspaceBoardMovedHint>
        </div>
      </div>
      <div className="h-full flex-1 bg-background" />
    </div>
  )
}

export const longLabel = defineFixture({
  width: 720,
  render: () => <ShellWithHint label={LONG_LABEL} />
})
