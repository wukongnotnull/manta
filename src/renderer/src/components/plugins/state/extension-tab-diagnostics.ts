import type { PluginHostLogLine } from '../../../../../preload/api/plugins/plugin-host-api'
import type { TabFailure } from '../extension-tabs/use-extension-tab-guest'

const incidents: { extensionKey: string; entry: PluginHostLogLine }[] = []

/** Keep only host-defined codes and manifest IDs, never guest payloads or session identifiers. */
export function recordExtensionTabFailure(
  extensionKey: string,
  tabId: string,
  code: TabFailure
): void {
  incidents.push({
    extensionKey,
    entry: { ts: Date.now(), level: 'error', line: `[${tabId}] ${code}` }
  })
  if (incidents.length > 200) {
    incidents.shift()
  }
}

export function withExtensionTabDiagnostics(
  extensionKey: string,
  lines: PluginHostLogLine[]
): PluginHostLogLine[] {
  const failures = incidents
    .filter((item) => item.extensionKey === extensionKey)
    .map((item) => item.entry)
  return failures.length ? [...lines, ...failures].sort((a, b) => a.ts - b.ts).slice(-200) : lines
}
