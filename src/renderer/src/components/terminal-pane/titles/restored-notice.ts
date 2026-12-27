import {
  SESSION_RESTORED_BANNER_TEXT,
  SESSION_RESUME_UNAVAILABLE_BANNER_TEXT
} from '../session-restore/SessionRestoredBanner'
import type { SessionRestoredBannerPaneReasons } from '../session-restore/session-restored-banner-pane-state'

export function restoredNotice(
  reasons: SessionRestoredBannerPaneReasons,
  paneId: number
): string | null {
  const reason = reasons.get(paneId)
  if (!reason) {
    return null
  }
  return reason === 'resume-unavailable'
    ? SESSION_RESUME_UNAVAILABLE_BANNER_TEXT
    : SESSION_RESTORED_BANNER_TEXT
}
