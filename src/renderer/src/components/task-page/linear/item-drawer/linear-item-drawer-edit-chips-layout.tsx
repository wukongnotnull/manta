import { CheckboxIndicator } from '@/components/ui/checkbox'
import React from 'react'
import { SpinnerGap as LoaderCircle } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { getLinearStateMarkerStyle } from '@/components/task-page/linear/issues/linear-state-pill-style'
import { LinearPriorityIcon } from '@/components/task-page/linear/issues/linear-priority-icon'
import { LinearIssueDueDate } from '../issues/linear-issue-due-date'
import { getLinearPriorityLabel } from '@/components/task-page/task-page-localized-options'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { translateUnassignedLabel } from '@/i18n/unassigned-label'
import {
  LINEAR_ESTIMATE_PRESETS,
  LinearEditChipAdornment,
  formatLinearEstimateLabel
} from '@/components/task-page/linear/item-drawer/linear-item-drawer-edit-controls'
import type { LinearIssueEditController } from '@/components/task-page/linear/item-drawer/linear-item-drawer-edit-controller'

export function renderLinearIssueChipsLayout(
  controller: LinearIssueEditController,
  t: Translate = translate
): React.JSX.Element {
  const {
    statePending,
    states,
    localState,
    currentStateId,
    handleStateChange,
    priorityPending,
    localPriority,
    handlePriorityChange,
    estimatePopoverOpen,
    handleEstimatePopoverOpenChange,
    estimatePending,
    localEstimate,
    handleEstimateChange,
    estimateInput,
    setEstimateInput,
    handleEstimateSubmit,
    assigneePending,
    members,
    localAssignee,
    handleAssigneeChange,
    labelPopoverOpen,
    setLabelPopoverOpen,
    labelsPending,
    localLabels,
    labelSummary,
    labels,
    localLabelIds,
    handleLabelToggle
  } = controller

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border/60 px-4 py-2.5">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            disabled={statePending}
            variant="combobox"
            size="xs"
            className="max-w-56"

            aria-busy={statePending || states.loading}
          >
            <span
              className="inline-block size-2 shrink-0 rounded-full"
              style={getLinearStateMarkerStyle(localState.color)}
            />
            <span className="truncate">{localState.name}</span>
            <LinearEditChipAdornment loading={states.loading} pending={statePending} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="popover-scroll-content scrollbar-sleek w-48 p-1" align="start">
          {states.error ? (
            <div className="px-2 py-3 text-center text-[12px] text-destructive">{states.error}</div>
          ) : states.loading ? (
            <div className="flex items-center gap-2 px-2 py-3 text-[12px] text-muted-foreground">
              <LoaderCircle className="size-3 animate-spin" />
              {t('auto.components.LinearItemDrawer.59b6cd3706', 'Loading states')}
            </div>
          ) : states.data.length > 0 ? (
            <div>
              {states.data.map((s) => (
                <Button
                  key={s.id}
                  type="button"
                  onClick={() => handleStateChange(s.id)}
                  variant="picker-item"
                  size="picker-item"
                  aria-pressed={currentStateId === s.id}
                >
                  <span
                    className="inline-block size-2 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </Button>
              ))}
            </div>
          ) : (
            <div className="px-2 py-3 text-center text-[12px] text-muted-foreground">
              {t('auto.components.LinearItemDrawer.780ea6ed89', 'No states found')}
            </div>
          )}
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            disabled={priorityPending}
            variant="combobox"
            size="xs"
            className="max-w-56"
            aria-busy={priorityPending}
          >
            <LinearPriorityIcon priority={localPriority} />
            <span className="truncate">{getLinearPriorityLabel(localPriority)}</span>
            <LinearEditChipAdornment pending={priorityPending} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-36 p-1" align="start">
          {[0, 1, 2, 3, 4].map((p) => (
            <Button
              key={p}
              type="button"
              onClick={() => handlePriorityChange(String(p))}
              variant="picker-item"
              size="picker-item"
              aria-pressed={localPriority === p}
            >
              <LinearPriorityIcon priority={p} />
              {getLinearPriorityLabel(p)}
            </Button>
          ))}
        </PopoverContent>
      </Popover>

      <Popover open={estimatePopoverOpen} onOpenChange={handleEstimatePopoverOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            disabled={estimatePending}
            variant="combobox"
            size="xs"
            className="max-w-56"
            aria-busy={estimatePending}
          >
            <span className="truncate">{formatLinearEstimateLabel(localEstimate, t)}</span>
            <LinearEditChipAdornment pending={estimatePending} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-3" align="start">
          <div className="space-y-3">
            <div className="grid grid-cols-5 gap-1.5">
              {LINEAR_ESTIMATE_PRESETS.map((estimate) => (
                <Button
                  key={estimate}
                  type="button"
                  onClick={() => handleEstimateChange(estimate)}
                  size="default"
                  variant={localEstimate === estimate ? 'secondary' : 'outline'}
                  aria-pressed={localEstimate === estimate}
                >
                  {estimate}
                </Button>
              ))}
            </div>
            <Input
              value={estimateInput}
              onChange={(event) => setEstimateInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  handleEstimateSubmit()
                }
              }}
              inputMode="numeric"
              placeholder={t('auto.components.LinearItemDrawer.fbb90300e2', 'Custom estimate')}
              className="h-8 text-sm"
            />
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleEstimateChange(null)}
              >
                {t('auto.components.LinearItemDrawer.ceeb8c6153', 'Clear')}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleEstimateSubmit}
                disabled={estimatePending}
              >
                {estimatePending ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
                {t('auto.components.LinearItemDrawer.b5675b0694', 'Save')}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            disabled={assigneePending}
            variant="combobox"
            size="xs"
            className="max-w-56"
            aria-busy={assigneePending || members.loading}
          >
            <span className="truncate">
              {localAssignee
                ? localAssignee.displayName
                : t('auto.components.LinearItemDrawer.d71cd3003e', '+ Assignee')}
            </span>
            <LinearEditChipAdornment loading={members.loading} pending={assigneePending} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="popover-scroll-content scrollbar-sleek w-48 p-1" align="start">
          <div>
            <Button
              type="button"
              onClick={() => handleAssigneeChange('__unassign__')}
              variant="picker-item"
              size="picker-item"
              aria-pressed={!localAssignee}
            >
              {translateUnassignedLabel()}
            </Button>
            {members.error ? (
              <div className="px-2 py-3 text-center text-[12px] text-destructive">
                {members.error}
              </div>
            ) : members.loading ? (
              <div className="flex items-center gap-2 px-2 py-3 text-[12px] text-muted-foreground">
                <LoaderCircle className="size-3 animate-spin" />
                {t('auto.components.LinearItemDrawer.b2376d0179', 'Loading members')}
              </div>
            ) : (
              members.data.map((m) => (
                <Button
                  key={m.id}
                  type="button"
                  onClick={() => handleAssigneeChange(m.id)}
                  variant="picker-item"
                  size="picker-item"
                  aria-pressed={localAssignee?.id === m.id}
                >
                  {m.displayName}
                </Button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>

      <LinearIssueDueDate dueDate={controller.dueDate} stateType={localState.type} />

      <Popover open={labelPopoverOpen} onOpenChange={setLabelPopoverOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            disabled={labelsPending}
            variant="combobox"
            size="xs"
            className="max-w-56"
            aria-label={
              localLabels.length
                ? t('auto.components.LinearItemDrawer.7f7b89b631', 'Labels: {{value0}}', {
                    value0: localLabels.join(', ')
                  })
                : t('auto.components.LinearItemDrawer.23886c7eec', 'Add label')
            }
            aria-busy={labelsPending || labels.loading}
          >
            <span className="truncate">{labelSummary}</span>
            <LinearEditChipAdornment loading={labels.loading} pending={labelsPending} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="popover-scroll-content scrollbar-sleek w-52 p-1" align="start">
          {labels.error ? (
            <div className="px-2 py-3 text-center text-[12px] text-destructive">{labels.error}</div>
          ) : labels.loading ? (
            <div className="flex items-center gap-2 px-2 py-3 text-[12px] text-muted-foreground">
              <LoaderCircle className="size-3 animate-spin" />
              {t('auto.components.LinearItemDrawer.cddd9b04a7', 'Loading labels')}
            </div>
          ) : labels.data.length > 0 ? (
            <div>
              {labels.data.map((label) => (
                <Button
                  key={label.id}
                  type="button"
                  onClick={() => handleLabelToggle(label.id)}
                  variant="picker-item"
                  size="picker-item"
                  aria-pressed={localLabelIds.includes(label.id)}
                >
                  <CheckboxIndicator checked={localLabelIds.includes(label.id)} />
                  <span
                    className="inline-block size-2 rounded-full"
                    style={{ backgroundColor: label.color }}
                  />
                  {label.name}
                </Button>
              ))}
            </div>
          ) : (
            <div className="px-2 py-3 text-center text-[12px] text-muted-foreground">
              {t('auto.components.LinearItemDrawer.367f828482', 'No labels found')}
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}
