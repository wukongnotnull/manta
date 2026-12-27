import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CaretDown as ChevronDown,
  GitDiff as GitCompare,
  SpinnerGap as LoaderCircle,
  DotsThree as MoreHorizontal
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { basename, joinPath } from '@/lib/path'
import { useAppStoreEntry, useAppStoreKey } from '@/store/use-app-store-keys'
import { useRepoById } from '@/store/repos/use-repository-catalog'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { watchRuntimeRepoBaseRefDefault } from '@/runtime/source-control/references/runtime-repo-client'
import { isFolderRepo } from '../../../../../../shared/repository/repo-kind'
import type { GitBranchCompareSummary } from '../../../../../../shared/git/diff/git-diff-compare-types'
import {
  mergeUncommittedChanges,
  readAllChanges,
  readUncommittedChanges,
  type SidePanelChange,
  type SidePanelChangesScope
} from './native-chat-side-panel-changes'
import { NativeChatSidePanelChangeRow } from './NativeChatSidePanelChangeRow'
import type { SidePanelDiffDisplay } from './NativeChatSidePanelFileDiff'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'

type Listing =
  | { status: 'loading' }
  | {
      status: 'ready'
      scope: SidePanelChangesScope
      changes: SidePanelChange[]
      compare: GitBranchCompareSummary | null
    }
  | { status: 'error'; message: string }

function Empty({ title, body }: { title: string; body?: string }): React.JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
      <GitCompare className="mb-1.5 size-5 text-chat-hint" />
      <div className="text-sm font-medium text-chat-foreground-strong">{title}</div>
      {body ? <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">{body}</p> : null}
    </div>
  )
}

/** Keeps the shown listing, and the open diffs it feeds, when a poll reports the same changes. */
function nextListing(
  current: Listing,
  scope: SidePanelChangesScope,
  changes: SidePanelChange[],
  compare: GitBranchCompareSummary | null,
  force: boolean
): Listing {
  if (
    !force &&
    current.status === 'ready' &&
    current.scope === scope &&
    JSON.stringify(current.changes) === JSON.stringify(changes) &&
    JSON.stringify(current.compare) === JSON.stringify(compare)
  ) {
    return current
  }
  return { status: 'ready', scope, changes, compare }
}

// The app only watches the active workspace, e.g. not the one a new-session draft targets.
const INACTIVE_WORKSPACE_POLL_MS = 5000

/** Read-only changes of the session's workspace, as the prototype's Changes tab lists them. */
export function NativeChatSidePanelChanges({
  worktreeId,
  visible,
  onOpenFile
}: {
  worktreeId: string | null
  visible: boolean
  onOpenFile: (absolutePath: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const repo = useRepoById(worktree?.repoId ?? null)
  const isFolder = repo ? isFolderRepo(repo) : false
  const worktreePath = worktree?.path ?? null
  const target = useMemo(
    () => (worktreeId && worktreePath ? { worktreeId, worktreePath } : null),
    [worktreeId, worktreePath]
  )
  const polledStatus = useAppStoreEntry('gitStatusByWorktree', worktreeId)
  const panelBaseRef = useAppStoreEntry('gitBranchCompareSummaryByWorktree', worktreeId)?.baseRef
  const [scope, setScope] = useState<SidePanelChangesScope>('uncommitted')
  const [defaultBaseRef, setDefaultBaseRef] = useState<string | null>(null)
  const [listing, setListing] = useState<Listing>({ status: 'loading' })
  const [refreshToken, setRefreshToken] = useState(0)
  const [pollTick, setPollTick] = useState(0)
  const isActiveWorktree = useAppStoreKey('activeWorktreeId', (id) => id === worktreeId)
  const [openPaths, setOpenPaths] = useState<ReadonlySet<string>>(() => new Set())
  const [display, setDisplay] = useState<SidePanelDiffDisplay>({
    sideBySide: false,
    wordWrap: true,
    hideWhitespace: false
  })
  const baseRef = panelBaseRef ?? defaultBaseRef
  const enabled = Boolean(target) && !isFolder
  // The branch scope includes edits on disk, so a new poll result re-reads it.
  const branchPollKey = useMemo(
    () => (scope === 'branch' && polledStatus ? JSON.stringify(polledStatus) : null),
    [polledStatus, scope]
  )

  useEffect(() => {
    if (!visible || !enabled || isActiveWorktree) {
      return
    }
    return installWindowVisibilityInterval({
      run: () => setPollTick((tick) => tick + 1),
      intervalMs: INACTIVE_WORKSPACE_POLL_MS,
      slowWhileUnfocused: true
    })
  }, [enabled, isActiveWorktree, visible])

  useEffect(() => {
    if (scope !== 'branch' || panelBaseRef || !enabled || !repo) {
      return
    }
    // oxlint-disable-next-line react-doctor/no-adjust-state-on-prop-change -- resetting before re-subscribing clears the previous repo's base ref; the watcher callbacks own the value afterwards.
    setDefaultBaseRef(null)
    return watchRuntimeRepoBaseRefDefault(worktree?.hostId ?? 'local', repo.id, {
      onResult: (result) => setDefaultBaseRef(result.defaultBaseRef),
      onError: () => setDefaultBaseRef(null)
    })
  }, [enabled, panelBaseRef, repo, scope, worktree?.hostId])

  useEffect(() => {
    if (!target || !enabled) {
      return
    }
    if (scope === 'branch' && !baseRef) {
      setListing({ status: 'loading' })
      return
    }
    let live = true
    setListing((current) => (current.status === 'ready' ? current : { status: 'loading' }))
    const read =
      scope === 'branch' && baseRef
        ? readAllChanges(target, baseRef)
        : readUncommittedChanges(target).then((changes) => ({ changes, compare: null }))
    read.then(
      (result) =>
        live &&
        setListing((current) =>
          nextListing(current, scope, result.changes, result.compare, refreshToken > 0)
        ),
      (error: unknown) =>
        live &&
        setListing({
          status: 'error',
          message: error instanceof Error ? error.message : String(error)
        })
    )
    return () => {
      live = false
    }
  }, [baseRef, branchPollKey, enabled, pollTick, refreshToken, scope, target])

  // The app polls the focused workspace; follow it so edits show up without a manual refresh.
  useEffect(() => {
    if (scope === 'uncommitted' && polledStatus) {
      // oxlint-disable-next-line react-doctor/no-adjust-state-on-prop-change -- the listing merges several external sources; folding the workspace poll in here is synchronization, not derived render state.
      setListing((current) =>
        nextListing(current, 'uncommitted', mergeUncommittedChanges(polledStatus), null, false)
      )
    }
  }, [polledStatus, scope])

  if (!target) {
    return (
      <Empty
        title={t('components.native-chat.sidePanel.noWorkspaceTitle', 'No workspace folder')}
        body={t(
          'components.native-chat.sidePanel.changesNoWorkspaceBody',
          'Choose a workspace for this chat to review its changes.'
        )}
      />
    )
  }
  if (isFolder) {
    return (
      <Empty
        title={t('components.native-chat.sidePanel.notGitTitle', 'Not a Git repository')}
        body={t(
          'components.native-chat.sidePanel.notGitBody',
          'Changes appear here for workspaces tracked by Git.'
        )}
      />
    )
  }

  const shown: Listing =
    listing.status === 'ready' && listing.scope !== scope ? { status: 'loading' } : listing
  const changes = shown.status === 'ready' ? shown.changes : []
  const branch = worktree?.branch?.replace(/^refs\/heads\//, '') ?? ''
  const scopeLabel =
    scope === 'branch'
      ? t('components.native-chat.sidePanel.scopeBranchShort', 'all changes')
      : t('components.native-chat.sidePanel.scopeUncommittedShort', 'working tree')
  const scopeItems: { id: SidePanelChangesScope; label: string }[] = [
    {
      id: 'branch',
      label: baseRef
        ? t('components.native-chat.sidePanel.scopeBranch', 'All changes vs {{base}}', {
            base: baseRef.replace(/^origin\//, '')
          })
        : t('components.native-chat.sidePanel.scopeBranchNoBase', 'All changes vs base branch')
    },
    {
      id: 'uncommitted',
      label: t('components.native-chat.sidePanel.scopeUncommitted', 'Uncommitted changes')
    }
  ]
  const settingsLabel = t('components.native-chat.sidePanel.changesSettings', 'Changes settings')
  const toggle = (key: keyof SidePanelDiffDisplay) => () =>
    setDisplay((current) => ({ ...current, [key]: !current[key] }))

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        role="toolbar"
        aria-label={t('components.native-chat.sidePanel.changesControls', 'Changes controls')}
        className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-3"
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="xs"
              className="min-w-0 shrink"
              aria-label={t('components.native-chat.sidePanel.diffScope', 'Diff scope')}
            >
              <span className="truncate text-chat-hint">{basename(target.worktreePath)}</span>
              <span className="truncate text-chat-foreground-strong">
                {branch ? `${branch} → ${scopeLabel}` : scopeLabel}
              </span>
              <ChevronDown className="size-3 text-chat-hint" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={4} className="min-w-[220px]">
            {scopeItems.map((item) => (
              <DropdownMenuItem key={item.id} onSelect={() => setScope(item.id)}>
                <Check className={scope === item.id ? 'size-3.5' : 'size-3.5 opacity-0'} />
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="icon-sm"
              className="shrink-0"
              aria-label={settingsLabel}
              title={settingsLabel}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={4} className="min-w-[220px]">
            <DropdownMenuItem
              disabled={openPaths.size === 0}
              onSelect={() => setOpenPaths(new Set())}
            >
              {t('components.native-chat.sidePanel.collapseAll', 'Collapse all files')}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={changes.length === 0 || openPaths.size === changes.length}
              onSelect={() => setOpenPaths(new Set(changes.map((change) => change.path)))}
            >
              {t('components.native-chat.sidePanel.expandAll', 'Expand all files')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={display.sideBySide} onSelect={toggle('sideBySide')}>
              {t('components.native-chat.sidePanel.sideBySide', 'Side by side')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={display.wordWrap} onSelect={toggle('wordWrap')}>
              {t('components.native-chat.sidePanel.wordWrap', 'Word wrap')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={display.hideWhitespace}
              onSelect={toggle('hideWhitespace')}
            >
              {t('components.native-chat.sidePanel.hideWhitespace', 'Hide whitespace changes')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setRefreshToken((value) => value + 1)}>
              {t('components.native-chat.sidePanel.refresh', 'Refresh')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {shown.status === 'loading' ? (
        <LoaderCircle className="m-4 size-4 animate-spin text-chat-hint" />
      ) : shown.status === 'error' ? (
        <p className="m-0 p-4 text-xs text-chat-hint">{shown.message}</p>
      ) : shown.compare && shown.compare.status !== 'ready' ? (
        <p className="m-0 p-4 text-xs text-chat-hint">
          {shown.compare.errorMessage ??
            t(
              'components.native-chat.sidePanel.compareUnavailable',
              'This branch can’t be compared with {{base}}.',
              {
                base: shown.compare.baseRef
              }
            )}
        </p>
      ) : changes.length === 0 ? (
        <Empty title={t('components.native-chat.sidePanel.noChanges', 'No changes')} />
      ) : (
        <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto">
          {changes.map((change) => (
            <NativeChatSidePanelChangeRow
              key={change.path}
              target={target}
              change={change}
              compare={shown.compare}
              open={openPaths.has(change.path)}
              onToggle={() =>
                setOpenPaths((current) => {
                  const next = new Set(current)
                  if (!next.delete(change.path)) {
                    next.add(change.path)
                  }
                  return next
                })
              }
              display={display}
              onOpenFile={(relativePath) => onOpenFile(joinPath(target.worktreePath, relativePath))}
            />
          ))}
        </div>
      )}
    </div>
  )
}
