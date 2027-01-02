import { useLayoutEffect } from 'react'
import { holdLocalImageUrl } from '@/components/editor/document-images/local-image-cache-pinning'
import { NativeChatMediaMarks } from './NativeChatMediaMarks'
import type { NativeChatNoteMark } from './native-chat-media-notes'
import type { NativeChatNotesEditor } from './use-native-chat-notes-editor'
import type { useNativeChatVideoNotes } from './video/use-native-chat-video-notes'
import type { useNativeChatImageFrame } from '../images/native-chat-image-original'
import type { Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

// A refocus can retire the URL while only Undo or Redo still needs it.
function NoteImageLease({ src }: { src: string }): null {
  useLayoutEffect(() => holdLocalImageUrl(src), [src])
  return null
}

/** Reads the image's natural size off screen, so the viewer can lay it out and draw on it. */
function NativeChatMediaImageLoader({
  title,
  src,
  onLoaded,
  onError
}: {
  title: string
  src: string
  /** The file is missing or isn't an image: the viewer shows its fallback instead. */
  onError: () => void
  onLoaded: (loaded: { size: { width: number; height: number }; image: HTMLImageElement }) => void
}): React.JSX.Element {
  return (
    <img
      src={src}
      alt={title}
      className="hidden"
      onError={onError}
      onLoad={(event) => {
        const image = event.currentTarget
        if (image.naturalWidth > 0) {
          onLoaded({ image, size: { width: image.naturalWidth, height: image.naturalHeight } })
        }
      }}
    />
  )
}

type Picture = ReturnType<typeof useNativeChatImageFrame>

export function nativeChatMediaLayers({
  t,
  title,
  kind,
  src,
  broken,
  failed,
  imageLoaded,
  onImageLoaded,
  setBrokenSrc,
  video,
  editor,
  placing,
  onPlace,
  onOpenNote,
  loadingFallback,
  fallback
}: {
  t: Translate
  title: string
  kind: 'image' | 'video'
  src: string | null
  broken: boolean
  failed: boolean
  imageLoaded: Picture['frame']
  onImageLoaded: Picture['onImageLoaded']
  setBrokenSrc: (src: string | null) => void
  video: ReturnType<typeof useNativeChatVideoNotes>
  editor: NativeChatNotesEditor
  placing: boolean
  onPlace: (mark: NativeChatNoteMark) => void
  onOpenNote: (id: string) => void
  fallback?: React.ReactNode
  loadingFallback?: React.ReactNode
}) {
  const isVideo = kind === 'video'
  const shown = isVideo ? (broken ? null : src) : (imageLoaded?.src ?? null)
  const loading = !shown && (!src || /^https?:/i.test(src)) && !failed
  const { notes, pending } = editor
  const { onShownFrame } = video
  const shownPending = pending && (!isVideo || onShownFrame([pending]).length > 0) ? pending : null
  return {
    src: shown,
    preload: (
      <>
        {editor.imageSources.map((url) =>
          url.startsWith('blob:') ? <NoteImageLease key={url} src={url} /> : null
        )}
        {!isVideo && src && imageLoaded?.src !== src && !broken ? (
          <NativeChatMediaImageLoader
            key={src}
            title={title}
            src={src}
            onLoaded={({ size, image }) =>
              onImageLoaded({ src, size, frame: async () => ({ image, ...size }) })
            }
            onError={() => setBrokenSrc(src)}
          />
        ) : null}
      </>
    ),
    video:
      isVideo && shown ? (
        <video
          ref={video.picture.videoRef}
          src={shown}
          preload="metadata"
          playsInline
          aria-label={title}
          {...video.picture.videoProps}
          className={cn(
            'pointer-events-none size-full object-contain',
            !video.capturing && 'rounded-md shadow-floating'
          )}
        />
      ) : undefined,
    overlay: (
      <div ref={video.picture.layerRef} className="absolute inset-0">
        {!video.capturing ? (
          <NativeChatMediaMarks
            notes={isVideo ? onShownFrame(notes) : notes}
            pending={shownPending}
            selectedId={editor.editing?.id ?? pending?.id ?? null}
            annotating={placing}
            onPlace={onPlace}
            onOpen={onOpenNote}
            onMove={editor.move}
          />
        ) : null}
      </div>
    ),
    fallback:
      isVideo && broken ? (
        <span className="text-sm text-media-canvas-foreground">
          {t('components.native-chat.notes.videoUnavailable', 'This video can’t be played here.')}
        </span>
      ) : loading && loadingFallback ? (
        loadingFallback
      ) : !src || broken ? (
        fallback
      ) : null
  }
}
