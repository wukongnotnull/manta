import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, FolderGit2, Plus, Search, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { runWorktreeDelete } from '@/components/sidebar/workspace-actions/deletion/delete-worktree-flow'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../../../shared/worktree/types'
import {
  buildNativeChatWorktreeMenuItems,
  importExternalWorktreeForMenu,
  type NativeChatWorktreeMenuItem
} from './native-chat-worktree-menu-items'
import {
  createWorktreeAndSwitchSession,
  switchChatSessionToWorktree,
  type NativeChatWorktreeSessionBridge
} from './native-chat-worktree-session-actions'
import {
  useNativeChatWorktreeCarryContext,
  useNativeChatWorktreeSpawn
} from './native-chat-worktree-spawn-store'
import { NativeChatWorktreeCreateForm } from './NativeChatWorktreeCreateForm'
import { NativeChatWorktreeMenuRow } from './NativeChatWorktreeMenuRow'

const EMPTY_WORKTREES: readonly Worktree[] = []

async function importExternalWorktreeOnce(args: {
  inFlightRef: { current: string | null }
  repoId: string
  hostId?: ExecutionHostId
  worktree: Worktree
}): Promise<Worktree | 'skipped' | 'failed'> {
  if (args.inFlightRef.current === args.worktree.id) {
    return 'skipped'
  }
  args.inFlightRef.current = args.worktree.id
  try {
    const imported = await importExternalWorktreeForMenu({
      repoId: args.repoId,
      hostId: args.hostId,
      worktree: args.worktree
    })
    return imported.ok ? imported.worktree : 'failed'
  } finally {
    if (args.inFlightRef.current === args.worktree.id) {
      args.inFlightRef.current = null
    }
  }
}

export function NativeChatComposerWorktreeMenu({
  terminalTabId,
  draftScopeKey,
  worktreeId,
  repoId,
  hostId,
  checkout,
  kind,
  path,
  branch,
  isWorking = false,
  textClassName,
  bridge
}: {
  terminalTabId: string
  draftScopeKey: string
  worktreeId: string | undefined
  repoId: string | undefined
  hostId: ExecutionHostId | undefined
  checkout: string | undefined
  kind: 'folder' | 'main' | 'worktree' | undefined
  path: string | undefined
  branch: string | undefined
  isWorking?: boolean
  textClassName?: string
  bridge?: NativeChatWorktreeSessionBridge
}): React.JSX.Element | null {
  const t = useTranslate()
  const carryCheckboxId = useId()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const [spawnInWorktree, setSpawnInWorktree] = useNativeChatWorktreeSpawn(draftScopeKey)
  const [carryContext, setCarryContext] = useNativeChatWorktreeCarryContext()
  const pendingDeletedActiveIdRef = useRef<string | null>(null)
  const importingWorktreeIdRef = useRef<string | null>(null)

  const repoWorktrees = useAppStoreEntry('worktreesByRepo', repoId ?? null) ?? EMPTY_WORKTREES
  const detectedWorktrees = useAppStoreEntry('detectedWorktreesByRepo', repoId ?? null)?.worktrees

  const hostWorktrees = useMemo(
    () => buildNativeChatWorktreeMenuItems(repoWorktrees, detectedWorktrees, hostId),
    [detectedWorktrees, hostId, repoWorktrees]
  )

  useEffect(() => {
    const deletedId = pendingDeletedActiveIdRef.current
    if (!deletedId) {
      return
    }
    const stillExists = hostWorktrees.some((item) => item.worktree.id === deletedId)
    if (stillExists) {
      return
    }
    pendingDeletedActiveIdRef.current = null
    const mainWorktree = hostWorktrees.find((item) => item.worktree.isMainWorktree)?.worktree
    if (mainWorktree && !bridge?.hasHistory && !isWorking) {
      switchChatSessionToWorktree({
        terminalTabId,
        draftScopeKey,
        sourceWorktreeId: deletedId,
        targetWorktree: mainWorktree,
        executionHostId: hostId,
        isWorking,
        carryContext: false,
        bridge
      })
    }
  }, [bridge, draftScopeKey, hostId, hostWorktrees, isWorking, terminalTabId])

  const normalizedQuery = search.trim().toLowerCase()
  const visibleWorktrees = useMemo(() => {
    if (!normalizedQuery) {
      return hostWorktrees
    }
    return hostWorktrees.filter(
      ({ worktree: wt }) =>
        wt.displayName.toLowerCase().includes(normalizedQuery) ||
        wt.branch.toLowerCase().includes(normalizedQuery) ||
        (wt.isMainWorktree &&
          t('components.native-chat.composerWorkspace.mainCheckout', 'Main checkout')
            .toLowerCase()
            .includes(normalizedQuery))
    )
  }, [hostWorktrees, normalizedQuery, t])

  if ((kind !== 'main' && kind !== 'worktree') || !repoId) {
    return null
  }

  const triggerLabel = spawnInWorktree
    ? t('components.native-chat.worktreeMenu.spawnOnSendTrigger', 'New worktree on send')
    : kind === 'main'
      ? checkout
        ? `${checkout} · ${t('components.native-chat.composerWorkspace.mainCheckout', 'Main checkout')}`
        : t('components.native-chat.composerWorkspace.mainCheckout', 'Main checkout')
      : (checkout ?? t('components.native-chat.composerWorkspace.worktree', 'Worktree'))

  const handleOpenChange = (next: boolean): void => {
    setOpen(next)
    if (!next) {
      setSearch('')
      setCreating(false)
    } else {
      void useAppStore
        .getState()
        .fetchWorktrees(repoId, hostId ? { executionHostId: hostId } : undefined)
    }
  }

  const handleSelectWorktree = async (item: NativeChatWorktreeMenuItem): Promise<void> => {
    setOpen(false)
    let targetWorktree = item.worktree
    if (item.needsImport) {
      const imported = await importExternalWorktreeOnce({
        inFlightRef: importingWorktreeIdRef,
        repoId,
        hostId,
        worktree: targetWorktree
      })
      if (imported === 'skipped') {
        return
      }
      if (imported === 'failed') {
        toast.error(
          t('components.native-chat.worktreeMenu.importFailed', 'Could not open external worktree')
        )
        return
      }
      targetWorktree = imported
    }
    switchChatSessionToWorktree({
      terminalTabId,
      draftScopeKey,
      sourceWorktreeId: worktreeId,
      targetWorktree,
      executionHostId: hostId,
      isWorking,
      carryContext,
      bridge
    })
  }

  const handleDeleteWorktree = (target: Worktree): void => {
    setOpen(false)
    if (target.id === worktreeId) {
      pendingDeletedActiveIdRef.current = target.id
    }
    runWorktreeDelete(target.id, {
      ...(target.hostId
        ? { expectedHostId: target.hostId }
        : hostId
          ? { expectedHostId: hostId }
          : {}),
      ...(target.instanceId !== undefined ? { expectedInstanceId: target.instanceId } : {})
    })
  }

  const triggerButton = (
    <Button
      type="button"
      variant={spawnInWorktree ? 'theme-accent' : 'ghost'}
      size="xs"
      data-native-chat-worktree-menu-trigger=""
      className="h-5.5 min-w-0 max-w-56 shrink justify-start"
    >
      {spawnInWorktree ? (
        <Sparkles className="size-3 shrink-0" aria-hidden />
      ) : (
        <FolderGit2 className="size-3 shrink-0" aria-hidden />
      )}
      <span className={cn('min-w-0 truncate text-xs', textClassName)}>{triggerLabel}</span>
      <ChevronDown className="size-3 shrink-0 opacity-65" aria-hidden />
    </Button>
  )

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {path && !open ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4}>
            {path}
          </TooltipContent>
        </Tooltip>
      ) : (
        <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
      )}
      <PopoverContent
        tone="menu"
        align="start"
        side="top"
        sideOffset={6}
        wheelScroll
        className="w-76 max-w-[calc(100vw-24px)]"
      >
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
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t(
                'components.native-chat.worktreeMenu.searchPlaceholder',
                'Search worktrees or branches…'
              )}
            />
          </div>
        </div>

        <div className="border-b border-border/60 p-1">
          <button
            type="button"
            disabled={isWorking}
            onClick={() => {
              setSpawnInWorktree(!spawnInWorktree)
              setOpen(false)
            }}
            className={cn(
              'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors',
              isWorking ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-accent/50',
              spawnInWorktree && 'bg-primary/10 text-primary'
            )}
          >
            <Sparkles className="size-3.5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 truncate font-medium">
              {t(
                'components.native-chat.worktreeMenu.spawnOnSendOption',
                'Auto-create worktree on next send'
              )}
            </span>
            {spawnInWorktree ? <Check className="size-3.5 shrink-0" /> : null}
          </button>

          <button
            type="button"
            onClick={() => setCreating((prev) => !prev)}
            className={cn(
              'flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium transition-colors hover:bg-accent/50',
              creating && 'bg-accent/50'
            )}
          >
            <Plus className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              {t('components.native-chat.worktreeMenu.createImmediate', 'New worktree now…')}
            </span>
          </button>
        </div>

        {creating ? (
          <NativeChatWorktreeCreateForm
            worktreeId={worktreeId}
            worktreePath={path}
            hostId={hostId}
            currentBranch={branch}
            onCancel={() => setCreating(false)}
            onSubmit={({ name, baseBranch }) => {
              setCreating(false)
              setOpen(false)
              createWorktreeAndSwitchSession({
                repoId,
                executionHostId: hostId,
                explicitName: name,
                baseBranch,
                terminalTabId,
                draftScopeKey,
                sourceWorktreeId: worktreeId,
                isWorking,
                carryContext,
                bridge
              })
            }}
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
                onSelect={() => void handleSelectWorktree(item)}
                onDelete={handleDeleteWorktree}
              />
            ))
          )}
        </div>

        {bridge?.hasHistory ? (
          <div className="border-t border-border/60 bg-muted/25 px-2.5 py-1.5">
            <label
              htmlFor={carryCheckboxId}
              className="flex cursor-pointer items-center gap-2 text-2xs text-muted-foreground select-none hover:text-foreground"
            >
              <Checkbox
                id={carryCheckboxId}
                size="sm"
                checked={carryContext}
                onCheckedChange={(next) => setCarryContext(next === true)}
              />
              <span className="truncate">
                {t(
                  'components.native-chat.worktreeMenu.carryContext',
                  'Carry current chat context when switching'
                )}
              </span>
            </label>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
