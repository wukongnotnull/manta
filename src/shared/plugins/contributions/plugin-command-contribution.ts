import { z } from 'zod'
import { safePluginDisplayText } from '../manifest/plugin-display-text'
import {
  isPluginCommandAliasActionId,
  PLUGIN_COMMAND_ACTION_SINCE,
  PLUGIN_COMMAND_ALIAS_ACTION_IDS
} from './plugin-command-actions'
import { PLUGIN_ENUM_SINCE_KEY } from '../manifest/plugin-engine-floor-keys'
import { pluginCommandIdSchema } from '../manifest/plugin-manifest-fields'
import {
  pluginFieldDoc,
  PLUGIN_MANIFEST_V2_SINCE,
  PLUGIN_SCHEMA_SINCE_V1
} from '../manifest/plugin-schema-field-docs'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

export const PLUGIN_COMMAND_LIMIT = 256
/** First release that reads `commands[].replaces`. */
export const PLUGIN_COMMAND_REPLACES_SINCE = '1.4.248'

// Why `workspace`: folder workspaces exist too; format 1's `worktree` is rewritten on parse.
// Why `when`: it is meant to grow into an expression (`workspaceKind == folder`, `remote`) in
// which the bare `global` and `workspace` stay valid, so the shape never has to change.
export const pluginCommandWhenSchema = lazyZodSchema(() => z.enum(['global', 'workspace']))
/** Why not `=== 'workspace'`: hosts from before the rename still send `worktree`. */
export function isWorkspaceScopedPluginContext(context: string | undefined): boolean {
  return context !== undefined && context !== 'global'
}

export const PLUGIN_COMMAND_WHEN_SINCE = {
  [PLUGIN_ENUM_SINCE_KEY]: { global: PLUGIN_SCHEMA_SINCE_V1, workspace: PLUGIN_MANIFEST_V2_SINCE }
}

export const pluginCommandContributionSchema = z
  .object({
    id: pluginCommandIdSchema.meta(
      pluginFieldDoc(
        "Command id, unique among this extension's commands. Dotted namespaces are allowed.",
        PLUGIN_SCHEMA_SINCE_V1,
        ['jupyter.restartKernel']
      )
    ),
    title: safePluginDisplayText(z.string().min(1).max(256)).meta(
      pluginFieldDoc('Title shown in the command palette.', PLUGIN_SCHEMA_SINCE_V1, [
        'Restart kernel'
      ])
    ),
    when: pluginCommandWhenSchema.optional().meta({
      ...pluginFieldDoc(
        'Where the command is available. `workspace` hides it when no workspace is active. Defaults to `global`.',
        PLUGIN_SCHEMA_SINCE_V1
      ),
      ...PLUGIN_COMMAND_WHEN_SINCE
    }),
    action: pluginCommandIdSchema.optional().meta({
      ...pluginFieldDoc(
        'Built-in Manta action this command runs. A command with an action is declarative and never starts the extension worker; one without needs `main`.',
        PLUGIN_SCHEMA_SINCE_V1,
        ['view.tasks']
      ),
      // Why: the runtime refinement accepts exactly this set, so editors can complete it.
      enum: [...PLUGIN_COMMAND_ALIAS_ACTION_IDS, 'tabs.open'],
      [PLUGIN_ENUM_SINCE_KEY]: PLUGIN_COMMAND_ACTION_SINCE
    }),
    tabId: z
      .string()
      .min(1)
      .max(256)
      .optional()
      .meta({
        description:
          'Required with tabs.open. Names a tab declared by this extension. Requires a Manta build with extension tabs.',
        examples: ['usage']
      }),
    replaces: pluginCommandIdSchema.optional().meta({
      ...pluginFieldDoc(
        'Built-in Manta action this worker command runs in place of, from its shortcut, the palette or a menu. To also run Manta’s own, the command calls `commands.run` with the action (`workspace:write`); that never reaches a replacement. If the worker fails or takes over 2 s, Manta runs its own. The person sees it before approving and can turn it off in Settings; when two extensions replace one action, the one installed first does.',
        PLUGIN_COMMAND_REPLACES_SINCE,
        ['view.tasks']
      ),
      enum: [...PLUGIN_COMMAND_ALIAS_ACTION_IDS]
    })
  })
  .strict()
  .meta({
    id: 'CommandContribution',
    description: 'A command palette entry. Requires the `declarative` execution profile or higher.'
  })

export type PluginCommandContribution = z.infer<typeof pluginCommandContributionSchema>

export function validateTabCommand(
  command: { action?: string; tabId?: string },
  panels: { id: string }[],
  index: number,
  ctx: z.RefinementCtx
) {
  if (
    command.action === 'tabs.open'
      ? !panels.some(({ id }) => id === command.tabId)
      : command.tabId !== undefined
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['contributes', 'commands', index, 'tabId'],
      message: 'tabId must target a declared extension tab and requires action tabs.open'
    })
  }

  if (
    command.action &&
    command.action !== 'tabs.open' &&
    !isPluginCommandAliasActionId(command.action)
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['contributes', 'commands', index, 'action'],
      message: `unknown built-in action: ${command.action}`
    })
  }
}
