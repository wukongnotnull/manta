import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  updateMenuAction,
  updateMenuLabel,
  updateMenuHint
} from '../../../../../shared/updater/update-menu'
import React from 'react'
import { Question as CircleHelp, Gear as Settings } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useShortcutKeyDetails } from '@/lib/keyboard/useShortcutLabel'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { useTranslate } from '@/i18n/use-translate'
import { HelpMenu } from './HelpMenu'
import { appStoreActions } from '@/store/actions'

export function SettingsTooltipLabel(): React.JSX.Element {
  const t = useTranslate()
  const settingsShortcut = useShortcutKeyDetails('app.settings')
  return (
    <>
      {t('auto.components.sidebar.SidebarSettingsHelpMenu.a428c25998', 'Settings')}
      {settingsShortcut.keys.length > 0 ? (
        <ShortcutKeyCombo
          keys={settingsShortcut.keys}
          doubleTap={settingsShortcut.doubleTap}
          className="gap-0.5"
          keyCapClassName="min-w-0 border-background/20 bg-background/10 px-1 py-0 text-[10px] text-background shadow-none"
          separatorClassName="text-[10px] text-background/70"
        />
      ) : null}
    </>
  )
}

export function SidebarSettingsHelpMenu({
  projectScoped = false
}: {
  projectScoped?: boolean
} = {}): React.JSX.Element {
  const t = useTranslate()
  const status = useAppStoreKey('updateStatus')
  const help = t('auto.components.sidebar.SidebarSettingsHelpMenu.2991a0106c', 'Help')
  const marked =
    status.state === 'available' ||
    status.state === 'downloaded' ||
    status.state === 'error' ||
    status.state === 'downloading'
  const openSettingsPage = appStoreActions.openSettingsPage
  return (
    <div className="flex items-center gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            type="button"
            aria-label={
              projectScoped
                ? t('sidebar.projectWindow.settingsOpensInMain', 'Settings (opens in main window)')
                : t('auto.components.sidebar.SidebarSettingsHelpMenu.a428c25998', 'Settings')
            }
            className="text-muted-foreground"
            onClick={openSettingsPage}
          >
            <Settings className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4} className="flex items-center gap-1.5">
          {projectScoped ? (
            t('sidebar.projectWindow.settingsOpensInMain', 'Settings (opens in main window)')
          ) : (
            <SettingsTooltipLabel />
          )}
        </TooltipContent>
      </Tooltip>
      <HelpMenu
        side="top"
        align="start"
        trigger={
          <Button
            variant="ghost"
            size="icon-xs"
            type="button"
            aria-label={
              marked
                ? [
                    help,
                    updateMenuLabel(updateMenuAction(status), t),
                    updateMenuHint(status, '')
                  ].join(' ')
                : help
            }
            className="relative text-muted-foreground"
          >
            <CircleHelp className="size-3.5" />
            {status.state === 'downloading' ? (
              <svg
                aria-hidden
                className="pointer-events-none absolute size-5 -rotate-90 text-brand-clay"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <circle cx="10" cy="10" r="9" opacity=".2" />
                <circle
                  cx="10"
                  cy="10"
                  r="9"
                  pathLength="100"
                  strokeDasharray="100"
                  strokeDashoffset={100 - Math.min(100, Math.max(0, status.percent))}
                />
              </svg>
            ) : marked ? (
              <span
                aria-hidden
                className={
                  status.state === 'error'
                    ? 'absolute right-0 top-0 size-1.5 rounded-full bg-status-warning-foreground'
                    : 'absolute right-0 top-0 size-1.5 rounded-full bg-brand-clay'
                }
              />
            ) : null}
          </Button>
        }
      />
    </div>
  )
}
