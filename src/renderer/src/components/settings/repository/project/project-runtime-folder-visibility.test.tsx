import { describe, expect, it } from 'vitest'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import { showsProjectRuntimeSetting } from '../runtime/project-runtime-setting-visibility'

const folderRepo = (path: string, extra: Partial<Repo> = {}): Repo => ({
  id: 'repo-downloads',
  path,
  displayName: 'Downloads',
  badgeColor: '#000',
  addedAt: 0,
  kind: 'folder',
  ...extra
})

describe('project runtime setting for a Windows-drive folder (WSL default)', () => {
  it('offers runtime selection for a folder on a non-WSL network share', () => {
    expect(showsProjectRuntimeSetting(folderRepo('\\\\nas\\share\\x'), true)).toBe(true)
    expect(showsProjectRuntimeSetting(folderRepo('\\\\wsl$\\Ubuntu\\home\\me'), true)).toBe(false)
  })

  it('hides the setting for WSL-share, WSL host, SSH, and non-Windows projects', () => {
    expect(
      showsProjectRuntimeSetting(folderRepo('\\\\wsl.localhost\\Ubuntu\\home\\me'), true)
    ).toBe(false)
    expect(
      showsProjectRuntimeSetting(
        folderRepo('/home/me/app', { executionHostId: 'runtime:wsl-ubuntu' }),
        true
      )
    ).toBe(false)
    expect(
      showsProjectRuntimeSetting(folderRepo('C:\\src', { connectionId: 'ssh-berlin' }), true)
    ).toBe(false)
    expect(showsProjectRuntimeSetting(folderRepo('C:\\Users\\me\\Downloads'), false)).toBe(false)
    expect(showsProjectRuntimeSetting(folderRepo('/Users/me/Downloads'), false)).toBe(false)
  })
})
