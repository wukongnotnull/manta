import { Folders } from '@phosphor-icons/react'
import { PROJECT_SETTINGS_SECTION_ID } from './settings-navigation-types'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

export function SettingsSidebarFooter({
  pinnedPages,
  count,
  activeSectionId,
  modal = false,
  onSelect,
  onPreload,
  navItemClassName
}: {
  /** Pages pinned above Projects, such as Usage & accounts. */
  pinnedPages?: React.ReactNode
  count: number
  activeSectionId: string
  modal?: boolean
  onSelect: (sectionId: string) => void
  onPreload?: (sectionId: string) => void
  navItemClassName: (active: boolean) => string
}): React.JSX.Element {
  const t = useTranslate()
  const projectsActive = activeSectionId === PROJECT_SETTINGS_SECTION_ID
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col gap-0.5 border-t px-3 py-2',
        modal ? 'border-border' : 'border-worktree-sidebar-border'
      )}
    >
      {pinnedPages}
      <button
        type="button"
        aria-current={projectsActive ? 'page' : undefined}
        data-current={projectsActive ? 'true' : undefined}
        onPointerEnter={() => onPreload?.(PROJECT_SETTINGS_SECTION_ID)}
        onFocus={() => onPreload?.(PROJECT_SETTINGS_SECTION_ID)}
        onClick={() => onSelect(PROJECT_SETTINGS_SECTION_ID)}
        className={navItemClassName(projectsActive)}
      >
        <Folders className={modal ? 'size-[15px] shrink-0' : 'size-4 shrink-0'} />
        <span className="truncate">
          {t('settings.breadcrumb.projectSettings', 'Project Settings')}
        </span>
        <span
          className={cn(
            'ml-auto text-xs tabular-nums',
            modal ? 'text-(--cds-text-muted)' : 'text-worktree-sidebar-foreground/65'
          )}
        >
          {count}
        </span>
      </button>
    </div>
  )
}
