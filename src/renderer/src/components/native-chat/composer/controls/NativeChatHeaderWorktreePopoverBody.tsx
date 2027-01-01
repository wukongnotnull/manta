import { useId } from 'react'
import { Check, MagnifyingGlass as Search } from '@phosphor-icons/react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { WorktreeSplitIcon } from '@/components/icons/WorktreeSplitIcon'
import { NewSessionNewWorktreeOption } from '@/components/new-session/NewSessionNewWorktreeOption'
import { usePickerListboxNavigation } from '@/components/new-session/use-picker-listbox-navigation'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { NativeChatWorktreeMenuItem } from './native-chat-worktree-menu-items'
import { useNativeChatWorktreeSpawnBaseBranch } from './native-chat-worktree-spawn-store'

function shortBranchName(branch: string): string {
  return branch.replace(/^refs\/heads\//, '')
}

export function NativeChatHeaderWorktreePopoverBody({
  repoId,
  hostId,
  draftScopeKey,
  worktrees,
  worktreeId,
  kind,
  isWorking,
  repoHasNoCommits = false,
  spawnInWorktree,
  search,
  onSearchChange,
  mainWorktreeItem,
  existingWorktrees,
  visibleExistingWorktrees,
  hasHistory,
  carryContext,
  onCarryContextChange,
  onSelectLocalCheckout,
  onSelectNewWorktree,
  onSelectExistingWorktree
}: {
  repoId: string
  hostId: ExecutionHostId | undefined
  draftScopeKey: string
  worktrees: readonly Worktree[]
  worktreeId: string | undefined
  kind: 'main' | 'worktree'
  isWorking: boolean
  repoHasNoCommits?: boolean
  spawnInWorktree: boolean
  search: string
  onSearchChange: (next: string) => void
  mainWorktreeItem: NativeChatWorktreeMenuItem | undefined
  existingWorktrees: readonly NativeChatWorktreeMenuItem[]
  visibleExistingWorktrees: readonly NativeChatWorktreeMenuItem[]
  hasHistory: boolean
  carryContext: boolean
  onCarryContextChange: (next: boolean) => void
  onSelectLocalCheckout: () => void
  onSelectNewWorktree: (baseBranch?: string) => void
  onSelectExistingWorktree: (item: NativeChatWorktreeMenuItem) => void
}): React.JSX.Element {
  const t = useTranslate()
  const carryCheckboxId = useId()
  const repo = useAppStoreKey(
    'repos',
    (repos) => repos.find((candidate) => candidate.id === repoId) ?? null
  )
  const [spawnBaseBranch] = useNativeChatWorktreeSpawnBaseBranch(draftScopeKey)
  const isLocalSelected = !spawnInWorktree && kind === 'main'
  const { containerRef, onKeyDown, onPointerMove } = usePickerListboxNavigation({
    query: search,
    optionCount: visibleExistingWorktrees.length
  })

  return (
    <div ref={containerRef} onKeyDown={onKeyDown} onPointerMove={onPointerMove} className="p-1">
      <div role="listbox" aria-label={t('components.newSession.worktree.ariaLabel', 'Worktree')}>
        <Button
          type="button"
          variant="picker-item"
          size="picker-item"
          role="option"
          disabled={!mainWorktreeItem && kind !== 'main'}
          aria-selected={isLocalSelected}
          aria-pressed={isLocalSelected}
          onClick={onSelectLocalCheckout}
        >
          <WorktreeSplitIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">
            {t('components.newSession.worktree.mainWorktree', 'Main worktree')}
          </span>
          {isLocalSelected ? (
            <Check className="size-3.5 shrink-0 text-foreground" aria-hidden />
          ) : null}
        </Button>

        {!isWorking && !repoHasNoCommits && repo && hostId ? (
          <NewSessionNewWorktreeOption
            repo={repo}
            hostId={hostId}
            worktrees={worktrees}
            baseBranch={spawnBaseBranch}
            selected={spawnInWorktree}
            onSelectDefaultBase={() => onSelectNewWorktree()}
            onSelectBaseBranch={onSelectNewWorktree}
          />
        ) : (
          <Button
            type="button"
            variant="picker-item"
            size="picker-item"
            role="option"
            disabled
            aria-selected={spawnInWorktree}
            aria-pressed={spawnInWorktree}
          >
            <WorktreeSplitIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">
              {t('components.newSession.worktree.newWorktree', 'New worktree')}
            </span>
            {spawnInWorktree ? (
              <Check className="size-3.5 shrink-0 text-foreground" aria-hidden />
            ) : null}
          </Button>
        )}

        {repoHasNoCommits ? (
          <p className="px-2.5 pt-1 pb-1.5 text-xs text-muted-foreground">
            {t(
              'components.newSession.worktree.noCommitsHint',
              'Create an initial commit before using worktrees'
            )}
          </p>
        ) : null}
      </div>

      {existingWorktrees.length > 0 ? (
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
                  value={search}
                  onChange={(event) => onSearchChange(event.target.value)}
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
            aria-label={t('components.newSession.worktree.existingHeading', 'Existing worktrees')}
            data-picker-filtered-options=""
            className="max-h-48 overflow-y-auto scrollbar-sleek"
          >
            {visibleExistingWorktrees.length === 0 ? (
              <div className="px-2.5 py-2 text-center text-xs text-muted-foreground">
                {t('components.native-chat.worktreeMenu.noMatches', 'No matching worktrees')}
              </div>
            ) : (
              visibleExistingWorktrees.map((item) => {
                const { worktree, isExternal } = item
                const isSelected = !spawnInWorktree && worktree.id === worktreeId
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
                    onClick={() => onSelectExistingWorktree(item)}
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
                        {t('components.native-chat.worktreeMenu.externalBadge', 'External')}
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

      {hasHistory ? (
        <div className="mt-1 border-t border-border/60 px-2.5 pt-2 pb-1">
          <label
            htmlFor={carryCheckboxId}
            className="flex cursor-pointer items-center gap-2 text-2xs text-muted-foreground select-none hover:text-foreground"
          >
            <Checkbox
              id={carryCheckboxId}
              size="sm"
              checked={carryContext}
              onCheckedChange={(next) => onCarryContextChange(next === true)}
            />
            <span className="text-balance">
              {t(
                'components.native-chat.worktreeMenu.carryContext',
                'Carry chat context when creating or switching worktrees'
              )}
            </span>
          </label>
        </div>
      ) : null}
    </div>
  )
}
