import type { Project, ProjectUpdateArgs } from '../../../../../shared/project/project-types'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { ExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { isFolderRepo } from '../../../../../shared/repository/repo-kind'
import type { SettingsSearchEntry } from '../search/settings-search'
import type { RepositoryPaneRepoUpdate } from './repository-pane-repo-update'
import { RepositoryJiraProjectSection } from './RepositoryJiraProjectSection'
import { RepositoryAgentTrustSection } from './RepositoryAgentTrustSection'
import { RepositoryBrowserProfileSection } from './RepositoryBrowserProfileSection'
import { RepositoryWindowsRuntimeSection } from './runtime/RepositoryWindowsRuntimeSection'
import { RepositoryForkSyncSection } from './source-control/RepositoryForkSyncSection'
import { RepositoryGitHubAccountSection } from './source-control/RepositoryGitHubAccountSection'
import { RepositoryWorktreeDefaultsSection } from './worktrees/RepositoryWorktreeDefaultsSection'
import type { ProjectRuntimeSessionSummary } from './runtime/repository-runtime-session-summary'

type RepositoryIdentitySearchRowsProps = {
  repo: Repo
  project: Project | null
  selectedHostId: ExecutionHostId
  searchQuery: string
  forceVisible: boolean
  settings: GlobalSettings | null
  repoOwnerSettings: GlobalSettings | null
  isLocalWindowsProject: boolean
  wslAvailable: boolean
  wslDistros: string[]
  wslCapabilitiesLoading: boolean
  runtimeSessionSummary: ProjectRuntimeSessionSummary
  projectRuntimeEntries: SettingsSearchEntry[]
  updateSelectedRepo: (repoId: string, updates: RepositoryPaneRepoUpdate) => void | Promise<boolean>
  updateProject?: (
    projectId: string,
    updates: ProjectUpdateArgs['updates']
  ) => void | Promise<unknown>
  refreshRepoWorktrees: (repoId: string) => void | Promise<unknown>
}

export function RepositoryIdentitySearchRows(
  props: RepositoryIdentitySearchRowsProps
): React.JSX.Element {
  const { repo, selectedHostId, forceVisible, updateSelectedRepo } = props
  const isFolder = isFolderRepo(repo)
  return (
    <>
      <RepositoryJiraProjectSection
        key={`${selectedHostId}:${repo.id}`}
        repo={repo}
        updateRepo={updateSelectedRepo}
        forceVisible={forceVisible}
      />
      <RepositoryAgentTrustSection
        repo={repo}
        updateRepo={updateSelectedRepo}
        forceVisible={forceVisible}
      />
      <RepositoryBrowserProfileSection
        repo={repo}
        updateRepo={updateSelectedRepo}
        forceVisible={forceVisible}
      />

      <RepositoryWindowsRuntimeSection
        repo={repo}
        repoDisplayName={repo.displayName}
        project={props.project}
        settings={props.settings}
        isLocalWindowsProject={props.isLocalWindowsProject}
        wslAvailable={props.wslAvailable}
        wslDistros={props.wslDistros}
        wslCapabilitiesLoading={props.wslCapabilitiesLoading}
        runtimeSessionSummary={props.runtimeSessionSummary}
        updateProject={props.updateProject}
        forceVisible={forceVisible}
        searchQuery={props.searchQuery}
        searchEntries={props.projectRuntimeEntries}
      />
      {!isFolder ? (
        <>
          <RepositoryForkSyncSection
            repo={repo}
            updateRepo={updateSelectedRepo}
            forceVisible={forceVisible}
          />
          <RepositoryGitHubAccountSection
            repo={repo}
            updateRepo={updateSelectedRepo}
            forceVisible={forceVisible}
          />
          <RepositoryWorktreeDefaultsSection
            repo={repo}
            settings={props.repoOwnerSettings}
            updateRepo={updateSelectedRepo}
            refreshRepo={props.refreshRepoWorktrees}
            forceVisible={forceVisible}
          />
        </>
      ) : null}
    </>
  )
}
