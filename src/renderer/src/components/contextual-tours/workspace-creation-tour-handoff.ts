import { useAppStore } from '@/store'
import { setNewSessionDraftLaunchSurface } from '@/components/new-session/new-session-draft-store'
import { getContextualTour } from '../../../../shared/feature-education/contextual-tours/contextual-tours'
import { requestContextualTourWhenReady } from './request-contextual-tour-when-ready'

export function openWorkspaceCreationComposerWithTourHandoff(): void {
  const state = useAppStore.getState()
  const hasProjects = state.repos.length > 0

  const shouldHandoffFromAgentSessionsTour =
    hasProjects &&
    state.activeContextualTourId === 'workspace-agent-sessions' &&
    getContextualTour('workspace-agent-sessions').steps[state.activeContextualTourStepIndex]?.id ===
      'agent-sessions-parallel'

  if (!shouldHandoffFromAgentSessionsTour) {
    setNewSessionDraftLaunchSurface('default')
    state.openNewSessionView()
    return
  }

  const openComposerModal = (): void => {
    const currentState = useAppStore.getState()
    currentState.openModal('new-workspace-composer', {
      telemetrySource: 'sidebar',
      contextualTourSource: 'workspace_creation_modal'
    })
  }

  if (state.activeContextualTourSource) {
    // Complete the final create-button action synchronously so modal cancellation cannot block the composer tour handoff.
    state.detachContextualTourSource('workspace-agent-sessions', state.activeContextualTourSource)
    state.completeContextualTour('workspace-agent-sessions')
  }

  openComposerModal()

  if (state.contextualToursSeenIds.includes('workspace-creation')) {
    return
  }

  requestContextualTourWhenReady({
    id: 'workspace-creation',
    source: 'workspace_creation_modal',
    wasFeaturePreviouslyInteracted: false,
    waitForActiveTourToClear: true,
    shouldContinue: () => useAppStore.getState().activeModal === 'new-workspace-composer'
  })
}
