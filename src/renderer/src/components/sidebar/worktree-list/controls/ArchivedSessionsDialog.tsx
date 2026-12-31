import { useEffect, useRef, useState } from 'react'
import { MagnifyingGlass, PushPin } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import {
  archiveKey,
  listArchivedSessions,
  subscribeToArchive,
  type ArchivedSession
} from '@/lib/agent-session/archive/session-archive-store'
import { restoreArchivedSession } from '@/lib/agent-session/archive/restore-archived-session'
import { selectExecutionHostDisplayLabel } from '@/runtime/hosts/display/execution-host-display-label'
import { useAppStoreFields } from '@/store/use-app-store-keys'

function ArchiveRow({
  entry,
  busy,
  onRestore
}: {
  entry: ArchivedSession
  busy: boolean
  onRestore: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const host = useAppStoreFields(
    [
      'settings',
      'runtimeEnvironments',
      'runtimeStatusByEnvironmentId',
      'sshTargetLabels',
      'removedSshTargetLabels',
      'sshStateByEnvironment'
    ],
    (state) => selectExecutionHostDisplayLabel(state, entry.hostId, { t })
  )
  const label = t('sidebar.sessionArchive.restore', 'Unarchive')
  const source = [entry.workspaceName, host].filter(Boolean).join(' · ')
  return (
    <li className="flex items-center gap-3 border-b border-border py-2.5 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-sm font-medium">
          <span className="truncate" title={entry.title}>
            {entry.title}
          </span>
          {entry.pinned && (
            <PushPin
              aria-label={t('sidebar.projectSessions.pinSession', 'Pin')}
              className="size-3 shrink-0 text-muted-foreground"
            />
          )}
        </div>
        <div className="truncate text-xs text-muted-foreground" title={source}>
          {source}
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={busy}
        aria-label={[label, entry.title].join(' ')}
        onClick={onRestore}
      >
        {label}
      </Button>
    </li>
  )
}

export default function ArchivedSessionsDialog({
  onClose
}: {
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [entries, setEntries] = useState(listArchivedSessions)
  const [busy, setBusy] = useState(false)
  useEffect(() => subscribeToArchive(() => setEntries(listArchivedSessions())), [])
  const search = t('sidebar.sessionArchive.search', 'Search by title')
  const needle = query.trim().toLowerCase()
  const matches = entries?.filter((item) => item.title.toLowerCase().includes(needle))
  async function restore(entry: ArchivedSession): Promise<void> {
    setBusy(true)
    const restored = await restoreArchivedSession(entry)
    setBusy(false)
    if (restored) {
      onClose()
    }
  }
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
        <div className="relative">
          <MagnifyingGlass
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            ref={input}
            type="search"
            variant="sidebarSearch"
            inset="leadingIcon"
            aria-label={search}
            placeholder={search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {matches?.length ? (
          <ul className="max-h-[50dvh] overflow-y-auto scrollbar-sleek" aria-busy={busy}>
            {matches.map((entry) => (
              <ArchiveRow
                key={archiveKey(entry)}
                entry={entry}
                busy={busy}
                onRestore={() => void restore(entry)}
              />
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground" role="status">
            {!entries
              ? t('sidebar.sessionArchive.readFailed', 'Could not load archived sessions.')
              : needle
                ? t('sidebar.sessionArchive.noMatch', 'No matching sessions')
                : t('sidebar.sessionArchive.empty', 'No archived sessions')}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
