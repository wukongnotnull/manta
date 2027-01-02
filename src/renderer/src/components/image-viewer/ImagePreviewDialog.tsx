import { useState } from 'react'
import type { PanZoomSize } from '../../../../shared/document-preview/pan-zoom-view'
import { ImageViewer } from './ImageViewer'
import { ImageViewerShell } from './ImageViewerShell'
import {
  handleImageStepKey,
  imageViewerStep,
  type ImageNavigation,
  type ImageViewerStep
} from './image-viewer-keys'
import { usePopupViewport } from './use-popup-viewport'

type PreviewImage = {
  src: string | null | undefined
  size?: PanZoomSize | null
  title: string
  background?: string
  fallback?: React.ReactNode
  loadingFallback?: React.ReactNode
}

type ImagePreviewDialogProps = PreviewImage &
  ImageNavigation & {
    open: boolean
    onOpenChange: (open: boolean) => void
    busy?: boolean
    imageKey?: string
  }

export function ImagePreviewDialog({
  open,
  onOpenChange,
  busy,
  imageKey,
  position,
  onPrevious,
  onNext,
  ...image
}: ImagePreviewDialogProps): React.JSX.Element {
  const step = imageViewerStep({ position, onPrevious, onNext })
  return (
    <ImageViewerShell
      open={open}
      onOpenChange={onOpenChange}
      busy={busy}
      title={image.title}
      onKeyDown={(event) => handleImageStepKey(event, step)}
    >
      <PreviewBody
        key={imageKey ?? image.src ?? image.title}
        {...image}
        step={step}
        onClose={() => onOpenChange(false)}
        busy={busy}
      />
    </ImageViewerShell>
  )
}

function PreviewBody({
  src,
  size,
  title,
  background,
  fallback,
  loadingFallback,
  step,
  onClose,
  busy
}: PreviewImage & {
  step: ImageViewerStep | null
  onClose: () => void
  busy?: boolean
}): React.JSX.Element {
  const [decoded, setDecoded] = useState<{ src: string; size: PanZoomSize | null } | null>(null)
  const result = decoded?.src === src ? decoded : null
  const imageSrc = src && (!result || result.size) ? src : null
  const content = imageSrc ? (size ?? result?.size ?? null) : null
  const panZoom = usePopupViewport({ content, onClickOutsideContent: busy ? undefined : onClose })
  return (
    <ImageViewer
      variant="popup"
      src={imageSrc}
      size={content}
      title={title}
      panZoom={panZoom}
      background={background}
      fallback={fallback}
      loadingFallback={imageSrc && !result ? loadingFallback : null}
      onLoad={(event) => {
        const { naturalWidth: width, naturalHeight: height } = event.currentTarget
        if (imageSrc) {
          setDecoded({
            src: imageSrc,
            size: size ?? (width > 0 && height > 0 ? { width, height } : null)
          })
        }
      }}
      onError={() => imageSrc && setDecoded({ src: imageSrc, size: null })}
      onClose={onClose}
      toolbar={{
        step,
        zoomSteps: true,
        original: imageSrc && content ? { src: imageSrc, size: content, background } : null
      }}
    />
  )
}
