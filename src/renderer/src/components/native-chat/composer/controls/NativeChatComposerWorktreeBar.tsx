import { useMemo } from 'react'
import { Folder } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { useAppStore } from '@/store'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  createNativeChatComposerWorkspaceSelector,
  type NativeChatComposerWorkspaceTarget
} from './native-chat-composer-workspace'
import { NativeChatComposerWorktreeMenu } from './NativeChatComposerWorktreeMenu'
import type { NativeChatWorktreeSessionBridge } from './native-chat-worktree-session-actions'

export function NativeChatComposerWorktreeBar({
  terminalTabId,
  draftScopeKey = terminalTabId,
  structuredTransport,
  pendingCreationId,
  isWorking = false,
  worktreeBridge
}: {
  terminalTabId: string
  draftScopeKey?: string
  pendingCreationId?: string
  structuredTransport?: NativeChatComposerWorkspaceTarget
  isWorking?: boolean
  worktreeBridge?: NativeChatWorktreeSessionBridge
}): React.JSX.Element | null {
  const { worktreeId, runtimeEnvironmentId } = structuredTransport ?? {}
  const creationId = pendingCreationId ?? structuredTransport?.pendingCreationId
  const hasTransport = structuredTransport !== undefined
  const selector = useMemo(
    () =>
      createNativeChatComposerWorkspaceSelector(
        terminalTabId,
        hasTransport
          ? { worktreeId, runtimeEnvironmentId: runtimeEnvironmentId ?? null }
          : undefined,
        creationId
      ),
    [terminalTabId, worktreeId, runtimeEnvironmentId, hasTransport, creationId]
  )
  const {
    worktreeId: rowWorktreeId,
    repoId,
    hostId,
    checkout,
    kind,
    path,
    branch
  } = useAppStore(useShallow(selector))
  const repoDisplayName = useAppStore((state) => {
    if (!repoId) {
      return null
    }
    const repo = state.repos.find((candidate) => candidate.id === repoId)
    return repo?.displayName ?? null
  })

  const displayName = checkout ?? repoDisplayName
  if (!displayName && kind !== 'main' && kind !== 'worktree') {
    return null
  }

  return (
    <div className="mt-1.5 flex h-5.5 shrink-0 min-w-0 items-center gap-2 px-2.5 text-xs text-chat-foreground-faint">
      {kind === 'main' || kind === 'worktree' ? (
        <NativeChatComposerWorktreeMenu
          terminalTabId={terminalTabId}
          draftScopeKey={draftScopeKey}
          worktreeId={rowWorktreeId}
          repoId={repoId}
          hostId={hostId}
          checkout={displayName ?? undefined}
          kind={kind}
          path={path}
          branch={branch}
          isWorking={isWorking}
          bridge={worktreeBridge}
        />
      ) : displayName ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex min-w-0 max-w-56 shrink items-center gap-1.5">
              <Folder className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{displayName}</span>
            </span>
          </TooltipTrigger>
          {path ? (
            <TooltipContent side="top" sideOffset={4}>
              {path}
            </TooltipContent>
          ) : null}
        </Tooltip>
      ) : null}
    </div>
  )
}
