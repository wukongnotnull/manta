import { automationCadenceLabel, automationNextRunDisplay } from '../details/automation-when-label'
import { useBots } from '@/lib/bot-catalog'
import { automationWebhookUrlCopy } from '@/components/bots/webhooks/automation-webhook-url'
import { automationTargetLabel } from '../authoring/automation-bot-target-label'
import { automationAgentLabel, runsOnChatAgent } from '../authoring/automation-bot-runs-in-chat'
import { AutomationWontFireMark } from '../details/AutomationWontFireNote'
import {
  capturedAutomationOwner,
  type AutomationCapturedOwner,
  type AutomationRowAction
} from '../hosts/automation-captured-owner'
import type { RuntimeEnvironmentSshBucket } from '../../../store/slices/ssh/runtime-environment-ssh'
import React from 'react'
import {
  Link,
  Chat as MessageSquare,
  DotsThree as MoreHorizontal,
  Pause,
  Pencil,
  Play,
  ShieldCheck,
  Trash as Trash2
} from '@phosphor-icons/react'
import { MenuItem, MenuRunItem, MenuSeparator } from './AutomationListRowContextMenuItems'
import { pendingAutomationSetupReviewFromSummary } from '../authoring/automation-setup-review'
import type { SetupTrustMismatch } from '../../../../../shared/worktree/create-types'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { preloadAutomationsEditorDialog } from '../LazyAutomationsPageEditorDialog'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { Switch } from '@/components/ui/switch'
import type { AutomationRun } from '../../../../../shared/automations/history/automation-run'
import { getAutomationRunRepoId } from '../../../../../shared/automations/history/automation-run-identity'
import type { SshConnectionState } from '../../../../../shared/remote-runtime/ssh/ssh-types'
import type { ProjectHostSetup } from '../../../../../shared/project/project-types'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { RuntimeEnvironmentStatus } from '../../../../../shared/remote-runtime/host-status/runtime-host-status'
import type { AutomationHostTarget } from '../hosts/automation-host-client'
import {
  getAutomationRowLastRunSnapshot,
  getLocalAutomationLastRunSnapshot
} from './automation-list-last-run'
import { getAutomationTargetAvailability } from '../hosts/automation-target-availability'
import { automationProjectName, type AutomationListRow } from './automation-list-row-identity'
import { formatAutomationUsageSummary } from '../runs/automation-usage-model'
import { automationRowHostLabel } from './automation-list-host'
import { AutomationCardShell, AUTOMATION_CARD_ICON_SIZE } from './AutomationCardShell'
import { AutomationStatusPill } from './AutomationStatusPill'
import { automationCardPill } from './automation-card-pill'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { wslMovedProjectForAutomation } from '@/store/repos/wsl-moved-projects'

export type AutomationListLocalRowProps = {
  row: AutomationListRow
  capturedOwners?: ReadonlyMap<string, AutomationCapturedOwner>
  isSelected: boolean
  lastRunByAutomationId: ReadonlyMap<string, AutomationRun>
  relativeNow: number
  repoMap: ReadonlyMap<string, Repo>
  worktreeMap: ReadonlyMap<string, Worktree>
  repoForRow?: (row: AutomationListRow) => Repo | undefined
  worktreeForRow?: (row: AutomationListRow, repo: Repo | undefined) => Worktree | undefined
  projectHostSetups: readonly ProjectHostSetup[]
  sshConnectionStates: ReadonlyMap<string, Pick<SshConnectionState, 'status'>>
  sshStateByEnvironment?: ReadonlyMap<string, RuntimeEnvironmentSshBucket>
  runtimeStatusByEnvironmentId: ReadonlyMap<string, RuntimeEnvironmentStatus>
  hostTargetFor: (row: AutomationListRow) => AutomationHostTarget | null
  hostLabelById?: ReadonlyMap<string, string>
  isActionEnabled?: (row: AutomationListRow, action: AutomationRowAction) => boolean
  needsMigration?: (row: AutomationListRow) => boolean
  /** The list spans more than one host. */
  showHost?: boolean
  onSelect: (rowKey: string) => void
  onSelectRunsTab?: (rowKey: string) => void
  onRunNow: (row: AutomationListRow) => void
  onEdit: (row: AutomationListRow) => void
  onToggle: (row: AutomationListRow) => void
  onDelete: (row: AutomationListRow) => void
  onReviewSetup?: (row: AutomationListRow, content: SetupTrustMismatch) => void
}

const EMPTY_HOST_LABELS: ReadonlyMap<string, string> = new Map()

export const AutomationListLocalRow = React.memo(function AutomationListLocalRow({
  capturedOwners,
  row,
  isSelected,
  lastRunByAutomationId,
  relativeNow,
  repoMap,
  worktreeMap,
  repoForRow,
  worktreeForRow,
  projectHostSetups,
  sshConnectionStates,
  sshStateByEnvironment,
  runtimeStatusByEnvironmentId,
  hostTargetFor,
  hostLabelById = EMPTY_HOST_LABELS,
  isActionEnabled,
  needsMigration,
  showHost = false,
  onSelect,
  onSelectRunsTab,
  onRunNow,
  onEdit,
  onToggle,
  onDelete,
  onReviewSetup
}: AutomationListLocalRowProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const allows = (row: AutomationListRow, action: AutomationRowAction): boolean =>
    isActionEnabled?.(row, action) ?? true
  const { automation } = row
  const bots = useBots()
  const automationRepo = repoForRow
    ? repoForRow(row)
    : repoMap.get(getAutomationRunRepoId(automation))
  const automationWorktree = automation.workspaceId
    ? worktreeForRow
      ? worktreeForRow(row, automationRepo)
      : worktreeMap.get(automation.workspaceId)
    : null
  const automationRunAvailability = getAutomationTargetAvailability(
    {
      automation,
      capturedOwner: capturedAutomationOwner(capturedOwners, row.key),
      repo: automationRepo,
      workspace: automationWorktree,
      projectHostSetups,
      sshConnectionStates,
      sshStateByEnvironment,
      runtimeStatusByEnvironmentId,
      automationHostTarget: hostTargetFor(row)
    },
    t
  )
  const projectLabel = automation.bot
    ? automationTargetLabel(automation, automationRepo, bots)
    : (automationProjectName(automation, automationRepo, repoMap, !!needsMigration?.(row)) ??
      t('auto.components.automations.AutomationsPage.13118faadf', 'Unknown project'))
  const scheduleLabel = automationCadenceLabel(automation, t, intlLocale)
  const nextRun = automationNextRunDisplay(automation, relativeNow, t, intlLocale)
  const movedToDistro = useAppStoreKey(
    'wslMovedProjects',
    (wslMovedProjects) => wslMovedProjectForAutomation(wslMovedProjects, automation)?.distro ?? null
  )
  const onChatAgent = runsOnChatAgent(automation)
  const agentLabel = automationAgentLabel(automation)
  const hostLabel = automationRowHostLabel(row, automationRepo, hostLabelById)
  const agentTooltipLabel = `${agentLabel} · ${hostLabel} · ${formatAutomationUsageSummary(row.usageSummary ?? undefined, t, intlLocale)}`
  const canRunNow = automationRunAvailability.canRunNow && allows(row, 'run')
  const lastRun = lastRunByAutomationId.get(automation.id)
  // Use the projected newest retained run when history is absent; the list does not download history.
  const lastRunSnapshot = lastRun
    ? getLocalAutomationLastRunSnapshot(automation, lastRun, t)
    : getAutomationRowLastRunSnapshot(row, t)

  const setupReview = pendingAutomationSetupReviewFromSummary(automation, row.usageSummary)
  const reviewContent = onReviewSetup && allows(row, 'save') ? setupReview?.content : null
  const reviewSetupLabel = t('automations.setupTrust.reviewAction', 'Review setup')

  const copyUrl = automationWebhookUrlCopy(automation, bots)
  const copyUrlLabel = t('bots.webhooks.copyUrl', 'Copy URL')

  // The card's one-line description: cadence, where it runs, then what happens next.
  const descriptionParts = [scheduleLabel, projectLabel]
  if (showHost) {
    descriptionParts.push(hostLabel)
  }
  if (automation.enabled && !movedToDistro && !needsMigration?.(row)) {
    descriptionParts.push(nextRun.label)
  }
  const descriptionLabel = descriptionParts.filter(Boolean).join(' · ')

  const pill = automationCardPill(
    {
      enabled: automation.enabled,
      needsMigration: Boolean(needsMigration?.(row)),
      movedToDistro,
      setupReview,
      snapshot: lastRunSnapshot,
      relativeNow,
      intlLocale
    },
    t
  )

  const dropdownRunItem = (
    <DropdownMenuItem
      disabled={!canRunNow}
      onSelect={() => {
        if (canRunNow) {
          onRunNow(row)
        }
      }}
    >
      <Play className="size-3.5" />
      <span className="min-w-0 truncate">
        {automationRunAvailability.canRunNow
          ? t('auto.components.automations.AutomationsPage.2faecab10b', 'Run Now')
          : automationRunAvailability.message}
      </span>
    </DropdownMenuItem>
  )

  const actionItems = (
    <>
      <MenuRunItem
        disabled={!canRunNow}
        disabledReason={
          automationRunAvailability.canRunNow ? undefined : automationRunAvailability.message
        }
        label={
          automationRunAvailability.canRunNow
            ? t('auto.components.automations.AutomationsPage.2faecab10b', 'Run Now')
            : automationRunAvailability.message
        }
        onSelect={() => onRunNow(row)}
      />
      <MenuItem
        disabled={!allows(row, 'edit')}
        icon={<Pencil className="size-3.5" />}
        label={t('auto.components.automations.AutomationsPage.f4612e3f78', 'Edit')}
        onSelect={() => onEdit(row)}
      />
      {copyUrl ? (
        <MenuItem icon={<Link className="size-3.5" />} label={copyUrlLabel} onSelect={copyUrl} />
      ) : null}
      <MenuItem
        disabled={!allows(row, 'toggle')}
        icon={automation.enabled ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        label={
          automation.enabled
            ? t('auto.components.automations.AutomationsPage.b457436d6a', 'Pause')
            : t('auto.components.automations.AutomationsPage.376631ef2b', 'Resume')
        }
        onSelect={() => onToggle(row)}
      />
      {reviewContent ? (
        <MenuItem
          icon={<ShieldCheck className="size-3.5" />}
          label={reviewSetupLabel}
          onSelect={() => onReviewSetup?.(row, reviewContent)}
        />
      ) : null}
      <MenuSeparator />
      <MenuItem
        disabled={!allows(row, 'delete')}
        icon={<Trash2 className="size-3.5" />}
        label={t('auto.components.automations.AutomationsPage.15e0bfb13b', 'Delete')}
        variant="destructive"
        onSelect={() => onDelete(row)}
      />
    </>
  )

  return (
    <AutomationCardShell
      dataRowId={row.key}
      selected={isSelected}
      dimmed={!automation.enabled}
      ariaLabel={`${automation.name}, ${scheduleLabel}`}
      icon={
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="flex items-center" aria-label={agentTooltipLabel}>
              {onChatAgent ? (
                <MessageSquare className="size-[18px]" aria-hidden />
              ) : (
                <AgentIcon agent={automation.agentId} size={AUTOMATION_CARD_ICON_SIZE} />
              )}
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4}>
            {agentTooltipLabel}
          </TooltipContent>
        </Tooltip>
      }
      title={automation.name}
      titleSuffix={<AutomationWontFireMark automation={automation} bots={bots} />}
      description={descriptionLabel}
      descriptionTitle={descriptionLabel}
      contextMenu={actionItems}
      onSelect={() => onSelect(row.key)}
      trailing={
        <>
          {pill ? (
            <AutomationStatusPill
              tone={pill.tone}
              title={pill.title}
              onClick={pill.failed && onSelectRunsTab ? () => onSelectRunsTab(row.key) : undefined}
            >
              {pill.label}
            </AutomationStatusPill>
          ) : null}
          <Switch
            checked={automation.enabled}
            disabled={!allows(row, 'toggle')}
            onCheckedChange={() => onToggle(row)}
            aria-label={
              automation.enabled
                ? t('auto.components.automations.AutomationsPage.b457436d6a', 'Pause')
                : t('auto.components.automations.AutomationsPage.376631ef2b', 'Resume')
            }
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-toolbar"
                className="-mr-1.5 size-[22px]"
                aria-label={t(
                  'auto.components.automations.AutomationListLocalRows.c92c9463c6',
                  'Automation actions'
                )}
                onPointerEnter={preloadAutomationsEditorDialog}
                onFocus={preloadAutomationsEditorDialog}
              >
                <MoreHorizontal className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {automationRunAvailability.canRunNow ? (
                dropdownRunItem
              ) : (
                <div title={automationRunAvailability.message}>{dropdownRunItem}</div>
              )}
              <DropdownMenuItem disabled={!allows(row, 'edit')} onSelect={() => onEdit(row)}>
                <Pencil className="size-3.5" />
                {t('auto.components.automations.AutomationsPage.f4612e3f78', 'Edit')}
              </DropdownMenuItem>
              {copyUrl ? (
                <DropdownMenuItem onSelect={copyUrl}>
                  <Link className="size-3.5" />
                  {copyUrlLabel}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem disabled={!allows(row, 'toggle')} onSelect={() => onToggle(row)}>
                {automation.enabled ? (
                  <Pause className="size-3.5" />
                ) : (
                  <Play className="size-3.5" />
                )}
                {automation.enabled
                  ? t('auto.components.automations.AutomationsPage.b457436d6a', 'Pause')
                  : t('auto.components.automations.AutomationsPage.376631ef2b', 'Resume')}
              </DropdownMenuItem>
              {reviewContent ? (
                <DropdownMenuItem onSelect={() => onReviewSetup?.(row, reviewContent)}>
                  <ShieldCheck className="size-3.5" />
                  {reviewSetupLabel}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!allows(row, 'delete')}
                onSelect={() => onDelete(row)}
              >
                <Trash2 className="size-3.5" />
                {t('auto.components.automations.AutomationsPage.15e0bfb13b', 'Delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    />
  )
})
