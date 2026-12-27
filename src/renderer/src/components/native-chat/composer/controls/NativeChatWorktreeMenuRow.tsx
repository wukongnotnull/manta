import { memo, useEffect, useRef, useState } from 'react'
import { Check, Copy, GitBranch, Pencil, Trash as Trash2 } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { getWorktreeGitIdentityDisplay } from '../../../../../../shared/worktree/row-display/git-identity-display'
import type { Worktree } from '../../../../../../shared/worktree/types'

async function renameWorktree(worktree: Worktree, displayName: string): Promise<boolean> {
  try {
    await useAppStore
      .getState()
      .updateWorktreeMeta(
        worktree.id,
        { displayName },
        worktree.hostId ? { executionHostId: worktree.hostId } : undefined
      )
    return true
  } catch {
    return false
  }
}

export const NativeChatWorktreeMenuRow = memo(function NativeChatWorktreeMenuRow({
  worktree,
  isCurrent,
  isExternal = false,
  onSelect,
  onDelete
}: {
  worktree: Worktree
  isCurrent: boolean
  isExternal?: boolean
  onSelect: (worktree: Worktree) => void
  onDelete: (worktree: Worktree) => void
}): React.JSX.Element {
  const t = useTranslate()
  const isDirty = (useAppStoreEntry('gitStatusByWorktree', worktree.id)?.length ?? 0) > 0
  const [editing, setEditing] = useState(false)
  const [draftName, setDraftName] = useState(worktree.displayName)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) {
      setDraftName(worktree.displayName)
    }
  }, [editing, worktree.displayName])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const identity = getWorktreeGitIdentityDisplay({ branch: worktree.branch, head: worktree.head })
  const branchText =
    identity?.kind === 'branch' ? identity.branchName : identity ? identity.shortHead : ''

  const commitRename = async (): Promise<void> => {
    const trimmed = draftName.trim()
    if (!trimmed || trimmed === worktree.displayName) {
      setEditing(false)
      setDraftName(worktree.displayName)
      return
    }
    setSaving(true)
    const renamed = await renameWorktree(worktree, trimmed)
    setSaving(false)
    if (renamed) {
      setEditing(false)
    } else {
      toast.error(
        t('components.native-chat.worktreeMenu.renameFailed', 'Could not rename worktree')
      )
    }
  }

  const copyPath = async (event: React.MouseEvent): Promise<void> => {
    event.stopPropagation()
    try {
      await window.api.ui.writeClipboardText(worktree.path)
      toast.success(t('components.native-chat.copyMessage.copied', 'Copied'))
    } catch {
      toast.error(t('components.native-chat.composerWorkspace.copyFailed', 'Failed to copy'))
    }
  }

  if (editing) {
    return (
      <div
        className="flex items-center gap-1.5 rounded-md bg-accent/60 px-2 py-1.5"
        onClick={(event) => event.stopPropagation()}
      >
        <Input
          ref={inputRef}
          density="compact"
          disabled={saving}
          value={draftName}
          onChange={(event) => setDraftName(event.target.value)}
          onKeyDown={(event) => {
            event.stopPropagation()
            if (event.key === 'Enter') {
              event.preventDefault()
              void commitRename()
            } else if (event.key === 'Escape') {
              event.preventDefault()
              setEditing(false)
              setDraftName(worktree.displayName)
            }
          }}
          onBlur={() => void commitRename()}
          className="h-6 flex-1"
        />
      </div>
    )
  }

  return (
    <div
      role="option"
      aria-selected={isCurrent}
      tabIndex={0}
      title={worktree.path}
      onClick={() => onSelect(worktree)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect(worktree)
        }
      }}
      className={cn(
        'group flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors outline-none select-none',
        isCurrent
          ? 'bg-accent/70 text-accent-foreground'
          : 'text-popover-foreground hover:bg-accent/50 focus-visible:bg-accent/50'
      )}
    >
      <span className="flex size-3.5 shrink-0 items-center justify-center text-foreground">
        {isCurrent ? <Check className="size-3.5" /> : null}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-medium">
            {worktree.isMainWorktree
              ? t('components.native-chat.composerWorkspace.mainCheckout', 'Main checkout')
              : worktree.displayName}
          </span>
          {worktree.isMainWorktree &&
          worktree.displayName &&
          worktree.displayName !== branchText ? (
            <span className="truncate text-3xs text-muted-foreground">
              ({worktree.displayName})
            </span>
          ) : null}
          {isExternal && !worktree.isMainWorktree ? (
            <span className="shrink-0 rounded bg-muted px-1 py-0.5 text-3xs font-medium leading-none text-muted-foreground">
              {t('components.native-chat.worktreeMenu.externalBadge', 'External')}
            </span>
          ) : null}
          {isDirty ? (
            <span
              className="size-1.5 shrink-0 rounded-full bg-status-warning-text"
              title={t('components.native-chat.worktreeMenu.hasChanges', 'Uncommitted changes')}
            />
          ) : null}
        </div>
        {branchText ? (
          <span className="inline-flex min-w-0 items-center gap-1 font-mono text-2xs text-muted-foreground">
            <GitBranch className="size-2.5 shrink-0" aria-hidden />
            <span className="truncate">{branchText}</span>
          </span>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        {isCurrent || isExternal ? (
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            className="size-5"
            title={t('components.native-chat.worktreeMenu.copyPath', 'Copy path')}
            aria-label={t('components.native-chat.worktreeMenu.copyPath', 'Copy path')}
            onClick={(event) => void copyPath(event)}
          >
            <Copy className="size-3" />
          </Button>
        ) : null}
        {!worktree.isMainWorktree ? (
          <>
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xs"
              className="size-5"
              title={t('components.native-chat.worktreeMenu.rename', 'Rename worktree')}
              aria-label={t('components.native-chat.worktreeMenu.rename', 'Rename worktree')}
              onClick={(event) => {
                event.stopPropagation()
                setEditing(true)
              }}
            >
              <Pencil className="size-3" />
            </Button>
            {!isExternal ? (
              <Button
                type="button"
                variant="ghost-muted-destructive"
                size="icon-xs"
                className="size-5"
                title={t('components.native-chat.worktreeMenu.delete', 'Delete worktree')}
                aria-label={t('components.native-chat.worktreeMenu.delete', 'Delete worktree')}
                onClick={(event) => {
                  event.stopPropagation()
                  onDelete(worktree)
                }}
              >
                <Trash2 className="size-3" />
              </Button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  )
})
