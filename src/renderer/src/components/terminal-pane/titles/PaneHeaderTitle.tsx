import { memo } from 'react'
import { AgentStateDot } from '@/components/agent/status/AgentStateDot'
import { AgentTypeIcon } from '@/components/agent/icons/agent-type-icon'
import { ShellIcon } from '@/components/terminal/shells/ShellIcon'
import { Bell } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { useLiveTerminalTabTitle } from '@/store/keyed-subscriptions/use-keyed-store-hooks'
import { useAppStoreEntry, useAppStoreKey } from '@/store/use-app-store-keys'
import { resolveTerminalTabTitle } from '../../../../../shared/workspace-layout/tab-groups/tab-title-resolution'
import { SessionSplitPaneTitle } from '../../tab-group/split-view/SessionSplitPaneControls'
import { usePaneHeaderTitle, type PaneHeaderTabSources } from './use-pane-header-title'

type PaneHeaderTitleProps = {
  tabId: string
  worktreeId: string
  leafId: string
  paneId: number
  isActivePane: boolean
  userTitle: string | undefined
  folderPath: string
  tabSources: PaneHeaderTabSources
  /** Session-restore notice; takes the sub-label's place while the pane's banner would be covered. */
  notice: string | null
  iconSize?: number
  /** When set, renders the merged split-view session title pill instead of the plain title. */
  splitGroupId?: string
  onStartRename: (paneId: number, prefill: string) => void
}

function TerminalSplitTitlePill({
  worktreeId,
  groupId,
  tabId,
  fallbackTitle,
  leading
}: {
  worktreeId: string
  groupId: string
  tabId: string
  fallbackTitle: string
  leading: React.ReactNode
}): React.JSX.Element {
  const terminal = useAppStoreEntry('tabsByWorktree', worktreeId, (tabs) =>
    tabs?.find((item) => item.id === tabId)
  )
  const generatedTitles = useAppStoreKey(
    'settings',
    (settings) => settings?.tabAutoGenerateTitle === true
  )
  const liveTitle = useLiveTerminalTabTitle(terminal?.id, terminal?.title ?? '')
  const title = terminal
    ? resolveTerminalTabTitle({ ...terminal, title: liveTitle }, generatedTitles, liveTitle)
    : fallbackTitle
  return (
    <SessionSplitPaneTitle
      worktreeId={worktreeId}
      groupId={groupId}
      tabId={tabId}
      title={title ?? fallbackTitle}
      leading={leading}
    />
  )
}

type PaneHeaderStatusPill = 'needs-input' | 'failed'

function statusPillForDotState(dotState: string | null): PaneHeaderStatusPill | null {
  if (dotState === 'blocked' || dotState === 'waiting' || dotState === 'permission') {
    return 'needs-input'
  }
  if (dotState === 'failed') {
    return 'failed'
  }
  return null
}

/** A terminal pane's identity: status/agent glyphs when present, title, muted sub-label, and top-right attention pill. */
export const PaneHeaderTitle = memo(function PaneHeaderTitle({
  tabId,
  worktreeId,
  leafId,
  paneId,
  isActivePane,
  userTitle,
  folderPath,
  tabSources,
  notice,
  iconSize = 12,
  splitGroupId,
  onStartRename
}: PaneHeaderTitleProps): React.JSX.Element {
  const t = useTranslate()
  const { title, subLabel, agentType, isProgramStatus, dotState, progress, unread } =
    usePaneHeaderTitle({
      tabId,
      leafId,
      paneId,
      userTitle,
      folderPath,
      tabSources
    })
  const iconAgentType =
    agentType && !(agentType === 'unknown' && isProgramStatus) ? agentType : null
  const unreadLabel =
    agentType && !isProgramStatus
      ? t('auto.components.tab.bar.TerminalTabLeadingIcon.7ab2964bea', 'Unread agent completion')
      : t('sidebar.cardSlot.unread', 'Unread result')
  const detail = notice ?? subLabel
  const statusPill = unread ? null : statusPillForDotState(dotState)
  const leadDotState = statusPill ? null : dotState
  // Attention/failure pills live on inactive split panes and dismiss naturally when the user focuses the pane.
  const visibleStatusPill = isActivePane ? null : statusPill
  const statusPillLabel =
    visibleStatusPill === 'needs-input'
      ? t('auto.components.sidebar.titleDerivedAgentRows.needsInput', 'Needs input')
      : visibleStatusPill === 'failed'
        ? t('auto.components.AgentStateDot.failed', 'Failed')
        : null
  const leadIcon = (
    <span
      className="pane-title-lead"
      title={title}
      data-agent-icon={iconAgentType ?? undefined}
      data-shell-icon={iconAgentType ? undefined : (tabSources.shell ?? 'generic')}
    >
      {unread ? (
        <span role="img" aria-label={unreadLabel} className="inline-flex">
          <Bell weight="fill" className="size-3 text-unread-bell" />
        </span>
      ) : leadDotState ? (
        <AgentStateDot state={leadDotState} size="md" title={null} progress={progress} />
      ) : null}
      <span className="inline-flex" aria-hidden>
        {iconAgentType ? (
          <AgentTypeIcon agentType={iconAgentType} size={iconSize} />
        ) : (
          <ShellIcon shell={tabSources.shell} size={iconSize} />
        )}
      </span>
    </span>
  )
  if (splitGroupId) {
    return (
      <>
        <TerminalSplitTitlePill
          worktreeId={worktreeId}
          groupId={splitGroupId}
          tabId={tabId}
          fallbackTitle={title}
          leading={leadIcon}
        />
        {visibleStatusPill && statusPillLabel ? (
          <span
            className="pane-title-status-pill"
            data-pane-status-pill={visibleStatusPill}
            data-tone={visibleStatusPill === 'failed' ? 'danger' : 'warning'}
          >
            <span className="pane-title-status-pill-dot" aria-hidden="true" />
            {statusPillLabel}
          </span>
        ) : null}
      </>
    )
  }
  return (
    <>
      {/* The tooltip sits on the lead too: below 64px the title text is hidden when a lead is shown. */}
      {leadIcon}
      <span className="pane-title-labels">
        <button
          type="button"
          className="pane-title-text"
          title={title}
          onClick={() => onStartRename(paneId, title)}
          aria-label={t(
            'auto.components.terminal.pane.TerminalPane.cc5a2dc706',
            'Edit pane title: {{value0}}',
            { value0: title }
          )}
        >
          {title}
        </button>
        {detail ? <span className="pane-title-sub">{detail}</span> : null}
      </span>
      {visibleStatusPill && statusPillLabel ? (
        <span
          className="pane-title-status-pill"
          data-pane-status-pill={visibleStatusPill}
          data-tone={visibleStatusPill === 'failed' ? 'danger' : 'warning'}
        >
          <span className="pane-title-status-pill-dot" aria-hidden="true" />
          {statusPillLabel}
        </span>
      ) : null}
    </>
  )
})
