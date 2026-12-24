import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { TooltipProvider } from '@/components/ui/tooltip'
import { GitHubInbox } from './GitHubInbox'
import { TypeRow } from './TypeRow'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'

const noop = (): void => {}
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: rows only call these handlers on click; the static fixture never fires them.
const model = {
  openGitHubDetailPage: noop,
  handleOpenOrUseGitHubWorkItem: noop,
  setJiraConnectOpen: noop
} as unknown as TaskPageComposerActionsModel

function item(
  partial: Partial<GitHubWorkItem> & Pick<GitHubWorkItem, 'number' | 'title'>
): GitHubWorkItem {
  return {
    id: `id-${partial.number}`,
    type: 'pr',
    state: 'open',
    url: `https://github.com/wukongnotnull/manta/pull/${partial.number}`,
    labels: [],
    updatedAt: new Date(Date.now() - 3600_000).toISOString(),
    author: 'wukongnotnull',
    repoId: 'repo-1',
    ...partial
  }
}

const reviewPr = item({
  number: 812,
  title: 'feat(tasks): adopt prototype inbox layout for the tasks page',
  author: 'teammate-li',
  updatedAt: new Date(Date.now() - 3 * 86400_000).toISOString()
})
const authoringPr = item({
  number: 805,
  title: 'refactor(github): split work item fetch stages for readability',
  checksStatus: 'success'
})
const failingPr = item({
  number: 799,
  title: 'fix(windows): normalize drive-letter casing in workspace paths',
  state: 'draft',
  checksStatus: 'failure'
})
const assignedIssue = item({
  number: 388,
  type: 'issue',
  title: '任务页在空仓库状态下闪烁骨架屏',
  url: 'https://github.com/wukongnotnull/manta/issues/388',
  labels: ['bug', 'ui']
})
const assignedPr = item({
  number: 391,
  title: 'chore(ci): cache pnpm store across matrix jobs',
  url: 'https://github.com/wukongnotnull/manta/pull/391',
  labels: ['ci']
})

export const populated = defineFixture({
  width: 760,
  render: () => (
    <TooltipProvider>
      <div className="bg-background p-6">
        <GitHubInbox
          model={model}
          pending={false}
          data={{
            review: [reviewPr],
            authoring: [authoringPr, failingPr],
            assigned: [assignedIssue, assignedPr]
          }}
        />
      </div>
    </TooltipProvider>
  )
})

export const empty = defineFixture({
  width: 760,
  render: () => (
    <TooltipProvider>
      <div className="bg-background p-6">
        <GitHubInbox
          model={model}
          pending={false}
          data={{ review: [], authoring: [], assigned: [] }}
        />
      </div>
    </TooltipProvider>
  )
})

export const denseRows = defineFixture({
  width: 760,
  render: () => (
    <TooltipProvider>
      <div className="flex flex-col bg-background p-6">
        <TypeRow item={reviewPr} showRepo model={model} />
        <TypeRow item={failingPr} showRepo model={model} />
        <TypeRow item={assignedIssue} showRepo model={model} />
        <TypeRow
          item={{
            ...assignedPr,
            state: 'merged',
            labels: ['ci', 'infra'],
            updatedAt: new Date(Date.now() - 5 * 86400_000).toISOString()
          }}
          showRepo
          model={model}
        />
      </div>
    </TooltipProvider>
  )
})
