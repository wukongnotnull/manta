import { useMemo, useState } from 'react'
import {
  Check,
  CaretDown as ChevronDown,
  Laptop,
  MagnifyingGlass as Search
} from '@phosphor-icons/react'
import { useAppStore } from '@/store'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { WorktreeSplitIcon } from '@/components/icons/WorktreeSplitIcon'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import { buildNativeChatWorktreeMenuItems } from '../native-chat/composer/controls/native-chat-worktree-menu-items'
import type { NewSessionWorktreeMode } from './new-session-selector-types'
import { NewSessionNewWorktreeOption } from './NewSessionNewWorktreeOption'
import { usePickerListboxNavigation } from './use-picker-listbox-navigation'

const EMPTY_WORKTREES: readonly Worktree[] = []
const TRIGGER_LAYOUT_CLASS = 'min-w-0 max-w-48 shrink justify-start'

function shortBranchName(branch: string): string {
  return branch.replace(/^refs\/heads\//, '')
}

export function NewSessionWorktreePicker({
  repo,
  hostId,
  isGitProject,
  repoHasNoCommits = false,
  worktrees,
  worktreeMode,
  baseBranch,
  onSelectMode,
  onSelectBaseBranch
}: {
  repo: Repo | null
  hostId: ExecutionHostId
  isGitProject: boolean
  repoHasNoCommits?: boolean
  worktrees: readonly Worktree[]
  worktreeMode: NewSessionWorktreeMode
  baseBranch: string | null
  onSelectMode: (mode: NewSessionWorktreeMode) => void
  onSelectBaseBranch: (branch: string) => void
}): React.JSX.Element {
  const repoId = repo?.id ?? null
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const repoWorktrees =
    useAppStoreEntry('worktreesByRepo', isGitProject ? repoId : null) ?? EMPTY_WORKTREES
  const detectedWorktrees = useAppStoreEntry(
    'detectedWorktreesByRepo',
    isGitProject ? repoId : null
  )?.worktrees

  const existingWorktrees = useMemo(() => {
    if (!isGitProject || !repoId) {
      return []
    }
    return buildNativeChatWorktreeMenuItems(repoWorktrees, detectedWorktrees, hostId).filter(
      (item) => !item.worktree.isMainWorktree
    )
  }, [detectedWorktrees, hostId, isGitProject, repoId, repoWorktrees])

  const selectedExisting =
    worktreeMode.kind === 'existing-worktree'
      ? existingWorktrees.find((item) => item.worktree.id === worktreeMode.worktreeId)?.worktree
      : undefined

  const normalizedQuery = query.trim().toLowerCase()
  const visibleExisting = useMemo(() => {
    if (!normalizedQuery) {
      return existingWorktrees
    }
    return existingWorktrees.filter(
      ({ worktree }) =>
        worktree.displayName.toLowerCase().includes(normalizedQuery) ||
        shortBranchName(worktree.branch).toLowerCase().includes(normalizedQuery)
    )
  }, [existingWorktrees, normalizedQuery])
  const { containerRef, onKeyDown, onPointerMove } = usePickerListboxNavigation({
    open,
    query,
    optionCount: visibleExisting.length
  })

  const isNewWorktree = isGitProject && worktreeMode.kind === 'new-worktree'
  const isExistingWorktree = isGitProject && worktreeMode.kind === 'existing-worktree'
  // A plain folder is only ever a local checkout; a Git project's own checkout is its main worktree.
  const checkoutLabel = isGitProject
    ? t('components.newSession.worktree.mainWorktree', 'Main worktree')
    : t('components.newSession.worktree.localCheckout', 'Local checkout')
  const triggerLabel =
    !isGitProject || worktreeMode.kind === 'local-checkout'
      ? checkoutLabel
      : isNewWorktree
        ? t('components.newSession.worktree.newWorktree', 'New worktree')
        : (selectedExisting?.displayName ?? checkoutLabel)

  const handleOpenChange = (next: boolean): void => {
    setOpen(next)
    if (!next) {
      setQuery('')
    } else if (isGitProject && repoId) {
      void useAppStore
        .getState()
        .fetchWorktrees(repoId, hostId ? { executionHostId: hostId } : undefined)
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={
            isNewWorktree ? 'theme-accent' : isExistingWorktree ? 'ghost' : 'ghost-muted-disclosure'
          }
          size="xs"
          data-new-session-worktree-trigger=""
          className={TRIGGER_LAYOUT_CLASS}
        >
          {isGitProject ? (
            <WorktreeSplitIcon className="size-3.5 shrink-0" />
          ) : (
            <Laptop className="size-3.5 shrink-0" aria-hidden />
          )}
          <span className="min-w-0 truncate">{triggerLabel}</span>
          <ChevronDown className="size-3 shrink-0 opacity-65" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        tone="menu"
        align="start"
        side="top"
        sideOffset={8}
        wheelScroll
        className="w-68 max-w-[calc(100vw-24px)]"
      >
        <div ref={containerRef} onKeyDown={onKeyDown} onPointerMove={onPointerMove} className="p-1">
          <div
            role="listbox"
            aria-label={t('components.newSession.worktree.ariaLabel', 'Worktree')}
          >
            <Button
              type="button"
              variant="picker-item"
              size="picker-item"
              role="option"
              aria-selected={!isGitProject || worktreeMode.kind === 'local-checkout'}
              aria-pressed={!isGitProject || worktreeMode.kind === 'local-checkout'}
              onClick={() => {
                onSelectMode({ kind: 'local-checkout' })
                setOpen(false)
              }}
            >
              {isGitProject ? (
                <WorktreeSplitIcon className="size-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <Laptop className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <span className="min-w-0 flex-1 truncate">{checkoutLabel}</span>
              {!isGitProject || worktreeMode.kind === 'local-checkout' ? (
                <Check className="size-3.5 shrink-0 text-foreground" aria-hidden />
              ) : null}
            </Button>

            {isGitProject && repo && !repoHasNoCommits ? (
              <NewSessionNewWorktreeOption
                repo={repo}
                hostId={hostId}
                worktrees={worktrees}
                baseBranch={baseBranch}
                selected={isNewWorktree}
                onSelectDefaultBase={() => {
                  onSelectMode({ kind: 'new-worktree' })
                  setOpen(false)
                }}
                onSelectBaseBranch={(branch) => {
                  onSelectMode({ kind: 'new-worktree' })
                  onSelectBaseBranch(branch)
                  setOpen(false)
                }}
              />
            ) : (
              <Button type="button" variant="picker-item" size="picker-item" role="option" disabled>
                <WorktreeSplitIcon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">
                  {t('components.newSession.worktree.newWorktree', 'New worktree')}
                </span>
              </Button>
            )}

            {!isGitProject ? (
              <p className="px-2.5 pt-1 pb-1.5 text-xs text-muted-foreground">
                {t(
                  'components.newSession.worktree.gitOnlyHint',
                  'Worktrees are only available for Git repositories'
                )}
              </p>
            ) : repoHasNoCommits ? (
              <p className="px-2.5 pt-1 pb-1.5 text-xs text-muted-foreground">
                {t(
                  'components.newSession.worktree.noCommitsHint',
                  'Create an initial commit before using worktrees'
                )}
              </p>
            ) : null}
          </div>

          {isGitProject && existingWorktrees.length > 0 ? (
            <>
              <div className="my-1 border-t border-border/60" />
              <div className="px-2.5 py-1 text-2xs font-medium text-muted-foreground">
                {t('components.newSession.worktree.existingHeading', 'Existing worktrees')}
              </div>
              {existingWorktrees.length >= 6 ? (
                <div className="px-1 pb-1">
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
                        'components.native-chat.worktreeMenu.searchPlaceholder',
                        'Search worktrees or branches…'
                      )}
                    />
                  </div>
                </div>
              ) : null}
              <div
                role="listbox"
                aria-label={t(
                  'components.newSession.worktree.existingHeading',
                  'Existing worktrees'
                )}
                data-picker-filtered-options=""
                className="max-h-48 overflow-y-auto scrollbar-sleek"
              >
                {visibleExisting.length === 0 ? (
                  <div className="px-2.5 py-2 text-center text-xs text-muted-foreground">
                    {t('components.native-chat.worktreeMenu.noMatches', 'No matching worktrees')}
                  </div>
                ) : (
                  visibleExisting.map(({ worktree, isExternal }) => {
                    const isSelected =
                      worktreeMode.kind === 'existing-worktree' &&
                      worktreeMode.worktreeId === worktree.id
                    const branchLabel = shortBranchName(worktree.branch)
                    return (
                      <Button
                        key={worktree.id}
                        type="button"
                        variant="picker-item"
                        size="picker-item"
                        role="option"
                        aria-selected={isSelected}
                        aria-pressed={isSelected}
                        title={worktree.path}
                        onClick={() => {
                          onSelectMode({ kind: 'existing-worktree', worktreeId: worktree.id })
                          setOpen(false)
                        }}
                      >
                        <WorktreeSplitIcon className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">
                          {worktree.displayName}
                          {branchLabel ? (
                            <span className="ml-1.5 font-mono text-2xs text-muted-foreground">
                              {branchLabel}
                            </span>
                          ) : null}
                        </span>
                        {isExternal ? (
                          <span className="shrink-0 rounded bg-muted px-1 py-0.5 text-3xs text-muted-foreground">
                            {t('components.newSession.worktree.externalBadge', 'External')}
                          </span>
                        ) : null}
                        {isSelected ? (
                          <Check className="size-3.5 shrink-0 text-foreground" aria-hidden />
                        ) : null}
                      </Button>
                    )
                  })
                )}
              </div>
            </>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
