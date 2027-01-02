import React from 'react'
import { SidebarSectionExpandButton } from '@/components/sidebar/chrome/SidebarSectionExpandButton'
import { SidebarSectionHeader } from '@/components/sidebar/SidebarSectionHeader'
import { useTranslate } from '@/i18n/use-translate'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import type { BotSidebarEntry } from '../../../../shared/bots/bot-sidebar-entries'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import { BotCollapsedPreview } from './BotCollapsedPreview'
import { BotsCollapseAllButton } from './BotsCollapseAllButton'
import { BotSidebarHeaderTools } from './BotSidebarHeaderTools'
import { BotSidebarNewMenu } from './BotSidebarNewMenu'
import { BOT_SIDEBAR_TITLE } from './bot-sidebar-title'
import type { useBotCollapseAll } from './use-bot-collapse-all'

export function BotSidebarSectionHeader({
  windowScoped,
  reorderable,
  botsExpanded = false,
  onToggleBotsExpanded,
  collapsed,
  collapseLabel,
  preview,
  toggleBots,
  collapseAll,
  searchOpen,
  facts,
  onOpenBot,
  onRenameBot,
  hasEntries,
  savedEntries,
  searchButtonRef,
  onToggleSearch,
  showSearch,
  newMenuOpen,
  onNewMenuOpenChange,
  canCreateGroup,
  onNewBot,
  onImport,
  onNewGroup
}: {
  windowScoped: boolean
  reorderable: boolean
  botsExpanded?: boolean
  onToggleBotsExpanded?: () => void
  collapsed: boolean
  collapseLabel: string
  preview: { total: number; attention: number; unread: number; working: number }
  toggleBots: () => void
  collapseAll: ReturnType<typeof useBotCollapseAll>
  searchOpen: boolean
  facts: React.ComponentProps<typeof BotCollapsedPreview>['facts']
  onOpenBot: () => void
  onRenameBot: (entryKey: string) => void
  hasEntries: boolean
  savedEntries: readonly BotSidebarEntry<Bot, BotGroup, FolderWorkspace>[]
  searchButtonRef: React.RefObject<HTMLButtonElement | null>
  onToggleSearch: () => void
  showSearch: boolean
  newMenuOpen: boolean
  onNewMenuOpenChange: (open: boolean) => void
  canCreateGroup: boolean
  onNewBot: () => void
  onImport: () => void
  onNewGroup: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const expandButton = onToggleBotsExpanded ? (
    <SidebarSectionExpandButton
      expanded={botsExpanded}
      onToggle={onToggleBotsExpanded}
      label={
        botsExpanded
          ? t('sidebar.botsExpand.restore', 'Restore bots position')
          : t('sidebar.botsExpand.expand', 'Expand bots to fill sidebar')
      }
      dataAttribute="bots"
    />
  ) : null
  return (
    <SidebarSectionHeader
      title={BOT_SIDEBAR_TITLE}
      sectionId="bots"
      reorderable={!windowScoped && reorderable && !botsExpanded}
      flushTop={windowScoped}
      fold={
        botsExpanded
          ? undefined
          : {
              collapsed,
              label: t(
                'bots.section.summary',
                '{{action}}, {{total}} bots, {{attention}} need you, {{unread}} unread, {{working}} working',
                {
                  action: collapseLabel,
                  total: preview.total,
                  attention: preview.attention,
                  unread: preview.unread,
                  working: preview.working
                }
              ),
              tooltip: collapseLabel,
              onToggle: toggleBots
            }
      }
      titleAccessory={
        collapsed ? null : (
          <div className="relative flex shrink-0 items-center">
            {expandButton}
            {collapseAll && !searchOpen ? (
              <BotsCollapseAllButton collapseAll={collapseAll} />
            ) : null}
          </div>
        )
      }
      summary={
        collapsed ? (
          <BotCollapsedPreview facts={facts} onOpenBot={onOpenBot} onRenameBot={onRenameBot} />
        ) : null
      }
      actions={
        collapsed ? null : (
          <>
            {hasEntries || windowScoped ? (
              <BotSidebarHeaderTools
                entries={savedEntries}
                searchOpen={searchOpen}
                searchButtonRef={searchButtonRef}
                onToggleSearch={onToggleSearch}
                showSearch={showSearch}
              />
            ) : null}
            <BotSidebarNewMenu
              open={newMenuOpen}
              onOpenChange={onNewMenuOpenChange}
              canCreateGroup={canCreateGroup}
              hideNewGroupWhenUnavailable={windowScoped}
              onNewBot={onNewBot}
              onImport={onImport}
              onNewGroup={onNewGroup}
            />
          </>
        )
      }
    />
  )
}
