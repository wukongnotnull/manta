import { RailPageScroll } from '@/components/rail-page/RailPage'
import { cn } from '@/lib/class-names'
import { LIST_TABLE_SPAN_TRACKS_CLASS } from '@/lib/list-interaction/list-table-layout'
import type { TaskPageComposerActionsModel } from '../use-task-page-composer-actions'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import { TaskWorkspaceAction } from '../TaskWorkspaceAction'
import { getWorkspaceAttachments } from '../../../../../shared/workspace-attachments/workspace-attachments'
import { activateAndRevealWorktreeWithOutcome } from '@/lib/workspace/activation/worktree-activation'
import { useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { ArrowSquareOut as ExternalLink } from '@phosphor-icons/react'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import {
  GITLAB_ISSUE_SEARCH_UPDATE_REQUIRED_MESSAGE,
  GITLAB_MR_INVOLVEMENT_UPDATE_REQUIRED_MESSAGE
} from '../../../../../shared/source-control/runtime/source-control-runtime-capabilities'
export function TaskPageGitLabItemList({
  model
}: {
  model: TaskPageComposerActionsModel
}): React.JSX.Element | null {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const {
    gitlabItems,
    gitlabLoading,
    gitlabError,
    gitlabEmptyState,
    displayedGitLabItems,
    openGitLabDetailPage,
    handleUseGitLabItem
  } = model
  const attachments = useMemo(() => {
    const index = new Map<string, (typeof model.allWorktrees)[number][]>()
    for (const workspace of model.allWorktrees) {
      if (workspace.isArchived) {
        continue
      }
      for (const ref of getWorkspaceAttachments(workspace)) {
        if (ref.provider !== 'gitlab' || !ref.url) {
          continue
        }
        const matches = index.get(ref.url) ?? []
        if (!matches.includes(workspace)) {
          matches.push(workspace)
        }
        index.set(ref.url, matches)
      }
    }
    return index
  }, [model.allWorktrees])
  return (
    <div className="flex min-h-0 max-h-full flex-col overflow-hidden bg-background">
      <RailPageScroll className="min-h-0 flex-initial overflow-y-auto scroll-pt-8 scrollbar-sleek">
        {/* Inside the scroller so the header scrolls sideways with the rows; sticky so it stays on top. */}
        <div
          className={cn(
            'sticky top-0 z-30 grid grid-cols-[64px_minmax(0,3fr)_100px_96px_132px] @max-[42rem]/rail-page:grid-cols-[44px_minmax(0,1fr)_auto] @max-[42rem]/rail-page:[&>:nth-child(3)]:hidden @max-[42rem]/rail-page:[&>:nth-child(4)]:hidden gap-3 border-b border-border/50 bg-background rail-page-row-gutter py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground',
            LIST_TABLE_SPAN_TRACKS_CLASS
          )}
        >
          <span>{t('auto.components.TaskPage.eb10c32872', 'ID')}</span>
          <span>{t('auto.components.TaskPage.16cba35bee', 'Title')}</span>
          <span>{t('auto.components.TaskPage.00b7ffb952', 'Type / State')}</span>
          <span>{t('auto.components.TaskPage.f362667d55', 'Updated')}</span>
          <span />
        </div>
        {gitlabError ? (
          <div className="border-b border-border px-4 py-4 text-sm text-destructive wrap-anywhere">
            {gitlabError === GITLAB_ISSUE_SEARCH_UPDATE_REQUIRED_MESSAGE
              ? t('codeHost.errors.gitlab.issueSearchUpdateRequired', gitlabError)
              : gitlabError === GITLAB_MR_INVOLVEMENT_UPDATE_REQUIRED_MESSAGE
                ? t('codeHost.errors.gitlab.mrInvolvementUpdateRequired', gitlabError)
                : gitlabError}
          </div>
        ) : null}
        {gitlabLoading && gitlabItems.length === 0 ? (
          // Fill the viewport with shimmer rows to prevent a loading height jump.
          <div className="divide-y divide-border/50">
            {Array.from({
              length: 12
            }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  'grid gap-3 rail-page-row-gutter py-2 grid-cols-[64px_minmax(0,3fr)_100px_96px_132px] @max-[42rem]/rail-page:grid-cols-[44px_minmax(0,1fr)_auto] @max-[42rem]/rail-page:[&>:nth-child(3)]:hidden @max-[42rem]/rail-page:[&>:nth-child(4)]:hidden',
                  LIST_TABLE_SPAN_TRACKS_CLASS
                )}
              >
                <div className="h-4 w-16 animate-pulse rounded bg-muted/70" />
                <div>
                  <div className="h-4 w-3/5 animate-pulse rounded bg-muted/70" />
                </div>
                <div className="h-3 w-20 animate-pulse rounded bg-muted/60" />
                <div className="h-3 w-20 animate-pulse rounded bg-muted/60" />
                <div />
              </div>
            ))}
          </div>
        ) : null}
        {!gitlabLoading && displayedGitLabItems.length === 0 && !gitlabError ? (
          <div className="px-4 py-12 text-center">
            <p className="text-base font-medium text-foreground">{gitlabEmptyState.title}</p>
            <p className="mt-2 text-sm text-muted-foreground">{gitlabEmptyState.description}</p>
          </div>
        ) : null}
        <div className="divide-y divide-border/50">
          {displayedGitLabItems.map((item) => (
            // oxlint-disable-next-line manta/shared-controls -- This keyboard-accessible row contains independent workspace and browser buttons.
            <div
              role="button"
              tabIndex={0}
              key={`${item.repoId}:${item.repoHostId ?? ''}:${item.id}`}
              onClick={() => {
                useAppStore.getState().recordFeatureInteraction('gitlab-tasks')
                openGitLabDetailPage(item)
              }}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) {
                  return
                }
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  useAppStore.getState().recordFeatureInteraction('gitlab-tasks')
                  openGitLabDetailPage(item)
                }
              }}
              className={cn(
                'grid cursor-pointer items-center gap-3 focus-visible:shadow-control-focus rail-page-row-gutter py-2 text-left grid-cols-[64px_minmax(0,3fr)_100px_96px_132px] @max-[42rem]/rail-page:grid-cols-[44px_minmax(0,1fr)_auto] @max-[42rem]/rail-page:[&>:nth-child(3)]:hidden @max-[42rem]/rail-page:[&>:nth-child(4)]:hidden hover:bg-muted/50',
                LIST_TABLE_SPAN_TRACKS_CLASS
              )}
            >
              <span className="font-mono text-xs text-muted-foreground">
                {/* Why: GitLab uses !N for MRs and #N for issues — match gitlab.com so rows map to web links. */}
                {item.type === 'mr' ? '!' : '#'}
                {item.number}
              </span>
              <span className="min-w-0 truncate text-[13px]">{item.title}</span>
              <span className="text-xs text-muted-foreground">
                {item.type === 'mr'
                  ? t('auto.components.TaskPage.e224d76876', 'MR')
                  : t('auto.components.TaskPage.b1eaa18ace', 'Issue')}{' '}
                · {item.state}
              </span>
              <span className="text-xs text-muted-foreground">
                {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString(intlLocale) : ''}
              </span>
              <div className="flex items-center justify-end gap-1">
                <TaskWorkspaceAction
                  attached={attachments.get(item.url) ?? []}
                  startLabel={t('auto.components.TaskPage.inbox.start', 'Start')}
                  onCreate={() => handleUseGitLabItem(item)}
                  onOpen={(id) => {
                    if (id) {
                      activateAndRevealWorktreeWithOutcome(id, { navigationIntent: 'user-open' })
                    } else {
                      handleUseGitLabItem(item)
                    }
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon-toolbar"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    openAppHttpLink(item.url, { event: e })
                  }}
                  aria-label={t('auto.components.TaskPage.bcdc1330b2', 'Open in GitLab')}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <ExternalLink className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </RailPageScroll>
    </div>
  )
}
