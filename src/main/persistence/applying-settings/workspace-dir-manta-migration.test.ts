import { describe, expect, it } from 'vitest'
import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  getDefaultSettings,
  getDefaultWorkspaceDir,
  getLegacyDefaultWorkspaceDir
} from '../../../shared/orca-profiles/constants'
import { normalizeLoadedWorkspaceDirSetting } from './terminal-settings-migrations'
import { migrateLegacyDefaultWorkspaceDir } from './workspace-dir-manta-migration'

describe('workspaceDir migration to manta', () => {
  it('migrates untouched legacy default on POSIX and Windows homes', () => {
    expect(
      migrateLegacyDefaultWorkspaceDir({}, '/Users/wukong/orca/workspaces', '/Users/wukong')
    ).toBe('/Users/wukong/manta/workspaces')
    expect(
      migrateLegacyDefaultWorkspaceDir(
        {},
        'C:\\Users\\wukong\\orca\\workspaces',
        'C:\\Users\\wukong'
      )
    ).toBe('C:\\Users\\wukong\\manta\\workspaces')
  })

  it('preserves custom paths and explicit choices after migration', () => {
    expect(migrateLegacyDefaultWorkspaceDir({}, '/Users/wukong/custom', '/Users/wukong')).toBe(
      '/Users/wukong/custom'
    )
    expect(
      migrateLegacyDefaultWorkspaceDir(
        { workspaceDirMigratedToManta: true },
        '/Users/wukong/orca/workspaces',
        '/Users/wukong'
      )
    ).toBe('/Users/wukong/orca/workspaces')
  })

  it('records the legacy default root in workspaceDirHistory when migrating on load', () => {
    const home = homedir()
    const legacy = getLegacyDefaultWorkspaceDir(home)
    const defaults = getDefaultSettings(home)
    const result = normalizeLoadedWorkspaceDirSetting(
      { workspaceDir: legacy, nestWorkspaces: true },
      defaults
    )

    expect(result.workspaceDir).toBe(getDefaultWorkspaceDir(home))
    expect(result.workspaceDirHistory).toEqual([{ path: legacy, nestWorkspaces: true }])
    expect(result.workspaceDir).toBe(join(home, 'manta', 'workspaces'))
  })
})
