import { handlePaletteButtonKeyDown } from '@/components/cmd-j/palette-button-keydown'
import { WorktreeJumpPaletteTaskSearchStatus } from './tasks/worktree-jump-palette-task-search-status'
import { useRef } from 'react'
import { flushSync } from 'react-dom'
import type React from 'react'
import { X } from 'lucide-react'
import { CommandDialog, CommandEmpty, CommandInput } from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'
import PaletteFilterMenu, {
  type PaletteFilterMenuHandle
} from '@/components/cmd-j/PaletteFilterMenu'
import PaletteFilterChips from '@/components/cmd-j/PaletteFilterChips'
import { PaletteLiveStatusProvider } from '@/components/cmd-j/palette-live-status'
import { getPaletteFilterSelectionCount } from '@/components/cmd-j/palette-filter'
import { hasPaletteFilterChoices } from '@/components/cmd-j/palette-filter-options'
import { useTranslate } from '@/i18n/use-translate'
import { isImeCompositionKeyDown } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { usePalettePendingEnter } from './selection/use-palette-pending-enter'
import { WorkspaceEmojiSuggestionPopover } from '@/components/workspace-emoji/WorkspaceEmojiSuggestionPopover'
import type { WorktreeJumpPaletteController } from './use-worktree-jump-palette-controller'
import { PaletteList, WorktreeJumpPaletteEntry } from './rows/worktree-jump-palette-entry'
import { WorktreeJumpPaletteLoadingSkeleton } from './rows/worktree-jump-palette-loading-skeleton'
import { usePaletteKeyboardSelectionReveal } from './selection/use-palette-keyboard-selection-reveal'
import { PaletteRetryButton, PaletteState } from './rows/worktree-jump-palette-row-content'
import {
  getWorktreeJumpPaletteEmptyState,
  getWorktreeJumpPaletteResultCount
} from './results/worktree-jump-palette-empty-state'
import { WorktreeJumpPaletteFooter } from './worktree-jump-palette-footer'
import { WorktreeJumpPaletteTypeTabs } from './worktree-jump-palette-type-tabs'
import { stepPaletteTypeFilter } from './results/worktree-jump-palette-type-filter'

const RESULT_KEYS = new Set(['Enter', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'])

export function WorktreeJumpPaletteSurface({
  controller,
  revealResultsNow
}: {
  controller: WorktreeJumpPaletteController
  revealResultsNow: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const filterMenuRef = useRef<PaletteFilterMenuHandle>(null)
  const { resultsReady, settingsStatus, visible, includesSettings } = controller
  const pendingEnter = usePalettePendingEnter(controller)
  const handleFilterChange = (filter: typeof controller.filter): void => {
    pendingEnter.cancel()
    controller.setFilter(filter)
  }
  const keyboardSelectionReveal = usePaletteKeyboardSelectionReveal(controller, pendingEnter.cancel)
  const modKey = navigator.userAgent.includes('Mac') ? '⌘' : 'Ctrl'
  const emptyState = getWorktreeJumpPaletteEmptyState(controller, t)
  const resultCount = getWorktreeJumpPaletteResultCount(controller)
  const showLoadingSkeleton =
    !resultsReady ||
    (controller.isLoading &&
      controller.selectableItems.length === 0 &&
      !controller.showCreateAction)
  const noLocalResults = controller.selectableItems.length === 0 && !controller.showCreateAction
  // Task sources may still answer: say so now instead of implying nothing matched.
  const awaitingTaskResults = resultCount === 0 && controller.taskSearchPending
  const { scoped, botsEnabled } = controller.botScope
  const handleResultTypeFilterChange = (next: typeof controller.resultTypeFilter): void => {
    pendingEnter.cancel()
    controller.explicitSelectionRef.current = null
    controller.setResultTypeFilter(next)
    controller.listRef.current?.scrollTo(0, 0)
  }
  const scopeHintId = 'worktree-jump-palette-bot-scope-hint'
  const placeholder = scoped
    ? t('bots.palette.scopedPlaceholder', 'Search bots...')
    : t('sidebar.projectSessions.searchSessionsAndProjects', 'Search sessions and projects…')
  const paletteDialog = (
    <CommandDialog
      open={controller.visible}
      onOpenChange={controller.handleOpenChange}
      shouldFilter={false}
      onOpenAutoFocus={controller.handleOpenAutoFocus}
      onCloseAutoFocus={controller.handleCloseAutoFocus}
      title={t(
        'sidebar.projectSessions.searchSessionsAndProjects',
        'Search sessions and projects…'
      )}
      description={
        botsEnabled
          ? t(
              'bots.palette.description',
              'Search bots, chats, terminals, workspaces, tasks, settings, and actions'
            )
          : t(
              'auto.components.WorktreeJumpPalette.2770f02910',
              'Search chats, terminals, workspaces, tasks, settings, and actions'
            )
      }
      surface="palette"
      contentClassName="@container/palette top-[14vh] w-[672px] max-w-[96vw] max-h-[calc(100vh-14vh-1.5rem)] overflow-hidden"
      commandProps={{
        loop: true,
        inert: !visible,
        value: visible ? keyboardSelectionReveal.value : undefined,
        onValueChange: keyboardSelectionReveal.onValueChange,
        className: 'jump-palette-command bg-transparent',
        onBlur: keyboardSelectionReveal.onBlur,
        onKeyDown: (event) => {
          if (
            event.defaultPrevented ||
            isImeCompositionKeyDown(event) ||
            (event.target !== event.currentTarget &&
              event.target !== controller.inputRef.current &&
              event.target !== controller.listRef.current)
          ) {
            return
          }
          pendingEnter.onKeyDown(event, showLoadingSkeleton)
          if (!event.defaultPrevented) {
            keyboardSelectionReveal.onKeyDown(event)
          }
        },
        onKeyDownCapture: (event: React.KeyboardEvent) => {
          if (visible && isImeCompositionKeyDown(event)) {
            return
          }
          if (!visible || (event.key === 'Enter' && event.repeat)) {
            event.preventDefault()
            event.stopPropagation()
            return
          }
          if (event.key === 'Escape') {
            pendingEnter.cancel()
          }
          keyboardSelectionReveal.onKeyDownCapture(event)
          // Ctrl/Cmd chords include cmdk's Ctrl+N/J/P/K list navigation.
          if (!resultsReady && (RESULT_KEYS.has(event.key) || event.ctrlKey || event.metaKey)) {
            flushSync(revealResultsNow)
          }
        }
      }}
    >
      <CommandInput
        ref={controller.inputRef}
        variant="palette"
        placeholder={placeholder}
        truncatePlaceholder
        aria-label={scoped ? t('bots.palette.scopedLabel', 'Search bots') : placeholder}
        aria-describedby={botsEnabled && !scoped ? scopeHintId : undefined}
        value={controller.query}
        onCompositionStart={pendingEnter.cancel}
        onValueChange={(value) => {
          pendingEnter.cancel()
          controller.emojiInput.handleValueChange(value)
        }}
        onClick={(event) => controller.emojiInput.syncCursor(event.currentTarget)}
        onSelect={(event) => controller.emojiInput.syncCursor(event.currentTarget)}
        onKeyDown={(event) => {
          if (controller.emojiInput.handleKeyDown(event)) {
            return
          }
          if (
            !scoped &&
            controller.query === '' &&
            (event.key === 'ArrowRight' || event.key === 'ArrowLeft') &&
            !event.shiftKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey &&
            !event.nativeEvent.isComposing
          ) {
            handleResultTypeFilterChange(
              stepPaletteTypeFilter(
                controller.resultTypeFilter,
                event.key === 'ArrowRight' ? 1 : -1
              )
            )
            event.preventDefault()
            return
          }
          if (
            event.key === 'Tab' &&
            !event.shiftKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey &&
            !event.nativeEvent.isComposing &&
            filterMenuRef.current?.open()
          ) {
            event.preventDefault()
          }
        }}
        leading={
          scoped ? (
            <Button
              type="button"
              variant="hit-zone"
              size="inlineInherit"
              // Backspace is the keyboard path; Tab doesn't stop here.
              tabIndex={-1}
              onKeyDown={handlePaletteButtonKeyDown}
              aria-label={t('bots.palette.chipLabel', 'Bots, show everything')}
              className="mr-2 inline-flex shrink-0"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => controller.botScope.leaveBotScope('')}
            >
              <span className="inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-[12px] font-medium text-foreground hover:bg-accent/80">
                {t('bots.palette.chip', 'Bots')}
                <X className="size-3 text-muted-foreground" aria-hidden="true" />
              </span>
            </Button>
          ) : null
        }
        trailing={
          <div ref={controller.setDialogElementFromNode} className="shrink-0">
            <PaletteFilterMenu
              key={controller.openingKey}
              ref={filterMenuRef}
              model={controller.filterModel}
              filter={controller.filter}
              onFilterChange={handleFilterChange}
              onRequestInputFocus={controller.focusPaletteInput}
              portalContainer={controller.dialogElement}
              pausedReason={
                scoped
                  ? t('bots.palette.filtersPaused', 'Filters apply to workspaces, not bots')
                  : null
              }
            />
          </div>
        }
      />
      <WorkspaceEmojiSuggestionPopover
        anchorRef={controller.inputRef}
        open={controller.emojiInput.open}
        commandValue={controller.emojiInput.commandValue}
        heading={t('auto.components.new.workspace.SmartWorkspaceNameField.emoji', 'Emoji')}
        suggestions={controller.emojiInput.suggestions}
        onCommandValueChange={controller.emojiInput.onCommandValueChange}
        onSelect={controller.emojiInput.selectSuggestion}
        onOpenChange={(open) => !open && controller.emojiInput.close()}
        portalContainer={controller.dialogElement}
        side="bottom"
        contentClassName="w-80"
      />
      {botsEnabled && !scoped ? (
        <span id={scopeHintId} className="sr-only">
          {t('bots.palette.scopeHint', 'Type @ to show only bots')}
        </span>
      ) : null}
      {scoped ? null : (
        <WorktreeJumpPaletteTypeTabs
          value={controller.resultTypeFilter}
          onChange={handleResultTypeFilterChange}
        />
      )}
      {/* Paused while showing only bots, so nothing here can edit a filter that isn't applied. */}
      {scoped ? null : (
        <PaletteFilterChips
          model={controller.filterModel}
          filter={controller.filter}
          onFilterChange={(filter) => {
            handleFilterChange(filter)
            controller.focusPaletteInput()
          }}
        />
      )}
      <PaletteList
        visible={visible}
        ref={controller.listRef}
        aria-busy={showLoadingSkeleton || undefined}
        onPointerMoveCapture={keyboardSelectionReveal.onPointerSelection}
        onPointerDownCapture={keyboardSelectionReveal.onPointerSelection}
        onClickCapture={keyboardSelectionReveal.onPointerSelection}
        className="h-[min(calc(var(--cmdk-list-height,388px)+18px),420px,52vh)] max-h-[min(420px,52vh)]"
      >
        {/* The opening frame paints input + skeleton; results glide in once ready. */}
        {showLoadingSkeleton ? (
          <WorktreeJumpPaletteLoadingSkeleton />
        ) : noLocalResults && awaitingTaskResults ? null : noLocalResults ? (
          <CommandEmpty className="py-0">
            <PaletteState title={emptyState.title} subtitle={emptyState.subtitle} />
          </CommandEmpty>
        ) : (
          <>
            {controller.botScopeNote ? (
              <div className="mx-0.5 mt-2 px-3 py-1.5 text-[12px] text-muted-foreground">
                {controller.botScopeNote}
              </div>
            ) : null}
            {controller.listEntries.map((entry, index) => (
              <WorktreeJumpPaletteEntry
                key={controller.listEntryRenderKeys[index] ?? entry.id}
                entry={entry}
                renderKey={controller.listEntryRenderKeys[index] ?? entry.id}
                controller={controller}
              />
            ))}
          </>
        )}
        {!showLoadingSkeleton && (
          <WorktreeJumpPaletteTaskSearchStatus
            loading={controller.taskSearchLoading || awaitingTaskResults}
            failures={controller.taskSearchFailures}
            onRetry={() => {
              controller.retryTaskSearch()
              controller.focusPaletteInput()
            }}
          />
        )}
      </PaletteList>
      {includesSettings && (settingsStatus === 'slow' || settingsStatus === 'retrying') ? (
        <div className="mx-6 mb-2 text-xs text-muted-foreground" role="status">
          {t('onboarding.language.loadingSettings', 'Loading settings…')}
        </div>
      ) : null}
      {includesSettings && controller.settingsUnavailable ? (
        <div
          className="mx-6 mb-2 flex items-center justify-between gap-2 text-xs text-muted-foreground"
          role="status"
        >
          {settingsStatus === 'timed-out'
            ? t('worktreeJumpPalette.settingsSearchTimedOut', 'Settings search timed out')
            : t('worktreeJumpPalette.settingsSearchFailed', 'Settings could not be searched')}
          <PaletteRetryButton
            source={settingsStatus === 'timed-out' ? 'wait' : 'settings'}
            onRetry={() => {
              controller.setSettingsState('retrying')
              controller.focusPaletteInput()
            }}
          />
        </div>
      ) : null}
      <WorktreeJumpPaletteFooter
        modKey={modKey}
        showCreateHint={Boolean(pendingEnter.selectedTask)}
        scoped={scoped}
        botsEnabled={botsEnabled}
        showFilterHint={hasPaletteFilterChoices(controller.filterModel)}
      />
      <div aria-live="polite" className="sr-only">
        {showLoadingSkeleton ? (
          t('worktreeJumpPalette.loadingResults', 'Loading search results')
        ) : (
          <>
            {scoped
              ? t('bots.palette.scopedStatus', 'Showing only bots. {{count}} results found.', {
                  count: controller.selectableItems.filter((item) => item.type === 'extra').length,
                  defaultValue_one: 'Showing only bots. {{count}} result found.'
                })
              : null}
            {!scoped && controller.filterActive
              ? `${t('worktreeJumpPalette.filter.ariaActiveCount', 'Filter: {{count}} active.', {
                  count: getPaletteFilterSelectionCount(controller.filter),
                  defaultValue_one: 'Filter: {{count}} active.'
                })} `
              : ''}
            {/* The task status row announces the search while results may still come. */}
            {scoped || awaitingTaskResults
              ? null
              : controller.deferredQuery.trim()
                ? t(
                    'auto.components.WorktreeJumpPalette.resultsFound',
                    '{{count}} results found.',
                    {
                      count: resultCount,
                      defaultValue_one: '{{count}} result found.'
                    }
                  )
                : t(
                    'auto.components.WorktreeJumpPalette.itemsAvailable',
                    '{{count}} items available.',
                    {
                      count: resultCount,
                      defaultValue_one: '{{count}} item available.'
                    }
                  )}
            {controller.showCreateAction
              ? ` ${t('auto.components.WorktreeJumpPalette.createActionAvailable', 'Create worktree action available.')}`
              : ''}
          </>
        )}
      </div>
    </CommandDialog>
  )

  return (
    <TooltipProvider>
      <PaletteLiveStatusProvider active={controller.paletteStatusInputsActive}>
        {paletteDialog}
      </PaletteLiveStatusProvider>
    </TooltipProvider>
  )
}
