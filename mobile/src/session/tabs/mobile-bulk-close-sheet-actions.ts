import type { ArchiveRecord } from '../../../../src/shared/agent-session/session-archive'
import { canArchiveMobileTab } from '../../agent-history/mobile-session-archive'
import { Archive, CopyX, X } from 'lucide-react-native'
import type { MarkdownDocState } from '../../files/session-documents/session-document-state'
import type { MobileSessionTab } from './mobile-session-tabs'
import type { ActionSheetAction } from '../../components/sheets/ActionSheetModal'
import { selectBulkCloseTabs } from './mobile-tab-close-selection'
import { countMobileSessionDesktopTabs } from './mobile-session-tab-rows'
import { closeTabsAfterConfirmation } from '../../../../src/shared/workspace-layout/tab-groups/bulk-tab-close-confirmation'
import { translate } from '../../i18n/mobile-i18n'

type BulkCloseSheetDeps = {
  sessionTabsRef: { readonly current: readonly MobileSessionTab[] }
  markdownDocs: ReadonlyMap<string, MarkdownDocState>
  activeSessionTabIdRef: { readonly current: string | null }
  switchSessionTab: (tab: MobileSessionTab) => void
  closeSessionTab: (
    tab: MobileSessionTab,
    ids: readonly string[],
    options: { batch: ArchiveRecord[] }
  ) => Promise<unknown>
  reportArchive: (batch: ArchiveRecord[], failed: number) => void
  confirmBulkClose: (
    count: number,
    details: { archive: number; ordinary: number; keep: number }
  ) => Promise<boolean>
}

// Pass tab ids so long-press sheets share bulk-close orchestration without retaining full tabs.
export function createBulkCloseSheetActions(deps: BulkCloseSheetDeps) {
  const selectClosable = (anchorTabId: string) =>
    selectBulkCloseTabs(deps.sessionTabsRef.current, anchorTabId).filter((candidate) => {
      if (candidate.type !== 'markdown') {
        return true
      }
      // Why: the tab list's isDirty can lag behind a phone draft; the local
      // markdown doc state is the authority on unsaved edits.
      const doc = deps.markdownDocs.get(candidate.id)
      return !(doc?.status === 'ready' && doc.isDirty)
    })

  const bulkClose = async (anchor: MobileSessionTab, tabIds: readonly string[]) => {
    const targets = deps.sessionTabsRef.current.filter((candidate) => tabIds.includes(candidate.id))
    const activeWasTargeted = targets.some(
      (candidate) => candidate.id === deps.activeSessionTabIdRef.current
    )
    // Why: activate the anchor before the per-tab close round-trips so the user
    // never sits on a dying tab or an empty pane while the loop runs.
    if (activeWasTargeted) {
      deps.switchSessionTab(anchor)
    }
    const batch: ArchiveRecord[] = []
    let failed = 0
    for (const target of targets) {
      if (!selectClosable(anchor.id).some((candidate) => candidate.id === target.id)) {
        continue
      }
      if (!(await deps.closeSessionTab(target, tabIds, { batch })) && canArchiveMobileTab(target)) {
        failed++
      }
    }
    deps.reportArchive(batch, failed)
  }

  return (anchorTabId: string | null | undefined): ActionSheetAction[] => {
    const anchor =
      anchorTabId == null
        ? undefined
        : deps.sessionTabsRef.current.find((candidate) => candidate.id === anchorTabId)
    if (!anchor || selectClosable(anchor.id).length === 0) {
      return []
    }
    const targets = selectClosable(anchor.id)
    const count = targets.filter(canArchiveMobileTab).length
    return [
      {
        id: 'closeOtherTabs',
        label: count
          ? count === targets.length
            ? translate('session.archive.others', 'Archive other sessions')
            : translate('session.archive.mixed', 'Archive sessions and close other tabs')
          : translate('session.bulkCloseSheetActions.closeOtherTabs', 'Close other tabs'),
        icon: count ? Archive : CopyX,
        destructive: !count,
        // Why: the confirm is its own native Modal; wait for this sheet to unmount (#10331).
        closeBeforePress: true,
        onPress: () => {
          void closeTabsAfterConfirmation(
            () => selectClosable(anchor.id).map((candidate) => candidate.id),
            // A split counts once, as the bar and the sheet count it.
            () =>
              deps.confirmBulkClose(
                countMobileSessionDesktopTabs(targets.map((tab) => ({ tab }))),
                {
                  archive: count,
                  ordinary: targets.length - count,
                  keep: Math.max(0, deps.sessionTabsRef.current.length - 1 - targets.length)
                }
              ),
            (tabIds) => void bulkClose(anchor, tabIds)
          )
        }
      }
    ]
  }
}

export function createCloseWithBulkActions(
  closeSessionTab: (tab: MobileSessionTab) => Promise<unknown>,
  bulkActions: ReturnType<typeof createBulkCloseSheetActions>
) {
  return (target: MobileSessionTab): ActionSheetAction[] => [
    {
      id: 'close',
      label: canArchiveMobileTab(target)
        ? translate('session.archive.archive', 'Archive')
        : translate('session.tabMenu.closeTab', 'Close tab'),
      icon: canArchiveMobileTab(target) ? Archive : X,
      destructive: !canArchiveMobileTab(target),
      onPress: () => void closeSessionTab(target)
    },
    ...bulkActions(target.id)
  ]
}
