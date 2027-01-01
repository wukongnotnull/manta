import { useId, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'
import { NativeChatMediaViewer } from '../../notes/NativeChatMediaViewer'
import {
  acquireLocalImageSrcLease,
  useLocalImageSrcResult
} from '@/components/editor/document-images/useLocalImageSrc'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatFileLinkContext } from '../../../links/actions/native-chat-file-link-context'
import { copyableNativeChatImageSrc, keepPreviewOpenForChatMenu } from '../native-chat-image-copy'
import { NativeChatImageActionsMenu } from '../NativeChatImageActionsMenu'
import type { NativeChatGalleryEntry } from './native-chat-image-gallery-capture'
import type { NativeChatGalleryCloseReason } from './NativeChatImageGallery'

type StepDirection = 'previous' | 'next'

export function NativeChatImageGalleryDialog({
  open,
  entry,
  position,
  count,
  announcement,
  fileLinkContext,
  onStep,
  onBlocked,
  onClose,
  onCloseAutoFocus
}: {
  open: boolean
  entry: NativeChatGalleryEntry
  /** Among images whose messages are still loaded. */
  position: number
  count: number
  /** Said once per step; a count that later shrinks is not announced again. */
  announcement: string
  fileLinkContext: NativeChatFileLinkContext | null
  onStep: (direction: StepDirection) => void
  onBlocked: () => void
  onClose: (reason: NativeChatGalleryCloseReason) => void
  onCloseAutoFocus: (event: Event) => void
}): React.JSX.Element {
  const t = useTranslate()
  const descriptionId = useId()
  const [menuOpen, setMenuOpen] = useState(false)
  const handingOff = useRef(false)
  const { image } = entry
  const local = open && image.source.kind === 'local' ? image.source : null
  const read = useLocalImageSrcResult(
    local?.rawSrc,
    local?.filePath ?? '',
    local?.connectionId,
    local?.runtimeContext,
    local?.access,
    undefined,
    image.validatedSrc
  )
  const readFailed = local !== null && read.status === 'failed'
  const original =
    image.source.kind === 'url' ? image.source.url : read.status === 'ready' ? read.src : undefined

  // Pin the next image before the previous one lets go: releasing can prune and revoke it.
  const lease = useRef<(() => void) | undefined>(undefined)
  useLayoutEffect(() => {
    const next = local
      ? acquireLocalImageSrcLease(
          local.rawSrc,
          local.filePath,
          local.connectionId,
          local.runtimeContext,
          local.access
        )
      : undefined
    const previous = lease.current
    lease.current = next
    previous?.()
  }, [local])
  useLayoutEffect(
    () => () => {
      lease.current?.()
      lease.current = undefined
    },
    []
  )

  const step = (direction: StepDirection): void => {
    setMenuOpen(false)
    onStep(direction)
  }
  const beforeAnnotate = (): boolean => {
    if (image.notes?.available()) {
      return true
    }
    toast(
      t(
        'components.native-chat.imageGallery.annotateUnavailable',
        'This image is no longer on screen. Close the preview and open it again to annotate.'
      )
    )
    return false
  }
  const help = t(
    'components.native-chat.imageGallery.scopeHelp',
    'Use ← or → to cycle through images. Reopen the preview to include new images.'
  )
  const error = image.label
    ? t('components.native-chat.imageGallery.loadFailed', "Couldn't load {{name}}", {
        name: image.label
      })
    : t('components.native-chat.composer.imageUnavailable', 'Preview unavailable')
  const liveContent = (
    <>
      <p id={descriptionId} className="sr-only">
        {t(
          'components.native-chat.imageGallery.description',
          'Images in this view: {{position}} of {{count}}. {{help}}',
          { position, count, help }
        )}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </>
  )

  return (
    <NativeChatMediaViewer
      open={open}
      onOpenChange={(next) => !next && onClose('user')}
      imageKey={entry.key}
      title={image.title}
      src={original ?? null}
      source={
        image.source.kind === 'url'
          ? { url: image.source.url }
          : { path: image.source.filePath, connectionId: image.source.connectionId ?? undefined }
      }
      opener={{ current: entry.trigger ?? null }}
      validatedSrc={image.validatedSrc}
      validatedPreviewSrc={read.src === image.validatedSrc ? read.src : undefined}
      refreshingSrc={original ? undefined : read.src}
      copySrc={copyableNativeChatImageSrc(original)}
      annotatable={Boolean(image.notes)}
      annotateHidden={!image.notes}
      beforeAnnotate={beforeAnnotate}
      offset={image.notes?.offset}
      imageFailed={readFailed}
      onRetryImage={read.cacheKey ? read.retry : undefined}
      onImageRejected={(reason) => {
        if (
          !readFailed &&
          (reason === 'unavailable' || (image.label !== undefined && !image.validatedSrc))
        ) {
          onBlocked()
        }
      }}
      fallback={
        read.cacheKey ? null : (
          <span role="status" className="text-sm text-media-canvas-foreground">
            {error}
          </span>
        )
      }
      loadingFallback={
        <span aria-busy="true" className="text-sm text-media-canvas-foreground">
          {t('components.native-chat.imageGallery.loading', 'Loading image…')}
        </span>
      }
      position={{ index: position - 1, count }}
      onPrevious={count > 1 ? () => step('previous') : undefined}
      onNext={count > 1 ? () => step('next') : undefined}
      gallery={{ descriptionId, liveContent }}
      onInteractOutside={keepPreviewOpenForChatMenu}
      onCloseAutoFocus={onCloseAutoFocus}
      toolbarActions={
        image.actions ? (
          <NativeChatImageActionsMenu
            href={image.actions.href}
            isFile={image.actions.isFile}
            fileLinkContext={fileLinkContext}
            open={menuOpen}
            onOpenChange={setMenuOpen}
            restoresFocus={() => !handingOff.current && open}
            onRun={(action) => {
              handingOff.current = true
              flushSync(() => {
                setMenuOpen(false)
                onClose('handoff')
              })
              void action.run()
            }}
          />
        ) : null
      }
    />
  )
}
