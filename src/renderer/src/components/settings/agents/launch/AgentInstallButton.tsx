import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { useAgentDetectionTargetForWorktree } from '@/lib/agent-session/launch/inventory/useAgentDetectionTarget'
import type { AgentDetectionTarget } from '@/lib/agent-session/launch/inventory/useDetectedAgents'
import { captureNativeChatComposerFocusIntent } from '@/components/native-chat/composer/focus/native-chat-composer-focus-intent'
import { createNonSecureContextUuid } from '../../../../../../shared/identifiers/non-secure-context-uuid'
import type { TuiAgent } from '../../../../../../shared/agent-launch/catalog/tui-agent'

function onSameHost(workspace: AgentDetectionTarget | undefined, shown: AgentDetectionTarget) {
  if (!workspace || workspace.kind !== shown.kind) {
    return false
  }
  if (workspace.kind === 'ssh' && shown.kind === 'ssh') {
    return workspace.connectionId === shown.connectionId
  }
  if (workspace.kind === 'runtime' && shown.kind === 'runtime') {
    return workspace.environmentId === shown.environmentId
  }
  // A WSL workspace's agents are its distro's, not the ones this page lists.
  return workspace.kind === 'local' && shown.kind === 'local'
    ? workspace.contextKey === shown.contextKey
    : false
}

/** Opens the agent's chat in the active workspace, which walks through installing and signing in. */
export function AgentInstallButton({
  detectionTarget,
  agent
}: {
  detectionTarget: AgentDetectionTarget
  agent: TuiAgent
}): React.JSX.Element {
  const t = useTranslate()
  const worktreeId = useAppStoreKey('activeWorktreeId')
  const workspaceTarget = useAgentDetectionTargetForWorktree(worktreeId)
  const ready = worktreeId !== null && onSameHost(workspaceTarget, detectionTarget)
  const button = (
    <Button
      type="button"
      variant="secondary"
      size="xs"
      disabled={!ready}
      onClick={() => {
        if (!worktreeId) {
          return
        }
        const result = launchAgentInNewTabWithOutcome({
          requestId: createNonSecureContextUuid(),
          focusIntent: captureNativeChatComposerFocusIntent(),
          requestedSurface: 'chat',
          agent,
          worktreeId
        })
        if (result && !('refused' in result)) {
          useAppStore.getState().closeSettingsPage()
        }
      }}
    >
      {t('settings.agents.install', 'Install')}
    </Button>
  )
  if (ready) {
    return button
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* A disabled button takes no pointer events, so the reason hangs on its wrapper. */}
        <span tabIndex={0}>{button}</span>
      </TooltipTrigger>
      <TooltipContent>
        {t(
          'settings.agents.installNeedsWorkspace',
          'Open a workspace on this host to install agents here.'
        )}
      </TooltipContent>
    </Tooltip>
  )
}
