import React, { useState } from 'react'
import {
  Blocks,
  BookOpen,
  Bot,
  CalendarClock,
  Files,
  List,
  MoreHorizontal,
  Smartphone,
  type LucideIcon
} from 'lucide-react'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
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
import { SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from './sidebar-nav-controls'

type SidebarMoreNavButtonProps = {
  botsEnabled: boolean
  pluginsAvailable: boolean
  showTasksButton: boolean
  showArtifactsButton: boolean
  showSkillsButton: boolean
  showPluginsButton: boolean
  showAutomationsButton: boolean
  showBotsButton: boolean
  showMobileButton: boolean
  onOpenBots: () => void
}

type SidebarNavItemEntry = {
  id: string
  label: string
  icon: LucideIcon
  visible: boolean
  active: boolean
  onSelect: () => void
  onToggle: (checked: boolean) => void
}

export function SidebarMoreNavButton({
  botsEnabled,
  pluginsAvailable,
  showTasksButton,
  showArtifactsButton,
  showSkillsButton,
  showPluginsButton,
  showAutomationsButton,
  showBotsButton,
  showMobileButton,
  onOpenBots
}: SidebarMoreNavButtonProps): React.JSX.Element {
  const t = useTranslate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)

  const activeView = useAppStore((s) => s.activeView)
  const openTaskPage = appStoreActions.openTaskPage
  const openArtifactsPage = appStoreActions.openArtifactsPage
  const openSkillsPage = appStoreActions.openSkillsPage
  const openPluginsPage = appStoreActions.openPluginsPage
  const openAutomationsPage = appStoreActions.openAutomationsPage
  const openMobilePage = appStoreActions.openMobilePage
  const updateSettings = appStoreActions.updateSettings

  const navItems: SidebarNavItemEntry[] = [
    {
      id: 'tasks',
      label: t('auto.components.sidebar.SidebarNav.fee535205b', 'Tasks'),
      icon: List,
      visible: showTasksButton,
      active: activeView === 'tasks',
      onSelect: () => openTaskPage(),
      onToggle: (checked) => void updateSettings({ showTasksButton: checked })
    },
    {
      id: 'artifacts',
      label: t('auto.components.sidebar.SidebarNav.artifacts', 'Artifacts'),
      icon: Files,
      visible: showArtifactsButton,
      active: activeView === 'artifacts',
      onSelect: openArtifactsPage,
      onToggle: (checked) => void updateSettings({ showArtifactsButton: checked })
    },
    {
      id: 'skills',
      label: t('auto.components.sidebar.SidebarNav.skills', 'Skills'),
      icon: BookOpen,
      visible: showSkillsButton,
      active: activeView === 'skills',
      onSelect: openSkillsPage,
      onToggle: (checked) => void updateSettings({ showSkillsButton: checked })
    },
    ...(pluginsAvailable
      ? [
          {
            id: 'plugins',
            label: t('auto.components.settings.PluginsSettingsSection.title', 'Plugins'),
            icon: Blocks,
            visible: showPluginsButton,
            active: activeView === 'plugins',
            onSelect: openPluginsPage,
            onToggle: (checked: boolean) => void updateSettings({ showPluginsButton: checked })
          }
        ]
      : []),
    {
      id: 'automations',
      label: t('auto.components.sidebar.SidebarNav.f323383e9a', 'Automations'),
      icon: CalendarClock,
      visible: showAutomationsButton,
      active: activeView === 'automations',
      onSelect: openAutomationsPage,
      onToggle: (checked) => void updateSettings({ showAutomationsButton: checked })
    },
    ...(botsEnabled
      ? [
          {
            id: 'bots',
            label: t('bots.section.title', 'Bots'),
            icon: Bot,
            visible: showBotsButton,
            active: false,
            onSelect: onOpenBots,
            onToggle: (checked: boolean) => void updateSettings({ showBotsButton: checked })
          }
        ]
      : []),
    {
      id: 'mobile',
      label: t('auto.components.sidebar.SidebarNav.1b5c41caee', 'Orca Mobile'),
      icon: Smartphone,
      visible: showMobileButton,
      active: activeView === 'mobile',
      onSelect: openMobilePage,
      onToggle: (checked) => void updateSettings({ showMobileButton: checked })
    }
  ]

  const hiddenItems = navItems.filter((item) => !item.visible)
  const hasActiveHiddenItem = hiddenItems.some((item) => item.active)
  const isHighlighted = menuOpen || hasActiveHiddenItem

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-expanded={menuOpen}
            className={cn(
              'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] font-medium tracking-tight transition-colors',
              isHighlighted
                ? 'bg-worktree-sidebar-accent text-worktree-sidebar-accent-foreground'
                : 'text-worktree-sidebar-foreground/60 hover:bg-worktree-sidebar-foreground/8'
            )}
          >
            <MoreHorizontal
              className={cn(
                'size-4 shrink-0',
                !isHighlighted && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME
              )}
              strokeWidth={isHighlighted ? 2.25 : 1.75}
            />
            <span className="flex-1 truncate">{t('sidebar.more.button', 'More')}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" sideOffset={8} className="min-w-[180px]">
          {hiddenItems.map((item) => {
            const Icon = item.icon
            return (
              <DropdownMenuItem
                key={item.id}
                onSelect={item.onSelect}
                data-current={item.active || undefined}
              >
                <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                <span className="flex-1 truncate">{item.label}</span>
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

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[360px]">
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
                  <Icon className="size-4 shrink-0 text-foreground/80" strokeWidth={1.75} />
                  <span className="truncate">{item.label}</span>
                </label>
              )
            })}
          </div>
          <DialogFooter>
            <Button type="button" size="sm" onClick={() => setEditDialogOpen(false)}>
              {t('sidebar.more.done', 'Done')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
