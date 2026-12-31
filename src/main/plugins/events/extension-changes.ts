import type { PluginChangeEvent } from '../../../shared/plugins/events/plugin-change-event'
import { ExtensionSkillDiagnostics } from '../contributions/extension-skill-diagnostics'

export class ExtensionChanges {
  private readonly listeners = new Set<(event: PluginChangeEvent) => void>()
  readonly skills = new ExtensionSkillDiagnostics((wrote) => this.notify(false, wrote))
  readonly subscribe = (listener: (event: PluginChangeEvent) => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  readonly notify = (contentPacksChanged: boolean, skillsChanged = false) => {
    for (const listener of this.listeners) {
      listener({ contentPacksChanged, ...(skillsChanged ? { skillsChanged } : {}) })
    }
  }
}
