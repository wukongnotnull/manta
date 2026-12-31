import { getOptionalPositiveIntegerFlag } from '../../arguments/flags'
import {
  PLUGIN_SHOT_MAX_WIDTH,
  PLUGIN_SHOT_MIN_WIDTH
} from '../../../shared/rpc-contract/plugins/plugins-params'
import {
  parsePluginShotActs,
  type PluginShotAct
} from '../../../shared/plugins/view/plugin-shot-acts'
import type { HandlerContext } from '../../dispatch/dispatch'
import { RuntimeClientError } from '../../runtime/connection/types'
import { stringFlag } from '../plugin-runtime'

export function extensionTabTarget(
  ctx: HandlerContext,
  watch = false
): {
  panelId?: string
  sessionKey?: string
} {
  const alias = watch ? 'shot-tab' : 'tab'
  const legacy = watch ? 'shot-panel' : 'panel'
  const options = [alias, legacy, 'session']
  for (const name of options) {
    if (ctx.flags.has(name) && !stringFlag(ctx, name)) {
      throw new RuntimeClientError('invalid_argument', `--${name} needs a value.`)
    }
  }
  if (ctx.flags.has(alias) && ctx.flags.has(legacy)) {
    throw new RuntimeClientError('invalid_argument', `Choose one of --${alias} and --${legacy}.`)
  }
  const panelId = stringFlag(ctx, alias) ?? stringFlag(ctx, legacy)
  const sessionKey = stringFlag(ctx, 'session')
  if (sessionKey && sessionKey.length > 4096) {
    throw new RuntimeClientError('invalid_argument', '--session accepts up to 4096 characters.')
  }
  if (sessionKey && (ctx.flags.has('scenario') || ctx.flags.has('editor'))) {
    throw new RuntimeClientError(
      'invalid_argument',
      '--session applies only to live extension tabs.'
    )
  }
  return {
    ...(panelId ? { panelId } : {}),
    ...(sessionKey ? { sessionKey } : {})
  }
}

export function confirmExtensionSession(
  requested: string | undefined,
  actual: string | undefined
): void {
  if (requested && actual !== requested) {
    throw new RuntimeClientError(
      'runtime_unsupported',
      'Manta could not confirm the target session.'
    )
  }
}

export function parseExtensionActs(ctx: HandlerContext): PluginShotAct[] | undefined {
  const json = stringFlag(ctx, 'act')
  if (json === undefined) {
    return undefined
  }
  const parsed = parsePluginShotActs(json)
  if (!parsed.ok) {
    throw new RuntimeClientError('invalid_argument', `--act: ${parsed.error}.`)
  }
  return parsed.acts
}

export function parseWidth(ctx: HandlerContext): number | undefined {
  const width = getOptionalPositiveIntegerFlag(ctx.flags, 'width')
  if (width !== undefined && (width < PLUGIN_SHOT_MIN_WIDTH || width > PLUGIN_SHOT_MAX_WIDTH)) {
    throw new RuntimeClientError(
      'invalid_argument',
      `--width takes ${PLUGIN_SHOT_MIN_WIDTH} to ${PLUGIN_SHOT_MAX_WIDTH} pixels.`
    )
  }
  return width
}

export function parseTheme(ctx: HandlerContext): 'light' | 'dark' | undefined {
  const theme = stringFlag(ctx, 'theme')
  if (theme === undefined || theme === 'light' || theme === 'dark') {
    return theme
  }
  throw new RuntimeClientError('invalid_argument', '--theme takes light or dark.')
}
