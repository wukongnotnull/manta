import { cn } from '@/lib/class-names'

export function SettingsSidebarFooter({
  pinnedPages,
  modal = false
}: {
  /** Pages pinned below Projects, such as Account and Usage. */
  pinnedPages?: React.ReactNode
  modal?: boolean
}): React.JSX.Element {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col gap-0.5 border-t px-3 py-2',
        modal ? 'border-border' : 'border-worktree-sidebar-border'
      )}
    >
      {pinnedPages}
    </div>
  )
}
