import React from 'react'
import { DotsThree as MoreHorizontal, Pause, Play, Trash as Trash2 } from '@phosphor-icons/react'
import { ContextMenuItem, ContextMenuSeparator } from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type {
  ExternalAutomationAction,
  ExternalAutomationJob,
  ExternalAutomationManager
} from '../../../../../shared/automations/external/external-automation'
import type { SshConnectionState } from '../../../../../shared/remote-runtime/ssh/ssh-types'
import type { ExternalAutomationListEntry } from '../external/external-automation-list-entries'
import type { ExternalAutomationScope } from '../external/external-automation-scope-client'
import {
  formatExternalDate,
  getExternalProviderLabel
} from '../external/external-automation-display'
import { getExternalAutomationScheduleDisplay } from '../external/external-automation-schedule-display'
import { getExternalAutomationActionDisabledMessage } from '../external/external-automation-source-availability'
import { externalAutomationHostLabel } from './automation-list-host'
import {
  getExternalAutomationLastRunSnapshot,
  formatAutomationLastRunCell
} from './automation-list-last-run'
import { formatAutomationNextRun } from '../automation-page-parts'
import { AutomationCardShell } from './AutomationCardShell'
import { AutomationStatusPill, type AutomationStatusPillTone } from './AutomationStatusPill'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'

export type AutomationListExternalRowProps = {
  entry: ExternalAutomationListEntry
  isSelected: boolean
  relativeNow: number
  sshConnectionStates: ReadonlyMap<string, Pick<SshConnectionState, 'status'>>
  externalActionKey: string | null
  /** The list spans more than one host. */
  showHost?: boolean
  onSelect: (entryKey: string) => void
  onRequestAction: (
    manager: ExternalAutomationManager,
    job: ExternalAutomationJob,
    action: ExternalAutomationAction,
    scope: ExternalAutomationScope
  ) => void
}

export const AutomationListExternalRow = React.memo(function AutomationListExternalRow({
  entry,
  showHost = false,
  isSelected,
  relativeNow,
  sshConnectionStates,
  externalActionKey,
  onSelect,
  onRequestAction
}: AutomationListExternalRowProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const providerLabel = getExternalProviderLabel(entry.manager)
  const sshStatus =
    entry.manager.target.type === 'ssh'
      ? sshConnectionStates.get(entry.manager.target.connectionId)?.status
      : undefined
  const disabledMessage = getExternalAutomationActionDisabledMessage(
    {
      manager: entry.manager,
      providerLabel,
      sshStatus,
      actionInProgress: externalActionKey !== null
    },
    t
  )
  const actionDisabled = disabledMessage !== null
  const scheduleLabel = getExternalAutomationScheduleDisplay(
    entry.manager,
    entry.job,
    t,
    intlLocale
  ).label
  const hostLabel = externalAutomationHostLabel(entry, t)
  const projectLabel = entry.job.workdir ?? providerLabel
  const nextRunLabel = entry.job.enabled
    ? formatExternalDate(entry.job.nextRunAt, relativeNow, t, intlLocale, formatAutomationNextRun)
    : t('auto.components.automations.AutomationsPage.paused', 'Paused')
  const lastRunSnapshot = getExternalAutomationLastRunSnapshot(entry.job, t)

  const descriptionParts = [scheduleLabel, projectLabel]
  if (showHost) {
    descriptionParts.push(hostLabel)
  }
  if (entry.job.enabled) {
    descriptionParts.push(nextRunLabel)
  }
  const descriptionLabel = descriptionParts.filter(Boolean).join(' · ')

  const lastRunCell = formatAutomationLastRunCell(lastRunSnapshot, relativeNow, t, intlLocale)
  let pill: { tone: AutomationStatusPillTone; label: string; title?: string } | null = null
  if (!entry.job.enabled) {
    pill = {
      tone: 'neutral',
      label: t('auto.components.automations.enablement.paused', 'Paused')
    }
  } else if (
    lastRunSnapshot.tone !== 'never' &&
    (lastRunSnapshot.at != null || lastRunSnapshot.statusLabel)
  ) {
    const tone: AutomationStatusPillTone =
      lastRunSnapshot.tone === 'failed'
        ? 'error'
        : lastRunSnapshot.tone === 'succeeded'
          ? 'success'
          : lastRunSnapshot.tone === 'running'
            ? 'working'
            : 'neutral'
    pill = { tone, label: lastRunCell.text, title: lastRunCell.title }
  }

  const pauseResumeLabel = entry.job.enabled
    ? t('auto.components.automations.AutomationsPage.b457436d6a', 'Pause')
    : t('auto.components.automations.AutomationsPage.376631ef2b', 'Resume')

  const menuItems = (items: 'context' | 'dropdown'): React.JSX.Element => {
    const Item = items === 'context' ? ContextMenuItem : DropdownMenuItem
    const Separator = items === 'context' ? ContextMenuSeparator : DropdownMenuSeparator
    return (
      <>
        <Item
          disabled={actionDisabled}
          onSelect={() => onRequestAction(entry.manager, entry.job, 'run', entry.scope)}
        >
          <Play className="size-3.5" />
          <span className="min-w-0 truncate">
            {disabledMessage ??
              t('auto.components.automations.AutomationsPage.2faecab10b', 'Run Now')}
          </span>
        </Item>
        <Item
          disabled={actionDisabled}
          onSelect={() =>
            onRequestAction(
              entry.manager,
              entry.job,
              entry.job.enabled ? 'pause' : 'resume',
              entry.scope
            )
          }
        >
          {entry.job.enabled ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          {pauseResumeLabel}
        </Item>
        <Separator />
        <Item
          variant="destructive"
          disabled={actionDisabled}
          onSelect={() => onRequestAction(entry.manager, entry.job, 'delete', entry.scope)}
        >
          <Trash2 className="size-3.5" />
          {t('auto.components.automations.AutomationsPage.15e0bfb13b', 'Delete')}
        </Item>
      </>
    )
  }

  return (
    <AutomationCardShell
      dataExternalId={entry.key}
      selected={isSelected}
      dimmed={!entry.job.enabled}
      ariaLabel={[entry.job.name, scheduleLabel, showHost ? hostLabel : null]
        .filter(Boolean)
        .join(', ')}
      icon={
        <span
          className="flex size-[18px] items-center justify-center rounded-sm text-3xs font-semibold"
          title={providerLabel}
          aria-hidden="true"
        >
          {providerLabel.slice(0, 1)}
        </span>
      }
      title={entry.job.name}
      description={descriptionLabel}
      descriptionTitle={descriptionLabel}
      contextMenu={menuItems('context')}
      onSelect={() => onSelect(entry.key)}
      trailing={
        <>
          {pill ? (
            <AutomationStatusPill tone={pill.tone} title={pill.title}>
              {pill.label}
            </AutomationStatusPill>
          ) : null}
          <Switch
            checked={entry.job.enabled}
            disabled={actionDisabled}
            onCheckedChange={() =>
              onRequestAction(
                entry.manager,
                entry.job,
                entry.job.enabled ? 'pause' : 'resume',
                entry.scope
              )
            }
            aria-label={pauseResumeLabel}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-toolbar"
                className="-mr-1.5 size-[22px]"
                aria-label={t(
                  'auto.components.automations.AutomationsPage.rowActions',
                  'Automation actions'
                )}
              >
                <MoreHorizontal className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {menuItems('dropdown')}
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    />
  )
})
