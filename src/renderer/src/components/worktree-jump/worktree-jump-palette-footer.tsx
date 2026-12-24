import { ShortcutKeyCombo } from '../ui/ShortcutKeyCombo'
import { useTranslate } from '@/i18n/use-translate'
import { FooterKey } from './rows/worktree-jump-palette-row-content'

type WorktreeJumpPaletteFooterProps = {
  modKey: string
  showCreateHint: boolean
  scoped: boolean
  botsEnabled: boolean
  showFilterHint: boolean
}

export function WorktreeJumpPaletteFooter({
  modKey,
  showCreateHint,
  scoped,
  botsEnabled,
  showFilterHint
}: WorktreeJumpPaletteFooterProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-slot="palette-footer"
      className="flex items-center justify-end border-t border-border/60 bg-(--cds-surface-0) py-2.5 pl-[25px] pr-[calc(25px+var(--palette-scrollbar-gutter,0px))] text-[10px] text-muted-foreground @[441px]/palette:text-[11px]"
    >
      {/* 25px padding + 1px dialog border + list scrollbar gutter = unified right inset with Filter and rows. */}
      {/* Wraps on narrow windows and long translations instead of clipping its first keys. */}
      <div className="flex flex-wrap items-center justify-end gap-x-1.5 gap-y-1">
        {showCreateHint ? (
          <span
            data-slot="palette-footer-create-hint"
            className="hidden items-center gap-[3px] whitespace-nowrap @[441px]/palette:inline-flex"
          >
            <ShortcutKeyCombo keys={[modKey, 'Enter']} size="compact" />
            <span>{t('worktreeJumpPalette.taskCreate', 'Create workspace')}</span>
          </span>
        ) : null}
        <span className="inline-flex items-center gap-[3px] whitespace-nowrap">
          <FooterKey compact>
            {t('auto.components.WorktreeJumpPalette.f65d992a11', 'Enter')}
          </FooterKey>
          <span>{t('auto.components.WorktreeJumpPalette.45def60329', 'Open')}</span>
        </span>
        <span className="inline-flex items-center gap-[3px] whitespace-nowrap">
          <FooterKey compact>
            {t('auto.components.WorktreeJumpPalette.66b5a67bee', 'Esc')}
          </FooterKey>
          <span>{t('auto.components.WorktreeJumpPalette.75499e01d9', 'Close')}</span>
        </span>
        <span className="inline-flex items-center gap-[3px] whitespace-nowrap">
          <FooterKey compact>↑↓</FooterKey>
          <span>{t('auto.components.WorktreeJumpPalette.ac037cfac2', 'Move')}</span>
        </span>
        {scoped ? (
          <span className="inline-flex items-center gap-[3px] whitespace-nowrap">
            <FooterKey compact>⌫</FooterKey>
            <span>{t('bots.palette.showEverything', 'Show everything')}</span>
          </span>
        ) : (
          <>
            <span className="hidden items-center gap-[3px] whitespace-nowrap @[441px]/palette:inline-flex">
              <FooterKey compact>←</FooterKey>
              <FooterKey compact>→</FooterKey>
              <span>{t('worktreeJumpPalette.typeTabs.footerLabel', 'Type')}</span>
            </span>
            {showFilterHint ? (
              <span className="inline-flex items-center gap-[3px] whitespace-nowrap">
                <FooterKey compact>{t('worktreeJumpPalette.filter.tabKey', 'Tab')}</FooterKey>
                <span>{t('worktreeJumpPalette.filter.label', 'Filter')}</span>
              </span>
            ) : null}
            {botsEnabled ? (
              <span className="inline-flex items-center gap-[3px] whitespace-nowrap">
                <FooterKey compact>@</FooterKey>
                <span>{t('bots.palette.footerBots', 'Bots')}</span>
              </span>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
