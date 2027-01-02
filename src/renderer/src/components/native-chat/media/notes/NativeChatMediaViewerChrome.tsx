import { toast } from 'sonner'
import { Chat as MessageSquare, ArrowSquareOut as ExternalLink } from '@phosphor-icons/react'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import type { NativeChatMediaViewerLayout } from './use-native-chat-media-viewer-narrow'
import { NativeChatMediaNotesPanel } from './NativeChatMediaNotesPanel'
import { copyNativeChatNotesText } from './native-chat-notes-copy'
import { nativeChatNotesWithUnadded } from './use-native-chat-notes-delivery'
import { nativeChatNoteTimeDigits } from './native-chat-media-notes'
import type { NativeChatNotesEditor } from './use-native-chat-notes-editor'

export function NativeChatMediaRetry({
  title,
  retryImage,
  editor
}: {
  title: string
  retryImage: () => void
  editor: NativeChatNotesEditor
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      role="status"
      className="pointer-events-auto flex min-w-0 items-center gap-1 text-xs text-media-canvas-foreground"
    >
      <span className="truncate">
        {t('components.native-chat.imageGallery.loadFailed', "Couldn't load {{name}}", {
          name: title
        })}
      </span>
      <Button type="button" variant="media-tool" size="xs" onClick={retryImage}>
        {t('common.retry', 'Retry')}
      </Button>
      {editor.notes.length > 0 || editor.hasUnadded ? (
        <Button
          type="button"
          variant="media-tool"
          size="xs"
          onClick={async () => {
            if (await copyNativeChatNotesText(title, nativeChatNotesWithUnadded(editor))) {
              toast.success(t('components.native-chat.copyMessage.copied', 'Copied'))
            } else {
              toast.error(
                t('components.native-chat.notes.notesCopyFailed', 'Couldn’t copy the notes.')
              )
            }
          }}
        >
          {t('components.native-chat.notes.copyNotes', 'Copy notes')}
        </Button>
      ) : null}
    </div>
  )
}

function nativeChatOpenInEditorLabel(t: Translate, noteCount: number): string {
  return noteCount > 0
    ? t(
        'components.native-chat.notes.openInEditorAddsNotes',
        'Open in editor and add notes to message'
      )
    : t('components.native-chat.notes.openInEditor', 'Open in editor')
}

export function NativeChatMediaTools({
  annotating,
  canAnnotate,
  panelHidden,
  noteCount,
  annotateReason,
  annotateHidden,
  showNotesLabel,
  onAnnotate,
  onShowNotes,
  onOpenInEditor
}: {
  annotating: boolean
  canAnnotate: boolean
  panelHidden: boolean
  noteCount: number
  annotateReason: string | null
  annotateHidden: boolean
  showNotesLabel: boolean
  onAnnotate: () => void
  onShowNotes: () => void
  onOpenInEditor?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const annotateLabel = annotating
    ? t('components.native-chat.notes.done', 'Done')
    : canAnnotate && showNotesLabel
      ? t('components.native-chat.notes.title', 'Notes')
      : t('components.native-chat.notes.annotate', 'Annotate')

  return (
    <>
      {annotateHidden ? null : (
        <Button
          type="button"
          aria-label={annotateLabel}
          aria-keyshortcuts={annotating ? 'Escape' : 'C'}
          aria-pressed={annotating}
          aria-disabled={!canAnnotate}
          title={canAnnotate ? annotateLabel : (annotateReason ?? undefined)}
          onClick={() => canAnnotate && onAnnotate()}
          variant={annotating ? 'media-note' : 'media-dock-cta'}
          size="toolbar-responsive"
        >
          <MessageSquare aria-hidden className="size-3.5" />
          <span className="max-[480px]:hidden">{annotateLabel}</span>
          <ShortcutKeyCombo
            className="max-[480px]:hidden @max-[26rem]/dock:hidden"
            size="compact"
            keys={[annotating ? 'Esc' : 'C']}
            onFill={annotating}
          />
        </Button>
      )}
      {panelHidden ? (
        <Button
          type="button"
          onClick={onShowNotes}
          aria-label={t('components.native-chat.notes.showNotes', 'Show notes ({{count}})', {
            count: noteCount
          })}
          variant="media-dock-ghost"
          size="toolbar"
        >
          {t('components.native-chat.notes.title', 'Notes')}
          <span className="tabular-nums">{noteCount}</span>
        </Button>
      ) : null}
      {onOpenInEditor ? (
        <Button
          type="button"
          onClick={onOpenInEditor}
          aria-label={nativeChatOpenInEditorLabel(t, noteCount)}
          title={nativeChatOpenInEditorLabel(t, noteCount)}
          variant="media-dock-ghost"
          size="icon-toolbar"
        >
          <ExternalLink className="size-3.5" />
        </Button>
      ) : null}
    </>
  )
}

/** Positioned holder for the notes panel (right card on desktop, bottom sheet when narrow). */
export function NativeChatMediaNotesHolder({
  editor,
  layout,
  ...panel
}: Omit<
  React.ComponentProps<typeof NativeChatMediaNotesPanel>,
  'timeDigits' | 'narrow' | 'compact'
> & {
  /** Beside the media, slimmer and flush right beside a video in a mid-width window, or a sheet. */
  layout: NativeChatMediaViewerLayout
}): React.JSX.Element {
  const narrow = layout === 'sheet'
  const compact = layout === 'compact'
  return (
    <div
      className={cn(
        'z-10 flex',
        narrow
          ? 'relative mt-auto max-h-[54%] shrink-0 flex-col'
          : cn('absolute top-12 max-h-[calc(100%-6rem)]', compact ? 'right-0' : 'right-3')
      )}
    >
      <NativeChatMediaNotesPanel
        editor={editor}
        timeDigits={nativeChatNoteTimeDigits(editor.notes)}
        {...panel}
        narrow={narrow}
        compact={compact}
      />
    </div>
  )
}
