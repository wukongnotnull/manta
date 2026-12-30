import { resolveClientEnvironmentInfo } from '@/app-shell/platform/client-environment-info'
import { useAppStore } from '@/store/index'
import {
  openAppHttpLink,
  type OpenAppHttpLinkOptions
} from '@/lib/browser/navigation/app-http-link-open'
import type { ClientEnvironmentInfo } from '../../../../../shared/feedback/client-environment-info'

export const FEEDBACK_ISSUE_NEW_URL = 'https://github.com/wukongnotnull/manta/issues/new'

function normalizeEnvironmentValue(value: string): string {
  return value.trim().replace(/[\r\n]+/g, ' ')
}

export function buildFeedbackIssueUrl(info: ClientEnvironmentInfo): string {
  const version = normalizeEnvironmentValue(info.appVersion) || 'unknown'
  const platform = normalizeEnvironmentValue(info.platform) || 'unknown'
  const osRelease = normalizeEnvironmentValue(info.osRelease)
  const arch = normalizeEnvironmentValue(info.arch)
  const osParts = [platform, osRelease, arch ? `(${arch})` : ''].filter(Boolean)
  const lines = [`Manta: ${version}`, `OS: ${osParts.join(' ')}`]
  const shell = info.shell ? normalizeEnvironmentValue(info.shell) : ''
  if (shell) {
    lines.push(`Shell: ${shell}`)
  }
  const url = new URL(FEEDBACK_ISSUE_NEW_URL)
  url.searchParams.set('body', `\n\n---\n${lines.join('\n')}`)
  return url.toString()
}

// Why: an in-app link would leave Settings and drop its unsaved draft; the system browser keeps the page as is.
export function openHelpLink(url: string, options: OpenAppHttpLinkOptions = {}): void {
  openAppHttpLink(
    url,
    useAppStore.getState().activeView === 'settings'
      ? { ...options, destination: 'system' }
      : options
  )
}

export async function openFeedbackIssue(): Promise<void> {
  let url = FEEDBACK_ISSUE_NEW_URL
  try {
    url = buildFeedbackIssueUrl(await resolveClientEnvironmentInfo())
  } catch {
    // Fall back to the bare issue form if environment info cannot be resolved.
  }
  openHelpLink(url)
}
