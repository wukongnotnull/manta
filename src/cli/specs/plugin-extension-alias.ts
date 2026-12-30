import type { CommandSpec } from '../discovery/command-spec'

const PLUGIN_COMMAND_TEXT = /\borca plugin(?=\s|$|`)/g

function rewritePluginCommandText(text: string): string {
  return text.replace(PLUGIN_COMMAND_TEXT, 'orca extension')
}

function asExtensionPath(path: readonly string[]): string[] {
  return path[0] === 'plugin' ? ['extension', ...path.slice(1)] : [...path]
}

/** Exposes `plugin …` commands under `extension …` while keeping `plugin …` as a compatible alias. */
export function asExtensionCommandSpecs(specs: readonly CommandSpec[]): CommandSpec[] {
  return specs.map((spec) => {
    if (spec.path[0] !== 'plugin') {
      return spec
    }
    const existingAliases = spec.aliases ?? []
    const aliases: string[][] = [
      [...spec.path],
      ...existingAliases.flatMap((alias) =>
        alias[0] === 'plugin' ? [asExtensionPath(alias), [...alias]] : [[...alias]]
      )
    ]
    return {
      ...spec,
      path: asExtensionPath(spec.path),
      aliases,
      usage: rewritePluginCommandText(spec.usage),
      ...(spec.notes ? { notes: spec.notes.map(rewritePluginCommandText) } : {}),
      ...(spec.examples ? { examples: spec.examples.map(rewritePluginCommandText) } : {})
    }
  })
}
