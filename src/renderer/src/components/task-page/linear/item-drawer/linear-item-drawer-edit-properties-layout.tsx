import { CheckboxIndicator } from '@/components/ui/checkbox'
import React from 'react'
import {
  CaretDown as ChevronDown,
  Gauge,
  SpinnerGap as LoaderCircle,
  Tag,
  User as UserRound
} from '@phosphor-icons/react'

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

export function renderLinearIssuePropertiesLayout(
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
    assigneePending,
    members,
    localAssignee,
    handleAssigneeChange,
    estimatePopoverOpen,
    handleEstimatePopoverOpenChange,
    estimatePending,
    localEstimate,
    handleEstimateChange,
    estimateInput,
    setEstimateInput,
    handleEstimateSubmit,
    labelPopoverOpen,
    setLabelPopoverOpen,
    labelsPending,
    localLabels,
    labelSummary,
    labels,
    localLabelIds,
    handleLabelToggle
  } = controller

  const propertyIconClass = 'size-4 shrink-0 text-muted-foreground'

  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-border/60 bg-card text-card-foreground shadow-xs">
        <div className="flex h-10 items-center gap-1 border-b border-border/50 px-4 text-sm font-medium text-muted-foreground">
          <span>{t('auto.components.LinearItemDrawer.dd304de85a', 'Properties')}</span>
          <ChevronDown className="size-3.5" />
        </div>
        <div className="space-y-1 p-3">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                disabled={statePending}
                variant="ghost"
                size="picker-field"
                className="w-full justify-start"
                aria-busy={statePending || states.loading}
              >
                <span
                  className="inline-block size-2.5 shrink-0 rounded-full"
                  style={getLinearStateMarkerStyle(localState.color)}
                />
                <span className="min-w-0 flex-1 truncate">{localState.name}</span>
                <LinearEditChipAdornment loading={states.loading} pending={statePending} />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="popover-scroll-content scrollbar-sleek w-48 p-1"
              align="start"
            >
              {states.error ? (
                <div className="px-2 py-3 text-center text-[12px] text-destructive">
                  {states.error}
                </div>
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
                variant="ghost"
                size="picker-field"
                className="w-full justify-start"
                aria-busy={priorityPending}
              >
                <LinearPriorityIcon priority={localPriority} />
                <span className="min-w-0 flex-1 truncate">
                  {getLinearPriorityLabel(localPriority)}
                </span>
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

          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                disabled={assigneePending}
                variant="ghost"
                size="picker-field"
                className="w-full justify-start"
                aria-busy={assigneePending || members.loading}
              >
                {localAssignee?.avatarUrl ? (
                  <img
                    src={localAssignee.avatarUrl}
                    alt=""
                    className="size-4 shrink-0 rounded-full"
                  />
                ) : (
                  <UserRound className={propertyIconClass} />
                )}
                <span className="min-w-0 flex-1 truncate">
                  {localAssignee ? localAssignee.displayName : translateUnassignedLabel()}
                </span>
                <LinearEditChipAdornment loading={members.loading} pending={assigneePending} />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="popover-scroll-content scrollbar-sleek w-48 p-1"
              align="start"
            >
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

          <Popover open={estimatePopoverOpen} onOpenChange={handleEstimatePopoverOpenChange}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                disabled={estimatePending}
                variant="ghost"
                size="picker-field"
                className="w-full justify-start"
                aria-busy={estimatePending}
              >
                <Gauge className={propertyIconClass} />
                <span className="min-w-0 flex-1 truncate">
                  {formatLinearEstimateLabel(localEstimate, t)}
                </span>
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
          <LinearIssueDueDate dueDate={controller.dueDate} stateType={localState.type} expanded />
        </div>
      </section>

      <section className="rounded-xl border border-border/60 bg-card text-card-foreground shadow-xs">
        <div className="flex h-10 items-center gap-1 border-b border-border/50 px-4 text-sm font-medium text-muted-foreground">
          <span>{t('auto.components.LinearItemDrawer.64bfffc4dd', 'Labels')}</span>
          <ChevronDown className="size-3.5" />
        </div>
        <div className="p-3">
          <Popover open={labelPopoverOpen} onOpenChange={setLabelPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                disabled={labelsPending}
                variant="ghost"
                size="picker-field"
                className="w-full justify-start"
                aria-label={
                  localLabels.length
                    ? t('auto.components.LinearItemDrawer.7f7b89b631', 'Labels: {{value0}}', {
                        value0: localLabels.join(', ')
                      })
                    : t('auto.components.LinearItemDrawer.23886c7eec', 'Add label')
                }
                aria-busy={labelsPending || labels.loading}
              >
                <Tag className={propertyIconClass} />
                <span className="min-w-0 flex-1 truncate">
                  {localLabels.length
                    ? labelSummary
                    : t('auto.components.LinearItemDrawer.23886c7eec', 'Add label')}
                </span>
                <LinearEditChipAdornment loading={labels.loading} pending={labelsPending} />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="popover-scroll-content scrollbar-sleek w-52 p-1"
              align="start"
            >
              {labels.error ? (
                <div className="px-2 py-3 text-center text-[12px] text-destructive">
                  {labels.error}
                </div>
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
      </section>
    </div>
  )
}
