import React from 'react'
import { sidebarNavigation } from '@/components/ui/sidebar-navigation'
import { Bot } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu'
import { HideSidebarMenu, SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from './sidebar-nav-controls'

type SidebarBotsNavButtonProps = {
  active: boolean
  onOpen: () => void
  onHide: () => void
}

/** The Bots page's nav row, reading active exactly like the Tasks and Automations rows. */
export function SidebarBotsNavButton({
  active,
  onOpen,
  onHide
}: SidebarBotsNavButtonProps): React.JSX.Element {
  const t = useTranslate()

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- nav row: the sidebar nav cluster (Tasks/More/Mobile rows) styles through the shared sidebarNavigation primitive, whose visual contract the design-system Button's base styles would break. */}
        <button
          type="button"
          onClick={onOpen}
          aria-current={active ? 'page' : undefined}
          className={sidebarNavigation({ active })}
        >
          <Bot
            className={cn('size-4 shrink-0', !active && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME)}
            strokeWidth={active ? 2.25 : 1.75}
          />
          <span className="flex-1">{t('bots.section.title', 'Bots')}</span>
        </button>
      </ContextMenuTrigger>
      <HideSidebarMenu onHide={onHide} />
    </ContextMenu>
  )
}
