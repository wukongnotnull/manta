import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, readdir } from 'node:fs/promises'
import {
  readContainedPluginArtifactBytes,
  readBoundedFileBytes
} from '../artifacts/plugin-contained-artifact'
import { sanitizePluginDisplayText } from '../../../shared/plugins/manifest/plugin-display-text'
import { sliceAtCodeUnitLimit } from '../../../shared/text/surrogate-safe-text-slice'
import { join, relative, resolve } from 'node:path'
import {
  EXTENSION_SKILL_MARKDOWN_MAX_BYTES,
  EXTENSION_SKILL_MAX_FILE_BYTES,
  EXTENSION_SKILL_MAX_FILES,
  EXTENSION_SKILL_MAX_TOTAL_BYTES
} from '../../../shared/plugins/contributions/extension-skill-contribution'
import type { ExtensionSkillIdentities } from '../../../shared/plugins/approval/plugin-update-access-growth'
import { pluginPathSegmentError } from '../../../shared/plugins/installation/plugin-path-safety'
import type { PluginManifest } from '../../../shared/plugins/manifest/plugin-manifest'
import { summarizeSkillMarkdown } from '../../../shared/skills/discovery/skill-metadata'

const SKILL_TREE_DOMAIN = 'manta-extension-skill-tree-v1\0'
const SKILL_MAX_DEPTH = 16
const SKILL_MARKDOWN_FILENAME = 'SKILL.md'

export type ExtensionSkillTreeFile = {
  relPath: string
  fullPath: string
  size: number
  executable: boolean
}

function writeLength(hash: ReturnType<typeof createHash>, length: number): void {
  const buf = Buffer.allocUnsafe(8)
  buf.writeBigUInt64BE(BigInt(length))
  hash.update(buf)
}

async function walkSkillDirectory(
  root: string,
  dir: string,
  depth: number,
  files: ExtensionSkillTreeFile[],
  counters: { files: number; bytes: number }
): Promise<void> {
  if (depth > SKILL_MAX_DEPTH) {
    throw new Error(`skill directory exceeds max depth of ${SKILL_MAX_DEPTH}`)
  }
  const entries = await readdir(dir, { withFileTypes: true })
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const entry of entries) {
    const segmentError = pluginPathSegmentError(entry.name)
    if (segmentError || entry.name.includes('\\')) {
      throw new Error(
        `unsafe skill path segment "${entry.name}": ${segmentError ?? 'backslashes are not allowed'}`
      )
    }
    const fullPath = join(dir, entry.name)
    const stats = await lstat(fullPath)
    if (stats.isSymbolicLink()) {
      throw new Error(`symlink not allowed in skill directory: ${relative(root, fullPath)}`)
    }
    if (stats.isDirectory()) {
      await walkSkillDirectory(root, fullPath, depth + 1, files, counters)
      continue
    }
    if (!stats.isFile()) {
      throw new Error(`unsupported entry type in skill directory: ${relative(root, fullPath)}`)
    }
    counters.files += 1
    if (counters.files > EXTENSION_SKILL_MAX_FILES) {
      throw new Error(`skill exceeds the ${EXTENSION_SKILL_MAX_FILES}-file limit`)
    }
    if (stats.size > EXTENSION_SKILL_MAX_FILE_BYTES) {
      throw new Error(
        `skill file exceeds the ${EXTENSION_SKILL_MAX_FILE_BYTES}-byte limit: ${relative(root, fullPath)}`
      )
    }
    counters.bytes += stats.size
    if (counters.bytes > EXTENSION_SKILL_MAX_TOTAL_BYTES) {
      throw new Error(`skill exceeds the ${EXTENSION_SKILL_MAX_TOTAL_BYTES}-byte total limit`)
    }
    const relPath = relative(root, fullPath).replaceAll('\\', '/')
    const executable = process.platform !== 'win32' && (stats.mode & 0o111) !== 0
    files.push({ relPath, fullPath, size: stats.size, executable })
  }
}

export async function collectExtensionSkillFiles(
  skillDir: string
): Promise<ExtensionSkillTreeFile[]> {
  const rootStats = await lstat(skillDir)
  if (rootStats.isSymbolicLink() || !rootStats.isDirectory()) {
    throw new Error('skill path must be a real directory')
  }
  const files: ExtensionSkillTreeFile[] = []
  await walkSkillDirectory(skillDir, skillDir, 0, files, { files: 0, bytes: 0 })
  files.sort((a, b) => (a.relPath < b.relPath ? -1 : a.relPath > b.relPath ? 1 : 0))
  return files
}

async function feedFileBytes(
  hash: ReturnType<typeof createHash>,
  file: ExtensionSkillTreeFile,
  approved?: string
): Promise<void> {
  const check = approved ? createHash('sha256') : null
  let bytesRead = 0
  for await (const chunk of createReadStream(file.fullPath)) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    bytesRead += buf.byteLength
    if (bytesRead > file.size || bytesRead > EXTENSION_SKILL_MAX_FILE_BYTES) {
      throw new Error(`skill file changed while hashing: ${file.relPath}`)
    }
    check?.update(buf)
    hash.update(buf)
  }
  if (bytesRead !== file.size || (check && check.digest('hex') !== approved)) {
    throw new Error(`skill file changed while hashing: ${file.relPath}`)
  }
}

export async function hashExtensionSkillDirectory(
  skillDir: string,
  approved?: ReadonlyMap<string, string>
): Promise<string> {
  const files = await collectExtensionSkillFiles(skillDir)
  if (
    approved &&
    (approved.size !== files.length || files.some((file) => !approved.has(file.relPath)))
  ) {
    throw new Error('skill file list changed after approval')
  }
  const hash = createHash('sha256')
  hash.update(SKILL_TREE_DOMAIN)
  for (const file of files) {
    writeLength(hash, Buffer.byteLength(file.relPath, 'utf8'))
    hash.update(file.relPath, 'utf8')
    hash.update(Buffer.from([file.executable ? 1 : 0]))
    writeLength(hash, file.size)
    await feedFileBytes(hash, file, approved?.get(file.relPath))
  }
  return hash.digest('hex')
}

export async function validateExtensionSkillDirectory(
  rootDir: string,
  relativePath: string
): Promise<void> {
  let skillDir = resolve(rootDir)
  for (const segment of relativePath.split(/[\\/]/)) {
    if (pluginPathSegmentError(segment)) {
      throw new Error('unsafe skill directory')
    }
    skillDir = join(skillDir, segment)
    if (!(await lstat(skillDir)).isDirectory()) {
      throw new Error('expected a real directory')
    }
  }
  const files = await collectExtensionSkillFiles(skillDir)
  const markdownEntry = files.find((file) => file.relPath === SKILL_MARKDOWN_FILENAME)
  if (!markdownEntry) {
    throw new Error(`missing required ${SKILL_MARKDOWN_FILENAME}`)
  }
  if (markdownEntry.size === 0) {
    throw new Error(`${SKILL_MARKDOWN_FILENAME} cannot be empty`)
  }
  if (markdownEntry.size > EXTENSION_SKILL_MARKDOWN_MAX_BYTES) {
    throw new Error(
      `${SKILL_MARKDOWN_FILENAME} exceeds the ${EXTENSION_SKILL_MARKDOWN_MAX_BYTES}-byte limit`
    )
  }
  const raw = await readBoundedFileBytes(markdownEntry.fullPath, EXTENSION_SKILL_MARKDOWN_MAX_BYTES)
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(raw)
  } catch {
    throw new Error(`${SKILL_MARKDOWN_FILENAME} is not valid UTF-8 text`)
  }
}

export async function readExtensionSkillIdentities(
  rootDir: string,
  manifest: Pick<PluginManifest, 'contributes'>,
  verified?: ReadonlyMap<string, string>
): Promise<ExtensionSkillIdentities> {
  const skills = manifest.contributes.skills
  if (skills.length === 0) {
    return new Map()
  }
  const identities = new Map<string, string>()
  try {
    for (const skill of skills) {
      await validateExtensionSkillDirectory(rootDir, skill.path)
      const path = skill.path.replaceAll('\\', '/')
      const prefix = `${path}/`
      const approved =
        verified &&
        new Map(
          [...verified].flatMap(([file, digest]) =>
            file.startsWith(prefix) ? [[file.slice(prefix.length), digest] as const] : []
          )
        )
      const digest = await hashExtensionSkillDirectory(resolve(rootDir, path), approved)
      identities.set(skill.name, digest)
    }
    return identities
  } catch {
    return null
  }
}

export async function readExtensionSkillDescription(
  rootDir: string,
  relativePath: string
): Promise<string | undefined> {
  try {
    const raw = await readContainedPluginArtifactBytes(
      rootDir,
      `${relativePath}/SKILL.md`,
      EXTENSION_SKILL_MARKDOWN_MAX_BYTES
    )
    const description = summarizeSkillMarkdown(raw.toString('utf8')).description
    return description
      ? sliceAtCodeUnitLimit(sanitizePluginDisplayText(description), 256)
      : undefined
  } catch {
    return undefined
  }
}
