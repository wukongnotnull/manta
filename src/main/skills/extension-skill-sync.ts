import { extensionSkillStatePath } from './extension-skill-host'
import { unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  extensionSkillNameSchema,
  type ExtensionSkillIssue
} from '../../shared/plugins/contributions/extension-skill-contribution'
import { errnoCodeOrUnknown } from '../../shared/errors/errno-code'
import { nativeBundledSkillFilesystem as disk } from './bundled-skill-install/bundled-skill-filesystem'
import {
  resolveBundledSkillTargets,
  type BundledSkillTargetRequest
} from './bundled-skill-install/bundled-skill-targets'
import { createNativeSkillSlotAlias } from './filesystem/skill-native-alias'
import {
  matchesAlias,
  matchesCopy,
  publishSkillCopy,
  recoverExtensionSkills,
  slotKind
} from './extension-skill-files'
import {
  readExtensionSkills,
  withSkillLocks,
  writeExtensionSkills,
  type ExtensionSkillSource,
  type ExtensionSkillPlacementRecord
} from './extension-skill-state'

type SyncInput = BundledSkillTargetRequest & {
  stateDirectory: string
  declared: readonly ExtensionSkillSource[]
  held: ReadonlySet<string>
  signal?: AbortSignal
}
type Slot = Pick<ExtensionSkillPlacementRecord, 'provider' | 'path'>
export type ExtensionSkillSyncIssue = Pick<ExtensionSkillSource, 'extensionKey' | 'skillName'> & {
  reason: ExtensionSkillIssue
}

async function reconcileProvider(
  slot: Slot,
  previous: ExtensionSkillPlacementRecord | undefined,
  canonical: string,
  desired: ExtensionSkillSource | undefined,
  onWrite: () => void
) {
  const { path } = slot
  const kind = await slotKind(path)
  if (kind !== 'missing') {
    if (
      previous?.topology === 'copy' &&
      previous.contentDigest &&
      (await matchesCopy(path, previous.contentDigest))
    ) {
      if (previous.contentDigest === desired?.contentDigest) {
        return previous
      }
      await publishSkillCopy(path, previous.contentDigest, desired)
      onWrite()
      return desired ? { ...previous, contentDigest: desired.contentDigest } : undefined
    }
    if (
      previous &&
      previous.topology !== 'copy' &&
      kind === 'symlink' &&
      (await matchesAlias(path, canonical))
    ) {
      if (desired) {
        return previous
      }
      await unlink(path)
      onWrite()
      return undefined
    }
    return 'conflict' as const
  }
  if (!desired) {
    return undefined
  }
  const placement: ExtensionSkillPlacementRecord = {
    ...slot,
    topology: process.platform === 'win32' ? 'junction' : 'symlink'
  }
  try {
    await createNativeSkillSlotAlias(canonical, path)
  } catch (error) {
    if ((await slotKind(path)) !== 'missing') {
      return 'conflict' as const
    }
    if (!['EPERM', 'EACCES', 'ENOTSUP', 'ENOSYS', 'EINVAL'].includes(errnoCodeOrUnknown(error))) {
      throw error
    }
    await publishSkillCopy(path, undefined, desired)
    placement.topology = 'copy'
    placement.contentDigest = desired.contentDigest
  }
  onWrite()
  return placement
}

export async function syncExtensionSkills(input: SyncInput) {
  const { stateDirectory, held, signal } = input
  if (input.destination.scope !== 'global') {
    throw new Error('Extension skills require a host home')
  }
  const file = extensionSkillStatePath(stateDirectory)
  let wrote = false
  let settled = true
  const issues: ExtensionSkillSyncIssue[] = []
  const changed = () => {
    wrote = true
  }
  function report(
    source: Pick<ExtensionSkillSource, 'extensionKey' | 'skillName'>,
    reason: ExtensionSkillIssue,
    error?: unknown
  ) {
    const { extensionKey, skillName } = source
    issues.push({ extensionKey, skillName, reason })
    if (reason === 'sync-failed') {
      settled = false
    }
    console.warn('[extension-skills]', extensionKey, skillName, reason, error ?? '')
  }
  await withSkillLocks(stateDirectory, [file], async () => {
    const [shared] = await resolveBundledSkillTargets({ ...input, agents: [] }, disk)
    const entries = await readExtensionSkills(file, shared.realPath)
    const owners = new Map(entries.map((entry) => [entry.skillName, entry]))
    const agents = new Set([
      ...input.agents,
      ...entries.flatMap((e) => e.placements.map((p) => p.provider))
    ])
    const roots = await resolveBundledSkillTargets({ ...input, agents: [...agents] }, disk)
    const owned = new Map(entries.map((e) => [e.canonicalPath, e.contentDigest]))
    await recoverExtensionSkills(shared.realPath, owned)
    const winners = new Map<string, ExtensionSkillSource>()
    for (const source of [...input.declared].sort((a, b) =>
      a.extensionKey < b.extensionKey ? -1 : a.extensionKey > b.extensionKey ? 1 : 0
    )) {
      const name = extensionSkillNameSchema.parse(source.skillName)
      const owner = owners.get(name)
      const incumbent =
        owner &&
        (held.has(owner.extensionKey) ||
          input.declared.some((s) => s.skillName === name && s.extensionKey === owner.extensionKey))
      if (winners.has(name) || (incumbent && owner.extensionKey !== source.extensionKey)) {
        report(source, 'claimed-by-other-extension')
      } else {
        winners.set(name, source)
      }
    }
    let saved = JSON.stringify(entries)
    for (const name of new Set([...owners.keys(), ...winners.keys()])) {
      if (signal?.aborted) {
        break
      }
      const previous = owners.get(name)
      if (previous && held.has(previous.extensionKey)) {
        continue
      }
      const next = winners.get(name)
      const source = next ?? previous!
      const canonical = join(shared.realPath, name)
      // Only host-resolved paths are writable. The ledger cannot redirect a deletion.
      const slots = roots.slice(1).flatMap((root) => {
        const path = join(root.realPath, name)
        const provider = root.agents.find((id) => input.agents.includes(id))
        const old = previous?.placements.find(
          (p) => p.path === path && root.agents.includes(p.provider)
        )
        return provider || old
          ? [{ path, provider: provider ?? old!.provider, old, active: !!provider }]
          : []
      })
      try {
        await withSkillLocks(
          stateDirectory,
          roots.map((root) => join(root.path, name)),
          async () => {
            signal?.throwIfAborted()
            const present = (await slotKind(canonical)) !== 'missing'
            if (present && !previous) {
              report(source, 'existing-unowned')
              return
            }
            if (present && previous && !(await matchesCopy(canonical, previous.contentDigest))) {
              owners.delete(name)
              report(source, 'modified-locally')
              return
            }
            if (next && (!present || previous?.contentDigest !== next.contentDigest)) {
              await publishSkillCopy(
                canonical,
                present ? previous?.contentDigest : undefined,
                next,
                signal
              )
              changed()
            }
            const placements: ExtensionSkillPlacementRecord[] = []
            for (const { old, active, ...slot } of slots) {
              try {
                const placement = await reconcileProvider(
                  slot,
                  old,
                  canonical,
                  active ? next : undefined,
                  changed
                )
                if (placement === 'conflict') {
                  report(source, 'provider-conflict')
                } else if (placement) {
                  placements.push(placement)
                }
              } catch (error) {
                if (old) {
                  placements.push(old)
                }
                report(source, 'sync-failed', error)
              }
            }
            if (next) {
              owners.set(name, { ...next, canonicalPath: canonical, placements })
            } else if (previous) {
              if (present) {
                await publishSkillCopy(canonical, previous.contentDigest)
                changed()
              }
              if (placements.length) {
                owners.set(name, { ...previous, placements })
              } else {
                owners.delete(name)
              }
            }
          }
        )
      } catch (error) {
        if (signal?.aborted) {
          break
        }
        report(source, 'sync-failed', error)
      }
      const snapshot = [...owners.values()]
      const serialized = JSON.stringify(snapshot)
      if (saved !== serialized) {
        await writeExtensionSkills(file, snapshot)
        saved = serialized
      }
    }
  })
  return { wrote, settled: settled && !signal?.aborted, issues }
}
