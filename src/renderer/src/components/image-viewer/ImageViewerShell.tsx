import { useRef } from 'react'
import { useImagePreviewCloseShortcut } from '@/components/editor/viewer-viewport/use-image-preview-close-shortcut'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useAppStore } from '@/store'

type ImageViewerShellProps = Pick<
  React.ComponentProps<typeof DialogContent>,
  | 'onOpenAutoFocus'
  | 'onCloseAutoFocus'
  | 'onInteractOutside'
  | 'onEscapeKeyDown'
  | 'onKeyDown'
  | 'aria-describedby'
  | 'busy'
> & {
  open: boolean
  onOpenChange: (open: boolean) => void
  onRequestClose?: () => void
  title: string
  children: React.ReactNode
}

export function ImageViewerShell({
  open,
  onOpenChange,
  onRequestClose,
  title,
  busy,
  children,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: ImageViewerShellProps): React.JSX.Element {
  const opener = useRef<Element | null>(null)
  const close = onRequestClose ?? (() => onOpenChange(false))
  const ref = useImagePreviewCloseShortcut(close, open, busy)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        {...props}
        ref={ref}
        busy={busy}
        showCloseButton={false}
        surface="media-canvas"
        className="flex flex-col"
        onOpenAutoFocus={
          onOpenAutoFocus ??
          ((event) => {
            opener.current = document.activeElement
            if (event.currentTarget instanceof HTMLElement) {
              event.preventDefault()
              event.currentTarget.focus({ preventScroll: true })
            }
          })
        }
        onFocus={(event) => {
          // Radix returns focus to the dialog when a gallery step replaces the focused control.
          if (event.target === event.currentTarget) {
            event.currentTarget
              .querySelector<HTMLElement>('[data-image-viewport]')
              ?.focus({ preventScroll: true })
          }
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          if (event.defaultPrevented || onOpenAutoFocus) {
            return
          }
          event.preventDefault()
          const target = opener.current
          if (
            target instanceof HTMLElement &&
            target.isConnected &&
            useAppStore.getState().activeModal === 'none'
          ) {
            target.focus({ preventScroll: true })
          }
        }}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  )
}
