import type { TaskPageComposerActionsModel } from './use-task-page-composer-actions'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { ArrowSquareOut as ExternalLink } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { CaretDown, Check } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { LinearScopeSelector } from '@/components/task-page/source-selection/linear-scope-selector'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem
} from '@/components/ui/select'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
export function TaskPageSourceBar({
  model
}: {
  model: TaskPageComposerActionsModel
}): React.JSX.Element | null {
  const t = useTranslate()
  const {
    openTaskPage,
    setJiraConnectOpen,
    selectJiraSite,
    linearConnected,
    jiraConnected,
    linearWorkspaces,
    selectedLinearWorkspaceId,
    jiraSites,
    selectedJiraSiteId,
    visibleSourceOptions,
    taskSource,
    taskSourceContextSummary,
    taskSourceAvailabilityNoticeByProvider,
    taskSourceManuallyChangedRef,
    setSelectedJiraIssueKey,
    setSelectedJiraIssueFallback,
    setJiraIssues,
    setJiraLoading,
    setJiraError,
    defaultLinearTeamSelection,
    linearTeamSelection,
    linearTeamOptions,
    selectedLinearTeamForExternalLink,
    setLinearConnectOpen,
    handleLinearWorkspaceChange,
    handleLinearTeamSelectionChange,
    handleLinearScopeOpen
  } = model
  const options = model.sourceOptions ?? visibleSourceOptions
  const current = options.find((source) => source.id === taskSource)
  const needsConnection = (id: typeof taskSource) =>
    (id === 'linear' && !linearConnected) || (id === 'jira' && !jiraConnected)
  const available = visibleSourceOptions.filter((source) => !needsConnection(source.id))
  const connect = options.filter(
    (source) =>
      needsConnection(source.id) && model.preferredVisibleTaskProviders?.includes(source.id)
  )
  const renderOption = (source: (typeof options)[number]) => {
    const notice = taskSourceAvailabilityNoticeByProvider[source.id]
    return (
      <DropdownMenuItem
        key={source.id}
        data-task-source={source.id}
        disabled={source.disabled || notice?.blocking}
        title={notice?.label}
        onSelect={() => {
          if (source.id === 'linear' && !linearConnected) {
            setLinearConnectOpen(true)
            return
          }
          if (source.id === 'jira' && !jiraConnected) {
            setJiraConnectOpen(true)
            return
          }
          if (taskSource === source.id) {
            return
          }
          taskSourceManuallyChangedRef.current = true
          openTaskPage({ taskSource: source.id }, { recordTasksInteraction: false })
        }}
      >
        <source.Icon className="size-3.5" />
        {source.label}
        {needsConnection(source.id) ? (
          <span className="ml-auto text-xs text-muted-foreground">
            {t('tasksUi.connect', 'Connect')}
          </span>
        ) : taskSource === source.id ? (
          <Check className="ml-auto size-3.5" />
        ) : null}
      </DropdownMenuItem>
    )
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-contextual-tour-target="tasks-source-filters"
            title={taskSourceContextSummary.title}
            aria-label={current?.label}
          >
            {current && <current.Icon className="size-4" />}
            <span className="@max-[30rem]/rail-page:hidden">{current?.label}</span>
            <CaretDown className="size-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-44">
          {available.map(renderOption)}
          {available.length > 0 && connect.length > 0 && <DropdownMenuSeparator />}
          {connect.map(renderOption)}
        </DropdownMenuContent>
      </DropdownMenu>
      {taskSource === 'linear' && linearConnected ? (
        <div className="flex min-w-0 items-center gap-1.5" title={taskSourceContextSummary.title}>
          <LinearScopeSelector
            className="h-7 min-w-0 shrink"
            workspaces={linearWorkspaces}
            selectedWorkspaceId={selectedLinearWorkspaceId}
            teams={linearTeamOptions}
            selectedTeamIds={linearTeamSelection}
            teamSelectionIsStickyAll={defaultLinearTeamSelection == null}
            onWorkspaceChange={handleLinearWorkspaceChange}
            onTeamSelectionChange={handleLinearTeamSelectionChange}
            onAddTeamAccess={() => setLinearConnectOpen(true)}
            onOpen={handleLinearScopeOpen}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-toolbar"
                onClick={(event) => {
                  if (!selectedLinearTeamForExternalLink?.url) {
                    return
                  }
                  openAppHttpLink(selectedLinearTeamForExternalLink.url, { event })
                }}
                disabled={!selectedLinearTeamForExternalLink}
                aria-label={
                  selectedLinearTeamForExternalLink
                    ? t('auto.components.TaskPage.246bd64aed', 'Open {{value0}} in Linear', {
                        value0: selectedLinearTeamForExternalLink.name
                      })
                    : t(
                        'auto.components.TaskPage.8029e2bd4d',
                        'Select one Linear team to open in Linear'
                      )
                }
              >
                <ExternalLink className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {selectedLinearTeamForExternalLink
                ? t('auto.components.TaskPage.246bd64aed', 'Open {{value0}} in Linear', {
                    value0: selectedLinearTeamForExternalLink.name
                  })
                : t('auto.components.TaskPage.2af3ab5c58', 'Select one team to open in Linear')}
            </TooltipContent>
          </Tooltip>
        </div>
      ) : null}
      {taskSource === 'jira' && jiraConnected ? (
        <div className="flex min-w-0 items-center gap-1.5" title={taskSourceContextSummary.title}>
          {jiraSites.length > 1 ? (
            <Select
              value={selectedJiraSiteId ?? undefined}
              onValueChange={(value) => {
                setSelectedJiraIssueKey(null)
                setSelectedJiraIssueFallback(null)
                setJiraIssues([])
                setJiraError(null)
                setJiraLoading(true)
                void selectJiraSite(value).catch(() => {
                  toast.error(
                    t('auto.components.TaskPage.d09b7631b7', 'Failed to switch Jira site.')
                  )
                })
              }}
            >
              <SelectTrigger
                size="xs"
                aria-label={t('auto.components.TaskPage.jiraSiteLabel', 'Jira site')}
                className="max-w-55 min-w-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t('auto.components.TaskPage.e592d99051', 'All Jira sites')}
                </SelectItem>
                {jiraSites.map((site) => (
                  <SelectItem key={site.id} value={site.id}>
                    {site.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
