import React from 'react'
import { sidebarNavigation } from '@/components/ui/sidebar-navigation'
import { EyeSlash as EyeOff, DeviceMobile as Smartphone } from '@phosphor-icons/react'
import { cn } from '@/lib/class-names'
import { useMobileSidebarOnboardingBadge } from './mobile-sidebar-onboarding-badge'
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { HideSidebarMenu, SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from './sidebar-nav-controls'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

/** The sidebar's Orca Mobile row: opens the mobile page, badges a paired device, hides on request. */
export function SidebarMobileNavButton({ active }: { active: boolean }): React.JSX.Element {
  const t = useTranslate()
  const openMobilePage = appStoreActions.openMobilePage
  const updateSettings = appStoreActions.updateSettings
  // Mounted only while the row shows, so the badge's paired-device lookup runs on its own.
  const mobileOnboardingBadge = useMobileSidebarOnboardingBadge(true)
  const hideMobileButton = React.useCallback(() => {
    void updateSettings({ showMobileButton: false })
  }, [updateSettings])

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className={sidebarNavigation({ active: active, layout: 'split' })}>
          <button
            type="button"
            onClick={() => {
              mobileOnboardingBadge.dismiss()
              openMobilePage()
            }}
            aria-current={active ? 'page' : undefined}
            className="flex min-h-[38px] min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring"
          >
            <Smartphone
              className={cn('size-4 shrink-0', !active && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME)}
            />
            <span className="min-w-0 flex-1 truncate">
              {t('auto.components.sidebar.SidebarNav.1b5c41caee', 'Manta Mobile')}
            </span>
            {mobileOnboardingBadge.visible ? (
              <span className="shrink-0 rounded-full bg-primary px-1.5 py-px text-3xs font-semibold text-primary-foreground">
                {t('auto.components.sidebar.SidebarNav.c86d83b5c3', 'New')}
              </span>
            ) : null}
          </button>
          {mobileOnboardingBadge.hasPairedDevice ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="sidebar-chip"
                  size="icon-xs"
                  className="mr-1"
                  onClick={(event) => {
                    event.stopPropagation()
                    hideMobileButton()
                  }}
                  aria-label={t(
                    'auto.components.sidebar.SidebarNav.d599269755',
                    'Hide from sidebar'
                  )}
                >
                  <EyeOff className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={4}>
                {t('auto.components.sidebar.SidebarNav.d599269755', 'Hide from sidebar')}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      </ContextMenuTrigger>
      <HideSidebarMenu onHide={hideMobileButton} />
    </ContextMenu>
  )
}
