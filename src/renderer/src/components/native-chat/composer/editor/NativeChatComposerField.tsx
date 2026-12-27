import { NativeChatPromptEditor } from './NativeChatPromptEditor'
import { notifyNativeChatComposerState } from '../focus/native-chat-composer-mount'
import type { NativeChatComposerInput } from './native-chat-composer-input'
import { insertNativeChatSlashTrigger } from './native-chat-slash-trigger-insert'
import { useCallback, useId, useLayoutEffect, useMemo, useRef } from 'react'
import { flushSync } from 'react-dom'
import { cn } from '@/lib/class-names'
import { NativeChatComposerMenus } from '../pickers/NativeChatComposerMenus'
import { NativeChatComposerActions } from '../controls/NativeChatComposerActions'
import { NativeChatComposerNotices } from '../controls/NativeChatComposerNotices'
import { NativeChatReplyStrip } from '../reply/NativeChatReplyStrip'

import { useNativeChatComposerDraftUnsaved } from '../../drafts/use-native-chat-draft-unsaved'
import { useNativeChatComposerGlow } from '../../native-chat-composer-glow'
import { nativeChatComposerPlaceholder } from '../controls/native-chat-composer-placeholder'
import { useTranslate } from '@/i18n/use-translate'
import { useLatestHandler } from '@/lib/use-latest-handler'
import type { NativeChatComposerFieldProps } from '../../native-chat-composer-field-props'
import { imeComposedSegment } from '@/lib/text-input/ime/ime-composed-segment'
import {
  acceptNativeChatPromptSuggestion,
  insertNativeChatPromptSuggestion
} from './native-chat-prompt-suggestion-accept'
import { NativeChatPromptSuggestionBadge } from './NativeChatPromptSuggestionBadge'
import {
  NativeChatComposerAttachmentStrip,
  NativeChatComposerHeaderShell
} from './NativeChatComposerHeaderShell'
import { useNativeChatDockJoinedCard } from '../../pane/dock/native-chat-dock-joined-card'

function noop(): void {}

export type { NativeChatComposerFieldProps } from '../../native-chat-composer-field-props'

export function NativeChatComposerField({
  editSession,
  draftScopeKey,
  positionTarget,
  textareaRef,
  draft,
  disabled,
  hasPty,
  canSend,
  placeholderHint,
  idleHint,
  promptSuggestion,
  autocomplete,
  mentionFiles,
  activeSuggestion,
  notices,
  imageAttachments,
  numberImages = false,
  attachmentEnvironmentId,
  terminalHost,
  sendButtonDisabled,
  sendBlockedReason,
  sendPending = false,
  sendSurface,
  isWorking,
  hasDraft = false,
  alternateSend,
  isStopping = false,
  afterStop,
  attachDisabled,
  dictationDisabled,
  isDictating,
  isDictationHoldMode,
  imeEnterGesture,
  onDraftChange,
  onTextareaSelect,
  onKeyDown,
  onImeSettled,
  onPaste,
  pickerListboxId,
  onChoosePickerItem,
  onRetrySkills,
  onChooseMentionFile,
  onHoverMentionOption,
  onRemoveImageAttachment,
  onAttach,
  onDictationToggle,
  onDictationHoldStart,
  onDictationHoldEnd,
  onSend,
  steerPreview = null,
  steerInterrupts,
  onSteerPreview,
  onStop,
  sessionOptionsSurface,
  sessionOptionsSnapshot,
  contextUsage,
  sessionOptionsPickerRequest,
  harnessSwitch,
  goalMode,
  agent,
  launchPrompt,
  composerHeader,
  workspaceFooter,
  sideChat
}: NativeChatComposerFieldProps): React.JSX.Element {
  const t = useTranslate()
  // Save is disabled and so never focused: the box names why too, so Enter doing nothing is explained.
  const saveReasonId = useId()
  const saveReason = editSession && sendButtonDisabled ? editSession.saveBlockedReason : undefined
  const draftNotSaved = useNativeChatComposerDraftUnsaved(draftScopeKey)
  const glowing = useNativeChatComposerGlow(draftScopeKey)
  const optionCount =
    autocomplete.mode === 'slash'
      ? autocomplete.items.length
      : autocomplete.mode === 'mention'
        ? mentionFiles.files.length
        : 0
  // Value the IME started from, and whether a programmatic clear was dropped on top of it.
  const compositionBaseRef = useRef('')
  const imageRow = useMemo(() => imageAttachments.map(({ id }) => id), [imageAttachments])
  const droppedDraftClearRef = useRef(false)
  // Remember the editor’s last draft because chip node views can flushSync a render before its onChange publishes.
  const editorDraftRef = useRef<string | null>(null)

  const settleImeValue = (element: NativeChatComposerInput): void => {
    if (droppedDraftClearRef.current) {
      droppedDraftClearRef.current = false
      element.value = imeComposedSegment(compositionBaseRef.current, element.value)
    }
    onImeSettled(element)
  }

  // Why: stable identities let the memoized editor and actions skip the per-keystroke render (#35836).
  const editorChange = useLatestHandler((input: NativeChatComposerInput) => {
    const value = input.value
    editorDraftRef.current = value
    onDraftChange(value, input)
  })
  const editorSelect = useLatestHandler(onTextareaSelect)
  // An open picker takes Tab first; another mode's hint outranks the suggestion.
  const suggestion = autocomplete.mode === 'none' ? promptSuggestion : undefined
  const placeholderSuggestion =
    !launchPrompt && !editSession && !goalMode?.active && placeholderHint == null && !disabled
      ? suggestion
      : undefined
  // A disabled box already dims to half, so its hint keeps the faint tone.
  const showsIdleHint =
    idleHint != null &&
    !disabled &&
    !launchPrompt &&
    !editSession &&
    !goalMode?.active &&
    placeholderHint == null &&
    suggestion == null
  const editorKeyDownCapture = useLatestHandler((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      !imeEnterGesture.ownsKeyDown(event) &&
      !acceptNativeChatPromptSuggestion(
        event,
        placeholderSuggestion,
        textareaRef.current,
        imeEnterGesture.isComposing
      )
    ) {
      onKeyDown(event)
    }
  })
  const acceptSuggestion = useLatestHandler(() => {
    insertNativeChatPromptSuggestion(
      placeholderSuggestion,
      textareaRef.current,
      imeEnterGesture.isComposing
    )
  })
  const editorBlur = useLatestHandler(() => {
    const compositionWasActive = imeEnterGesture.isComposing()
    imeEnterGesture.reset()
    if (compositionWasActive) {
      settleImeValue(textareaRef.current!)
    }
    notifyNativeChatComposerState()
  })
  const editorCompositionStart = useLatestHandler(() => {
    if (imeEnterGesture.isComposing()) {
      imeEnterGesture.setComposing(false)
      // Settle the interrupted composition before the new one takes browser ownership.
      flushSync(() => settleImeValue(textareaRef.current!))
    }
    compositionBaseRef.current = textareaRef.current!.value
    imeEnterGesture.setComposing(true)
  })
  const editorCompositionEnd = useLatestHandler(() => {
    const compositionWasActive = imeEnterGesture.isComposing()
    imeEnterGesture.setComposing(false)
    if (compositionWasActive) {
      settleImeValue(textareaRef.current!)
    }
    notifyNativeChatComposerState()
  })
  const editorPaste = useLatestHandler(onPaste)
  const attach = useLatestHandler(onAttach)
  const insertSlash = useLatestHandler(() => insertNativeChatSlashTrigger(textareaRef.current))
  const dictationToggle = useLatestHandler(onDictationToggle)
  const dictationHoldStart = useLatestHandler(onDictationHoldStart)
  const dictationHoldEnd = useLatestHandler(onDictationHoldEnd)
  const send = useLatestHandler(onSend)
  const runSteerPreview = useLatestHandler(onSteerPreview ?? noop)
  const stop = useLatestHandler(onStop ?? noop)
  const exitGoalMode = useLatestHandler(goalMode?.exit ?? noop)

  // Browser owns the provisional value; React synchronizes drafts only between IME sessions.
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }
    if (imeEnterGesture.isComposing()) {
      // Remember async send clears during composition so sent text cannot leak into the next message; other drafts still yield to IME.
      droppedDraftClearRef.current =
        droppedDraftClearRef.current || (draft === '' && textarea.value !== '')
      return
    }
    droppedDraftClearRef.current = false
    if (draft !== editorDraftRef.current && textarea.value !== draft) {
      textarea.value = draft
    }
    editorDraftRef.current = draft
  }, [draft, imeEnterGesture, textareaRef])

  // Stable so the memoized option pickers keep their identity.
  const focusComposer = useCallback(() => textareaRef.current?.focus(), [textareaRef])
  // A launch prompt sits in a popover, so it takes the app's surface instead of the chat's.
  const launch = launchPrompt !== undefined
  // A queued-message edit sits inside its queue row, so it skips the dock's strip, gutter and column.
  const docked = !launch && !editSession
  const card = useRef<HTMLDivElement>(null)
  const joined = useNativeChatDockJoinedCard('composer')
  const joinedCard = docked ? joined : null
  const shellHeader = docked ? composerHeader : undefined

  return (
    <div
      data-composer-field={launch ? undefined : ''}
      className={cn(!launch && '@container/composer-field shrink-0', docked && 'bg-chat-pane')}
    >
      <div className={docked ? 'native-chat-composer-gutter pt-2 pb-4' : undefined}>
        <div
          className={cn('relative w-full', docked && 'mx-auto max-w-(--chat-content-max-width)')}
        >
          <NativeChatComposerMenus
            autocomplete={autocomplete}
            mention={mentionFiles}
            activeIndex={activeSuggestion}
            listboxId={pickerListboxId}
            onChooseItem={onChoosePickerItem}
            onRetrySkills={onRetrySkills}
            onChooseMention={onChooseMentionFile}
            onHoverMention={onHoverMentionOption}
          />
          <NativeChatComposerNotices
            notices={notices.map((notice) =>
              notice.onDismiss
                ? {
                    ...notice,
                    onDismiss: () => (notice.onDismiss?.(), textareaRef.current?.focus())
                  }
                : notice
            )}
            className="mb-1.5"
          />
          {joinedCard}
          <NativeChatComposerHeaderShell header={shellHeader} joined={joinedCard !== null}>
            <div
              ref={card}
              data-native-chat-dock-pinned={launch ? undefined : ''}
              className={cn(
                'group/composer',
                launch && 'flex flex-wrap items-start',
                shellHeader
                  ? null
                  : [
                      'border p-1.5',
                      launch ? 'rounded-xl' : editSession ? 'rounded-lg' : 'rounded-[20px]',
                      joinedCard !== null && 'rounded-t-none',
                      launch
                        ? 'border-border bg-field shadow-xs focus-within:border-input'
                        : 'native-chat-composer-card border-chat-composer-border bg-chat-composer-surface'
                    ],
                '[contain:paint]',
                glowing && 'native-chat-composer-glow'
              )}
            >
              <NativeChatReplyStrip scopeKey={draftScopeKey} agent={agent} onDone={focusComposer} />
              <NativeChatComposerAttachmentStrip
                attachments={imageAttachments}
                attachmentEnvironmentId={attachmentEnvironmentId}
                terminalHost={terminalHost}
                draftScopeKey={draftScopeKey}
                numberImages={numberImages}
                onRemove={onRemoveImageAttachment}
              />
              <div className={cn('group/suggestion relative', launch && 'min-w-0 flex-1')}>
                <NativeChatPromptEditor
                  scopeKey={draftScopeKey}
                  positionTarget={positionTarget}
                  imageRow={imageRow}
                  inputRef={textareaRef}
                  isComposing={imeEnterGesture.isComposing}
                  initialValue={draft}
                  disabled={disabled}
                  sideChat={sideChat}
                  onChange={editorChange}
                  onKeyDownCapture={editorKeyDownCapture}
                  onBlur={editorBlur}
                  onCompositionStart={editorCompositionStart}
                  onCompositionEnd={editorCompositionEnd}
                  onPasteCapture={editorPaste}
                  onSelect={editorSelect}
                  aria-expanded={autocomplete.mode !== 'none'}
                  aria-controls={autocomplete.mode !== 'none' ? pickerListboxId : undefined}
                  aria-describedby={saveReason ? saveReasonId : undefined}
                  aria-activedescendant={
                    optionCount > 0
                      ? `${pickerListboxId}-option-${Math.min(activeSuggestion, optionCount - 1)}`
                      : undefined
                  }
                  placeholder={
                    launchPrompt
                      ? launchPrompt.placeholder
                      : editSession
                        ? t('components.native-chat.queuedMessages.editMessage', 'Edit message')
                        : goalMode?.active
                          ? t(
                              'components.native-chat.goal.placeholder',
                              'Describe your goal, define measurable outcomes for best results'
                            )
                          : (placeholderHint ??
                            suggestion ??
                            idleHint ??
                            nativeChatComposerPlaceholder(hasPty, canSend, afterStop, t))
                  }
                  className={cn(
                    'w-full bg-transparent px-2 py-1 text-sm outline-none',
                    launch
                      ? 'min-h-7 max-h-[calc(6lh+0.5rem)] text-foreground placeholder:text-muted-foreground [&_p.is-editor-empty:only-child]:before:!h-auto [&_p.is-editor-empty:only-child]:before:w-full [&_p.is-editor-empty:only-child]:before:mr-[-100%]'
                      : [
                          editSession
                            ? 'max-h-[calc(8lh+0.5rem)]'
                            : imageAttachments.length > 0
                              ? 'max-h-[min(clamp(calc(8lh+0.5rem),calc(50cqh-var(--spacing)*25),calc(20lh+0.5rem)),max(3rem,calc(60cqh-var(--spacing)*42.5)))]'
                              : 'max-h-[min(clamp(calc(8lh+0.5rem),calc(50cqh-var(--spacing)*25),calc(20lh+0.5rem)),max(3rem,calc(60cqh-var(--spacing)*25)))]',
                          'text-chat-foreground-strong placeholder:text-chat-foreground-faint [[data-native-chat-dock-fit~=composer]_[data-native-chat-dock]:has([data-native-chat-question-card])_&]:max-h-[calc(3lh+0.5rem)]'
                        ],
                    !launch &&
                      !editSession &&
                      imageAttachments.length > 0 &&
                      '[[data-native-chat-dock-fit~=composer]_[data-native-chat-dock]:not(:has([data-native-chat-question-card]))_&]:max-h-[max(4.5rem,calc(3lh+0.5rem))]',
                    showsIdleHint && '[&_p.is-editor-empty:only-child]:before:!text-chat-hint',
                    !launch &&
                      (editSession
                        ? 'min-h-7 pointer-coarse:min-h-11'
                        : 'min-h-12 pointer-coarse:min-h-14'),
                    'overflow-y-auto scrollbar-sleek',
                    '[&[contenteditable=false]]:cursor-not-allowed [&[contenteditable=false]]:opacity-50'
                  )}
                />
                {placeholderSuggestion ? (
                  <NativeChatPromptSuggestionBadge
                    suggestion={placeholderSuggestion}
                    onAccept={acceptSuggestion}
                  />
                ) : null}
              </div>
              <div
                className={cn(
                  launch ? 'shrink-0' : 'flex flex-wrap items-center gap-2',
                  !launch && (shellHeader ? 'pt-2.5' : 'pt-0.5')
                )}
              >
                <NativeChatComposerActions
                  {...{
                    editSession,
                    attachDisabled,
                    dictationDisabled,
                    saveReasonId,
                    sendBlockedReason,
                    sendPending,
                    sendSurface,
                    draftNotSaved,
                    isWorking,
                    hasDraft,
                    alternateSend,
                    isStopping,
                    isDictating,
                    isDictationHoldMode,
                    steerPreview,
                    steerInterrupts,
                    sessionOptionsSurface,
                    sessionOptionsSnapshot,
                    contextUsage,
                    sessionOptionsPickerRequest,
                    harnessSwitch,
                    focusComposer
                  }}
                  sendDisabled={sendButtonDisabled}
                  onAttach={attach}
                  onInsertSlash={insertSlash}
                  onDictationToggle={dictationToggle}
                  onDictationHoldStart={dictationHoldStart}
                  onDictationHoldEnd={dictationHoldEnd}
                  onSend={send}
                  onSteerPreview={runSteerPreview}
                  onStop={onStop ? stop : undefined}
                  onExitGoalMode={goalMode?.active ? exitGoalMode : undefined}
                  launchPrompt={launch}
                  {...(agent ? { agent } : {})}
                />
              </div>
            </div>
          </NativeChatComposerHeaderShell>
          {workspaceFooter}
        </div>
      </div>
    </div>
  )
}
