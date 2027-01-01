import { pageViewKeys, selectPageView } from '@/lib/workspace/visible-app-view'
import { DevelopmentPageBadge } from '@/components/rail-page/DevelopmentPageBadge'
import React, { useState } from 'react'
import { sidebarNavigation } from '@/components/ui/sidebar-navigation'
import { DotsThree as MoreHorizontal } from '@phosphor-icons/react'
import { EditSidebarDialog, getSidebarNavItems } from './EditSidebarDialog'
import type { SidebarButtonVisibility } from './sidebar-nav-visibility'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from './sidebar-nav-controls'

export function SidebarMoreNavButton({
  visibility
}: {
  visibility: SidebarButtonVisibility
}): React.JSX.Element {
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const t = useTranslate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)

  const activeView = useAppStoreFields(pageViewKeys, selectPageView)
  const navItems = getSidebarNavItems(visibility, t)
  const hiddenItems = navItems.filter((item) => !item.visible)
  const hasActiveHiddenItem = hiddenItems.some((item) => item.id === activeView)
  const isHighlighted = menuOpen || hasActiveHiddenItem

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="hit-zone"
            size="inlineInherit"
            aria-expanded={menuOpen}
            className="w-full"
          >
            <span className={sidebarNavigation({ active: isHighlighted })}>
              <MoreHorizontal
                className={cn(
                  'size-4 shrink-0',
                  !isHighlighted && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME
                )}
              />
              <span className="flex-1 truncate">{t('sidebar.more.button', 'More')}</span>
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" sideOffset={8} className="min-w-[180px]">
          {hiddenItems.map((item) => {
            const Icon = item.icon
            return (
              <DropdownMenuItem
                key={item.id}
                onSelect={item.onSelect}
                data-current={item.id === activeView || undefined}
              >
                <Icon className="size-4 shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                <DevelopmentPageBadge view={item.id} />
              </DropdownMenuItem>
            )
          })}
          {hiddenItems.length > 0 ? <DropdownMenuSeparator /> : null}
          <DropdownMenuItem onSelect={() => setEditDialogOpen(true)}>
            {hiddenItems.length > 0 ? <span className="size-4 shrink-0" aria-hidden /> : null}
            <span className="flex-1 truncate">
              {t('sidebar.more.editSidebar', 'Edit sidebar...')}
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditSidebarDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        navItems={navItems}
        returnFocusRef={triggerRef}
      />
    </>
  )
}
