import { useCallback, useMemo, useRef, useState } from 'react'
import { useShallow } from '@/store/shallow'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { getIndexedReposById } from '@/store/repos/repository-catalog-index'
import { getRepoIdFromWorktreeId } from '../../../../../shared/worktree/id'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../shared/workspace/identity/floating-workspace-id'
import { cn } from '@/lib/class-names'
import {
  createNativeChatComposerWorkspaceSelector,
  SEAM_NATIVE_CHAT_COMPOSER_WORKSPACE_FIELDS
} from '../../native-chat/composer/controls/native-chat-composer-workspace'
import { NativeChatComposerWorktreeMenu } from '../../native-chat/composer/controls/NativeChatComposerWorktreeMenu'
import { TabBarQuickCommandsButton } from '../../tab-bar/quick-commands/TabBarQuickCommandsButton'
import { TabGroupPaneActionsMenu } from './TabGroupPaneActionsMenu'

const QUICK_COMMANDS_SLOT_CLASS =
  'contents @max-[163px]/tab-strip:invisible @max-[163px]/tab-strip:absolute @max-[163px]/tab-strip:end-0 @max-[163px]/tab-strip:top-0 @max-[163px]/tab-strip:block group-has-[[data-pinned-home-with-strip]]/tab-strip-row:@max-[203px]/tab-strip:invisible group-has-[[data-pinned-home-with-strip]]/tab-strip-row:@max-[203px]/tab-strip:absolute group-has-[[data-pinned-home-with-strip]]/tab-strip-row:@max-[203px]/tab-strip:end-0 group-has-[[data-pinned-home-with-strip]]/tab-strip-row:@max-[203px]/tab-strip:top-0 group-has-[[data-pinned-home-with-strip]]/tab-strip-row:@max-[203px]/tab-strip:block'

const PANE_ACTIONS_SINGLE_SLOT_CLASS =
  'contents group-has-[[data-quick-commands-trigger]]/strip-actions:hidden group-has-[[data-quick-commands-trigger]]/strip-actions:@max-[163px]/tab-strip:contents group-has-[[data-quick-commands-trigger]]/strip-actions:group-has-[[data-pinned-home-with-strip]]/tab-strip-row:@max-[203px]/tab-strip:contents'

type TabGroupStripActionsProps = {
  worktreeId: string
  groupId: string
  isFocused: boolean
  hasSplitGroups: boolean
  onCloseGroup?: () => void
  activeTerminalTabId?: string | null
  showWorktreeMenu?: boolean
}

function TerminalStripWorktreeMenu({
  worktreeId,
  terminalTabId
}: {
  worktreeId: string
  terminalTabId: string
}): React.JSX.Element | null {
  const selector = useMemo(
    () =>
      createNativeChatComposerWorkspaceSelector(terminalTabId, {
        worktreeId,
        runtimeEnvironmentId: null
      }),
    [terminalTabId, worktreeId]
  )
  const {
    worktreeId: rowWorktreeId,
    repoId,
    hostId,
    checkout,
    kind,
    path,
    branch
  } = useAppStoreFields(SEAM_NATIVE_CHAT_COMPOSER_WORKSPACE_FIELDS, useShallow(selector))
  return (
    <NativeChatComposerWorktreeMenu
      terminalTabId={terminalTabId}
      draftScopeKey={terminalTabId}
      worktreeId={rowWorktreeId}
      repoId={repoId}
      hostId={hostId}
      checkout={checkout}
      kind={kind}
      path={path}
      branch={branch}
    />
  )
}

export function TabGroupStripActions({
  worktreeId,
  groupId,
  isFocused,
  hasSplitGroups,
  onCloseGroup,
  activeTerminalTabId,
  showWorktreeMenu = false
}: TabGroupStripActionsProps): React.JSX.Element {
  const quickCommandsSlotRef = useRef<HTMLDivElement>(null)
  const paneActionsSlotRef = useRef<HTMLDivElement>(null)
  const [paneActionsOpen, setPaneActionsOpen] = useState(false)
  const canOpenPaneActions = useCallback((): boolean => {
    const trigger = paneActionsSlotRef.current?.querySelector('[data-pane-actions-menu-trigger]')
    return trigger != null && trigger.checkVisibility?.() !== false
  }, [])
  const repoCandidate =
    worktreeId === FLOATING_TERMINAL_WORKTREE_ID ? null : getRepoIdFromWorktreeId(worktreeId)
  const hasQuickCommandsTarget = useAppStoreKey('repos', (repos) =>
    repoCandidate ? getIndexedReposById(repos, repoCandidate).length > 0 : false
  )

  return (
    <div
      className={cn(
        'group/strip-actions my-auto flex min-w-0 items-center gap-0.5 overflow-hidden pl-1.5 pr-0.5 transition-opacity duration-150 motion-reduce:transition-none',
        hasSplitGroups &&
          !isFocused &&
          'opacity-(--strip-unfocused-actions-opacity) hover:opacity-100 focus-within:opacity-100'
      )}
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      {showWorktreeMenu && activeTerminalTabId ? (
        <div className="contents @max-[240px]/tab-strip:hidden">
          <TerminalStripWorktreeMenu worktreeId={worktreeId} terminalTabId={activeTerminalTabId} />
        </div>
      ) : null}
      {/* Why: drop an action whole once it cannot fit beside the tab floor. */}
      {repoCandidate !== null ? (
        <div ref={quickCommandsSlotRef} className={QUICK_COMMANDS_SLOT_CLASS}>
          <TabBarQuickCommandsButton
            worktreeId={worktreeId}
            groupId={groupId}
            isFocused={isFocused}
            overflowMenuOpen={paneActionsOpen}
            onOverflowMenuOpenChange={setPaneActionsOpen}
            canOpenOverflowMenu={canOpenPaneActions}
          />
        </div>
      ) : null}
      {hasSplitGroups || hasQuickCommandsTarget ? (
        <div
          ref={paneActionsSlotRef}
          className="contents @max-[114px]/tab-strip:hidden group-has-[[data-pinned-home-with-strip]]/tab-strip-row:@max-[154px]/tab-strip:hidden"
        >
          <div className={hasSplitGroups ? 'contents' : PANE_ACTIONS_SINGLE_SLOT_CLASS}>
            <TabGroupPaneActionsMenu
              isFocused={isFocused}
              onCloseGroup={hasSplitGroups ? onCloseGroup : undefined}
              hasQuickCommandsTarget={hasQuickCommandsTarget}
              open={paneActionsOpen}
              onOpenChange={setPaneActionsOpen}
              worktreeId={worktreeId}
              groupId={groupId}
              quickCommandsSlotRef={quickCommandsSlotRef}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
