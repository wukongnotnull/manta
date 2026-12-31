import type { TaskPageComposerActionsModel } from './use-task-page-composer-actions'
import '../github-item-dialog/load-item-details/work-item-details-cache'
import PullRequestPage from '@/components/pull-request-page/page/surface'
import GitHubItemDialog from '@/components/github-item-dialog/open-dialog/github-item-dialog'
import { useTranslate } from '@/i18n/use-translate'
import { GitHubTasksHome, useGitHubNavigation } from './github/home/GitHubTasksHome'
import { Suspense } from 'react'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import { TaskPageGitLabTodoList } from './gitlab/TodoList'
import { TaskPageGitLabItemList } from './gitlab/ItemList'
import { TaskPageJiraContent } from './jira/Content'
const GitLabDetail = lazyWithRetry(
  () => import('./gitlab/Dialog').then((m) => ({ default: m.TaskPageGitLabDialog })),
  { reloadKey: 'task-page-gitlab-dialog' }
)
export function TaskPageContent({
  model
}: {
  model: TaskPageComposerActionsModel
}): React.JSX.Element | null {
  const t = useTranslate()
  const navigation = useGitHubNavigation()
  const {
    taskSource,
    gitlabView,
    dialogInitialTab,
    dialogWorkItem,
    dialogRepoPath,
    dialogSourceContext,
    setDialogWorkItem,
    handleDialogReviewRequestsChange,
    closeTaskDetailPage,
    handleUseWorkItem
  } = model
  return taskSource === 'github' ? (
    <>
      <div className={dialogWorkItem ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}>
        <GitHubTasksHome model={model} navigation={navigation} />
      </div>
      {dialogWorkItem &&
        (dialogWorkItem.type === 'pr' ? (
          <PullRequestPage
            workItem={dialogWorkItem}
            initialTab={dialogInitialTab}
            repoPath={dialogRepoPath}
            repoId={dialogWorkItem.repoId}
            sourceContext={dialogSourceContext}
            backLabel={t('auto.components.TaskPage.backToPullRequests', 'Pull requests')}
            onUse={(item) => {
              setDialogWorkItem(null)
              handleUseWorkItem(item)
            }}
            onReviewRequestsChange={handleDialogReviewRequestsChange}
            onClose={closeTaskDetailPage}
          />
        ) : (
          <div className="mx-auto h-full w-full max-w-[1000px]">
            <div className="h-full max-w-[760px]">
              <GitHubItemDialog
                workItem={dialogWorkItem}
                initialTab={dialogInitialTab}
                repoPath={dialogRepoPath}
                repoId={dialogWorkItem.repoId}
                sourceContext={dialogSourceContext}
                backLabel={t('auto.components.TaskPage.backToGitHubList', 'GitHub list')}
                onUse={(item) => {
                  setDialogWorkItem(null)
                  handleUseWorkItem(item)
                }}
                onReviewRequestsChange={handleDialogReviewRequestsChange}
                onClose={closeTaskDetailPage}
              />
            </div>
          </div>
        ))}
    </>
  ) : taskSource === 'gitlab' ? (
    <>
      <div className={model.gitlabDialogItem ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}>
        {gitlabView === 'todos' ? (
          <TaskPageGitLabTodoList model={model} />
        ) : (
          <TaskPageGitLabItemList model={model} />
        )}
      </div>
      {model.gitlabDialogItem && (
        <Suspense
          fallback={<div aria-busy="true" className="m-4 h-8 animate-pulse rounded-md bg-muted" />}
        >
          <GitLabDetail model={model} />
        </Suspense>
      )}
    </>
  ) : (
    <TaskPageJiraContent model={model} />
  )
}
