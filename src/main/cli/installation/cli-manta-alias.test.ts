import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { CliInstaller } from '../cli-installer'

const roots: string[] = []

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})

describe.skipIf(process.platform === 'win32')('CliInstaller companion manta alias', () => {
  it('installs and removes the companion manta symlink without clobbering unrelated commands', async () => {
    const root = mkdtempSync(join(tmpdir(), 'manta-cli-alias-'))
    roots.push(root)

    const resourcesPath = join(root, 'Manta.app', 'Contents', 'Resources')
    const launcherPath = join(resourcesPath, 'bin', 'orca')
    mkdirSync(join(resourcesPath, 'bin'), { recursive: true })
    writeFileSync(launcherPath, '#!/usr/bin/env bash\necho ok\n', { mode: 0o755 })

    const binDir = join(root, 'bin')
    mkdirSync(binDir, { recursive: true })
    const primaryPath = join(binDir, 'orca')
    const mantaPath = join(binDir, 'manta')

    const installer = new CliInstaller({
      platform: 'darwin',
      isPackaged: true,
      resourcesPath,
      userDataPath: join(root, 'userData'),
      execPath: join(root, 'Manta.app', 'Contents', 'MacOS', 'Manta'),
      appPath: root,
      homePath: root,
      defaultMacCommandPath: primaryPath,
      processPathEnv: binDir
    })

    const installed = await installer.getStatus()
    expect(installed.state).toBe('not_installed')

    await installer.install()
    expect(lstatSync(primaryPath).isSymbolicLink()).toBe(true)
    expect(readlinkSync(primaryPath)).toBe(launcherPath)
    expect(lstatSync(mantaPath).isSymbolicLink()).toBe(true)
    expect(readlinkSync(mantaPath)).toBe(launcherPath)

    await installer.remove()
    expect(existsSync(primaryPath)).toBe(false)
    expect(existsSync(mantaPath)).toBe(false)

    // Pre-existing unrelated `manta` command must stay untouched on both install and remove.
    writeFileSync(mantaPath, '#!/bin/sh\necho third-party\n', { mode: 0o755 })
    await installer.install()
    expect(lstatSync(primaryPath).isSymbolicLink()).toBe(true)
    expect(lstatSync(mantaPath).isSymbolicLink()).toBe(false)
    expect(readFileSync(mantaPath, 'utf8')).toContain('third-party')

    await installer.remove()
    expect(existsSync(primaryPath)).toBe(false)
    expect(readFileSync(mantaPath, 'utf8')).toContain('third-party')
  })
})
