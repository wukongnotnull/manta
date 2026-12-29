import { FileText } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { getRelativePathInsideRoot } from '@/lib/path'
import { DiffLineCounts } from '../../right-sidebar/source-control/listing/diff-line-counts'
import { useNativeChatChangedFileOpen } from '../files/use-native-chat-changed-file-open'
import { useNativeChatFileOpen } from '../links/actions/native-chat-link-click-context'
import { nativeChatEditFileBaseName } from '../../../../../shared/native-chat/tools/native-chat-edit-model'
import type { NativeChatSessionOutputFile } from './use-native-chat-session-outputs'

function splitFileNameForMidTruncate(name: string): { stem: string; extension: string } {
  const dot = name.lastIndexOf('.')
  if (dot <= 0) {
    return { stem: name, extension: '' }
  }
  return { stem: name.slice(0, dot), extension: name.slice(dot) }
}

function MidTruncatedFileName({ name }: { name: string }): React.JSX.Element {
  const { stem, extension } = splitFileNameForMidTruncate(name)
  return (
    <span className="flex min-w-0 font-medium">
      <span className="min-w-0 truncate">{stem}</span>
      {extension ? <span className="shrink-0">{extension}</span> : null}
    </span>
  )
}

export function NativeChatActivityOutputFileRow({
  file
}: {
  file: NativeChatSessionOutputFile
}): React.JSX.Element {
  const t = useTranslate()
  const openAction = useNativeChatChangedFileOpen(file.path, !file.deleted)
  const worktreePath = useNativeChatFileOpen()?.worktreePath ?? null
  const name = nativeChatEditFileBaseName(file.path)
  const shownPath = getRelativePathInsideRoot(file.path, worktreePath) ?? file.path
  return (
    // oxlint-disable-next-line manta/shared-controls -- the output file row is a full-width composite list row (icon, name, truncated path) on chat tokens, not a shared button treatment.
    <button
      type="button"
      disabled={!openAction}
      title={openAction?.tooltip ?? file.path}
      onClick={openAction?.onOpen}
      className="flex min-h-5 min-w-0 items-center gap-2 rounded-md text-left text-footnote text-chat-foreground-strong hover:text-chat-foreground-faint focus-visible:shadow-control-focus disabled:cursor-default"
    >
      <FileText className="size-3.5 shrink-0 text-chat-hint" />
      <span className="flex min-w-0 flex-1 items-baseline" title={shownPath}>
        <MidTruncatedFileName name={name} />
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
