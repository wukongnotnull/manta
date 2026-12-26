import type { BrowserInitializationPresentation } from '@/runtime/web-session-tabs-sync/tab-projection/browser-initialization-presentation'
import type { RuntimeBrowserPlacement } from '../../../../../shared/browser/client-hosting/runtime-browser-placement'

export type RemoteBrowserPageHandle = {
  initializationPresentation?: BrowserInitializationPresentation
  environmentId: string
  remotePageId: string
  /** Profile identity confirmed by the host's current page snapshot. */
  browserProfileId?: string
  placement?: RuntimeBrowserPlacement
  /** Optimistically staged by this client; the host has not published the page yet. */
  staged?: true
  /** Predict client hosting before live placement so staging mounts the correct component without an adoption remount. */
  stagedClientHosted?: true
  /** Restored IDs are real but host presence is unproven; exempt from omission culling until first republication clears marker. */
  restoredFromSession?: true
  /** The restored page was hosted by this desktop, so it must not restore as a streamed pane. */
  restoredClientHosted?: true
  /** This desktop itself asked the server to place the page here. Set locally, kept across republishes, never read from a snapshot. */
  placedHere?: true
}
