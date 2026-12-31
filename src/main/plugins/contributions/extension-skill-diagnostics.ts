import type { ExtensionSkillSyncIssue } from '../../skills/extension-skill-sync'
import type { ExtensionSkillIssue } from '../../../shared/plugins/contributions/extension-skill-contribution'
import type { PluginService } from '../plugin-service'

export class ExtensionSkillDiagnostics {
  private issues = new Map<string, ExtensionSkillIssue>()
  constructor(private readonly changed: (wrote: boolean) => void) {}
  get(key: string, name: string) {
    return this.issues.get(`${key}/${name}`)
  }
  update(
    issues: readonly ExtensionSkillSyncIssue[],
    wrote: boolean,
    service: Pick<PluginService, 'captureLog'>
  ) {
    const next = new Map<string, ExtensionSkillIssue>()
    for (const { extensionKey, skillName, reason } of issues) {
      next.set(`${extensionKey}/${skillName}`, reason)
      if (this.get(extensionKey, skillName) !== reason) {
        service.captureLog(extensionKey)('warn', `${skillName} — ${reason}`)
      }
    }
    if (
      !wrote &&
      next.size === this.issues.size &&
      [...next].every(([key, value]) => this.issues.get(key) === value)
    ) {
      return
    }
    this.issues = next
    this.changed(wrote)
  }
}
