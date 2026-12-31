import type { PluginListProjectionContext } from '../discovery/plugin-list-projection-context'
import {
  pluginExecutionProfile,
  isSkillOnlyExtension
} from '../../../shared/plugins/contributions/plugin-execution-profile'
import type { ExtensionSkillListing } from '../../../shared/plugins/contributions/extension-skill-contribution'
import type { ValidDiscoveredPlugin } from '../discovery/plugin-discovery'
import { verifiedExtensionSkills } from './extension-skill-sync-service'
import type { ExtensionSkillDiagnostics } from './extension-skill-diagnostics'
import type { PluginManifest } from '../../../shared/plugins/manifest/plugin-manifest'
import { mapWithConcurrency } from '../../../shared/concurrency/map-with-concurrency'
import {
  readExtensionSkillDescription,
  readExtensionSkillIdentities
} from './extension-skill-identities'

// Cache only the display comparison for this discovery. Approval always verifies the files again.
const reviewIdentities = new WeakMap<
  ValidDiscoveredPlugin,
  ReturnType<typeof verifiedExtensionSkills>
>()
export async function extensionSkillChanges(
  extension: ValidDiscoveredPlugin,
  approvedFingerprint: string,
  approval?: { fingerprint: string; digests: Record<string, string> }
) {
  const changes = new Map<string, NonNullable<ExtensionSkillListing['change']>>()
  const skills = extension.manifest.contributes.skills
  if (!skills.length) {
    return changes
  }
  const baseline = approval?.fingerprint === approvedFingerprint ? approval?.digests : undefined
  let current = reviewIdentities.get(extension)
  if (baseline && !current) {
    current = verifiedExtensionSkills(extension).catch(() => null)
    reviewIdentities.set(extension, current)
  }
  const identities = await current
  for (const { name } of skills) {
    const digest = identities?.get(name)
    if (!digest || !baseline || typeof baseline !== 'object' || Array.isArray(baseline)) {
      changes.set(name, 'unknown')
    } else if (!Object.hasOwn(baseline, name)) {
      changes.set(name, 'added')
    } else {
      changes.set(name, baseline[name] === digest ? 'unchanged' : 'modified')
    }
  }
  return changes
}

export async function listExtensionSkills(
  extension: ValidDiscoveredPlugin,
  service: Pick<PluginListProjectionContext, 'extensionSkills' | 'options'>,
  previous?: string
) {
  const { rootDir, manifest, pluginKey: key } = extension
  if (!manifest.contributes.skills.length) {
    return {}
  }
  const changes =
    previous && previous !== extension.consentFingerprint
      ? await extensionSkillChanges(
          extension,
          previous,
          service.options.getExtensionSkillApprovals?.()?.[key]
        )
      : undefined
  return {
    ...(await extensionSkillListings(rootDir, manifest, key, service.extensionSkills, changes)),
    ...(pluginExecutionProfile(manifest) === 'declarative' && isSkillOnlyExtension(manifest)
      ? { skillsOnly: true }
      : {})
  }
}

async function extensionSkillListings(
  root: string,
  manifest: PluginManifest,
  key: string,
  diagnostics?: ExtensionSkillDiagnostics,
  changes?: ReadonlyMap<string, ExtensionSkillListing['change']>
) {
  if (!manifest.contributes.skills.length) {
    return {}
  }
  const skills = await mapWithConcurrency(manifest.contributes.skills, 4, async (skill) => {
    const description = skill.description ?? (await readExtensionSkillDescription(root, skill.path))
    const issue = diagnostics?.get(key, skill.name)
    const change = changes?.get(skill.name)
    return {
      ...skill,
      ...(change ? { change } : {}),
      ...(description ? { description } : {}),
      ...(issue ? { issue } : {})
    }
  })
  return { skills }
}

export async function previewExtensionContributions(root: string, manifest: PluginManifest) {
  const { skills } = await extensionSkillListings(root, manifest, '')
  const recipes = manifest.contributes.vmRecipes.length
    ? await (
        await import('./plugin-vm-recipe-identities')
      ).readPluginVmRecipeIdentities(root, manifest)
    : undefined
  return {
    ...(recipes !== undefined ? { vmRecipeIdentities: recipes } : {}),
    ...(skills
      ? { extensionSkillIdentities: await readExtensionSkillIdentities(root, manifest) }
      : {}),
    manifest: skills ? { ...manifest, contributes: { ...manifest.contributes, skills } } : manifest
  }
}
