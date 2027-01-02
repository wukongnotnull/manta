import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ImageViewer } from '@/components/image-viewer/ImageViewer'
import { ImageViewerShell } from '@/components/image-viewer/ImageViewerShell'
import { imageViewerStep } from '@/components/image-viewer/image-viewer-keys'
import { usePopupViewport } from '@/components/image-viewer/use-popup-viewport'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useNativeChatImageFrame, useNotedImage } from '../images/native-chat-image-original'
import { copyableNativeChatImageSrc } from '../images/native-chat-image-copy'
import { nativeChatMediaLayers } from './native-chat-media-layers'
import {
  NativeChatMediaNotesHolder,
  NativeChatMediaRetry,
  NativeChatMediaTools
} from './NativeChatMediaViewerChrome'
import { useNativeChatNotesEditor } from './use-native-chat-notes-editor'
import type { NativeChatMediaViewerProps, ViewerActions } from './native-chat-media-viewer-props'
import { useNativeChatNotesDelivery } from './use-native-chat-notes-delivery'
import { nativeChatAnnotateReason, notePlacement } from './native-chat-notes-reasons'
import { useNativeChatMediaViewerLayout } from './use-native-chat-media-viewer-narrow'
import {
  useNativeChatVideoAnnotatingStill,
  useNativeChatVideoNotes
} from './video/use-native-chat-video-notes'
import { NativeChatVideoTransport } from './video/NativeChatVideoTransport'
import {
  useNativeChatMediaViewerFocus,
  useNativeChatMediaViewerFocusSession
} from './use-native-chat-media-viewer-focus'
import {
  focusNativeChatMediaViewportSoon,
  handleNativeChatMediaDialogKey,
  handleNativeChatMediaEscape,
  handleNativeChatMediaViewportKey
} from './native-chat-media-viewport-keys'

const NOOP = (): void => {}

export type { NativeChatMediaViewerProps } from './native-chat-media-viewer-props'

/** Full-window image viewer with notes: Annotate, numbered pins and boxes, and a Notes panel. */
export function NativeChatMediaViewer(props: NativeChatMediaViewerProps): React.JSX.Element | null {
  return props.open ? <ViewerDialogShell {...props} /> : null
}

function ViewerDialogShell(props: NativeChatMediaViewerProps): React.JSX.Element {
  const focusSession = useNativeChatMediaViewerFocusSession()
  const actionsRef = useRef<ViewerActions | null>(null)
  const mediaKey = props.imageKey ?? props.source.path ?? props.source.url ?? props.title
  const picture = useNativeChatImageFrame(mediaKey, props)
  const focusMedia = useCallback(() => actionsRef.current?.focusMedia(), [])
  const focusHandlers = useNativeChatMediaViewerFocus(
    focusSession,
    focusMedia,
    props.onCloseAutoFocus
  )

  return (
    <ImageViewerShell
      open={props.open}
      title={props.title}
      onOpenChange={props.onOpenChange}
      onRequestClose={() => void actionsRef.current?.close()}
      aria-describedby={props.gallery?.descriptionId}
      data-native-chat-image-gallery={props.gallery ? '' : undefined}
      data-native-chat-copy-image-src={picture.copySrc}
      {...focusHandlers}
      onInteractOutside={(event) => {
        props.onInteractOutside?.(event)
        if (event.defaultPrevented) {
          return
        }
        event.preventDefault()
        void actionsRef.current?.close()
      }}
      onEscapeKeyDown={(event) => actionsRef.current?.onEscapeKeyDown(event)}
      onKeyDown={(event) => actionsRef.current?.onKeyDown(event)}
    >
      <ViewerBody key={mediaKey} {...props} actionsRef={actionsRef} picture={picture} />
      {props.gallery?.liveContent}
    </ImageViewerShell>
  )
}

function ViewerBody({
  onOpenChange,
  refreshingSrc,
  validatedPreviewSrc: previewSrc,
  onRetryImage,
  onImageRejected,
  title,
  opener,
  initialNotes: notes,
  offset = 0,
  fallback,
  loadingFallback,
  toolbarActions,
  beforeAnnotate,
  annotatable = true,
  annotateHidden = false,
  startAnnotating = false,
  onPrevious,
  onNext,
  position,
  kind = 'image',
  onOpenInEditor,
  actionsRef,
  picture: { frame, src: currentSrc, imageFailed, stepped: animateSwap, onImageLoaded }
}: NativeChatMediaViewerProps & {
  actionsRef: React.RefObject<ViewerActions | null>
  picture: ReturnType<typeof useNativeChatImageFrame>
}): React.JSX.Element {
  const editor = useNativeChatNotesEditor({ notes, offset, imageSrc: frame?.src })
  const startWithNotes = Boolean(notes?.length) || (startAnnotating && annotatable)
  const [wantsAnnotating, setAnnotating] = useState(startWithNotes)
  const [panelHidden, setPanelHidden] = useState(false)
  const isVideo = kind === 'video'
  const pinned = useNotedImage(currentSrc, refreshingSrc, editor.imageSrc)
  const originalSrc = currentSrc ?? pinned ?? null
  // A preview can fill an empty viewer, never replace a decoded frame for this key.
  const src = editor.imageSrc ?? originalSrc ?? (frame ? null : (previewSrc ?? null))
  const layout = useNativeChatMediaViewerLayout(isVideo)
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null)
  // Set when the close or Clear prompt is answered: it goes on once the answered note is settled.
  const afterPrompt = useRef<'close' | 'clear' | null>(null)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const menuOpenAtPointerDownRef = useRef(false)
  const t = useTranslate()
  const video = useNativeChatVideoNotes({
    active: isVideo,
    src,
    editor,
    // A capture landing after annotating ended (Escape while it ran) places nothing.
    place: (mark, time) => void (annotating && place(mark, time)),
    showPanel: () => setPanelHidden(false)
  })
  const broken = src !== null && (isVideo ? video.player.broken : brokenSrc === src)
  const failed = !isVideo && (imageFailed || broken)
  const hasNotes = Boolean(editor.pending || editor.notes.length)
  const canReviewNotes = hasNotes || editor.canUndo
  const keepImage = canReviewNotes || editor.canRedo
  const showFrame = editor.imageSrc
    ? frame?.src === editor.imageSrc
    : !failed || keepImage || frame?.src === previewSrc
  const imageLoaded = showFrame ? frame : null
  const hasUsableOriginal = isVideo || imageLoaded?.src === originalSrc
  // History supplies the notice until recovery, even after Retry or Redo.
  if (!hasUsableOriginal && editor.status?.kind === 'removed') {
    editor.setStatus(null)
  }
  const hasDecoded = useRef(false)
  useLayoutEffect(() => {
    hasDecoded.current = Boolean(frame) || hasDecoded.current
    if (frame && !imageLoaded) {
      onImageLoaded(null)
    } else if (failed && !keepImage && !hasDecoded.current) {
      onImageRejected?.(broken ? 'decode' : 'unavailable')
    }
  }, [broken, failed, frame, imageLoaded, keepImage, onImageLoaded, onImageRejected])
  const loaded = isVideo ? video.loaded : imageLoaded
  // Phones view sent notes; making notes needs a pointer and a keyboard, so they get no Annotate.
  const phone = window.matchMedia('(pointer: coarse)').matches
  // A video's frames are screen captures, never larger than notes images: its size isn't checked.
  const allowNotes =
    annotatable &&
    (hasUsableOriginal || canReviewNotes || (wantsAnnotating && Boolean(imageLoaded) && !failed))
  const annotateReason =
    video.annotateReason ?? nativeChatAnnotateReason(t, allowNotes, imageLoaded?.size)
  const canAnnotate = annotateReason === null && Boolean(loaded) && !phone && !annotateHidden
  // An image too large to draw on, found once it loads, stays view-only even when opened to annotate.
  const annotating = wantsAnnotating && annotateReason === null
  const placing = annotating && hasUsableOriginal
  const placementReason =
    (canReviewNotes || annotating) && !hasUsableOriginal
      ? notePlacement.locked(t, hasNotes ? originalSrc : null, failed, editor.notes.length === 0)
      : undefined
  // Where the notes panel shows now: beside the picture (wide or compact), as a sheet, or not at all.
  const showNotes = annotating || editor.confirm || editor.status?.kind === 'error'
  const panelShown = !panelHidden && showNotes ? layout : null
  const notice = panelShown ? undefined : placementReason
  // Focus stays on the viewport for keyboard pan, zoom, stepping, and Escape.
  const focusMedia = useCallback(() => viewportRef.current?.focus({ preventScroll: true }), [])
  const resumeAnnotating = useCallback(() => setAnnotating(true), [])
  const showPanel = useCallback(() => setPanelHidden(false), [])
  const { close, resumeClose } = useNativeChatNotesDelivery({
    opener,
    loaded,
    editor,
    title,
    onOpenChange,
    showPanel,
    onRestored: resumeAnnotating
  })
  // A click outside closes through the same guard as Close, never dropping notes without a word.
  const handleScrimClick = useCallback((): void => {
    if (menuOpenAtPointerDownRef.current) {
      menuOpenAtPointerDownRef.current = false
      return
    }
    void close()
  }, [close])
  const fullPanZoom = usePopupViewport({
    content: loaded?.size ?? null,
    isVideo,
    annotating,
    onClickOutsideContent: !loaded ? undefined : annotating ? NOOP : handleScrimClick
  })
  // While a video is annotated it holds still and fitted.
  const still = useNativeChatVideoAnnotatingStill(isVideo && annotating, fullPanZoom, video.player)
  const { panZoom } = still
  const step = imageViewerStep({
    position,
    onPrevious,
    onNext,
    blockedReason: hasNotes
      ? t('components.native-chat.notes.stepBlocked', 'Close or clear notes to move between images')
      : null
  })

  useLayoutEffect(() => {
    if (animateSwap) {
      focusMedia()
    }
  }, [animateSwap, focusMedia])

  useEffect(() => {
    const action = afterPrompt.current
    // While Close holds the notes, an answered Clear waits for them to be released.
    if (action && !editor.hasUnadded && !editor.confirm && !editor.locked) {
      afterPrompt.current = null
      if (action === 'close') {
        void resumeClose()
      } else {
        editor.clear()
        viewportRef.current?.focus({ preventScroll: true })
      }
    }
  }, [resumeClose, editor])

  const finishAnnotating = useCallback((): void => {
    if (editor.hasUnadded) {
      setPanelHidden(false)
      editor.setConfirm({ reason: 'done' })
      return
    }
    editor.closeEditor()
    setAnnotating(false)
    focusMedia()
  }, [editor, focusMedia])
  const place: typeof editor.place = (mark, time) => {
    setPanelHidden(false)
    return editor.place(mark, time)
  }

  const startAnnotatingNow = (): void => {
    if (!canReviewNotes && beforeAnnotate && !beforeAnnotate()) {
      return
    }
    showPanel()
    setAnnotating(true)
    focusNativeChatMediaViewportSoon(viewportRef.current)
  }

  useLayoutEffect(() => {
    actionsRef.current = {
      focusMedia,
      close,
      onEscapeKeyDown: (event) =>
        handleNativeChatMediaEscape(event, {
          editor,
          annotating,
          showPanel,
          focusMedia,
          finishAnnotating,
          close: () => void close()
        }),
      onKeyDown: (event) =>
        handleNativeChatMediaDialogKey(event, {
          editor,
          annotating,
          canAnnotate,
          step,
          startAnnotating: startAnnotatingNow,
          finishAnnotating,
          togglePanel: () => setPanelHidden((hidden) => !hidden),
          togglePlay: video.togglePlay
        })
    }
  })

  const onPlace = isVideo ? video.placeOnFrame : placing ? place : NOOP
  const stepping = Boolean(step && !step.blockedReason && !annotating)
  const viewportKeys = { panZoom, stepping, annotating: placing, onPlace }

  const original =
    hasUsableOriginal && originalSrc && loaded ? { src: originalSrc, size: loaded.size } : null
  const { preload, ...layers } = nativeChatMediaLayers({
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
    loadingFallback,
    fallback,
    onOpenNote: (id) => {
      if (canAnnotate) {
        setAnnotating(true)
      }
      setPanelHidden(false)
      editor.open(id)
    }
  })
  return (
    <>
      {preload}
      <ImageViewer
        variant="popup"
        title={title}
        {...layers}
        size={loaded?.size ?? null}
        panZoom={panZoom}
        onClose={() => void close()}
        closeLabel={
          editor.notes.length > 0
            ? t('components.native-chat.notes.closeAndAdd', 'Close and add notes to message')
            : undefined
        }
        header={
          failed && onRetryImage ? (
            <NativeChatMediaRetry title={title} editor={editor} retryImage={onRetryImage} />
          ) : null
        }
        className={cn(
          panelShown === 'sheet' && !isVideo ? 'relative min-h-0 flex-1' : 'absolute inset-0',
          panelShown === 'wide' && 'right-[21.5rem]',
          panelShown === 'compact' && 'right-[260px]',
          panelShown === 'sheet' && isVideo && 'bottom-[54%]'
        )}
        onWheelCapture={still.onWheelCapture}
        viewportProps={{
          ref: viewportRef,
          'data-native-chat-media-viewport': '',
          'data-native-chat-copy-image-src': copyableNativeChatImageSrc(pinned),
          onPointerDownCapture: () => {
            menuOpenAtPointerDownRef.current = Boolean(
              document.querySelector('[data-native-chat-context-menu][data-state="open"]')
            )
          },
          role: placing ? 'application' : undefined,
          'aria-label': placing ? notePlacement.label(t) : (placementReason ?? title),
          onKeyDown: (event) => {
            if (handleNativeChatMediaViewportKey(event, viewportKeys)) {
              event.preventDefault()
              event.stopPropagation()
            }
          }
        }}
        hideCursor={annotating}
        animateSwap={animateSwap}
        toolbar={{
          step,
          dockArrows: annotating,
          aboveSheet: panelShown === 'sheet',
          zoomLockedReason: still.zoomLockedReason,
          transport: isVideo && loaded ? <NativeChatVideoTransport video={video} /> : null,
          notice: isVideo ? video.notice(annotating, panZoom.scale) : notice,
          original: isVideo ? undefined : original,
          downloadName: title,
          actions: annotating || hasNotes ? null : toolbarActions,
          tools: (
            <NativeChatMediaTools
              annotating={annotating}
              canAnnotate={canAnnotate}
              panelHidden={annotating && panelHidden}
              noteCount={editor.notes.length}
              annotateReason={annotateReason}
              annotateHidden={phone || annotateHidden}
              showNotesLabel={Boolean(notice) && !isVideo}
              onAnnotate={() => (annotating ? finishAnnotating() : startAnnotatingNow())}
              onShowNotes={() => setPanelHidden(false)}
              onOpenInEditor={onOpenInEditor ? () => void close(onOpenInEditor) : undefined}
            />
          )
        }}
      />
      {panelShown ? (
        <NativeChatMediaNotesHolder
          editor={editor}
          layout={panelShown}
          keepRemovalNotice={!hasUsableOriginal}
          placementReason={placementReason}
          onHide={() => setPanelHidden(true)}
          onConfirmed={(reason) => {
            if (reason === 'close' || reason === 'clear') {
              afterPrompt.current = reason
            } else if (reason === 'done') {
              setAnnotating(false)
            } else {
              focusMedia()
            }
          }}
          onEditorClosed={focusMedia}
        />
      ) : null}
    </>
  )
}
