import { useEffect, useMemo, useRef, useState } from 'react'
import { CaretDown, FolderSimple, Laptop, Sparkle } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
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
import { NativeChatCompactWorktreePopoverBody } from './NativeChatCompactWorktreePopoverBody'
import { NativeChatHeaderWorktreePopoverBody } from './NativeChatHeaderWorktreePopoverBody'
import { useRepoHasNoCommits } from '@/components/new-session/use-repo-has-no-commits'
import { WorktreeSplitIcon } from '@/components/icons/WorktreeSplitIcon'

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
  headerStyle = false,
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
  headerStyle?: boolean
  bridge?: NativeChatWorktreeSessionBridge
}): React.JSX.Element | null {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const [probeRefreshToken, setProbeRefreshToken] = useState(0)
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
  const hostWorktreeEntries = useMemo(
    () => hostWorktrees.map((item) => item.worktree),
    [hostWorktrees]
  )
  const repoHasNoCommits = useRepoHasNoCommits({
    repoId,
    hostId,
    isGitProject: kind === 'main' || kind === 'worktree',
    worktrees: hostWorktreeEntries,
    refreshToken: probeRefreshToken
  })

  useEffect(() => {
    if (repoHasNoCommits && spawnInWorktree) {
      setSpawnInWorktree(false)
    }
  }, [repoHasNoCommits, setSpawnInWorktree, spawnInWorktree])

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

  const mainWorktreeItem = useMemo(
    () => hostWorktrees.find((item) => item.worktree.isMainWorktree),
    [hostWorktrees]
  )
  const existingWorktrees = useMemo(
    () => hostWorktrees.filter((item) => !item.worktree.isMainWorktree),
    [hostWorktrees]
  )
  const visibleExistingWorktrees = useMemo(() => {
    if (!normalizedQuery) {
      return existingWorktrees
    }
    return existingWorktrees.filter(
      ({ worktree: wt }) =>
        wt.displayName.toLowerCase().includes(normalizedQuery) ||
        wt.branch
          .replace(/^refs\/heads\//, '')
          .toLowerCase()
          .includes(normalizedQuery)
    )
  }, [existingWorktrees, normalizedQuery])

  if ((kind !== 'main' && kind !== 'worktree') || !repoId) {
    return null
  }

  const triggerLabel = spawnInWorktree
    ? headerStyle
      ? t('components.newSession.worktree.newWorktree', 'New worktree')
      : t('components.native-chat.worktreeMenu.spawnOnSendTrigger', 'New worktree on send')
    : kind === 'main'
      ? headerStyle
        ? t('components.newSession.worktree.localCheckout', 'Local checkout')
        : checkout
          ? `${checkout} · ${t('components.native-chat.composerWorkspace.mainCheckout', 'Main checkout')}`
          : t('components.native-chat.composerWorkspace.mainCheckout', 'Main checkout')
      : (checkout ?? t('components.native-chat.composerWorkspace.worktree', 'Worktree'))

  const handleOpenChange = (next: boolean): void => {
    setOpen(next)
    if (!next) {
      setSearch('')
      setCreating(false)
    } else {
      setProbeRefreshToken((count) => count + 1)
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
    const expectedHostId = target.hostId || hostId
    runWorktreeDelete(target.id, {
      ...(expectedHostId ? { expectedHostId } : {}),
      ...(target.instanceId !== undefined ? { expectedInstanceId: target.instanceId } : {})
    })
  }

  const triggerButton = (
    <Button
      type="button"
      variant={spawnInWorktree ? 'theme-accent' : headerStyle ? 'ghost-muted-disclosure' : 'ghost'}
      size="xs"
      data-native-chat-worktree-menu-trigger=""
      className={
        headerStyle
          ? 'min-w-0 max-w-48 shrink justify-start'
          : 'min-w-0 max-w-56 shrink justify-start'
      }
    >
      {spawnInWorktree ? (
        headerStyle ? (
          <WorktreeSplitIcon className="size-3.5 shrink-0" />
        ) : (
          <Sparkle className="size-3 shrink-0" aria-hidden />
        )
      ) : headerStyle && kind === 'main' ? (
        <Laptop className="size-3.5 shrink-0" aria-hidden />
      ) : (
        <FolderSimple
          className={headerStyle ? 'size-3.5 shrink-0' : 'size-3 shrink-0'}
          aria-hidden
        />
      )}
      <span className={cn('min-w-0 truncate', headerStyle ? undefined : 'text-xs', textClassName)}>
        {triggerLabel}
      </span>
      <CaretDown
        className={headerStyle ? 'size-3 shrink-0 opacity-60' : 'size-3 shrink-0 opacity-65'}
        aria-hidden
      />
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
        sideOffset={headerStyle ? 8 : 6}
        wheelScroll
        className={headerStyle ? 'w-68 max-w-[calc(100vw-24px)]' : 'w-76 max-w-[calc(100vw-24px)]'}
      >
        {headerStyle ? (
          <NativeChatHeaderWorktreePopoverBody
            worktreeId={worktreeId}
            kind={kind}
            isWorking={isWorking}
            repoHasNoCommits={repoHasNoCommits}
            spawnInWorktree={spawnInWorktree}
            search={search}
            onSearchChange={setSearch}
            mainWorktreeItem={mainWorktreeItem}
            existingWorktrees={existingWorktrees}
            visibleExistingWorktrees={visibleExistingWorktrees}
            hasHistory={Boolean(bridge?.hasHistory)}
            carryContext={carryContext}
            onCarryContextChange={setCarryContext}
            onSelectLocalCheckout={() => {
              if (spawnInWorktree) {
                setSpawnInWorktree(false)
              }
              if (kind !== 'main' && mainWorktreeItem) {
                void handleSelectWorktree(mainWorktreeItem)
              } else {
                setOpen(false)
              }
            }}
            onToggleNewWorktree={() => {
              if (repoHasNoCommits) {
                return
              }
              setSpawnInWorktree(!spawnInWorktree)
              setOpen(false)
            }}
            onSelectExistingWorktree={(item) => {
              if (spawnInWorktree) {
                setSpawnInWorktree(false)
              }
              if (item.worktree.id !== worktreeId) {
                void handleSelectWorktree(item)
              } else {
                setOpen(false)
              }
            }}
          />
        ) : (
          <NativeChatCompactWorktreePopoverBody
            worktreeId={worktreeId}
            worktreePath={path}
            hostId={hostId}
            branch={branch}
            isWorking={isWorking}
            repoHasNoCommits={repoHasNoCommits}
            spawnInWorktree={spawnInWorktree}
            creating={creating}
            search={search}
            visibleWorktrees={visibleWorktrees}
            hasHistory={Boolean(bridge?.hasHistory)}
            carryContext={carryContext}
            onSearchChange={setSearch}
            onToggleSpawnInWorktree={() => {
              if (repoHasNoCommits) {
                return
              }
              setSpawnInWorktree(!spawnInWorktree)
              setOpen(false)
            }}
            onToggleCreating={() => {
              if (repoHasNoCommits) {
                return
              }
              setCreating((prev) => !prev)
            }}
            onCancelCreating={() => setCreating(false)}
            onSubmitCreate={({ name, baseBranch }) => {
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
            onSelectWorktree={(item) => void handleSelectWorktree(item)}
            onDeleteWorktree={handleDeleteWorktree}
            onCarryContextChange={setCarryContext}
          />
        )}
      </PopoverContent>
    </Popover>
  )
}
