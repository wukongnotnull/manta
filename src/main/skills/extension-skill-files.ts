import { randomUUID } from 'node:crypto'
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { errnoCodeOrUnknown } from '../../shared/errors/errno-code'
import { extensionSkillNameSchema } from '../../shared/plugins/contributions/extension-skill-contribution'
import { readBoundedFileBytes } from '../plugins/artifacts/plugin-contained-artifact'
import {
  collectExtensionSkillFiles,
  hashExtensionSkillDirectory
} from '../plugins/contributions/extension-skill-identities'
import { nativeBundledSkillFilesystem as disk } from './bundled-skill-install/bundled-skill-filesystem'
import { linkPointsAt } from './bundled-skill-install/bundled-skill-targets'
import { renameSkillPathWithWindowsRetry as move } from './filesystem/skill-windows-rename-retry'
import { skillInstallLockOwnerProcessIsAlive } from './transaction-state/skill-install-lock-owner'

export async function slotKind(path: string) {
  const stat = await disk.stat(path)
  if (!stat) {
    throw new Error(`Cannot inspect ${path}`)
  }
  return stat.kind
}

export async function matchesCopy(path: string, digest: string): Promise<boolean> {
  if ((await slotKind(path)) !== 'directory') {
    return false
  }
  try {
    return (await hashExtensionSkillDirectory(path)) === digest
  } catch (error) {
    if (errnoCodeOrUnknown(error) !== 'unknown') {
      throw error
    }
    return false
  }
}

export async function matchesAlias(path: string, canonical: string): Promise<boolean> {
  const target = await disk.readLink(path)
  return target !== null && linkPointsAt(disk, path, { target, linked: null }, canonical)
}

function temporaryPath(path: string, kind: 'stage' | 'old', digest: string) {
  return join(
    dirname(path),
    ['.manta-ext-skill', kind, process.pid, randomUUID(), digest, basename(path)].join('-')
  )
}

export async function recoverExtensionSkills(root: string, owned: ReadonlyMap<string, string>) {
  if ((await slotKind(root)) === 'missing') {
    return
  }
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const match = /^\.manta-ext-skill-(stage|old)-(\d+)-([a-f0-9-]{36})-([a-f0-9]{64})-(.+)$/.exec(
      entry.name
    )
    if (!entry.isDirectory() || !match) {
      continue
    }
    const [, kind, pid, token, digest, name] = match
    if (
      !extensionSkillNameSchema.safeParse(name).success ||
      skillInstallLockOwnerProcessIsAlive({ pid: Number(pid), token, createdAt: 0 })
    ) {
      continue
    }
    const temp = join(root, entry.name)
    const path = join(root, name)
    if (!(await matchesCopy(temp, digest))) {
      continue
    }
    if (kind === 'stage') {
      await rm(temp, { recursive: true })
    } else if (owned.get(path) === digest && (await slotKind(path)) === 'missing') {
      await move(temp, path)
    } else if (owned.has(path) && (await matchesCopy(path, owned.get(path)!))) {
      await rm(temp, { recursive: true })
    }
  }
}

// Check again after moving aside, so edits during staging survive both update and removal.
export async function publishSkillCopy(
  path: string,
  previous: string | undefined,
  next?: { sourcePath: string; contentDigest: string },
  signal?: AbortSignal
) {
  const stage = next && temporaryPath(path, 'stage', next.contentDigest)
  const backup = previous && temporaryPath(path, 'old', previous)
  let moved = false
  let staged = false
  try {
    if (stage && next) {
      await mkdir(dirname(path), { recursive: true })
      await mkdir(stage, { mode: 0o755 })
      staged = true
      for (const file of await collectExtensionSkillFiles(next.sourcePath)) {
        signal?.throwIfAborted()
        const target = join(stage, file.relPath)
        await mkdir(dirname(target), { recursive: true, mode: 0o755 })
        await writeFile(target, await readBoundedFileBytes(file.fullPath, file.size), {
          flag: 'wx',
          mode: file.executable ? 0o755 : 0o644
        })
      }
      if (!(await matchesCopy(stage, next.contentDigest))) {
        throw new Error('Skill changed during staging')
      }
    }
    signal?.throwIfAborted()
    if (backup && previous) {
      await move(path, backup)
      moved = true
      if (!(await matchesCopy(backup, previous))) {
        throw new Error('Skill changed during replacement')
      }
    }
    if (stage) {
      if ((await slotKind(path)) !== 'missing') {
        throw new Error('Skill slot already occupied')
      }
      await move(stage, path)
      staged = false
    }
    moved = false
    if (backup) {
      await rm(backup, { recursive: true })
    }
  } finally {
    if (moved && backup && (await slotKind(path)) === 'missing') {
      await move(backup, path)
    }
    if (staged && stage) {
      await rm(stage, { recursive: true, force: true })
    }
  }
}
