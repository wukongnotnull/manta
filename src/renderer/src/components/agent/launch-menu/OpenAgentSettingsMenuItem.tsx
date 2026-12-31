import { AgentSettingsMenuItem } from '@/components/agent/AgentSettingsMenuItem'
import { openAgentSettingsAction } from '@/components/settings/navigation/open-agent-settings'
import { parseExecutionHostId } from '../../../../../shared/execution-host/execution-host'

/** Opens Settings › Agent catalog and ends every agent list in the + menu. */
export function OpenAgentSettingsMenuItem({
  variant,
  executionHostId
}: {
  variant?: 'launch' | 'create'
  /** The host the list above is for, so Settings opens on its agents. */
  executionHostId?: string
}): React.JSX.Element {
  return (
    <AgentSettingsMenuItem
      variant={variant}
      onSelect={() => {
        const host = executionHostId ? parseExecutionHostId(executionHostId) : null
        openAgentSettingsAction(
          host?.kind === 'runtime'
            ? { kind: 'environment', environmentId: host.environmentId }
            : undefined
        ).onClick()
      }}
    />
  )
}
