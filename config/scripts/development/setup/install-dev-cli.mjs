#!/usr/bin/env node
// Symlink orca-dev and manta-dev into /usr/local/bin after build:cli for global dev access.
import { existsSync, lstatSync, readlinkSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const scriptDir = import.meta.dirname
const source = path.join(scriptDir, '../launch/orca-dev.mjs')
const commandNames = ['orca-dev', 'manta-dev']

if (process.platform !== 'darwin' && process.platform !== 'linux') {
  console.log('[dev-cli] Skipping global symlink (unsupported platform).')
  process.exit(0)
}

function isDanglingSymlink(target) {
  try {
    return lstatSync(target).isSymbolicLink() && !existsSync(target)
  } catch {
    return false
  }
}

function isOwnedByUs(target) {
  try {
    if (!lstatSync(target).isSymbolicLink()) {
      return false
    }
    return readlinkSync(target) === source
  } catch {
    return false
  }
}

for (const commandName of commandNames) {
  const commandPath = `/usr/local/bin/${commandName}`

  // existsSync follows the link, so a link to a removed checkout reads as absent and `ln` then fails.
  if (isDanglingSymlink(commandPath)) {
    console.error(
      `[${commandName}] ${commandPath} points to ${readlinkSync(commandPath)}, which no longer exists, so ${commandName} runs nothing. Point it at this checkout with:\n` +
        `  sudo ln -sf ${source} ${commandPath}`
    )
    continue
  }

  if (existsSync(commandPath)) {
    if (isOwnedByUs(commandPath)) {
      console.log(`[${commandName}] ${commandPath} already points to dev CLI.`)
      continue
    }
    console.error(
      `[${commandName}] ${commandPath} exists but is not our symlink. Remove it manually if you want the dev CLI installed globally.`
    )
    continue
  }

  try {
    execFileSync('ln', ['-s', source, commandPath], { stdio: 'inherit' })
    console.log(`[${commandName}] Symlinked ${commandPath} → ${source}`)
  } catch {
    console.log(
      `[${commandName}] Could not create ${commandPath} (permission denied). Run once with:\n` +
        `  sudo ln -s ${source} ${commandPath}`
    )
  }
}
