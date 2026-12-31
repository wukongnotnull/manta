import type { ExtensionSkillDiagnostics } from './extension-skill-diagnostics'
import type { PluginManifest } from '../../../shared/plugins/manifest/plugin-manifest'
import { mapWithConcurrency } from '../../../shared/concurrency/map-with-concurrency'
import {
  readExtensionSkillDescription,
  readExtensionSkillIdentities
} from './extension-skill-identities'

export async function extensionSkillListings(
  root: string,
  manifest: PluginManifest,
  key: string,
  diagnostics?: ExtensionSkillDiagnostics
) {
  if (!manifest.contributes.skills.length) {
    return {}
  }
  const skills = await mapWithConcurrency(manifest.contributes.skills, 4, async (skill) => {
    const description = skill.description ?? (await readExtensionSkillDescription(root, skill.path))
    const issue = diagnostics?.get(key, skill.name)
    return { ...skill, ...(description ? { description } : {}), ...(issue ? { issue } : {}) }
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
