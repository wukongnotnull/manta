import type { TaskPageComposerActionsModel } from './use-task-page-composer-actions'
import { TaskPageListChrome } from './ListChrome'
import { TaskPageContent } from './Content'
import { RailPage, RailPageBody } from '@/components/rail-page/RailPage'
export function TaskPageFrame({
  model
}: {
  model: TaskPageComposerActionsModel
}): React.JSX.Element | null {
  const wide =
    model.taskSource === 'github' ||
    (model.taskSource === 'jira' && model.jiraViewMode === 'board') ||
    (model.taskSource === 'linear' &&
      (model.selectedLinearIssue || model.linearViewMode === 'board'))
  return (
    <RailPage className={wide ? '' : 'mx-auto w-full max-w-[1064px]'}>
      <TaskPageListChrome model={model} />
      <RailPageBody>
        <TaskPageContent model={model} />
      </RailPageBody>
    </RailPage>
  )
}
