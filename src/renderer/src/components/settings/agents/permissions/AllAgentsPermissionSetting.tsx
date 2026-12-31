import { useTranslate } from '../../../../i18n/use-translate'
import type { AgentPermissionChoice } from '../../../../../../shared/agent-launch/permissions/tui-agent-permission-choice'
import { CaretDown as ChevronDown } from '@phosphor-icons/react'
import { SettingsRow } from '../../form-controls/SettingsFormControls'
import { AGENT_PERMISSIONS_SECTION_ID } from '../agent-settings-navigation'
import { Button } from '../../../ui/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuRadioGroup
} from '../../../ui/dropdown-menu'
import {
  AgentPermissionChoiceItems,
  AgentPermissionChoiceName
} from '../../../agent/launch-settings/AgentPermissionChoiceItems'

export function AllAgentsPermissionSetting({
  chatOwnSupported = false,
  choice,
  withoutAutoChoice,
  onChange,
  onChangeWithoutAuto
}: {
  chatOwnSupported?: boolean
  choice: AgentPermissionChoice | null
  /** What the agents without Approve for me share; null when they differ. */
  withoutAutoChoice: AgentPermissionChoice | null
  onChange: (choice: AgentPermissionChoice) => void
  onChangeWithoutAuto: (choice: AgentPermissionChoice) => void
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('settings.agents.permissionsTitle', 'Permissions')
  const ownLabel = t('settings.agents.permissionEachOwn', "Each agent's own settings")
  const withoutAutoTitle = t(
    'settings.agents.otherAgentsPermissionsLabel',
    'Permissions for other agents'
  )
  return (
    <SettingsRow
      id={AGENT_PERMISSIONS_SECTION_ID}
      label={title}
      description={t(
        'settings.agents.permissionsChoiceExplanation',
        'Set what agents can do without asking. Change individual permissions in Agent catalog.'
      )}
      note={
        choice === 'auto' ? (
          <div className="flex items-center gap-2 pt-2">
            <span className="text-xs text-muted-foreground">
              {t('settings.agents.permissionWithoutAuto', 'Agents without Approve for me')}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-settings-select=""
                  aria-label={withoutAutoTitle}
                  className="min-w-0 max-w-full"
                >
                  {withoutAutoChoice === null ? (
                    <span className="truncate">
                      {t('settings.agents.permissionMixed', 'Mixed')}
                    </span>
                  ) : (
                    <AgentPermissionChoiceName
                      choice={withoutAutoChoice}
                      ownLabel={ownLabel}
                      truncate
                    />
                  )}
                  <ChevronDown className="size-3 shrink-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                collisionPadding={8}
                className="w-72 max-w-(--radix-dropdown-menu-content-available-width)"
              >
                <DropdownMenuRadioGroup
                  aria-label={withoutAutoTitle}
                  value={withoutAutoChoice ?? ''}
                >
                  <AgentPermissionChoiceItems
                    choices={['full-access', 'own']}
                    ownLabel={ownLabel}
                    chatOwnSupported={chatOwnSupported}
                    onSelect={onChangeWithoutAuto}
                  />
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null
      }
      control={
        <DropdownMenu>
          <DropdownMenuTrigger asChild disabled={choice === null}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-settings-select=""
              aria-label={title}
              className="min-w-0 max-w-full"
            >
              {choice === null ? (
                <span className="h-4" />
              ) : (
                <AgentPermissionChoiceName choice={choice} ownLabel={ownLabel} truncate />
              )}
              <ChevronDown className="size-3 shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            collisionPadding={8}
            className="w-72 max-w-(--radix-dropdown-menu-content-available-width)"
          >
            <DropdownMenuRadioGroup aria-label={title} value={choice ?? ''}>
              <AgentPermissionChoiceItems
                choices={['ask', 'auto', 'full-access', 'own']}
                ownLabel={ownLabel}
                chatOwnSupported={chatOwnSupported}
                onSelect={onChange}
              />
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      }
    />
  )
}
