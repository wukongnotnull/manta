import React from 'react'
import { sidebarNavigation } from '@/components/ui/sidebar-navigation'
import { DeviceMobile as Smartphone } from '@phosphor-icons/react'
import { cn } from '@/lib/class-names'
import { useMobileSidebarOnboardingBadge } from './mobile-sidebar-onboarding-badge'
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu'
import { HideSidebarMenu, SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from './sidebar-nav-controls'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

export function SidebarMobileNavButton({ active }: { active: boolean }): React.JSX.Element {
  const t = useTranslate()
  const openMobilePage = appStoreActions.openMobilePage
  const updateSettings = appStoreActions.updateSettings
  // Mounted only while the row shows, so the badge's paired-device lookup runs on its own.
  const mobileOnboardingBadge = useMobileSidebarOnboardingBadge()
  const hideMobileButton = React.useCallback(() => {
    void updateSettings({ showMobileButton: false })
  }, [updateSettings])

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <button
          type="button"
          onClick={() => {
            mobileOnboardingBadge.dismiss()
            openMobilePage()
          }}
          aria-current={active ? 'page' : undefined}
          className={sidebarNavigation({ active })}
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
      </ContextMenuTrigger>
      <HideSidebarMenu onHide={hideMobileButton} />
    </ContextMenu>
  )
}
