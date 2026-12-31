import { randomUUID } from 'node:crypto'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { z } from 'zod'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'
import { errnoCodeOrUnknown } from '../../shared/errors/errno-code'
import { extensionSkillNameSchema } from '../../shared/plugins/contributions/extension-skill-contribution'
import {
  isSkillInstallProviderId,
  type SkillInstallProviderId
} from '../../shared/skills/installation/skill-install-providers'
import { renameSkillPathWithWindowsRetry as move } from './filesystem/skill-windows-rename-retry'
import {
  acquireSkillInstallLock,
  skillInstallLockPath
} from './transaction-state/skill-install-lock'
import { bundledSkillPathKey } from './bundled-skill-install/bundled-skill-targets'

const absolutePath = lazyZodSchema(() => z.string().refine(isAbsolute))
const placement = lazyZodSchema(() =>
  z.strictObject({
    provider: z.custom<SkillInstallProviderId>(
      (v) => typeof v === 'string' && isSkillInstallProviderId(v)
    ),
    path: absolutePath,
    topology: z.enum(['copy', 'symlink', 'junction']),
    contentDigest: z
      .string()
      .regex(/^[0-9a-f]{64}$/)
      .optional()
  })
)
const record = lazyZodSchema(() =>
  z.strictObject({
    extensionKey: z.string().min(1),
    extensionName: z.string(),
    skillName: extensionSkillNameSchema,
    sourcePath: absolutePath,
    contentDigest: z.string().regex(/^[0-9a-f]{64}$/),
    canonicalPath: absolutePath,
    placements: z.array(placement)
  })
)
const state = lazyZodSchema(() =>
  z.strictObject({ schemaVersion: z.literal(1), entries: z.array(record) })
)
export type ExtensionSkillManagedRecord = z.infer<typeof record>
export type ExtensionSkillPlacementRecord = z.infer<typeof placement>
export type ExtensionSkillSource = Omit<ExtensionSkillManagedRecord, 'placements' | 'canonicalPath'>

export async function readExtensionSkills(path: string, root: string) {
  let raw: string
  try {
    raw = await readFile(path, 'utf8')
  } catch (error) {
    if (errnoCodeOrUnknown(error) === 'ENOENT') {
      return []
    }
    throw error
  }
  try {
    const { entries } = state.parse(JSON.parse(raw))
    const seen = new Set<string>()
    for (const entry of entries) {
      if (seen.has(entry.skillName) || entry.canonicalPath !== join(root, entry.skillName)) {
        throw new Error('Unexpected skill destination')
      }
      seen.add(entry.skillName)
    }
    return entries
  } catch (error) {
    await move(path, `${path}.invalid-${randomUUID()}`)
    console.warn('[extension-skills] Backed up invalid state', error)
    return []
  }
}

export async function writeExtensionSkills(path: string, entries: ExtensionSkillManagedRecord[]) {
  const temp = `${path}.${randomUUID()}`
  try {
    await writeFile(temp, JSON.stringify({ schemaVersion: 1, entries }), {
      flag: 'wx',
      mode: 0o600
    })
    await move(temp, path)
  } finally {
    await rm(temp, { force: true })
  }
}

export async function withSkillLocks<T>(directory: string, paths: string[], run: () => Promise<T>) {
  const releases: (() => Promise<void>)[] = []
  const unique = new Map(paths.map((path) => [bundledSkillPathKey(path), path]))
  try {
    for (const key of [...unique.keys()].sort()) {
      releases.push(
        await acquireSkillInstallLock({ path: skillInstallLockPath(directory, unique.get(key)!) })
      )
    }
    return await run()
  } finally {
    for (const release of releases.toReversed()) {
      await release().catch(() => undefined)
    }
  }
}
