import React, { Suspense } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useTranslate } from '@/i18n/use-translate'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { SidebarOptionsPopover } from './SidebarOptionsPopover'
import { useWorkspaceOptionsFilterBadge } from './use-workspace-options-filter-badge'

const WorkspaceOptionsMenuItems = lazy(() =>
  import('./workspace-options-menu-items').then((module) => ({
    default: module.WorkspaceOptionsMenuItems
  }))
)

const LazyWorktreeCardsKeptHintContent = lazy(
  () =>
    import('../../workspace-card/template/WorktreeCardsIntroNotice').then((module) => ({
      default: module.WorktreeCardsKeptHintContent
    })),
  { reloadKey: 'worktree-cards-kept-hint-content' }
)

const dismissKeptHint = (): void => useAppStore.getState().setWorktreeCardsIntroKeptHintOpen(false)

type SidebarWorkspaceOptionsMenuProps = {
  preserveWorkspaceBoardOpen?: boolean
  onMenuOpenChange?: (open: boolean) => void
}

const SidebarWorkspaceOptionsMenu = React.memo(function SidebarWorkspaceOptionsMenu({
  preserveWorkspaceBoardOpen = false,
  onMenuOpenChange
}: SidebarWorkspaceOptionsMenuProps) {
  const t = useTranslate()
  useUiLanguageRevision()
  const { hasAnyFilter, activeFilterCount, showClearProjectFilter } =
    useWorkspaceOptionsFilterBadge()
  const keptHintOpen = useAppStoreKey('worktreeCardsIntroKeptHintOpen')

  const baseLabel = t('sidebar.projectSessions.listOptions', 'List options')
  return (
    <SidebarOptionsPopover
      ariaLabel={
        hasAnyFilter
          ? t(
              'sidebar.projectSessions.listOptionsActiveFilters',
              'List options ({{count}} filters active)',
              { count: activeFilterCount }
            )
          : baseLabel
      }
      tooltip={
        hasAnyFilter
          ? t(
              'sidebar.projectSessions.listOptionsFilterCount',
              'List options ({{count}} filters)',
              {
                count: activeFilterCount
              }
            )
          : baseLabel
      }
      preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
      onMenuOpenChange={onMenuOpenChange}
      hint={{
        open: keptHintOpen,
        onDismiss: dismissKeptHint,
        content: keptHintOpen ? (
          <Suspense fallback={null}>
            <LazyWorktreeCardsKeptHintContent />
          </Suspense>
        ) : null
      }}
    >
      <Suspense fallback={null}>
        <WorkspaceOptionsMenuItems
          preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
          showClearProjectFilter={showClearProjectFilter}
        />
      </Suspense>
    </SidebarOptionsPopover>
  )
})

export default SidebarWorkspaceOptionsMenu
