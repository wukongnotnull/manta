import { ProjectGroupHooksSection } from '../repository/hooks/ProjectGroupHooksSection'
import { RepoIconGlyph } from '../../repo/repo-icon'
import { projectGroupHookOwner } from '../../../../../shared/workspace-setup/hooks/workspace-hook-owner'
import { getRepoExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import { getRuntimeTargetHostId } from '@/runtime/rpc/targets/runtime-client-target'
import { showsProjectRuntimeSetting } from '../repository/runtime/project-runtime-setting-visibility'
import { getRepoHostIdentity } from '../../../../../shared/repository/repo-host-identity'
import { getProjectSubPageTitle } from '../repository/project/ProjectSettingsHub'
import { RepositoryPane } from '../repository/RepositoryPane'
import { formatProjectHeaderSummary } from '../repository/project/project-header-summary'
import { SettingsSection } from '../section-layout/SettingsSection'
import {
  getSettingsEntryHostSelection,
  getSettingsProjectHostRepo
} from '../navigation/settings-project-list'
import { getSettingsGroupSectionId } from '../navigation/settings-project-tree'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsRenderContext } from './settings-render-context'

export function renderProjectSettingsSections(
  context: SettingsRenderContext,
  t: Translate = translate
): React.ReactNode {
  const { model, navigation, terminal, view, interactions } = context
  const subPage =
    model.projectSubPage && !model.settingsSearchQuery.trim() ? model.projectSubPage : null
  return (
    <>
      {model.hookSettingsGroups.map((group) => {
        const owner = projectGroupHookOwner(group)
        if (!owner) {
          return null
        }
        const id = getSettingsGroupSectionId(owner.id)
        return (
          <SettingsSection
            key={id}
            id={id}
            title={group.settingsLabel ?? group.name}
            description={owner.path}
            searchEntries={navigation.getSectionSearchEntries(id)}
          >
            {view.isSectionMounted(id) ? (
              <ProjectGroupHooksSection key={owner.id} group={group} />
            ) : null}
          </SettingsSection>
        )
      })}
      {model.settingsProjectList.map((settingsProject) => {
        const repoSectionId = `repo-${settingsProject.representativeRepoId}`
        const hostSelection = getSettingsEntryHostSelection(
          settingsProject,
          model.settingsProjectHostSelection,
          model.settingsProjectSetupSelection
        )
        const fallbackHostId = model.settingsHostScope
          ? getRuntimeTargetHostId(model.settingsHostScope.target)
          : undefined
        const repo = getSettingsProjectHostRepo(
          settingsProject,
          model.repos,
          hostSelection.hostId,
          hostSelection.setupId,
          fallbackHostId
        )
        if (!repo) {
          return null
        }
        const repoHostIdentity = getRepoHostIdentity(repo)
        const repoHooksState = model.repoHooksMap[repoHostIdentity]
        const project = navigation.projectByRepoId.get(repo.id) ?? settingsProject.project

        const projectTitle = project.displayName

        return (
          <SettingsSection
            key={repoSectionId}
            id={repoSectionId}
            back={
              subPage
                ? {
                    label: t('settings.breadcrumb.back', 'Back to {{label}}', {
                      label: projectTitle
                    }),
                    onBack: () => model.setProjectSubPage(null)
                  }
                : undefined
            }
            title={
              subPage ? (
                getProjectSubPageTitle(subPage, t)
              ) : (
                <>
                  <RepoIconGlyph
                    repoIcon={repo.repoIcon}
                    color={repo.badgeColor}
                    className="size-6 shrink-0 text-muted-foreground"
                    iconClassName="size-5"
                  />
                  <span>{projectTitle}</span>
                </>
              )
            }
            description={formatProjectHeaderSummary(project, repo, t)}
            searchEntries={navigation.getSectionSearchEntries(repoSectionId)}
          >
            {view.isSectionMounted(repoSectionId) ? (
              // Re-key by host so same-ID hosts cannot inherit drafts/effects.
              <RepositoryPane
                key={repoHostIdentity}
                repo={repo}
                yamlHooks={repoHooksState?.hooks ?? null}
                hasHooksFile={repoHooksState?.hasHooks ?? false}
                hooksInspectionReady={Boolean(repoHooksState)}
                hooksInspectionError={Boolean(repoHooksState?.inspectionError)}
                mayNeedUpdate={repoHooksState?.mayNeedUpdate ?? false}
                updateRepo={model.updateRepo}
                removeProject={() => void model.removeProjectAllHosts(settingsProject.setups)}
                project={project}
                removalSetups={settingsProject.setups}
                // Local projects live on this desktop, whichever host the Settings scope shows.
                isLocalWindowsProject={showsProjectRuntimeSetting(
                  repo,
                  terminal.localWslSupportedPlatform
                )}
                wslAvailable={terminal.localWindowsRuntimeCapabilities.wslAvailable}
                wslDistros={terminal.localWindowsRuntimeCapabilities.wslDistros}
                wslCapabilitiesLoading={terminal.localWindowsRuntimeCapabilities.isLoading}
                updateProject={(projectId, updates) =>
                  model.updateProject(projectId, updates, getRepoExecutionHostId(repo))
                }
                writeSourceControlAiSettings={interactions.writeSourceControlAiSettings}
                subPage={model.projectSubPage}
                onSubPageChange={model.setProjectSubPage}
              />
            ) : null}
          </SettingsSection>
        )
      })}
    </>
  )
}
