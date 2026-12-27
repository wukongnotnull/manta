import { useMemo, useState } from 'react'
import {
  Check,
  CaretDown as ChevronDown,
  Folder,
  FolderOpen,
  Globe,
  Plus,
  MagnifyingGlass as Search
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import type { AddProjectMenuAction } from '@/components/sidebar/project-admission/dialog/add-repo-dialog-types'
import {
  projectSelectionsEqual,
  type NewSessionProjectOption,
  type NewSessionProjectSelection
} from './new-session-selector-model'
import { usePickerListboxNavigation } from './use-picker-listbox-navigation'

const TRIGGER_LAYOUT_CLASS = 'min-w-0 max-w-52 shrink justify-start'

export function NewSessionProjectPicker({
  projects,
  selectedProject,
  locked = false,
  onSelectProject,
  onAddProjectAction
}: {
  projects: readonly NewSessionProjectOption[]
  selectedProject: NewSessionProjectSelection | null
  locked?: boolean
  onSelectProject: (project: NewSessionProjectSelection) => void
  onAddProjectAction: (action: AddProjectMenuAction) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const selectedOption = useMemo(
    () => projects.find((item) => projectSelectionsEqual(item.selection, selectedProject)) ?? null,
    [projects, selectedProject]
  )
  const showSearch = projects.length >= 8
  const normalizedQuery = query.trim().toLowerCase()
  const visibleProjects = useMemo(() => {
    if (!normalizedQuery) {
      return projects
    }
    return projects.filter(
      (item) =>
        item.displayName.toLowerCase().includes(normalizedQuery) ||
        item.path.toLowerCase().includes(normalizedQuery)
    )
  }, [normalizedQuery, projects])
  const { containerRef, onKeyDown, onPointerMove } = usePickerListboxNavigation({
    open,
    query,
    optionCount: visibleProjects.length
  })

  const triggerLabel =
    selectedOption?.displayName ?? t('components.newSession.project.select', 'Select project')

  const trigger = (
    <Button
      type="button"
      variant={selectedOption ? 'ghost' : 'ghost-muted-disclosure'}
      size="xs"
      disabled={locked}
      data-new-session-project-trigger=""
      className={TRIGGER_LAYOUT_CLASS}
    >
      <Folder className="size-3.5 shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{triggerLabel}</span>
      {!locked ? <ChevronDown className="size-3 shrink-0 opacity-65" aria-hidden /> : null}
    </Button>
  )

  if (locked) {
    return trigger
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setQuery('')
        }
      }}
    >
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        tone="menu"
        align="start"
        side="top"
        sideOffset={8}
        wheelScroll
        className="w-64 max-w-[calc(100vw-24px)]"
      >
        <div ref={containerRef} onKeyDown={onKeyDown} onPointerMove={onPointerMove} className="p-1">
          {showSearch ? (
            <div className="mb-1 border-b border-border/60 px-1 pt-0.5 pb-1.5">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  surface="embedded"
                  density="compact"
                  inset="leadingIcon"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t(
                    'components.newSession.project.searchPlaceholder',
                    'Search projects…'
                  )}
                />
              </div>
            </div>
          ) : null}

          <div
            role="listbox"
            aria-label={t('components.newSession.project.ariaLabel', 'Project')}
            className="max-h-64 overflow-y-auto scrollbar-sleek"
          >
            {visibleProjects.length === 0 ? (
              <div className="px-2.5 py-2.5 text-center text-xs text-muted-foreground">
                {projects.length === 0
                  ? t('components.newSession.project.emptyHost', 'No projects on this host')
                  : t('components.newSession.project.noMatches', 'No matching projects')}
              </div>
            ) : (
              visibleProjects.map((item) => {
                const isSelected = projectSelectionsEqual(item.selection, selectedProject)
                return (
                  <Button
                    key={item.key}
                    type="button"
                    variant="picker-item"
                    size="picker-item"
                    role="option"
                    aria-selected={isSelected}
                    aria-pressed={isSelected}
                    title={item.path}
                    onClick={() => {
                      onSelectProject(item.selection)
                      setOpen(false)
                    }}
                  >
                    <Folder className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{item.displayName}</span>
                    {isSelected ? (
                      <Check className="size-3.5 shrink-0 text-foreground" aria-hidden />
                    ) : null}
                  </Button>
                )
              })
            )}
          </div>

          <div className="my-1 border-t border-border/60" />
          <Button
            type="button"
            variant="picker-item"
            size="picker-item"
            onClick={() => {
              setOpen(false)
              onAddProjectAction('browse')
            }}
          >
            <FolderOpen className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate text-muted-foreground">
              {t(
                'auto.components.sidebar.add.repo.local.start.actions.2281fdc8c7',
                'Browse folder'
              )}
            </span>
          </Button>
          <Button
            type="button"
            variant="picker-item"
            size="picker-item"
            onClick={() => {
              setOpen(false)
              onAddProjectAction('clone')
            }}
          >
            <Globe className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate text-muted-foreground">
              {t(
                'auto.components.sidebar.add.repo.local.start.actions.7edb8ebe24',
                'Clone from URL'
              )}
            </span>
          </Button>
          <Button
            type="button"
            variant="picker-item"
            size="picker-item"
            onClick={() => {
              setOpen(false)
              onAddProjectAction('create')
            }}
          >
            <Plus className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate text-muted-foreground">
              {t(
                'auto.components.sidebar.add.repo.local.start.actions.c709860596',
                'Create new project'
              )}
            </span>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
