import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import {
  GITHUB_CACHE_STORAGE_KEY,
  KEYBINDINGS_STORAGE_KEY,
  NON_MAC_SEARCH_DEFAULTS_STORAGE_KEY,
  ONBOARDING_STORAGE_KEY,
  SEARCH_DEFAULTS_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  UI_STORAGE_KEY
} from '../web-storage'

/** Frozen on first read so later first-run writes cannot make a fresh browser look existing. */
export const WEB_DEFAULTS_COHORT_STORAGE_KEY = 'orca.web.defaultsCohort.v1'

// The keybinding seeds record 'legacy' only when they found earlier Orca state; 'done' means fresh.
const SEARCH_SEED_STORAGE_KEYS = [SEARCH_DEFAULTS_STORAGE_KEY, NON_MAC_SEARCH_DEFAULTS_STORAGE_KEY]

const EARLIER_STATE_STORAGE_KEYS = [
  UI_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  ONBOARDING_STORAGE_KEY,
  GITHUB_CACHE_STORAGE_KEY,
  KEYBINDINGS_STORAGE_KEY
]

type WebCohorts = { existing: boolean }

const isFrozen = (value: string | null): boolean => value === 'existing' || value === 'new'

function freezeCohort(key: string, existing: boolean): boolean {
  try {
    window.localStorage.setItem(key, existing ? 'existing' : 'new')
    return true
  } catch {
    // Full or denied storage: readWebCohorts keeps the answer for this page and retries on the next read.
    return false
  }
}

// Derived but not yet stored: later reads in this page reuse it and retry, so a first-run write that lands
// once storage frees up cannot make a fresh browser look existing.
let unsavedCohorts: WebCohorts | null = null

export function resetUnsavedWebCohortsForTests(): void {
  unsavedCohorts = null
}

function readWebCohorts(rawStoredSettings: string | null): WebCohorts {
  const storage = window.localStorage
  const frozen = storage.getItem(WEB_DEFAULTS_COHORT_STORAGE_KEY)
  if (isFrozen(frozen)) {
    unsavedCohorts = null
    return { existing: frozen === 'existing' }
  }
  const earlierState = (): boolean =>
    rawStoredSettings !== null ||
    EARLIER_STATE_STORAGE_KEYS.some((key) => storage.getItem(key) !== null) ||
    SEARCH_SEED_STORAGE_KEYS.some((key) => storage.getItem(key) === 'legacy')
  const derived = unsavedCohorts ?? { existing: earlierState() }
  const cohorts = {
    existing: isFrozen(frozen) ? frozen === 'existing' : derived.existing
  }
  const kept = isFrozen(frozen) || freezeCohort(WEB_DEFAULTS_COHORT_STORAGE_KEY, cohorts.existing)
  unsavedCohorts = kept ? null : cohorts
  return cohorts
}

export function seedBrowserCohortDefaults(
  settings: Partial<GlobalSettings>,
  rawStoredSettings: string | null
): void {
  if (typeof settings.nativeChatComposerDetails !== 'boolean') {
    settings.nativeChatComposerDetails = true
  }
  const { existing } = readWebCohorts(rawStoredSettings)
  // A browser created before v2 may still belong to the frozen 'new' cohort.
  if (existing || rawStoredSettings !== null) {
    if (typeof settings.experimentalWorktreeCardV2 !== 'boolean') {
      settings.experimentalWorktreeCardV2 = false
    }
    if (typeof settings.worktreeCardStyleInSettings !== 'boolean') {
      settings.worktreeCardStyleInSettings = true
    }
  }
  if (existing && typeof settings.showMobileButton !== 'boolean') {
    settings.showMobileButton = true
  }
}
