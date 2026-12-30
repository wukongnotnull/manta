import {
  resolveEditorFontStack,
  type EditorTypographyInputs
} from '../../../../../shared/editor/editor-typography'
import { splitFontFamilyList } from '../../../../../shared/styles/font-family-list'
import { buildFontFamily } from '../../../../../shared/styles/monospace-font-family'

const BUNDLED_CODE_FONT = 'Manta JetBrains Mono'
// Every platform's default: a profile or a web client can carry another OS's.
const DEFAULT_TERMINAL_FONTS = new Set(['sf mono', 'cascadia mono', 'dejavu sans mono'])

function fontSetting(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Chat code reads in manta-ui's JetBrains Mono until an editor or custom terminal font is chosen. */
export function resolveNativeChatCodeFontStack(
  settings: EditorTypographyInputs | null | undefined
): string {
  const editorFont = fontSetting(settings?.editorFontFamily)
  const terminalFont = fontSetting(settings?.terminalFontFamily)
  if (!editorFont && (!terminalFont || DEFAULT_TERMINAL_FONTS.has(terminalFont.toLowerCase()))) {
    return buildFontFamily(`${BUNDLED_CODE_FONT}, JetBrains Mono`)
  }
  const families = splitFontFamilyList(editorFont || terminalFont)
  const chosen = families.findIndex((family) => family.toLowerCase() === 'jetbrains mono')
  if (chosen === -1) {
    return resolveEditorFontStack(settings)
  }
  families.splice(chosen + 1, 0, BUNDLED_CODE_FONT)
  return buildFontFamily(families.join(', '))
}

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
