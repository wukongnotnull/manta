import { ORCA_CLI_SKILL_NAME } from '@/lib/skills/installation/agent-feature-skill-names'
import { useMobileEmulatorAgentSetupState } from '../../../emulator-pane/agent-setup/use-mobile-emulator-agent-setup-state'
import { AgentSkillSetupPanel } from '../../../skills/setup/AgentSkillSetupPanel'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsGroup } from '../../section-layout/SettingsGroup'

export function MobileEmulatorAgentControlRow(): React.JSX.Element {
  const t = useTranslate()
  const setup = useMobileEmulatorAgentSetupState(true)
  const activeSkillRuntime = setup.skillRuntime

  return (
    <SettingsGroup
      title={t(
        'auto.components.settings.MobileEmulatorAgentControlRow.10243e70ff',
        'Agent mobile emulator control'
      )}
      description={t(
        'auto.components.settings.MobileEmulatorAgentControlRow.ff4b7e65d6',
        'Let coding agents control the active mobile emulator with Manta CLI commands.'
      )}
    >
      <div className="py-3">
        <AgentSkillSetupPanel
          variant="inline"
          title={t(
            'auto.components.settings.MobileEmulatorAgentControlRow.67e19ee03c',
            'Manta CLI skill'
          )}
          description={t(
            'auto.components.settings.MobileEmulatorAgentControlRow.d94ca6a623',
            'Enables agents to use Manta CLI commands, including mobile emulator control.'
          )}
          skillNames={[ORCA_CLI_SKILL_NAME]}
          target={activeSkillRuntime.bundledSkillTarget}
          terminalRuntime={activeSkillRuntime.agentRuntime}
          installDisabled={Boolean(activeSkillRuntime.installDisabledReason)}
          installed={setup.cliSkillInstalled}
          loading={setup.cliSkillLoading}
          error={setup.cliSkillError}
          onRecheck={setup.refreshCliSkill}
          freshnessSkillName={
            activeSkillRuntime.canUseSkillFreshness ? ORCA_CLI_SKILL_NAME : undefined
          }
        />
      </div>
    </SettingsGroup>
  )
}
