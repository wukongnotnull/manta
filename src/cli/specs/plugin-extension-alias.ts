import type { CommandSpec } from '../discovery/command-spec'

export function asExtensionPath(path: readonly string[]): string[] {
  return path[0] === 'plugin' ? ['extension', ...path.slice(1)] : [...path]
}

// Keep legacy command paths available for existing scripts.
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
      aliases
    }
  })
}
