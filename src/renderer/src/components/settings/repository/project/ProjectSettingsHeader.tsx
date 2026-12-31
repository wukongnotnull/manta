import { useRef, useState } from 'react'
import { DotsThree, Eye, EyeSlash, PencilSimple } from '@phosphor-icons/react'
import { toast } from 'sonner'
import {
  getRepoExecutionHostId,
  parseExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import { isRepoHidden } from '../../../../../../shared/project/catalog/hidden-projects'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import { useTranslate } from '@/i18n/use-translate'
import { isImeCompositionKeyDown } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { useBlurSaveOnUnmount } from '@/lib/text-input/focus/use-blur-save-on-unmount'
import { setProjectHidden } from '@/components/sidebar/hidden-projects/set-project-hidden'
import { RepoIconGlyph } from '../../../repo/repo-icon'
import { Button } from '../../../ui/button'
import { Input } from '../../../ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '../../../ui/popover'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '../../../ui/dropdown-menu'
import { useSettingsTargetReveal } from '../../section-layout/settings-target-highlight'
import type { SettingsSearchEntry } from '../../search/settings-search'
import { RepositoryIconPicker } from '../identity/RepositoryIconPicker'
import { getRepositoryIconSectionId } from '../repository-settings-targets'
import type { RepositoryPaneRepoUpdate } from '../repository-pane-repo-update'

type ProjectIdentityProps = {
  repo: Repo
  updateRepo: (repoId: string, updates: RepositoryPaneRepoUpdate) => void | Promise<boolean>
}

function ProjectName({
  repo,
  updateRepo,
  label
}: ProjectIdentityProps & { label: string }): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState<{ initial: string; value: string } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const editing = useRef(false)
  const begin = (): void => {
    editing.current = true
    setDraft({ initial: repo.displayName, value: repo.displayName })
  }
  const reveal = useSettingsTargetReveal<HTMLDivElement>(begin)
  const save = async (): Promise<void> => {
    const name = draft?.value.trim()
    if (!name || name === draft?.initial.trim() || name === repo.displayName.trim()) {
      return
    }
    if ((await updateRepo(repo.id, { displayName: name })) === false) {
      toast.error(t('settings.project.renameFailed', 'Could not rename the project.'))
    }
  }
  useBlurSaveOnUnmount(() => editing.current && draft !== null, save)
  const finish = (commit: boolean, restoreFocus = false): void => {
    if (!editing.current) {
      return
    }
    editing.current = false
    if (commit) {
      void save()
    }
    setDraft(null)
    if (restoreFocus) {
      requestAnimationFrame(() => buttonRef.current?.focus({ preventScroll: true }))
    }
  }

  return (
    <div ref={reveal} data-settings-search-title={label} className="min-w-0 flex-1">
      {draft ? (
        <Input
          ref={(node) => {
            if (node && document.activeElement !== node) {
              node.focus()
              node.select()
            }
          }}
          id={`repo-display-name-${repo.id}`}
          aria-label={label}
          value={draft.value}
          autoComplete="off"
          spellCheck={false}
          className="h-8 max-w-full"
          onChange={(event) => setDraft({ ...draft, value: event.currentTarget.value })}
          onBlur={() => finish(true)}
          onKeyDown={(event) => {
            event.stopPropagation()
            if (isImeCompositionKeyDown(event)) {
              return
            }
            if (event.key === 'Enter' || event.key === 'Escape') {
              event.preventDefault()
              finish(event.key === 'Enter', true)
            }
          }}
        />
      ) : (
        <Button
          ref={buttonRef}
          type="button"
          variant="ghost"
          size="menu"
          className="-ml-2 max-w-full justify-start"
          title={repo.displayName}
          aria-label={t('settings.project.rename', 'Rename {{name}}', { name: repo.displayName })}
          onClick={begin}
        >
          <span className="min-w-0 truncate text-base font-semibold text-foreground">
            {repo.displayName}
          </span>
          <PencilSimple className="size-3.5 text-muted-foreground" />
        </Button>
      )}
    </div>
  )
}

function ProjectVisibilityMenu({
  repo,
  entry
}: {
  repo: Repo
  entry: SettingsSearchEntry
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const reveal = useSettingsTargetReveal<HTMLButtonElement>(() => setOpen(true))
  const hidden = isRepoHidden(repo)
  const action = hidden ? t('settings.project.showInSidebar', 'Show in sidebar') : entry.title
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          ref={reveal}
          type="button"
          variant="ghost-muted"
          size="icon"
          data-settings-search-title={entry.title}
          aria-label={t('settings.project.actions', 'Project actions')}
        >
          <DotsThree weight="bold" className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-[calc(100vw-2rem)]">
        <DropdownMenuItem onSelect={() => void setProjectHidden([repo], !hidden, repo.displayName)}>
          {hidden ? <Eye /> : <EyeSlash />}
          {action}
        </DropdownMenuItem>
        {!hidden ? (
          <p className="max-w-64 px-2 py-1.5 text-xs text-muted-foreground">
            {entry.description}
            {parseExecutionHostId(getRepoExecutionHostId(repo))?.kind === 'runtime' ? (
              <span className="mt-1 block">
                {t(
                  'settings.project.sharedVisibility',
                  'This affects everyone connected to this host.'
                )}
              </span>
            ) : null}
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ProjectSettingsHeader({
  repo,
  updateRepo,
  entries
}: ProjectIdentityProps & {
  entries: {
    displayName: SettingsSearchEntry
    icon: SettingsSearchEntry
    sidebarVisibility: SettingsSearchEntry
  }
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const reveal = useSettingsTargetReveal<HTMLButtonElement>(() => setOpen(true))
  const iconLabel = repo.repoIcon
    ? t('auto.components.sidebar.WorktreeList.e82d3589a1', 'Change Project Icon')
    : t('settings.project.addIcon', 'Add icon')
  const name = <ProjectName repo={repo} updateRepo={updateRepo} label={entries.displayName.title} />
  return (
    <div className="-mr-2 flex min-w-0 items-center gap-1">
      {repo.repoIcon ? null : name}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={getRepositoryIconSectionId(repo.id)}
            ref={reveal}
            type="button"
            variant={repo.repoIcon ? 'ghost' : 'ghost-muted'}
            size={repo.repoIcon ? 'icon' : 'menu'}
            className={repo.repoIcon ? '-ml-2' : undefined}
            data-settings-search-title={entries.icon.title}
            aria-label={iconLabel}
            title={iconLabel}
          >
            {repo.repoIcon ? (
              <RepoIconGlyph
                repoIcon={repo.repoIcon}
                color={repo.badgeColor}
                className="size-5"
                iconClassName="size-5"
              />
            ) : (
              iconLabel
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align={repo.repoIcon ? 'start' : 'end'}
          className="w-72 max-w-[calc(100vw-2rem)]"
          aria-label={entries.icon.title}
        >
          <div className="p-2">
            <RepositoryIconPicker
              repo={repo}
              updateRepo={updateRepo}
              onClose={() => setOpen(false)}
            />
          </div>
        </PopoverContent>
      </Popover>
      {repo.repoIcon ? name : null}
      <ProjectVisibilityMenu repo={repo} entry={entries.sidebarVisibility} />
    </div>
  )
}
