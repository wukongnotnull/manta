import type { TopLevelView } from '../../../../../shared/ui-chrome/ui-chrome-types'

export const EXTENSIONS_VIEW = 'plugins'

const SIMPLE_VIEW_ENTRIES = [
  'new-session',
  'tasks',
  'automations',
  'artifacts',
  'skills',
  EXTENSIONS_VIEW,
  'mobile'
] as const satisfies readonly TopLevelView[]

export type WorktreeNavHistorySimpleViewEntry = (typeof SIMPLE_VIEW_ENTRIES)[number]

export function isSimpleViewEntry(entry: unknown): entry is WorktreeNavHistorySimpleViewEntry {
  return SIMPLE_VIEW_ENTRIES.some((view) => view === entry)
}
