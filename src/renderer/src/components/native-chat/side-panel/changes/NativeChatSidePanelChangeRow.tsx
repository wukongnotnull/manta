import { Suspense, useEffect, useState } from 'react'
import {
  ArrowUpRight,
  CaretDown as ChevronDown,
  CaretRight as ChevronRight,
  FileText,
  SpinnerGap as LoaderCircle,
  DotsThree as MoreHorizontal
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { basename, dirname } from '@/lib/path'
import type {
  GitBranchCompareSummary,
  GitDiffResult
} from '../../../../../../shared/git/diff/git-diff-compare-types'
import {
  readChangeDiff,
  type SidePanelChange,
  type SidePanelChangesTarget
} from './native-chat-side-panel-changes'
import { NativeChatSidePanelFileDiff } from './native-chat-side-panel-file-diff-preload'
import type { SidePanelDiffDisplay } from './NativeChatSidePanelFileDiff'

export function NativeChatSidePanelDiffCount({
  added,
  removed
}: {
  added: number
  removed: number
}): React.JSX.Element {
  return (
    <span className="text-xs whitespace-nowrap tabular-nums">
      <span className="text-chat-diff-added">+{added.toLocaleString('en-US')}</span>
      <span className="text-chat-diff-removed"> −{removed.toLocaleString('en-US')}</span>
    </span>
  )
}

type DiffLoad =
  | { status: 'loading' }
  | { status: 'ready'; result: GitDiffResult }
  | { status: 'error'; message: string }

function ChangeDiff({
  target,
  change,
  compare,
  display
}: {
  target: SidePanelChangesTarget
  change: SidePanelChange
  compare: GitBranchCompareSummary | null
  display: SidePanelDiffDisplay
}): React.JSX.Element {
  const t = useTranslate()
  const [load, setLoad] = useState<DiffLoad>({ status: 'loading' })
  useEffect(() => {
    let live = true
    // A refreshed listing keeps the old diff on screen until the new one arrives.
    setLoad((current) => (current.status === 'ready' ? current : { status: 'loading' }))
    readChangeDiff(target, change, compare).then(
      (result) => live && setLoad({ status: 'ready', result }),
      (error: unknown) =>
        live &&
        setLoad({
          status: 'error',
          message: error instanceof Error ? error.message : String(error)
        })
    )
    return () => {
      live = false
    }
  }, [target, change, compare])

  const spinner = <LoaderCircle className="mx-4 my-2.5 size-3.5 animate-spin text-chat-hint" />
  if (load.status === 'loading') {
    return spinner
  }
  if (load.status === 'error') {
    return <p className="m-0 px-4 py-2.5 text-xs text-chat-hint">{load.message}</p>
  }
  if (load.result.kind === 'binary') {
    return (
      <p className="m-0 px-4 py-2.5 text-xs text-chat-hint">
        {load.result.tooLarge || load.result.tooLargeForConnection
          ? t('components.native-chat.sidePanel.diffTooLarge', 'This file is too large to diff.')
          : t('components.native-chat.sidePanel.binaryDiff', 'Binary file changed.')}
      </p>
    )
  }
  return (
    <Suspense fallback={spinner}>
      <NativeChatSidePanelFileDiff
        path={change.path}
        oldPath={change.oldPath}
        original={load.result.originalContent}
        modified={load.result.modifiedContent}
        display={display}
      />
    </Suspense>
  )
}

export function NativeChatSidePanelChangeRow({
  target,
  change,
  compare,
  open,
  onToggle,
  display,
  onOpenFile
}: {
  target: SidePanelChangesTarget
  change: SidePanelChange
  compare: GitBranchCompareSummary | null
  open: boolean
  onToggle: () => void
  display: SidePanelDiffDisplay
  onOpenFile: (relativePath: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const name = basename(change.path)
  const dir = change.path.includes('/') ? dirname(change.path) : ''
  const openLabel = t('components.native-chat.sidePanel.openFile', 'Open file')
  const copy = (value: string) => () => {
    void window.api.ui.writeClipboardText(value).catch(() => {})
  }
  return (
    <div className="border-b border-chat-composer-border">
      <div className="flex h-9 items-center gap-2 overflow-hidden pr-1.5 pl-2">
        {/* oxlint-disable-next-line manta/shared-controls -- the change-row disclosure fills a composite file row (chevron, icon, name, diff counts) on chat tokens, not a shared button treatment. */}
        <button
          type="button"
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-left"
          onClick={onToggle}
          onPointerEnter={() => NativeChatSidePanelFileDiff.preload()}
        >
          {open ? (
            <ChevronDown className="size-3 shrink-0 text-chat-hint" />
          ) : (
            <ChevronRight className="size-3 shrink-0 text-chat-hint" />
          )}
          <FileText className="size-3.5 shrink-0 text-chat-hint" />
          <span
            className={cn(
              'text-sm whitespace-nowrap',
              change.isNew
                ? 'text-chat-diff-added'
                : change.isDeleted
                  ? 'text-chat-diff-removed line-through'
                  : 'text-chat-foreground-strong'
            )}
          >
            {name}
          </span>
          <span className="truncate text-xs text-chat-hint">{dir}</span>
        </button>
        {change.isNew ? (
          <span className="text-xs whitespace-nowrap text-chat-diff-added tabular-nums">
            A{change.added === undefined ? '' : ` +${change.added.toLocaleString('en-US')}`}
          </span>
        ) : change.added !== undefined && change.removed !== undefined ? (
          <NativeChatSidePanelDiffCount added={change.added} removed={change.removed} />
        ) : null}
        <Button
          type="button"
          variant="chat-tool"
          size="icon-xs"
          aria-label={openLabel}
          title={openLabel}
          disabled={change.isDeleted}
          onClick={() => onOpenFile(change.path)}
        >
          <ArrowUpRight className="size-3.5" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="icon-xs"
              aria-label={t('components.native-chat.sidePanel.moreActions', 'More actions')}
            >
              <MoreHorizontal className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={4} className="min-w-[180px]">
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                {t('components.native-chat.sidePanel.copy', 'Copy')}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem onSelect={copy(change.path)}>
                  {t('components.native-chat.sidePanel.copyPath', 'Copy path')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={copy(name)}>
                  {t('components.native-chat.sidePanel.copyFileName', 'Copy file name')}
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={change.isDeleted} onSelect={() => onOpenFile(change.path)}>
              {openLabel}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {open ? (
        <ChangeDiff target={target} change={change} compare={compare} display={display} />
      ) : null}
    </div>
  )
}
