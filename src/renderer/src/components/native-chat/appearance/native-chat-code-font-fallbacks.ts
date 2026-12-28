/** Adds the Windows code and CJK faces ahead of the generic `monospace`, unless the stack names them. */
export function appendWindowsCodeFallbacksBeforeMonospace(stack: string): string {
  const lower = stack.toLowerCase()
  const extra = [
    !/cascadia mono|cascadia code|consolas/.test(lower) &&
      '"Cascadia Mono", "Cascadia Code", Consolas',
    !/microsoft yahei|meiryo|malgun gothic/.test(lower) &&
      '"Microsoft YaHei", "Meiryo", "Malgun Gothic"'
  ]
    .filter(Boolean)
    .join(', ')
  return !extra
    ? stack
    : /(?:^|,\s*)monospace\s*$/i.test(stack)
      ? stack.replace(
          /(,\s*)?monospace\s*$/i,
          (_, sep?: string) => `${sep ?? ''}${extra}, monospace`
        )
      : `${stack}, ${extra}, monospace`
}
