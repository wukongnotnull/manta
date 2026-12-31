import { DevelopmentPageBadge } from '@/components/rail-page/DevelopmentPageBadge'
import type React from 'react'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { restoreFocusOnClose } from '@/lib/overlay-interaction/overlay-focus-ownership'
import type { SidebarButtonVisibility } from './sidebar-nav-visibility'
import {
  SquaresFour as Blocks,
  BookOpen,
  Clock,
  Files,
  List,
  DeviceMobile as Smartphone,
  type Icon as LucideIcon
} from '@phosphor-icons/react'
import { appStoreActions } from '@/store/actions'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'

type SidebarNavItemEntry = {
  id: string
  label: string
  icon: LucideIcon
  visible: boolean
  onSelect: () => void
  onToggle: (checked: boolean) => void
}

export function getSidebarNavItems(
  visibility: SidebarButtonVisibility,
  t: Translate
): SidebarNavItemEntry[] {
  const openTaskPage = appStoreActions.openTaskPage
  const openArtifactsPage = appStoreActions.openArtifactsPage
  const openSkillsPage = appStoreActions.openSkillsPage
  const openPluginsPage = appStoreActions.openPluginsPage
  const openAutomationsPage = appStoreActions.openAutomationsPage
  const openMobilePage = appStoreActions.openMobilePage
  const updateSettings = appStoreActions.updateSettings

  return [
    {
      id: 'tasks',
      label: t('auto.components.sidebar.SidebarNav.fee535205b', 'Tasks'),
      icon: List,
      visible: visibility.tasks,
      onSelect: () => openTaskPage(),
      onToggle: (checked) => void updateSettings({ showTasksButton: checked })
    },
    ...(visibility.artifacts !== null
      ? [
          {
            id: 'artifacts',
            label: t('auto.components.sidebar.SidebarNav.artifacts', 'Artifacts'),
            icon: Files,
            visible: visibility.artifacts,
            onSelect: openArtifactsPage,
            onToggle: (checked: boolean) => void updateSettings({ showArtifactsButton: checked })
          }
        ]
      : []),
    {
      id: 'skills',
      label: t('auto.components.sidebar.SidebarNav.skills', 'Skills'),
      icon: BookOpen,
      visible: visibility.skills,
      onSelect: openSkillsPage,
      onToggle: (checked) => void updateSettings({ showSkillsButton: checked })
    },
    ...(visibility.extensions !== null
      ? [
          {
            id: 'plugins',
            label: t('auto.components.sidebar.SidebarNav.extensions', 'Extensions'),
            icon: Blocks,
            visible: visibility.extensions,
            onSelect: openPluginsPage,
            onToggle: (checked: boolean) => void updateSettings({ showPluginsButton: checked })
          }
        ]
      : []),
    ...(visibility.automations !== null
      ? [
          {
            id: 'automations',
            label: t('auto.components.sidebar.SidebarNav.f323383e9a', 'Automations'),
            icon: Clock,
            visible: visibility.automations,
            onSelect: openAutomationsPage,
            onToggle: (checked: boolean) => void updateSettings({ showAutomationsButton: checked })
          }
        ]
      : []),
    {
      id: 'mobile',
      label: t('auto.components.sidebar.SidebarNav.1b5c41caee', 'Manta Mobile'),
      icon: Smartphone,
      visible: visibility.mobile,
      onSelect: openMobilePage,
      onToggle: (checked) => void updateSettings({ showMobileButton: checked })
    }
  ]
}

export function EditSidebarDialog({
  open,
  onOpenChange,
  navItems,
  returnFocusRef
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  navItems: SidebarNavItemEntry[]
  returnFocusRef: React.RefObject<HTMLButtonElement | null>
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        scrollable
        className="sm:max-w-[360px]"
        onCloseAutoFocus={(event) =>
          restoreFocusOnClose(event, () => returnFocusRef.current?.focus())
        }
      >
        <DialogHeader>
          <DialogTitle>{t('sidebar.more.editDialogTitle', 'Edit sidebar')}</DialogTitle>
          <DialogDescription className="sr-only">
            {t(
              'sidebar.more.editDialogDescription',
              'Choose which navigation items appear in the sidebar. Hidden items remain available under More.'
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const checkboxId = `edit-sidebar-item-${item.id}`
            return (
              <label
                key={item.id}
                htmlFor={checkboxId}
                className="flex cursor-pointer items-center gap-3 text-sm text-foreground select-none"
              >
                <Checkbox
                  id={checkboxId}
                  checked={item.visible}
                  onCheckedChange={(checked) => item.onToggle(checked === true)}
                />
                <Icon className="size-4 shrink-0 text-foreground/80" />
                <span className="truncate">{item.label}</span>
                <DevelopmentPageBadge view={item.id} />
              </label>
            )
          })}
        </div>
        <DialogFooter>
          <Button variant="strong" type="button" size="sm" onClick={() => onOpenChange(false)}>
            {t('sidebar.more.done', 'Done')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
