import { useRef } from 'react'
import { ArchivedSessionsPanel } from '@/components/session-archive/ArchivedSessionsPanel'
import { useTranslate } from '@/i18n/use-translate'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export default function ArchivedSessionsDialog({
  onClose
}: {
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const input = useRef<HTMLInputElement>(null)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent
        size="list"
        showCloseButton
        phoneSheet
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          input.current?.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>{t('sidebar.sessionArchive.title', 'Archived sessions')}</DialogTitle>
        </DialogHeader>
        <ArchivedSessionsPanel inputRef={input} onRestored={onClose} />
      </DialogContent>
    </Dialog>
  )
}
