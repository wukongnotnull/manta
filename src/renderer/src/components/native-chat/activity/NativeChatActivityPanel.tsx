import { useContext, useEffect, useRef, useState } from 'react'
import {
  Brain,
  CaretRight as ChevronRight,
  FileText,
  Folder,
  GitBranch,
  Laptop,
  Shapes
} from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { appStoreActions } from '@/store/actions'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import type { NativeChatMessage } from '../../../../../shared/native-chat/native-chat-types'
import type {
  AgentJournalRenderItem,
  AgentJournalSubmission
} from '../../../../../shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionLatestTurn } from '../../../../../shared/agent-session/agent-session-wire'
import { DiffLineCounts } from '../../right-sidebar/source-control/listing/diff-line-counts'
import { useNativeChatChangedFileOpen } from '../files/use-native-chat-changed-file-open'
import { getRelativePathInsideRoot } from '@/lib/path'
import { useNativeChatFileOpen } from '../links/actions/native-chat-link-click-context'
import { nativeChatEditFileBaseName } from '../../../../../shared/native-chat/tools/native-chat-edit-model'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'
import {
  useNativeChatSessionOutputs,
  type NativeChatSessionOutputFile
} from './use-native-chat-session-outputs'

const OUTPUT_ROWS_COLLAPSED = 5

function ActivitySection({
  name,
  children
}: {
  name: string
  children: React.ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useState(true)
  return (
    <section aria-label={name} className="flex flex-col gap-2 pt-2 first:pt-0">
      {/* oxlint-disable-next-line manta/shared-controls -- disclosure header row on the chat surface uses chat tokens and composite chevron+label chrome no shared variant covers. */}
      <button
        type="button"
        aria-expanded={open}
        aria-label={name}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-left text-sm font-medium text-chat-foreground-strong select-none"
      >
        <ChevronRight
          className={`size-3 shrink-0 text-chat-hint transition-transform ${open ? 'rotate-90' : ''}`}
        />
        <span>{name}</span>
      </button>
      {open ? children : null}
    </section>
  )
}

function OutputFileRow({ file }: { file: NativeChatSessionOutputFile }): React.JSX.Element {
  const t = useTranslate()
  const openAction = useNativeChatChangedFileOpen(file.path, !file.deleted)
  const worktreePath = useNativeChatFileOpen()?.worktreePath ?? null
  const name = nativeChatEditFileBaseName(file.path)
  const shownPath = getRelativePathInsideRoot(file.path, worktreePath) ?? file.path
  const detail = shownPath.slice(0, -name.length)
  return (
    // oxlint-disable-next-line manta/shared-controls -- the output file row is a full-width composite list row (icon, name, truncated path) on chat tokens, not a shared button treatment.
    <button
      type="button"
      disabled={!openAction}
      title={openAction?.tooltip ?? file.path}
      onClick={openAction?.onOpen}
      className="flex min-w-0 items-center gap-2 text-left text-sm text-chat-foreground-strong hover:text-chat-foreground-faint disabled:cursor-default"
    >
      <FileText className="size-3.5 shrink-0 text-chat-hint" />
      <span className="min-w-0 flex-1 truncate" title={shownPath}>
        <span className="font-medium">{name}</span>
        {detail ? <span className="text-chat-hint"> · {detail}</span> : null}
      </span>
      {file.deleted ? (
        <span className="shrink-0 text-xs text-chat-hint">
          {t('components.native-chat.activity.deleted', 'Deleted')}
        </span>
      ) : null}
      <DiffLineCounts added={file.added} removed={file.removed} />
    </button>
  )
}

function OutputsSection({
  messages,
  journalItems,
  journalSubmissions,
  latestTurn
}: {
  messages: readonly NativeChatMessage[]
  journalItems: readonly AgentJournalRenderItem[] | undefined
  journalSubmissions: readonly AgentJournalSubmission[] | undefined
  latestTurn: AgentSessionLatestTurn | null | undefined
}): React.JSX.Element {
  const t = useTranslate()
  const outputs = useNativeChatSessionOutputs(
    messages,
    journalItems,
    journalSubmissions,
    latestTurn
  )
  const [showAll, setShowAll] = useState(false)
  const rows = showAll ? outputs : outputs.slice(0, OUTPUT_ROWS_COLLAPSED)
  return (
    <ActivitySection name={t('components.native-chat.activity.outputs', 'Outputs')}>
      {outputs.length === 0 ? (
        <p className="m-0 text-xs text-chat-hint">
          {t(
            'components.native-chat.activity.outputsEmpty',
            'Files the agent makes will show up here.'
          )}
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {rows.map((file) => (
            <OutputFileRow key={file.path} file={file} />
          ))}
          {outputs.length > OUTPUT_ROWS_COLLAPSED ? (
            // oxlint-disable-next-line manta/shared-controls -- chat-hint expander link uses chat-surface tokens shared link variants do not cover.
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="self-start text-xs text-chat-hint hover:text-chat-foreground-strong"
            >
              {showAll
                ? t('components.native-chat.activity.showLess', 'Show less')
                : t('components.native-chat.activity.showMore', 'Show more')}
            </button>
          ) : null}
        </div>
      )}
    </ActivitySection>
  )
}

function EnvironmentPlaceholderRow({
  icon,
  label,
  detail
}: {
  icon: React.ReactNode
  label: string
  detail?: string
}): React.JSX.Element {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm text-chat-foreground-strong">
      {icon}
      <span className="truncate font-medium">{label}</span>
      {detail ? <span className="truncate text-xs text-chat-hint">· {detail}</span> : null}
    </div>
  )
}

/** Display-only stand-in for the prototype's Environment rows; actions land with the feature. */
function EnvironmentSection({ worktreeId }: { worktreeId: string | null }): React.JSX.Element {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const branch =
    typeof worktree?.branch === 'string' && worktree.branch
      ? worktree.branch.replace(/^refs\/heads\//, '')
      : null
  return (
    <ActivitySection name={t('components.native-chat.activity.environment', 'Environment')}>
      <div className="flex flex-col gap-2">
        <EnvironmentPlaceholderRow
          icon={<Laptop className="size-3.5 shrink-0 text-chat-hint" />}
          label={t('components.native-chat.activity.local', 'Local')}
        />
        {worktree ? (
          <EnvironmentPlaceholderRow
            icon={<Folder className="size-3.5 shrink-0 text-chat-hint" />}
            label={worktree.displayName}
          />
        ) : null}
        {branch ? (
          <EnvironmentPlaceholderRow
            icon={<GitBranch className="size-3.5 shrink-0 text-chat-hint" />}
            label={branch}
          />
        ) : null}
        <div className="flex min-w-0 items-center gap-2 text-sm text-chat-hint">
          <FileText className="size-3.5 shrink-0" />
          <span>{t('components.native-chat.activity.instructions', 'Instructions')}</span>
        </div>
        <div className="flex min-w-0 items-center gap-2 text-sm text-chat-hint">
          <Brain className="size-3.5 shrink-0" />
          <span>{t('components.native-chat.activity.memory', 'Memory')}</span>
        </div>
      </div>
    </ActivitySection>
  )
}

function ChangesSection({ worktreeId }: { worktreeId: string | null }): React.JSX.Element {
  const t = useTranslate()
  const status = useAppStoreEntry('gitStatusByWorktree', worktreeId)
  const lineTotal = useAppStoreEntry('gitBranchLineTotalByWorktree', worktreeId)
  const fileCount = status?.length ?? 0
  const dockSessionKey = useContext(NativeChatViewTabContext)?.conversation ?? null
  const openSourceControl = (): void => {
    if (dockSessionKey) {
      appStoreActions.openChatDockKind(dockSessionKey, 'changes')
    }
  }
  return (
    <ActivitySection name={t('components.native-chat.activity.changes', 'Changes')}>
      {fileCount === 0 ? (
        <p className="m-0 text-xs text-chat-hint">
          {t('components.native-chat.activity.noChanges', 'No uncommitted changes')}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-sm text-chat-foreground-strong">
            {lineTotal ? (
              <DiffLineCounts added={lineTotal.added} removed={lineTotal.removed} />
            ) : null}
            <span className="text-xs text-chat-hint">
              {t('components.native-chat.activity.filesChanged', '{{count}} files', {
                count: fileCount
              })}
            </span>
          </div>
          {/* oxlint-disable-next-line manta/shared-controls -- chat-surface underline link uses chat tokens shared link variants do not cover. */}
          <button
            type="button"
            onClick={openSourceControl}
            className="self-start text-xs text-chat-foreground-strong underline hover:text-chat-foreground-faint"
          >
            {t('components.native-chat.activity.openSourceControl', 'Open Source Control')}
          </button>
        </div>
      )}
    </ActivitySection>
  )
}

/** The session's Outputs/Changes column, after the prototype's activity panel. */
export function NativeChatActivityPanel({
  messages,
  journalItems,
  journalSubmissions,
  latestTurn,
  worktreeId,
  floating = false,
  onDismiss
}: {
  messages: readonly NativeChatMessage[]
  journalItems: readonly AgentJournalRenderItem[] | undefined
  journalSubmissions: readonly AgentJournalSubmission[] | undefined
  latestTurn: AgentSessionLatestTurn | null | undefined
  worktreeId: string | null
  floating?: boolean
  onDismiss?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const asideRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!floating || !onDismiss) {
      return
    }
    const onPointerDown = (event: PointerEvent): void => {
      if (!(event.target instanceof Element)) {
        return
      }
      if (
        asideRef.current?.contains(event.target) ||
        event.target.closest(
          '[data-native-chat-activity-toggle], [role="menu"], [role="dialog"], [role="alertdialog"]'
        )
      ) {
        return
      }
      onDismiss()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') {
        return
      }
      if (document.querySelector('[role="menu"], [role="dialog"], [role="alertdialog"]')) {
        return
      }
      event.preventDefault()
      onDismiss()
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[data-native-chat-activity-toggle]')?.focus()
      )
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [floating, onDismiss])
  return (
    <aside
      ref={asideRef}
      aria-label={t('components.native-chat.activity.panel', 'Session activity')}
      data-floating={floating ? 'true' : undefined}
      className={cn(
        'scrollbar-sleek flex flex-col overflow-y-auto border-chat-composer-border bg-chat-canvas',
        floating
          ? 'absolute top-[calc(var(--orca-pane-title-height)+var(--spacing)*1.5)] right-1.5 z-40 w-fit max-w-[calc(100%-var(--spacing)*3)] max-h-[calc(100%-var(--orca-pane-title-height)-var(--spacing)*4)] gap-3 rounded-xl border p-4 shadow-floating'
          : 'w-[290px] shrink-0 gap-1 border-l px-4 pt-[calc(var(--orca-pane-title-height)+var(--spacing)*3)] pb-3'
      )}
    >
      {worktreeId ? <EnvironmentSection worktreeId={worktreeId} /> : null}
      <OutputsSection
        messages={messages}
        journalItems={journalItems}
        journalSubmissions={journalSubmissions}
        latestTurn={latestTurn}
      />
      {worktreeId ? <ChangesSection worktreeId={worktreeId} /> : null}
    </aside>
  )
}

/** Empty panel hint, after the prototype: shown when neither section has content. */
export function NativeChatActivityEmptyHint(): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col items-center px-8 pt-16 text-center">
      <Shapes className="mb-4 size-11 text-chat-hint" />
      <h2 className="m-0 text-sm font-medium text-chat-foreground-strong">
        {t('components.native-chat.activity.emptyTitle', 'Nothing here yet')}
      </h2>
      <p className="m-0 mt-1.5 text-sm leading-relaxed text-chat-hint">
        {t(
          'components.native-chat.activity.emptyBody',
          'Files agents make and tools they use will show up here.'
        )}
      </p>
    </div>
  )
}
