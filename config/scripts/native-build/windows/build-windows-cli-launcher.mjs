#!/usr/bin/env node

import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compileWindowsRustExecutable } from './windows-rust-executable-build.mjs'

function readArg(name) {
  const index = process.argv.indexOf(name)
  return index !== -1 ? process.argv[index + 1] : undefined
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repoRoot = resolve(import.meta.dirname, '../../../..')
  const crateRoot = join(repoRoot, 'native', 'windows-cli-launcher')
  const iconPath = join(repoRoot, 'resources', 'build', 'icon.ico')
  const output = readArg('--output') ?? join(crateRoot, '.build', 'orca.exe')
  for (const name of ['manta', 'orca', 'orca-administrator-restart']) {
    // Each native entry has its own OriginalFilename in the PE version block.
    const binName = name === 'manta' ? 'orca' : name
    compileWindowsRustExecutable({
      repoRoot,
      crateRoot,
      binName,
      label:
        binName === 'orca'
          ? `Windows CLI launcher (${name})`
          : 'Windows administrator restart launcher',
      fingerprintInputs: [
        join(crateRoot, 'src', 'administrator_status.rs'),
        join(crateRoot, 'src', 'administrator_restart.rs'),
        join(crateRoot, 'src', 'administrator_launcher.rs'),
        iconPath,
        join(repoRoot, 'config/scripts/native-build/windows/build-windows-cli-launcher.mjs')
      ],
      arch: readArg('--arch'),
      outputPath: name === 'orca' ? output : join(dirname(output), `${name}.exe`),
      buildEnv: (version) => ({
        ORCA_LAUNCHER_VERSION: version,
        ORCA_LAUNCHER_ICON: iconPath,
        ORCA_LAUNCHER_FILENAME: `${name}.exe`
      })
    })
  }
}
