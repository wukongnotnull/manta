import { cn } from '@/lib/class-names'

export const RAIL_PAGE_LIST_WIDTH = 'mx-auto w-full max-w-[1064px] px-8 @max-[40rem]/rail-page:px-4'

export function RailPageTitleBar() {
  return <div aria-hidden className="h-(--app-header-height) shrink-0 [-webkit-app-region:drag]" />
}

export function RailPageTitle({ className, ...props }: React.ComponentProps<'h1'>) {
  return (
    <h1
      {...props}
      className={cn(
        'm-0 min-w-0 truncate font-prose text-[26px] leading-normal font-medium tracking-normal text-foreground',
        className
      )}
    />
  )
}
