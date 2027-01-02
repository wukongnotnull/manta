import { DotsThree } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { AgentTypeIcon } from '@/components/agent/icons/agent-type-icon'
import { useDeleteOrcaChat } from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import {
  forgetArchive,
  watchArchiveChanges,
  isCurrentOnHost
} from '@/lib/agent-session/archive/host-archive-client'
import { useAllWorktrees } from '@/store/slices/worktrees/listing/use-worktree-catalog'
import { getResolvedExecutionHostIdForWorktree } from '@/lib/workspace/ownership/resolved-worktree-execution-host'
import { useAppStore } from '@/store'
import { deleteArchiveLog } from '@/lib/agent-session/archive/delete-archive'
import { toast } from 'sonner'
import { useEffect, useRef, useState } from 'react'
import { MagnifyingGlass, PushPin } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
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
  onRestore,
  onDelete,
  failed
}: {
  entry: ArchivedSession
  busy: boolean
  onRestore: (id?: string) => void
  onDelete: (removeOnly: boolean) => void
  failed?: 'gone' | 'workspace-missing'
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
  const label = t('sidebar.sessionArchive.restore', 'Restore')
  const workspaces = useAllWorktrees()
  const [target, setTarget] = useState('')
  const choices =
    failed === 'workspace-missing'
      ? workspaces.filter(
          (w) =>
            w.id !== entry.worktreeId &&
            getResolvedExecutionHostIdForWorktree(useAppStore.getState(), w.id) === entry.hostId
        )
      : []
  const locale = useIntlLocale()
  const time = new Date(entry.archivedAt).toLocaleString(locale, {
    dateStyle: 'short',
    timeStyle: 'short'
  })
  const source = [entry.project, entry.workspaceName, host].filter(Boolean).join(' · ')
  return (
    <li className="flex items-center gap-3 border-b border-border py-2.5 last:border-0">
      <AgentTypeIcon agentType={entry.agent} size={18} />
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
        <div className="text-xs text-muted-foreground">
          {time} ·{' '}
          {entry.automatic
            ? t('sidebar.sessionArchive.auto', 'Automatic')
            : t('sidebar.sessionArchive.manual', 'Manual')}
        </div>
        {choices.length > 0 ? (
          <Select value={target} onValueChange={setTarget}>
            <SelectTrigger className="mt-1 w-full">
              <SelectValue placeholder={t('sidebar.sessionArchive.choose', 'Choose workspace')} />
            </SelectTrigger>
            <SelectContent>
              {choices.map((w) => (
                <SelectItem key={w.id} value={w.id}>
                  {w.displayName || w.path}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={busy}
        aria-label={[label, entry.title].join(' ')}
        onClick={() => onRestore(target || undefined)}
      >
        {label}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon-sm"
            variant="ghost"
            disabled={busy}
            aria-label={t('sidebar.projectSessions.moreActions', 'More')}
          >
            <DotsThree />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {failed === 'gone' ? (
            <DropdownMenuItem onSelect={() => onDelete(true)}>
              {t('sidebar.sessionArchive.forget', 'Remove archive entry only')}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem variant="destructive" onSelect={() => onDelete(false)}>
            {t('sidebar.projectSessions.deleteSession', 'Delete session')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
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
  const [host, setHost] = useState('all')
  const [source, setSource] = useState('all')
  const [failed, setFailed] = useState<{ key: string; reason: 'gone' | 'workspace-missing' }>()
  const [offline, setOffline] = useState<string[]>([])
  const deleteChat = useDeleteOrcaChat()
  const confirm = useConfirmationDialog()
  const hosts = Array.from(new Set(entries?.map((entry) => entry.hostId)))
  useEffect(
    () =>
      watchArchiveChanges((ids) => {
        setOffline(ids)
        setEntries(listArchivedSessions())
      }),
    []
  )
  const search = t('sidebar.sessionArchive.search', 'Search by title or project')
  const needle = query.trim().toLowerCase()
  const matches = entries?.filter(
    (item) =>
      (host === 'all' || item.hostId === host) &&
      (source === 'all' || !!item.automatic === (source === 'automatic')) &&
      [item.title, item.workspaceName, item.project].join(' ').toLowerCase().includes(needle)
  )
  async function remove(entry: ArchivedSession, only: boolean) {
    setBusy(true)
    try {
      if (!(await isCurrentOnHost(entry))) {
        return
      }
      if (only) {
        const label = t('sidebar.sessionArchive.forget', 'Remove archive entry only')
        if (
          !(await confirm({
            title: label,
            description: entry.title,
            confirmLabel: label,
            initialFocus: 'cancel'
          }))
        ) {
          return
        }
      } else if (entry.kind === 'chat') {
        if (!(await deleteChat({ hostId: entry.hostId, sessionId: entry.sessionId }))) {
          return
        }
      } else {
        const label = t('sidebar.projectSessions.deleteSession', 'Delete session')
        if (
          !(await confirm({
            title: label,
            description: t(
              'sidebar.sessionArchive.deleteLog',
              'Delete the original transcript? This cannot be undone.'
            ),
            confirmLabel: label,
            confirmVariant: 'destructive',
            initialFocus: 'cancel'
          }))
        ) {
          return
        }
        if (await isCurrentOnHost(entry)) {
          await deleteArchiveLog(entry)
        }
      }
      if (only) {
        await forgetArchive(entry)
      }
    } catch {
      toast.error(
        t(
          'sidebar.sessionArchive.deleteFailed',
          'Could not delete the session. Its archive entry was kept.'
        )
      )
    } finally {
      setBusy(false)
    }
  }
  async function restore(entry: ArchivedSession, worktreeId?: string): Promise<void> {
    setBusy(true)
    const restored = await restoreArchivedSession(entry, worktreeId, (reason) =>
      setFailed({ key: archiveKey(entry), reason })
    )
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
        <div className="flex gap-2">
          <Select value={host} onValueChange={setHost}>
            <SelectTrigger className="min-w-0 flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('sidebar.sessionArchive.hosts', 'All hosts')}</SelectItem>
              {hosts.map((id) => (
                <SelectItem key={id} value={id}>
                  {selectExecutionHostDisplayLabel(useAppStore.getState(), id)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t('sidebar.sessionArchive.sources', 'All archive types')}
              </SelectItem>
              <SelectItem value="manual">{t('sidebar.sessionArchive.manual', 'Manual')}</SelectItem>
              <SelectItem value="automatic">
                {t('sidebar.sessionArchive.auto', 'Automatic')}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        {offline.some((id) => host === 'all' || id === host) ? (
          <p role="status" className="text-xs text-muted-foreground">
            {t('sidebar.sessionArchive.offline', 'Archive unavailable')}
          </p>
        ) : null}
        {matches?.length ? (
          <ul className="max-h-[50dvh] overflow-y-auto scrollbar-sleek" aria-busy={busy}>
            {matches.map((entry) => (
              <ArchiveRow
                key={archiveKey(entry)}
                entry={entry}
                busy={busy}
                failed={failed?.key === archiveKey(entry) ? failed.reason : undefined}
                onRestore={(id) => void restore(entry, id)}
                onDelete={(only) => void remove(entry, only)}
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
