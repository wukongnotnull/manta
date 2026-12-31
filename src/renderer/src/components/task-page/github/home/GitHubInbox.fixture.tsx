import { GitHubItemDialogIssueHeader } from '@/components/github-item-dialog/open-dialog/github-item-dialog-issue-header'
import {
  ProjectPickerRow,
  ProjectPickerSection
} from '@/components/github-project/picker/ProjectPickerPanels'
import type { OverviewLoader } from './use-task-overview'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { TooltipProvider } from '@/components/ui/tooltip'
import { GitHubInbox } from './GitHubInbox'
import { TaskPageListChrome } from '../../ListChrome'
import { TypeRow } from './TypeRow'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import { useState } from 'react'
import { GitHubTasksHome, useGitHubNavigation } from './GitHubTasksHome'
import { getSourceOptions } from '../../task-page-localized-options'
import { INBOX_REVIEW_QUERY, INBOX_AUTHORING_QUERY } from './use-github-inbox'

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
  labels: ['bug', 'ui'],
  labelColors: { bug: 'd73a4a', ui: '1d76db' }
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
            assigned: [assignedIssue]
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

const sampleRepos = [
  { id: 'repo-1', path: '/sample/client', displayName: 'client', kind: 'git' },
  { id: 'repo-2', path: '/sample/design', displayName: 'design', kind: 'git' },
  {
    id: 'repo-3',
    path: '/sample/core',
    displayName: 'core',
    kind: 'git',
    issueSourcePreference: 'upstream'
  }
]
const sampleScope = new Set(['repo-1', 'repo-2', 'repo-3'])
const unreachable = new Set<string>()
async function sampleTasks(_repos: unknown, _limit: number, _display: number, query: string) {
  return {
    items:
      query === INBOX_REVIEW_QUERY
        ? [reviewPr]
        : query === INBOX_AUTHORING_QUERY
          ? [authoringPr, failingPr]
          : [assignedIssue],
    failedCount: 0,
    githubUnavailable: false
  }
}
const sampleOverview: OverviewLoader = async (_, kind) => ({
  partial: false,
  pages: sampleRepos.map((r, i) => ({
    repoId: r.id,
    repo: { owner: i === 2 ? 'example' : 'demo', repo: r.displayName },
    viewer: 'wukongnotnull',
    remote: i === 2 ? 'upstream' : 'origin',
    open: 12 + i,
    closed: 54 + i,
    items: (kind === 'issues' ? [assignedIssue] : [reviewPr, authoringPr]).map((item) => ({
      ...item,
      id: item.id + i,
      repoId: r.id,
      number: item.number + i,
      url: `https://github.com/demo/${r.displayName}/${kind === 'issues' ? 'issues' : 'pull'}/${
        item.number + i
      }`
    }))
  }))
})
function SampleTasks({ issues = false }: { issues?: boolean }) {
  const navigation = useGitHubNavigation()
  const [search, setSearch] = useState('is:issue is:open')
  const [repoSelection, setRepoSelection] = useState(sampleScope)
  const options = getSourceOptions()
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: this fixture provides only the task surface's read model and local actions.
  const sample = {
    ...model,
    handleRefreshGithubTasks: noop,
    closeTaskPage: noop,
    taskSourceManuallyChangedRef: { current: false },
    openTaskPage: noop,
    setLinearConnectOpen: noop,
    handleSelectGithubTaskKind: (kind: string) =>
      setSearch(kind === 'issues' ? 'is:issue is:open' : 'is:pr is:open'),
    setGithubMode: noop,
    sourceOptions: options,
    visibleSourceOptions: options,
    preferredVisibleTaskProviders: options.map((o) => o.id),
    taskSource: 'github',
    taskSourceAvailabilityNoticeByProvider: {},
    taskSourceContextSummary: { title: 'GitHub' },
    selectedRepos: sampleRepos.slice(0, 2),
    taskPickerRepos: sampleRepos,
    repoSelection,
    setRepoSelection,
    resolvedInitialSelection: sampleScope,
    unreachableTaskSourceHostIds: unreachable,
    fetchWorkItemsAcrossRepos: sampleTasks,
    projectModeVisible: true,
    newIssueTargetRepo: sampleRepos[0],
    filteredWorkItems: search.includes('is:pr') ? [reviewPr, authoringPr] : [assignedIssue],
    appliedTaskSearch: search,
    setAppliedTaskSearch: setSearch,
    activeGithubTaskKind: search.includes('is:pr') ? 'prs' : 'issues',
    githubMode: 'items',
    setTaskSearchInput: noop,
    setActiveTaskPreset: noop,
    setTaskResumeState: noop,
    setTasksFiltering: noop,
    setTaskRefreshNonce: noop,
    filteredDraftResumeRef: { current: null },
    unresolvedSourceRepos: []
  } as unknown as TaskPageComposerActionsModel
  return (
    <div className="@container/rail-page bg-background text-foreground">
      <TaskPageListChrome model={sample} />
      <GitHubTasksHome
        loadOverview={sampleOverview}
        model={sample}
        navigation={issues ? { ...navigation, tab: 'issues' } : navigation}
      />
    </div>
  )
}
export const homeWide = defineFixture({ width: 1280, render: () => <SampleTasks /> })
export const homeNarrow = defineFixture({ width: 360, render: () => <SampleTasks /> })
export const issueFilters = defineFixture({ width: 900, render: () => <SampleTasks issues /> })

export const issueHeader = defineFixture({
  width: 760,
  render: () => (
    <TooltipProvider>
      <GitHubItemDialogIssueHeader
        workItem={assignedIssue}
        refreshing={false}
        canRefreshTask
        refreshUnsupported={false}
        backLabel="Back"
        onClose={noop}
        linkCopied={false}
        setLinkCopyButtonRef={noop}
        handleCopyWorkItemLink={async () => {}}
        issueAttachedWorkspace={null}
        handleOpenOrUseIssueWorkspace={noop}
        onUse={noop}
        localState="open"
        effectiveRepoId={null}
        repoPath={null}
        issueAttachedWorkspaceLabel={null}
      />
    </TooltipProvider>
  )
})
export const gallery = defineFixture({
  width: 1080,
  render: () => (
    <div data-project-gallery="" className="@container/rail-page">
      <div className="mx-auto max-w-[1000px]">
        <ProjectPickerSection label="Browse all">
          {['Desktop', 'Design system', 'Core'].map((title, index) => (
            <ProjectPickerRow
              key={title}
              title={title}
              subtitle="demo"
              itemCount={10 + index}
              onClick={noop}
            />
          ))}
        </ProjectPickerSection>
      </div>
    </div>
  )
})
