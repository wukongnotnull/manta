import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { sliceAtCodeUnitLimit } from '../../text/surrogate-safe-text-slice'
import { safePluginDisplayText } from '../manifest/plugin-display-text'
import { pluginRelativePathSchema } from '../manifest/plugin-manifest-fields'
import { pluginFieldDoc, pluginPathFieldDoc } from '../manifest/plugin-schema-field-docs'

/** First release that reads `contributes.skills`. */
export const EXTENSION_SKILLS_SINCE = '1.5.0'
const SINCE = EXTENSION_SKILLS_SINCE

export const EXTENSION_SKILLS_LIMIT = 32
export const EXTENSION_SKILL_MAX_FILES = 512
export const EXTENSION_SKILL_MAX_FILE_BYTES = 4 * 1024 * 1024
export const EXTENSION_SKILL_MAX_TOTAL_BYTES = 20 * 1024 * 1024
export const EXTENSION_SKILL_MARKDOWN_MAX_BYTES = 1024 * 1024

const SKILL_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/
const WINDOWS_RESERVED_SKILL_NAME = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

export const extensionSkillNameSchema = lazyZodSchema(() =>
  z
    .string()
    .regex(SKILL_NAME_PATTERN, 'must be lowercase letters, digits and hyphens, 1-64 characters')
    .refine((value) => !WINDOWS_RESERVED_SKILL_NAME.test(value), 'cannot use a Windows device name')
)

export const extensionSkillContributionSchema = lazyZodSchema(() =>
  z
    .object({
      name: extensionSkillNameSchema.meta(
        pluginFieldDoc(
          'Skill folder name under `~/.agents/skills`, unique in this extension: lowercase letters, digits and `-`, 1–64 characters.',
          SINCE,
          ['acme-code-review']
        )
      ),
      path: pluginRelativePathSchema
        .refine((path) => !/^\.git(?:[\\/]|$)/i.test(path), 'cannot be inside repository metadata')
        .meta(
          pluginPathFieldDoc(
            'Directory inside the extension containing `SKILL.md` and any supporting reference files.',
            SINCE,
            ['skills/acme-code-review']
          )
        ),
      description: safePluginDisplayText(z.string().min(1).max(256))
        .optional()
        .meta(
          pluginFieldDoc(
            'Short summary shown in extension details and approval dialogs; falls back to `SKILL.md` when omitted.',
            SINCE,
            ['Review pull requests against Acme engineering standards.']
          )
        )
    })
    .strict()
    .meta({
      id: 'SkillContribution',
      description: 'An agent skill folder Manta installs for the agents it launches on this host.'
    })
)

export type ExtensionSkillContribution = z.infer<typeof extensionSkillContributionSchema>

export type ExtensionSkillIssue =
  | 'existing-unowned'
  | 'modified-locally'
  | 'claimed-by-other-extension'
  | 'provider-conflict'
  | 'sync-failed'

export type ExtensionSkillListing = {
  issue?: ExtensionSkillIssue
  change?: 'added' | 'modified' | 'unchanged' | 'unknown'
  name: string
  path: string
  description?: string
}

export function extensionSkillSummaryDetail(contribution: ExtensionSkillContribution): string {
  const detail = contribution.description ?? contribution.path
  return detail.length > 160 ? `${sliceAtCodeUnitLimit(detail, 159)}…` : detail
}

export function validateSkillPaths(
  skills: readonly { path: string }[],
  ctx: z.RefinementCtx
): void {
  const normalized = skills.map((skill) =>
    skill.path.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase()
  )
  for (let i = 0; i < normalized.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      const current = normalized[i]
      const previous = normalized[j]
      if (current === previous) {
        ctx.addIssue({
          code: 'custom',
          path: ['contributes', 'skills', i, 'path'],
          message: `duplicate skill path: ${skills[i].path}`
        })
        break
      }
      if (current.startsWith(`${previous}/`) || previous.startsWith(`${current}/`)) {
        ctx.addIssue({
          code: 'custom',
          path: ['contributes', 'skills', i, 'path'],
          message: `skill path overlaps another skill directory: ${skills[i].path}`
        })
        break
      }
    }
  }
}
