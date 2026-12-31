import type { SettingsSearchEntry } from '../search/settings-search'
export type GeneralSettingPane =
  | 'workspace'
  | 'worktrees'
  | 'editor'
  | 'editor-diff'
  | 'editor-markdown'
  | 'cli'

export const GENERAL_SETTING_ANCHORS = {
  folder: 'general-workspace-folder',
  nesting: 'general-workspace-nesting',
  worktrees: 'general-global-worktree-visibility',
  defaultWorktreeHost: 'general-default-worktree-host',
  openIn: 'general-open-in-apps',
  cliSkill: 'general-cli-skill',
  autoSave: 'general-auto-save',
  autoSaveDelay: 'general-editor-auto-save-delay',
  formatOnSave: 'general-editor-format-on-save',
  finalNewline: 'general-editor-final-newline',
  endOfLine: 'general-editor-end-of-line',
  fontFamily: 'general-editor-font-family',
  fontSize: 'general-editor-font-size',
  fontWeight: 'general-editor-font-weight',
  lineHeight: 'general-editor-line-height',
  ligatures: 'general-editor-ligatures',
  fontSmoothing: 'general-editor-font-smoothing',
  editorWrap: 'general-editor-word-wrap',
  editorKeybindings: 'general-editor-keybindings',
  middleClickPaste: 'general-editor-middle-click-paste',
  minimap: 'general-editor-minimap',
  jsonSchemas: 'general-editor-json-schemas',
  inlineBlame: 'general-editor-inline-blame',
  diffView: 'general-editor-diff-view',
  diffGuessFileEncoding: 'general-editor-diff-guess-file-encoding',
  diffFileEncoding: 'general-editor-diff-file-encoding',
  diffWhitespace: 'general-editor-diff-whitespace',
  collapseUnchanged: 'general-editor-collapse-unchanged',
  diffWrap: 'general-editor-diff-wrap',
  diffTree: 'general-editor-diff-tree',
  markdownView: 'general-editor-markdown-view',
  spellcheck: 'general-editor-spellcheck',
  reviewNotes: 'general-editor-review-notes'
} as const

type GeneralSettingAnchor = (typeof GENERAL_SETTING_ANCHORS)[keyof typeof GENERAL_SETTING_ANCHORS]

const GENERAL_SETTING_OWNER_MAP = {
  [GENERAL_SETTING_ANCHORS.folder]: 'workspace',
  [GENERAL_SETTING_ANCHORS.nesting]: 'workspace',
  [GENERAL_SETTING_ANCHORS.worktrees]: 'worktrees',
  [GENERAL_SETTING_ANCHORS.defaultWorktreeHost]: 'worktrees',
  [GENERAL_SETTING_ANCHORS.openIn]: 'workspace',
  [GENERAL_SETTING_ANCHORS.cliSkill]: 'cli',
  [GENERAL_SETTING_ANCHORS.autoSave]: 'editor',
  [GENERAL_SETTING_ANCHORS.autoSaveDelay]: 'editor',
  [GENERAL_SETTING_ANCHORS.formatOnSave]: 'editor',
  [GENERAL_SETTING_ANCHORS.finalNewline]: 'editor',
  [GENERAL_SETTING_ANCHORS.endOfLine]: 'editor',
  [GENERAL_SETTING_ANCHORS.fontFamily]: 'editor',
  [GENERAL_SETTING_ANCHORS.fontSize]: 'editor',
  [GENERAL_SETTING_ANCHORS.fontWeight]: 'editor',
  [GENERAL_SETTING_ANCHORS.lineHeight]: 'editor',
  [GENERAL_SETTING_ANCHORS.ligatures]: 'editor',
  [GENERAL_SETTING_ANCHORS.fontSmoothing]: 'editor',
  [GENERAL_SETTING_ANCHORS.editorWrap]: 'editor',
  [GENERAL_SETTING_ANCHORS.editorKeybindings]: 'editor',
  [GENERAL_SETTING_ANCHORS.middleClickPaste]: 'editor',
  [GENERAL_SETTING_ANCHORS.minimap]: 'editor',
  [GENERAL_SETTING_ANCHORS.jsonSchemas]: 'editor',
  [GENERAL_SETTING_ANCHORS.inlineBlame]: 'editor',
  [GENERAL_SETTING_ANCHORS.diffView]: 'editor-diff',
  [GENERAL_SETTING_ANCHORS.diffGuessFileEncoding]: 'editor-diff',
  [GENERAL_SETTING_ANCHORS.diffFileEncoding]: 'editor-diff',
  [GENERAL_SETTING_ANCHORS.diffWhitespace]: 'editor-diff',
  [GENERAL_SETTING_ANCHORS.collapseUnchanged]: 'editor-diff',
  [GENERAL_SETTING_ANCHORS.diffWrap]: 'editor-diff',
  [GENERAL_SETTING_ANCHORS.diffTree]: 'editor-diff',
  [GENERAL_SETTING_ANCHORS.markdownView]: 'editor-markdown',
  [GENERAL_SETTING_ANCHORS.spellcheck]: 'editor-markdown',
  [GENERAL_SETTING_ANCHORS.reviewNotes]: 'editor-markdown',
  'general-editor-settings': 'editor'
} satisfies Record<GeneralSettingAnchor | 'general-editor-settings', GeneralSettingPane>

export const GENERAL_SETTING_OWNERS = new Map<string, GeneralSettingPane>(
  Object.entries(GENERAL_SETTING_OWNER_MAP)
)

export type GeneralSearchDescriptor = {
  sectionId: string
  page: GeneralSettingPane
  entry: SettingsSearchEntry
}

export function generalSetting(
  sectionId: GeneralSettingAnchor,
  entry: SettingsSearchEntry
): GeneralSearchDescriptor {
  return {
    sectionId,
    page: GENERAL_SETTING_OWNER_MAP[sectionId],
    entry: entry.targetSectionId ? entry : { ...entry, targetSectionId: sectionId }
  }
}
