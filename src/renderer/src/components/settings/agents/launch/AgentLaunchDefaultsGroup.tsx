import { createContext, useContext } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsGroup } from '../../section-layout/SettingsGroup'

/** Leads the group in every load state, since this row is read apart from the host's launch settings. */
export const AgentLaunchDefaultsLeadingRowContext = createContext<React.ReactNode>(null)

export function AgentLaunchDefaultsGroup({
  defaultAgent,
  permissions
}: {
  defaultAgent: React.ReactNode
  permissions: React.ReactNode
}): React.JSX.Element {
  const leadingRow = useContext(AgentLaunchDefaultsLeadingRowContext)
  return (
    <NewAgentsGroup>
      {leadingRow}
      {defaultAgent}
      {permissions}
    </NewAgentsGroup>
  )
}

export function AgentLaunchDefaultsUnavailable({
  children,
  cliUpdates
}: {
  children: React.ReactNode
  cliUpdates: React.ReactNode
}): React.JSX.Element {
  const leadingRow = useContext(AgentLaunchDefaultsLeadingRowContext)
  return (
    <>
      {leadingRow ? (
        <NewAgentsGroup>
          {leadingRow}
          <div data-settings-row="" className="py-3">
            {children}
          </div>
        </NewAgentsGroup>
      ) : (
        children
      )}
      {cliUpdates}
    </>
  )
}

function NewAgentsGroup({ children }: { children: React.ReactNode }): React.JSX.Element {
  const t = useTranslate()
  return (
    <SettingsGroup
      title={t('settings.agents.newAgentsTitle', 'New agents')}
      description={t(
        'settings.agents.hostDefaults',
        'Defaults for new agents on the selected host.'
      )}
    >
      {children}
    </SettingsGroup>
  )
}
