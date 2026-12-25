import type { OnboardingState } from '../../../../shared/onboarding/onboarding-state-types'

// Keep the visibility gate separate so App can lazy-load the flow without eagerly importing its chunk.
// Manta removes the wizard entirely; persisted state still drives checklists, settlement and telemetry.
export function shouldShowOnboarding(_onboarding: OnboardingState | null): boolean {
  return false
}
