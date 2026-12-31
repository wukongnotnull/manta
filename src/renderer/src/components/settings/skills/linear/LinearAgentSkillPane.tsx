import { useState } from 'react'
import { LinearApiKeyDialog } from '@/components/integrations/task-trackers/linear-api-key-dialog'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { ORCA_LINEAR_SKILL_NAME } from '@/lib/skills/installation/agent-feature-skill-names'
import { useLinearProviderConnected } from '@/lib/work-items/linear/useLinearProviderConnected'
import { normalizeVisibleTaskProviders } from '../../../../../../shared/work-items/task-providers'
import {
  getProviderRuntimeContextKey,
  useProviderRuntimeSessionGeneration
} from '@/runtime/hosts/observations/provider-runtime-context'
import { recomputeOn } from '@/lib/recompute-on'
import { AgentSkillSetupPanel } from '../../../skills/setup/AgentSkillSetupPanel'
import { LinearAgentSkillGuide } from './LinearAgentSkillGuide'
import { getLinearAgentSkillPaneSearchEntries } from './linear-agent-skill-search'
import { SearchableSetting } from '../../section-layout/SearchableSetting'
import { LINEAR_INTEGRATION_SECTION_ID } from '../../../integrations/task-trackers/task-provider-integration-section-ids'
import { useLinearAgentSkillSetup } from '../../../../hooks/skills/installation/use-linear-agent-skill-setup'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

export function LinearAgentSkillPane(): React.JSX.Element {
  const t = useTranslate()
  const openSettingsPage = appStoreActions.openSettingsPage
  const openSettingsTarget = appStoreActions.openSettingsTarget
  const settings = useAppStoreKey('settings')
  const linearStatusChecked = useAppStoreKey('linearStatusChecked')
  const linearStatusContextKey = useAppStoreKey('linearStatusContextKey')
  const linearConnected = useLinearProviderConnected()
  const checkLinearConnection = appStoreActions.checkLinearConnection
  const [linearKeyDialogOpen, setLinearKeyDialogOpen] = useState(false)
  const skillSetup = useLinearAgentSkillSetup()

  const openTaskSources = (): void => {
    openSettingsPage()
    openSettingsTarget({ pane: 'tasks', repoId: null })
  }

  const openIntegrationSettings = (): void => {
    openSettingsPage()
    openSettingsTarget({
      pane: 'integrations',
      repoId: null,
      sectionId: LINEAR_INTEGRATION_SECTION_ID
    })
  }

  const visibleInTasks = normalizeVisibleTaskProviders(settings?.visibleTaskProviders).includes(
    'linear'
  )
  const providerRuntimeSessionGeneration = useProviderRuntimeSessionGeneration()
  const providerRuntimeContextKey = recomputeOn([providerRuntimeSessionGeneration], () =>
    getProviderRuntimeContextKey(settings)
  )
  const connectionChecking =
    linearStatusContextKey !== providerRuntimeContextKey || !linearStatusChecked

  const renderSkillRow = (title: string, description: string): React.JSX.Element => (
    <AgentSkillSetupPanel
      variant="checklist"
      title={title}
      description={description}
      skillNames={[ORCA_LINEAR_SKILL_NAME]}
      installedSkillNames={[skillSetup.updateSkillName]}
      installed={skillSetup.skillInstalled}
      loading={skillSetup.skillLoading}
      error={skillSetup.error}
      installDisabled={skillSetup.installDisabled}
      onRecheck={skillSetup.refreshSkill}
      freshnessSkillName={skillSetup.freshnessSkillName}
    />
  )

  return (
    <SearchableSetting
      title={t('auto.components.settings.LinearAgentSkillPane.title', 'Linear')}
      description={t(
        'auto.components.settings.LinearAgentSkillPane.description',
        'Browse issues, start linked workspaces and update tickets with /orca-linear.'
      )}
      keywords={getLinearAgentSkillPaneSearchEntries().flatMap((entry) => [
        entry.title,
        ...entry.keywords
      ])}
    >
      <LinearAgentSkillGuide
        readiness={{
          connected: linearConnected,
          checking: connectionChecking,
          skillInstalled: skillSetup.skillInstalled,
          skillChecking: skillSetup.skillChecking,
          skillUnverifiable: skillSetup.skillUnverifiable,
          visible: visibleInTasks
        }}
        onOpenTaskSources={openTaskSources}
        onManageLinearAccess={
          linearConnected ? openIntegrationSettings : () => setLinearKeyDialogOpen(true)
        }
        renderSkillRow={renderSkillRow}
      />

      <LinearApiKeyDialog
        open={linearKeyDialogOpen}
        onOpenChange={setLinearKeyDialogOpen}
        connectLabel={t('auto.components.settings.LinearAgentSkillGuide.addAccess', 'Add access')}
        onConnected={() => {
          void checkLinearConnection(true)
        }}
      />
    </SearchableSetting>
  )
}
