import type { UISlice } from '@/store/slices/ui/ui-slice-contract'
import { isSimpleViewEntry } from '@/store/slices/ui/workspace-history-views'

export function shouldShowWorktreeHistoryControls(activeView: UISlice['activeView']): boolean {
  return activeView === 'terminal' || isSimpleViewEntry(activeView)
}

/** Back/forward act on the view behind; not while Bot templates is open over it. */
export function canNavigateWorktreeHistory(
  state: Pick<UISlice, 'activeView' | 'activeModal'>
): boolean {
  return (
    state.activeModal !== 'bot-templates' && shouldShowWorktreeHistoryControls(state.activeView)
  )
}
