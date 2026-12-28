import { useMemo } from 'react'
import {
  Folder,
  GitBranch,
  GitCommit as GitCommitHorizontal,
  Laptop,
  Monitor,
  HardDrives as Server
} from '@phosphor-icons/react'
import { useShallow } from '@/store/shallow'
import { toast } from 'sonner'
import { useAppStoreEntry, useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { WorktreeSplitIcon } from '@/components/icons/WorktreeSplitIcon'
import { usePublishedMachineName } from '@/components/machine-identity/use-published-machine-name'
import { useRuntimeHostStatusSelector } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import { getWorktreeGitIdentityDisplay } from '../../../../../../shared/worktree/row-display/git-identity-display'
import { parseExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { NewWorktreeBaseBranchPicker } from '@/components/new-session/NewSessionBranchPicker'
import {
  createNativeChatComposerWorkspaceSelector,
  SEAM_NATIVE_CHAT_COMPOSER_WORKSPACE_FIELDS,
  type NativeChatComposerWorkspaceTarget
} from './native-chat-composer-workspace'
import { NativeChatComposerBranchPicker } from './NativeChatComposerBranchPicker'
import { NativeChatComposerWorktreeMenu } from './NativeChatComposerWorktreeMenu'
import {
  ComposerWorkspaceCompactPopover,
  ComposerWorkspacePopoverRows
} from './ComposerWorkspaceCompactPopover'
import type { NativeChatWorktreeSessionBridge } from './native-chat-worktree-session-actions'
import {
  useNativeChatWorktreeSpawn,
  useNativeChatWorktreeSpawnBaseBranch
} from './native-chat-worktree-spawn-store'

const EMPTY_WORKTREES: readonly Worktree[] = []

const READONLY_CHIP =
  'inline-flex h-6 min-w-0 max-w-48 shrink items-center gap-1 rounded-md px-1.5 text-xs font-normal text-muted-foreground select-none'

export function NativeChatComposerWorkspace({
  terminalTabId,
  draftScopeKey = terminalTabId,
  structuredTransport,
  pendingCreationId,
  isWorking = false,
  pending = false,
  worktreeBridge
}: {
  terminalTabId: string
  draftScopeKey?: string
  pendingCreationId?: string
  structuredTransport?: NativeChatComposerWorkspaceTarget
  isWorking?: boolean
  pending?: boolean
  worktreeBridge?: NativeChatWorktreeSessionBridge
}): React.JSX.Element | null {
  const t = useTranslate()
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
    machine,
    projectName,
    checkout,
    kind,
    isFloating,
    path,
    branch,
    head
  } = useAppStoreFields(SEAM_NATIVE_CHAT_COMPOSER_WORKSPACE_FIELDS, useShallow(selector))
  const pendingEntry = useAppStoreEntry('pendingWorktreeCreations', creationId ?? null)
  const isPending = pending || Boolean(pendingEntry)
  const [spawnInWorktree] = useNativeChatWorktreeSpawn(draftScopeKey)
  const [spawnBaseBranch, setSpawnBaseBranch] = useNativeChatWorktreeSpawnBaseBranch(draftScopeKey)
  const repo = useAppStoreKey('repos', (repos) =>
    repoId ? (repos.find((candidate) => candidate.id === repoId) ?? null) : null
  )
  const repoWorktrees = useAppStoreEntry('worktreesByRepo', repoId ?? null) ?? EMPTY_WORKTREES
  const parsedHost = hostId ? parseExecutionHostId(hostId) : null
  const probedMachineName = useRuntimeHostStatusSelector(
    parsedHost?.kind === 'runtime' ? parsedHost.environmentId : null,
    (entry) => entry?.status?.machineName?.trim() || null
  )
  const displayedMachine =
    parsedHost?.kind === 'runtime' && machine === parsedHost.environmentId
      ? (probedMachineName ?? machine)
      : machine

  const identity = getWorktreeGitIdentityDisplay({ branch, head })
  const identityLabel =
    identity?.kind === 'branch'
      ? identity.branchName
      : identity
        ? t(
            'components.native-chat.composerWorkspace.detachedCommit',
            'Commit {{head}} (not a branch)',
            { head: identity.shortHead }
          )
        : undefined
  const identityCopyValue = identity?.kind === 'branch' ? identity.branchName : head

  const copyValue = async (value: string | undefined): Promise<void> => {
    if (!value) {
      return
    }
    try {
      await window.api.ui.writeClipboardText(value)
      toast.success(t('components.native-chat.copyMessage.copied', 'Copied'))
    } catch {
      toast.error(t('components.native-chat.composerWorkspace.copyFailed', 'Failed to copy'))
    }
  }

  if (isFloating || (!hostId && !projectName && !checkout && !pendingEntry)) {
    return null
  }

  const copyIdentityButton =
    identity && identityLabel ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost-muted-disclosure"
            size="xs"
            className="min-w-0 max-w-44 shrink justify-start"
            aria-label={t(
              'components.native-chat.composerWorkspace.copyIdentity',
              'Copy {{value0}}',
              { value0: identityLabel }
            )}
            onClick={() => void copyValue(identityCopyValue)}
          >
            {identity.kind === 'branch' ? (
              <GitBranch className="size-3.5 shrink-0" aria-hidden />
            ) : (
              <GitCommitHorizontal className="size-3.5 shrink-0" aria-hidden />
            )}
            <span className="truncate font-mono">{identityLabel}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {identity.kind === 'detached' ? identity.tooltip : identityLabel}
        </TooltipContent>
      </Tooltip>
    ) : null

  const pendingWorktreeLabel =
    pendingEntry?.request.displayName?.trim() ||
    pendingEntry?.request.name?.trim() ||
    t('components.newSession.worktree.newWorktree', 'New worktree')
  const pendingBranchLabel =
    pendingEntry?.request.baseBranch?.trim() ||
    (identity?.kind === 'branch' ? identity.branchName : undefined)

  const hasReadonlyContext = Boolean(hostId || projectName)
  const hasInteractiveTarget = !isPending && (kind === 'main' || kind === 'worktree')
  const isRemoteHost = Boolean(hostId && hostId !== 'local')
  const remoteHostChip = (
    <span data-native-chat-workspace-host="" className={READONLY_CHIP}>
      <Server className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{displayedMachine}</span>
    </span>
  )
  const projectChip = (
    <span data-native-chat-workspace-project="" className={READONLY_CHIP}>
      <Folder className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{projectName}</span>
    </span>
  )
  const hostControl = hostId ? (
    hostId === 'local' ? (
      <LocalHostChip name={displayedMachine ?? ''} />
    ) : displayedMachine ? (
      <Tooltip>
        <TooltipTrigger asChild>{remoteHostChip}</TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {displayedMachine}
        </TooltipContent>
      </Tooltip>
    ) : (
      remoteHostChip
    )
  ) : null
  const projectControl = projectName ? (
    path ? (
      <Tooltip>
        <TooltipTrigger asChild>{projectChip}</TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {path}
        </TooltipContent>
      </Tooltip>
    ) : (
      projectChip
    )
  ) : null
  const renderWorktreeControl = (): React.JSX.Element | null =>
    isPending ? (
      <span
        data-native-chat-workspace-pending-worktree=""
        className={READONLY_CHIP}
        title={pendingWorktreeLabel}
      >
        <WorktreeSplitIcon className="size-3.5 shrink-0" />
        <span className="truncate">{pendingWorktreeLabel}</span>
      </span>
    ) : kind === 'main' || kind === 'worktree' ? (
      <NativeChatComposerWorktreeMenu
        terminalTabId={terminalTabId}
        draftScopeKey={draftScopeKey}
        worktreeId={rowWorktreeId}
        repoId={repoId}
        hostId={hostId}
        checkout={checkout}
        kind={kind}
        path={path}
        branch={branch}
        isWorking={isWorking}
        headerStyle
        bridge={worktreeBridge}
      />
    ) : kind === 'folder' ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            data-native-chat-workspace-folder-checkout=""
            className={`${READONLY_CHIP} opacity-55`}
          >
            <Laptop className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              {t('components.newSession.worktree.localCheckout', 'Local checkout')}
            </span>
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {t(
            'components.newSession.worktree.gitOnlyHint',
            'Worktrees are only available for Git repositories'
          )}
        </TooltipContent>
      </Tooltip>
    ) : null
  const renderBranchControl = (): React.JSX.Element | null =>
    isPending ? (
      pendingBranchLabel ? (
        <span
          data-native-chat-workspace-pending-branch=""
          className={READONLY_CHIP}
          title={pendingBranchLabel}
        >
          <GitBranch className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate font-mono">{pendingBranchLabel}</span>
        </span>
      ) : null
    ) : spawnInWorktree && repo && hostId && (kind === 'main' || kind === 'worktree') ? (
      <NewWorktreeBaseBranchPicker
        repo={repo}
        hostId={hostId}
        worktrees={repoWorktrees}
        baseBranch={spawnBaseBranch}
        onSelectBaseBranch={setSpawnBaseBranch}
      />
    ) : identity && (kind === 'main' || kind === 'worktree') ? (
      identity.kind === 'branch' &&
      rowWorktreeId &&
      repoId &&
      hostId &&
      path &&
      parseExecutionHostId(hostId)?.kind !== 'ssh' ? (
        <NativeChatComposerBranchPicker
          worktreeId={rowWorktreeId}
          worktreePath={path}
          hostId={hostId}
          repoId={repoId}
          branch={identity.branchName}
          turnActive={isWorking}
          headerStyle
          onCopyBranch={() => void copyValue(identity.branchName)}
          fallback={copyIdentityButton}
        />
      ) : (
        copyIdentityButton
      )
    ) : null
  const compactPrimaryLabel =
    projectName || displayedMachine || t('components.newSession.host.thisComputer', 'This computer')
  const compactBranchLabel = isPending
    ? pendingBranchLabel
    : spawnInWorktree
      ? (spawnBaseBranch ?? undefined)
      : identity?.kind === 'branch'
        ? identity.branchName
        : identity?.shortHead
  const compactWorktreeLabel = isPending
    ? pendingWorktreeLabel
    : kind === 'main'
      ? t('components.native-chat.composerWorkspace.mainCheckout', 'Main checkout')
      : checkout
  const compactSecondaryLabel = compactBranchLabel ?? compactWorktreeLabel
  const compactSecondaryKind = compactBranchLabel ? 'branch' : 'worktree'
  const dividerClass =
    projectName || isRemoteHost
      ? 'mx-0.5 h-3 w-px shrink-0 bg-border'
      : 'mx-0.5 hidden h-3 w-px shrink-0 bg-border @[420px]/composer-workspace:block'

  return (
    <div
      data-native-chat-workspace-header=""
      className="@container/composer-workspace min-w-0 px-2 pt-1 pb-0.5"
    >
      <div
        data-native-chat-workspace-compact=""
        className="flex min-w-0 items-center @[320px]/composer-workspace:hidden"
      >
        <ComposerWorkspaceCompactPopover
          isRemoteHost={isRemoteHost}
          primaryLabel={compactPrimaryLabel}
          secondaryLabel={compactSecondaryLabel}
          secondaryKind={compactSecondaryKind}
          ariaLabel={t(
            'components.native-chat.composerWorkspace.compactTriggerLabel',
            'Workspace context'
          )}
          tooltip={path ?? displayedMachine ?? undefined}
          renderContent={() => (
            <ComposerWorkspacePopoverRows
              host={hostControl}
              folder={projectControl}
              worktree={renderWorktreeControl()}
              branch={renderBranchControl()}
            />
          )}
        />
      </div>

      <div
        data-native-chat-workspace-inline=""
        className="hidden min-w-0 flex-nowrap items-center gap-x-1 @[320px]/composer-workspace:flex"
      >
        {hostControl ? (
          isRemoteHost ? (
            hostControl
          ) : (
            <span className="hidden min-w-0 shrink @[420px]/composer-workspace:inline-flex">
              {hostControl}
            </span>
          )
        ) : null}
        {projectControl}
        {hasReadonlyContext && hasInteractiveTarget ? (
          <span aria-hidden="true" data-native-chat-workspace-divider="" className={dividerClass} />
        ) : null}
        {renderWorktreeControl()}
        {renderBranchControl()}
      </div>
    </div>
  )
}

function LocalHostChip({ name }: { name: string }): React.JSX.Element {
  const t = useTranslate()
  const published = usePublishedMachineName(name)
  const label = t('components.newSession.host.thisComputer', 'This computer')
  const chip = (
    <span
      data-native-chat-workspace-host=""
      data-machine-name={published || undefined}
      className={READONLY_CHIP}
    >
      <Monitor className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{label}</span>
    </span>
  )
  if (!published) {
    return chip
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{chip}</TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {published}
      </TooltipContent>
    </Tooltip>
  )
}
