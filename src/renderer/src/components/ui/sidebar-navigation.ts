import { cva } from 'class-variance-authority'

export const sidebarNavigation = cva(
  'flex w-full gap-2 rounded-lg text-left text-[13.5px] leading-5 transition-colors duration-150 ease-swift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring motion-reduce:transition-none',
  {
    variants: {
      layout: {
        page: 'min-h-[38px] items-center px-2.5',
        split: 'group items-center gap-0',
        settings: 'min-h-8 items-center px-3 py-1',
        result: 'items-start px-3 py-1.5'
      },
      active: {
        true: 'bg-worktree-sidebar-selected font-medium text-worktree-sidebar-foreground',
        false:
          'text-worktree-sidebar-foreground/80 hover:bg-worktree-sidebar-accent hover:text-worktree-sidebar-accent-foreground'
      }
    },
    defaultVariants: { layout: 'page', active: false }
  }
)
