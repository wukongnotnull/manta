import { Copy, Download } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import {
  clipboardImageCopyErrorDescription,
  imageCopyFailedMessage
} from '@/lib/clipboard/images/clipboard-image-copy'
import { cn } from '@/lib/class-names'
import type { PanZoomSize } from '../../../../shared/document-preview/pan-zoom-view'
import { imageClipboardPngDataUrl } from './image-png-export'

export type ImageOriginal = {
  src: string
  size: PanZoomSize
  background?: string
}

export async function copyImageAsPng({ src, size, background }: ImageOriginal): Promise<void> {
  try {
    await window.api.ui.writeClipboardImage(
      await imageClipboardPngDataUrl(src, size, background ?? null)
    )
    toast.success(translate('components.imageViewer.copiedPng', 'Copied as PNG'))
  } catch (error) {
    toast.error(imageCopyFailedMessage(), {
      description: clipboardImageCopyErrorDescription(error)
    })
  }
}

export function ImageViewerFileActions({
  original,
  downloadName
}: {
  original: ImageOriginal | null
  downloadName?: string
}): React.JSX.Element {
  const t = useTranslate()
  const copyLabel =
    downloadName !== undefined
      ? t('components.imageViewer.copy', 'Copy image')
      : t('components.imageViewer.copyPng', 'Copy as PNG')
  const downloadLabel = t('components.imageViewer.download', 'Download')
  return (
    <>
      <Button
        type="button"
        onClick={() => original && void copyImageAsPng(original)}
        aria-disabled={!original}
        aria-label={copyLabel}
        title={copyLabel}
        variant="media-dock-ghost"
        size="icon-toolbar"
      >
        <Copy className="size-3.5" />
      </Button>
      {downloadName !== undefined ? (
        <Button
          asChild
          variant="media-dock-ghost"
          size="icon-toolbar"
          aria-disabled={!original}
          className={cn(!original && 'pointer-events-none')}
        >
          <a
            href={original?.src}
            download={downloadName}
            aria-label={downloadLabel}
            title={downloadLabel}
          >
            <Download className="size-3.5" />
          </a>
        </Button>
      ) : null}
    </>
  )
}
