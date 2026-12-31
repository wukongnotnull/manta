import type { PluginService } from '../plugin-service'

export type PluginListProjectionContext = Pick<
  PluginService,
  'getDiscovered' | 'activationState' | 'workerState' | 'activationError' | 'captureLog'
> &
  Partial<Pick<PluginService, 'extensionSkills'>> & {
    options: Pick<
      PluginService['options'],
      | 'getPluginConsents'
      | 'getExtensionSkillApprovals'
      | 'getDisabledPlugins'
      | 'getPluginKillListEntry'
      | 'getCatalogManagingTeams'
    >
    contentPacks: {
      commands: Pick<PluginService['contentPacks']['commands'], 'preview'>
      vmRecipes: Pick<PluginService['contentPacks']['vmRecipes'], 'preview'>
    }
  }
