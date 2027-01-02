import { useMobileArchiveHistory } from './use-mobile-archive-history'
import { ConfirmModal } from '../components/sheets/ConfirmModal'
import type { ArchiveRecord } from '../../../src/shared/agent-session/session-archive'
import { deleteMobileArchive } from './mobile-session-archive'
import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ChevronLeft,
  History,
  ListFilter,
  MessageSquarePlus,
  Play,
  RefreshCw
} from 'lucide-react-native'
import { triggerSelection } from '../platform/haptics/haptics'
import { NavBar } from '../components/nav-bar/NavBar'
import { NavBarButton } from '../components/nav-bar/NavBarButton'
import { useWorkspaceClient } from '../worktree/execution-hosts/use-workspace-client'
import { useWorkspaceRouteHandoff } from '../navigation/workspace-route-handoff'
import { getWorktreeLabel } from '../worktree/row-presentation/worktree-label'
import * as AiVault from '../../../src/shared/ai-vault/contracts/ai-vault-types'
import { useMobileAgentHistoryState } from './use-mobile-agent-history-state'
import { useAgentHistoryWorkspaceContext } from './use-agent-history-workspace-context'
import { useRefreshHint } from '../query/refresh-hint'
import { buildMobileAgentHistorySections } from './agent-history-sections'
import { shouldShowMobileCurrentWorktreeBadge } from './agent-history-current-worktree-badge'
import { MobileAgentSessionHistoryList } from './MobileAgentSessionHistoryList'
import { buildMobileAgentHistoryResumeActionState } from './agent-history-session-card'
import { stylesSheet } from './agent-history-styles'
import {
  MobileLoadErrorState,
  MobileNoMatchState,
  MobileOfflineState,
  MobileStateView
} from '../components/feedback/MobileStateView'
import {
  AgentHistoryInterruptedNotice,
  AgentHistoryResumeNotice,
  AgentHistoryScanNotices,
  agentHistoryInterruptedShown,
  AgentHistoryHandoffNotice
} from './AgentHistoryNotices'
import {
  AGENT_HISTORY_DEFAULT_SORT,
  AgentHistoryBottomBar,
  agentHistoryShowsEveryAgent
} from './AgentHistoryBottomBar'
import { useAgentHistoryRestartOffer } from './use-agent-history-restart-offer'
import { TransientToast } from '../components/feedback/TransientToast'
import { useNow } from '../hooks/use-now'
import { useMobileResumeOperationOwnership } from './use-mobile-resume-operation-ownership'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { HostUpdateNotice } from '../host-update-notice/HostUpdateNotice'
import { ActionSheetModal } from '../components/sheets/ActionSheetModal'
import { AgentHistoryHandoffDrawer } from './AgentHistoryHandoffSheet'
import { useAgentHistoryHandoff } from './use-agent-history-handoff'
import { latestSessionConversationTurn } from '../../../src/shared/ai-vault/session-display/ai-vault-session-display'
import { blockingAiVaultScanIssue } from '../../../src/shared/ai-vault/scanning/ai-vault-scan-issue-state'
import { useAgentHistorySessionResume } from './use-agent-history-session-resume'
import { useThemedStyles } from '../theme/themed-styles'

export type MobileAgentSessionHistoryPanelProps = {
  hostId: string
  worktreeId: string
  name?: string
  /** `handoff`: opened from the workspace menu to pick a session to hand off. */
  origin?: string
}

export function MobileAgentSessionHistoryPanel(props: MobileAgentSessionHistoryPanelProps) {
  return <MobileAgentSessionHistoryPanelContent key={props.hostId} {...props} />
}

function MobileAgentSessionHistoryPanelContent({
  hostId,
  worktreeId,
  name = '',
  origin = ''
}: MobileAgentSessionHistoryPanelProps) {
  const styles = useThemedStyles(stylesSheet)
  const t = useMobileTranslation()
  const router = useWorkspaceRouteHandoff()
  const { client, state: connState } = useWorkspaceClient(hostId)
  const claimResumeOwnership = useMobileResumeOperationOwnership(
    hostId,
    worktreeId,
    client,
    connState
  )
  const { worktrees, worktreesLoaded, projectSetups } = useAgentHistoryWorkspaceContext(
    client,
    connState,
    hostId,
    worktreeId
  )
  const [query, setQuery] = useState('')
  const [agents, setAgents] = useState<readonly AiVault.AiVaultAgent[]>(AiVault.AI_VAULT_AGENTS)
  const [sort, setSort] = useState<AiVault.AiVaultSort>(AGENT_HISTORY_DEFAULT_SORT)
  const [searchBarHeight, setSearchBarHeight] = useState(0)
  const insets = useSafeAreaInsets()
  const now = useNow(30_000)
  const worktreeLabel = getWorktreeLabel(name, worktreeId, t)
  const pickingHandoff = origin === 'handoff'
  const [actionSession, setActionSession] = useState<AiVault.AiVaultSession | null>(null)

  const {
    scope,
    screenState,
    refreshing,
    revalidating,
    activeWorktreePath,
    scopeFilterPaths,
    onSelectScope,
    onRefresh,
    retry
  } = useMobileAgentHistoryState({ hostId, worktreeId, worktrees, worktreesLoaded, projectSetups })

  const archived = origin === 'archive'
  const [deleteEntry, setDeleteEntry] = useState<ArchiveRecord | null>(null)
  const [filters, setFilters] = useState(false)
  const { sessions, setRows, unavailable, activeArchive, setSource, sourceLabel } =
    useMobileArchiveHistory(
      client,
      connState === 'connected',
      screenState.kind === 'ready' ? screenState.sessions : null,
      archived,
      actionSession
    )
  // The filter sheet keeps the last loaded sessions' agents while a newly picked scope loads.
  const [sheetSessions, setSheetSessions] = useState(sessions)
  if (screenState.kind === 'ready' && sheetSessions !== sessions) {
    setSheetSessions(sessions)
  }
  const issues = screenState.kind === 'ready' ? screenState.issues : EMPTY_ISSUES
  const sessionsById = useMemo(
    () => new Map(sessions.map((session) => [session.id, session])),
    [sessions]
  )
  const sections = useMemo(
    () =>
      buildMobileAgentHistorySections(
        sessions,
        {
          query,
          agents,
          sort,
          scope,
          scopeFilterPaths,
          activeWorktreePath,
          now
        },
        t
      ),
    [sessions, query, agents, sort, scope, scopeFilterPaths, activeWorktreePath, now, t]
  )

  const showRefreshLine = useRefreshHint(revalidating)
  const restartOffer = useAgentHistoryRestartOffer(client, connState === 'connected')
  const owner = { hostId, worktreeId, client, connState, worktrees }
  const resume = useAgentHistorySessionResume({ ...owner, origin, claimResumeOwnership })
  const { onResumeSession, resumingSessionId, resumeMessage, setResumeMessage } = resume
  const handoff = useAgentHistoryHandoff({
    ...owner,
    claimOwnership: claimResumeOwnership,
    isBusy: resume.isBusy,
    setBusySessionId: resume.setBusySessionId,
    showMessage: setResumeMessage
  })

  // A failed scan explains the empty list, so it outranks every other notice.
  const scanBlocked = blockingAiVaultScanIssue({ sessions, issues }) !== null
  const resumeActionStateBySessionId = useMemo(
    () => buildMobileAgentHistoryResumeActionState(sessions, resumingSessionId),
    [resumingSessionId, sessions]
  )

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.header} edges={['top']}>
        <NavBar
          leading={
            <NavBarButton
              icon={ChevronLeft}
              onPress={() => router.back()}
              accessibilityLabel={t('common.back', 'Back')}
            />
          }
          title={
            archived
              ? t('session.archive.title', 'Archived sessions')
              : pickingHandoff
                ? t('agentHistory.handoff.title', 'Hand off to agent')
                : origin === 'settings'
                  ? t('session.archive.history', 'Session management')
                  : t('agentHistory.panel.title', 'Agent history')
          }
          subtitle={
            worktreeId === '_all'
              ? archived && unavailable
                ? t('session.archive.offline', 'Archive unavailable')
                : undefined
              : worktreeLabel
          }
          // The bar's line is the busy state for a tapped Refresh too.
          refreshing={showRefreshLine || refreshing}
          trailing={
            archived ? (
              <NavBarButton
                icon={ListFilter}
                accessibilityLabel={t('session.archive.sources', 'All archive types')}
                onPress={() => setFilters(true)}
              />
            ) : (
              // The page's list can't be pulled in the WebView, and an empty one has nothing to pull.
              <NavBarButton
                icon={RefreshCw}
                onPress={() => {
                  triggerSelection()
                  void onRefresh()
                }}
                disabled={refreshing || connState !== 'connected'}
                accessibilityLabel={t(
                  'agentHistory.panel.refreshSessions',
                  'Refresh agent sessions'
                )}
              />
            )
          }
        />
      </SafeAreaView>

      {screenState.kind === 'loading' ? (
        <MobileStateView
          loading
          title={t('agentHistory.panel.loading', 'Loading agent sessions…')}
          bottomInset={searchBarHeight}
        />
      ) : screenState.kind === 'unsupported' ? (
        <HostUpdateNotice
          variant="screen"
          feature={t('agentHistory.panel.needsNewerOrca', 'Agent history needs a newer version.')}
        />
      ) : screenState.kind === 'error' && connState !== 'connected' ? (
        <MobileOfflineState onReconnect={retry} bottomInset={searchBarHeight} />
      ) : screenState.kind === 'error' ? (
        <MobileLoadErrorState
          error={screenState.message}
          onRetry={retry}
          bottomInset={searchBarHeight}
        />
      ) : (
        <>
          {/* One notice at most: why the list is empty, what just happened, what waits, what the scan found. */}
          <AgentHistoryResumeNotice
            message={scanBlocked ? null : resumeMessage}
            onDismiss={() => setResumeMessage(null)}
          />
          <AgentHistoryHandoffNotice
            notice={scanBlocked || resumeMessage ? null : handoff.notice}
            onDismiss={handoff.dismissNotice}
          />
          {scanBlocked ? (
            <AgentHistoryScanNotices hostId={hostId} sessions={sessions} issues={issues} />
          ) : resumeMessage || handoff.notice ? null : (
            <>
              <AgentHistoryInterruptedNotice offer={restartOffer} />
              {agentHistoryInterruptedShown(restartOffer) ? null : (
                <AgentHistoryScanNotices hostId={hostId} sessions={sessions} issues={issues} />
              )}
            </>
          )}
          {sections.length === 0 ? (
            query ? (
              <MobileNoMatchState
                message={t('agentHistory.panel.noSearchResults', 'No sessions match your search.')}
                onClear={() => setQuery('')}
                bottomInset={searchBarHeight}
              />
            ) : !agentHistoryShowsEveryAgent(agents) ? (
              <MobileNoMatchState
                onClear={() => setAgents(AiVault.AI_VAULT_AGENTS)}
                clearLabel={t('agentHistory.panel.showAllAgents', 'Show all agents')}
                bottomInset={searchBarHeight}
              />
            ) : (
              <MobileStateView
                icon={History}
                title={t('agentHistory.panel.noSessions', 'No agent sessions')}
                bottomInset={searchBarHeight}
              />
            )
          ) : (
            <MobileAgentSessionHistoryList
              sections={sections}
              sessionsById={sessionsById}
              refreshing={refreshing}
              showCurrentWorktreeBadges={shouldShowMobileCurrentWorktreeBadge(scope)}
              resumeActionStateBySessionId={resumeActionStateBySessionId}
              onResume={pickingHandoff ? handoff.open : onResumeSession}
              primaryAction={pickingHandoff ? 'handoff' : 'resume'}
              onLongPress={pickingHandoff ? undefined : setActionSession}
              onRefresh={() => void onRefresh()}
              bottomPadding={searchBarHeight}
            />
          )}
        </>
      )}
      {/* Outside the states, so a scope picked in its sheet keeps the sheet while that scope loads or fails. */}
      {screenState.kind === 'unsupported' ? null : (
        <AgentHistoryBottomBar
          query={query}
          onQueryChange={setQuery}
          bottomInset={insets.bottom}
          onCoveredHeightChange={setSearchBarHeight}
          sessions={sheetSessions}
          scope={scope}
          agents={agents}
          sort={sort}
          onScopeChange={onSelectScope}
          onAgentsChange={setAgents}
          onSortChange={setSort}
        />
      )}
      <TransientToast message={resume.resumeToast} bottomInset={searchBarHeight} />
      <ActionSheetModal
        visible={actionSession !== null}
        title={actionSession?.title}
        // The last thing said, so a long-press shows where the session left off before resuming it.
        {...(actionSession
          ? { message: latestSessionConversationTurn(actionSession)?.text.trim() || undefined }
          : {})}
        onClose={() => setActionSession(null)}
        actions={
          actionSession
            ? [
                {
                  id: 'resume',
                  label: activeArchive
                    ? t('session.archive.restore', 'Restore')
                    : t('agentHistory.actions.resume', 'Resume'),
                  icon: Play,
                  onPress: () => void onResumeSession(actionSession)
                },
                ...(activeArchive
                  ? [
                      {
                        id: 'delete',
                        destructive: true,
                        closeBeforePress: true,
                        label: t('session.archive.delete', 'Delete session'),
                        onPress: () => setDeleteEntry(activeArchive)
                      }
                    ]
                  : []),
                {
                  id: 'handoff',
                  label: t('agentHistory.handoff.title', 'Hand off to agent'),
                  icon: MessageSquarePlus,
                  closeBeforePress: true,
                  onPress: () => void handoff.open(actionSession)
                }
              ]
            : []
        }
      />
      <ActionSheetModal
        visible={filters}
        title={t('session.archive.title', 'Archived sessions')}
        onClose={() => setFilters(false)}
        actions={(['all', 'manual', 'auto'] as const).map((id) => ({
          id,
          label:
            id === 'all'
              ? t('session.archive.sources', 'All archive types')
              : sourceLabel(id === 'auto'),
          onPress: () => setSource(id)
        }))}
      />
      <ConfirmModal
        visible={!!deleteEntry}
        destructive
        title={t('session.archive.delete', 'Delete session')}
        message={t('session.archive.deleteBody', 'This permanently deletes the conversation.')}
        confirmLabel={t('chats.delete.action', 'Delete')}
        onCancel={() => setDeleteEntry(null)}
        onConfirm={() => {
          const entry = deleteEntry
          setDeleteEntry(null)
          if (!client || !entry) {
            return
          }
          void deleteMobileArchive(client, entry)
            .catch(() => false)
            .then((ok) => {
              if (!ok) {
                setResumeMessage(
                  t(
                    'session.archive.deleteFailed',
                    'Could not delete the session. Its archive entry was kept.'
                  )
                )
              } else {
                setRows((current) => current.filter((row) => row !== entry))
                onRefresh()
              }
            })
        }}
      />
      {handoff.sheet ? <AgentHistoryHandoffDrawer {...handoff.sheet} /> : null}
    </View>
  )
}

const EMPTY_ISSUES: AiVault.AiVaultScanIssue[] = []
