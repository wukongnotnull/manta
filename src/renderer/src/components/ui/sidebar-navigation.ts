import { cva } from 'class-variance-authority'

export const sidebarNavigation = cva(
  'flex w-full gap-2 rounded-lg text-left text-[13.5px] leading-5 transition-colors duration-150 ease-swift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset motion-reduce:transition-none',
  {
    variants: {
      layout: {
        page: 'min-h-[38px] items-center px-2.5',
        split: 'group items-center gap-0',
        settings: 'min-h-8 items-center px-3 py-1',
        settingsModal: 'min-h-8 items-center gap-2.5 px-2.5 py-1 text-[13px]',
        result: 'items-start px-3 py-1.5'
      },
      surface: {
        sidebar: 'focus-visible:ring-worktree-sidebar-ring',
        dialog: 'focus-visible:ring-ring'
      },
      active: {
        true: '',
        false: ''
      }
    },
    compoundVariants: [
      {
        surface: 'sidebar',
        active: true,
        className: 'bg-worktree-sidebar-selected font-medium text-worktree-sidebar-foreground'
      },
      {
        surface: 'sidebar',
        active: false,
        className:
          'text-worktree-sidebar-foreground/80 hover:bg-worktree-sidebar-accent hover:text-worktree-sidebar-accent-foreground'
      },
      {
        surface: 'dialog',
        active: true,
        className: 'bg-foreground/[0.09] font-medium text-foreground dark:bg-foreground/[0.11]'
      },
      {
        surface: 'dialog',
        active: false,
        className: 'text-muted-foreground hover:bg-control-ghost-hover hover:text-foreground'
      }
    ],
    defaultVariants: { layout: 'page', surface: 'sidebar', active: false }
  }
)
