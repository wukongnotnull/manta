import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { keepFocusPressProps } from '@/lib/overlay-interaction/focus-keeping-press'
import { Button } from '@/components/ui/button'
import { INACTIVE_TAB_CLOSE_WRAPPER_CLASSES } from '../strip/drop-indicator'
import { TabCloseGlyph } from '../strip/TabCloseGlyph'

export function SortableTabCloseButton({
  tabTitle,
  archive,
  isActive,
  isPinned,
  onClose
}: {
  tabTitle: string
  archive?: boolean
  isActive: boolean
  isPinned: boolean
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    // A pinned tab's pin stays visible at rest, active or not; other inactive tabs reveal close on hover/focus.
    <span
      className={cn(
        'relative z-10 flex size-4 shrink-0 items-center justify-center',
        !(isActive || isPinned) && INACTIVE_TAB_CLOSE_WRAPPER_CLASSES
      )}
    >
      <Button
        variant="ghost-muted"
        size="icon-xs"
        className="size-4"
        // Why: stable accessible name lets E2E drive the real close path instead of calling the store.
        title={archive ? t('sidebar.sessionArchive.action', 'Archive session') : undefined}
        aria-label={
          archive
            ? `${t('sidebar.sessionArchive.action', 'Archive session')} ${tabTitle}`
            : t('auto.components.tab.bar.SortableTab.6df69d9388', 'Close tab {{value0}}', {
                value0: tabTitle
              })
        }
        type="button"
        data-tab-close-button="true"
        {...keepFocusPressProps}
        onPointerDown={(e) => {
          if (e.button === 0) {
            e.stopPropagation()
          }
        }}
        onMouseDown={(e) => {
          keepFocusPressProps.onMouseDown(e)
          if (e.button === 0) {
            e.stopPropagation()
          }
        }}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onClose()
        }}
      >
        <TabCloseGlyph archive={archive} isPinned={isPinned} />
      </Button>
    </span>
  )
}
