import { useId } from 'react'
import { Check, Plus, MagnifyingGlass as Search, Sparkle as Sparkles } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { NativeChatWorktreeMenuItem } from './native-chat-worktree-menu-items'
import { NativeChatWorktreeCreateForm } from './NativeChatWorktreeCreateForm'
import { NativeChatWorktreeMenuRow } from './NativeChatWorktreeMenuRow'

export function NativeChatCompactWorktreePopoverBody({
  worktreeId,
  worktreePath,
  hostId,
  branch,
  isWorking,
  repoHasNoCommits = false,
  spawnInWorktree,
  creating,
  search,
  visibleWorktrees,
  hasHistory,
  carryContext,
  onSearchChange,
  onToggleSpawnInWorktree,
  onToggleCreating,
  onCancelCreating,
  onSubmitCreate,
  onSelectWorktree,
  onDeleteWorktree,
  onCarryContextChange
}: {
  worktreeId: string | undefined
  worktreePath: string | undefined
  hostId: ExecutionHostId | undefined
  branch: string | undefined
  isWorking: boolean
  repoHasNoCommits?: boolean
  spawnInWorktree: boolean
  creating: boolean
  search: string
  visibleWorktrees: readonly NativeChatWorktreeMenuItem[]
  hasHistory: boolean
  carryContext: boolean
  onSearchChange: (next: string) => void
  onToggleSpawnInWorktree: () => void
  onToggleCreating: () => void
  onCancelCreating: () => void
  onSubmitCreate: (payload: { name: string; baseBranch?: string }) => void
  onSelectWorktree: (item: NativeChatWorktreeMenuItem) => void
  onDeleteWorktree: (target: Worktree) => void
  onCarryContextChange: (next: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const carryCheckboxId = useId()

  return (
    <>
      <div className="border-b border-border/60 px-2 py-1.5">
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

      <div className="border-b border-border/60 p-1">
        <Button
          type="button"
          variant="picker-item"
          size="picker-item"
          disabled={isWorking || repoHasNoCommits}
          aria-pressed={spawnInWorktree}
          onClick={onToggleSpawnInWorktree}
        >
          <Sparkles className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate font-medium">
            {t(
              'components.native-chat.worktreeMenu.spawnOnSendOption',
              'Auto-create worktree on next send'
            )}
          </span>
          {spawnInWorktree ? <Check className="size-3.5 shrink-0" /> : null}
        </Button>

        <Button
          type="button"
          variant="picker-item"
          size="picker-item"
          disabled={repoHasNoCommits}
          aria-pressed={creating}
          onClick={onToggleCreating}
        >
          <Plus className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate font-medium">
            {t('components.native-chat.worktreeMenu.createImmediate', 'New worktree now…')}
          </span>
        </Button>

        {repoHasNoCommits ? (
          <p className="px-2.5 pt-1 pb-1.5 text-xs text-muted-foreground">
            {t(
              'components.newSession.worktree.noCommitsHint',
              'Create an initial commit before using worktrees'
            )}
          </p>
        ) : null}
      </div>

      {creating ? (
        <NativeChatWorktreeCreateForm
          worktreeId={worktreeId}
          worktreePath={worktreePath}
          hostId={hostId}
          currentBranch={branch}
          onCancel={onCancelCreating}
          onSubmit={onSubmitCreate}
        />
      ) : null}

      <div
        role="listbox"
        className="max-h-56 overflow-y-auto p-1 scrollbar-sleek"
        aria-label={t('components.native-chat.composerWorkspace.worktree', 'Worktree')}
      >
        {visibleWorktrees.length === 0 ? (
          <div className="px-2.5 py-3 text-center text-xs text-muted-foreground">
            {t('components.native-chat.worktreeMenu.noMatches', 'No matching worktrees')}
          </div>
        ) : (
          visibleWorktrees.map((item) => (
            <NativeChatWorktreeMenuRow
              key={item.worktree.id}
              worktree={item.worktree}
              isCurrent={!spawnInWorktree && item.worktree.id === worktreeId}
              isExternal={item.isExternal}
              onSelect={() => onSelectWorktree(item)}
              onDelete={onDeleteWorktree}
            />
          ))
        )}
      </div>

      {hasHistory ? (
        <div className="border-t border-border/60 bg-muted/25 px-2.5 py-1.5">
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
    </>
  )
}
