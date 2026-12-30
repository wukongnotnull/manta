import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CaretRight as ChevronRight,
  File,
  Folder,
  MagnifyingGlass,
  SpinnerGap as LoaderCircle
} from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import {
  readSidePanelDirectory,
  sidePanelFileRows,
  type SidePanelDirListing
} from './native-chat-side-panel-files'

export function NativeChatSidePanelFileTree({
  worktreeId,
  root,
  selectedPath,
  onOpenFile,
  fill,
  position = 'right',
  refreshKey = 0,
  collapseKey = 0,
  onExpandedCountChange
}: {
  worktreeId: string
  root: string
  selectedPath: string | null
  onOpenFile: (path: string) => void
  /** In a narrow panel the tree is shown alone and takes the whole width. */
  fill?: boolean
  /** Side of the split pane where the tree sits when not filling the panel. */
  position?: 'left' | 'right'
  /** Increment to reload the root listing (e.g. after creating a new file). */
  refreshKey?: number
  /** Increment to collapse all expanded folders without reloading the tree. */
  collapseKey?: number
  /** Reports how many folders are currently expanded so toolbar actions can reflect it. */
  onExpandedCountChange?: (count: number) => void
}): React.JSX.Element {
  const t = useTranslate()
  const showDotfiles = useAppStoreEntry('showDotfilesByWorktree', worktreeId) ?? true
  const [listings, setListings] = useState<Record<string, SidePanelDirListing>>({})
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const [filter, setFilter] = useState('')
  const prevCollapseKeyRef = useRef(collapseKey)

  const load = useCallback(
    (dirPath: string) => {
      setListings((current) => ({ ...current, [dirPath]: { status: 'loading' } }))
      readSidePanelDirectory(worktreeId, root, dirPath).then(
        (entries) =>
          setListings((current) => ({ ...current, [dirPath]: { status: 'ready', entries } })),
        (error: unknown) =>
          setListings((current) => ({
            ...current,
            [dirPath]: {
              status: 'error',
              message: error instanceof Error ? error.message : String(error)
            }
          }))
      )
    },
    [root, worktreeId]
  )

  useEffect(() => {
    setListings({})
    setExpanded(new Set())
    load(root)
  }, [load, refreshKey, root])

  useEffect(() => {
    if (prevCollapseKeyRef.current !== collapseKey) {
      prevCollapseKeyRef.current = collapseKey
      setExpanded(new Set())
    }
  }, [collapseKey])

  useEffect(() => {
    onExpandedCountChange?.(expanded.size)
  }, [expanded.size, onExpandedCountChange])

  const rows = useMemo(
    () => sidePanelFileRows(root, listings, expanded, filter, showDotfiles),
    [expanded, filter, listings, root, showDotfiles]
  )
  const rootListing = listings[root]

  const toggleFolder = (path: string): void => {
    const opening = !expanded.has(path)
    setExpanded((current) => {
      const next = new Set(current)
      if (opening) {
        next.add(path)
      } else {
        next.delete(path)
      }
      return next
    })
    if (opening && listings[path]?.status !== 'ready' && listings[path]?.status !== 'loading') {
      load(path)
    }
  }

  return (
    <div
      data-side-panel-file-tree-position={fill ? 'fill' : position}
      className={cn(
        'flex flex-col gap-1.5 border-chat-composer-border p-2',
        fill
          ? 'min-w-0 flex-1'
          : position === 'left'
            ? 'w-[220px] shrink-0 border-r'
            : 'w-[220px] shrink-0 border-l'
      )}
    >
      <div className="relative flex shrink-0 items-center">
        <MagnifyingGlass
          aria-hidden="true"
          className="pointer-events-none absolute left-2 size-3.5 text-chat-hint"
        />
        <input
          type="text"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder={t('components.native-chat.sidePanel.filterFiles', 'Filter files')}
          aria-label={t('components.native-chat.sidePanel.filterFiles', 'Filter files')}
          className="h-7 w-full rounded-lg border border-chat-composer-border bg-chat-composer-surface pr-2 pl-7 text-xs text-chat-foreground-strong outline-none placeholder:text-chat-hint focus-visible:border-chat-foreground-faint"
        />
      </div>
      <div
        role="tree"
        aria-label={t('components.native-chat.sidePanel.projectFiles', 'Project files')}
        className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-0.5 overflow-auto"
      >
        {rootListing?.status === 'error' ? (
          <p className="m-0 px-1.5 py-1 text-xs text-chat-hint">{rootListing.message}</p>
        ) : rootListing?.status !== 'ready' ? (
          <LoaderCircle className="m-2 size-3.5 animate-spin text-chat-hint" />
        ) : rows.length === 0 ? (
          <p className="m-0 px-1.5 py-1 text-xs text-chat-hint">
            {filter.trim()
              ? t('components.native-chat.sidePanel.noMatchingFiles', 'No matching files')
              : t('components.native-chat.sidePanel.emptyFolder', 'This folder is empty')}
          </p>
        ) : (
          rows.map((row) => (
            // oxlint-disable-next-line manta/shared-controls -- tree rows carry role=treeitem with aria-level/expanded tree semantics and fill composite file-tree chrome no shared button provides.
            <button
              key={row.path}
              type="button"
              role="treeitem"
              aria-level={row.depth + 1}
              aria-expanded={row.isDirectory ? row.expanded : undefined}
              aria-selected={row.path === selectedPath}
              title={row.name}
              className={cn(
                'flex h-7 w-full shrink-0 items-center gap-1.5 rounded-lg pr-1.5 text-left text-xs transition-colors',
                row.path === selectedPath
                  ? 'bg-chat-composer-border/40 text-chat-foreground-strong'
                  : 'text-chat-foreground hover:bg-chat-composer-border/25'
              )}
              style={{ paddingLeft: 6 + row.depth * 12 }}
              onClick={() => (row.isDirectory ? toggleFolder(row.path) : onOpenFile(row.path))}
            >
              {row.isDirectory ? (
                row.loading ? (
                  <LoaderCircle className="size-3 shrink-0 animate-spin text-chat-hint" />
                ) : (
                  <ChevronRight
                    className={cn(
                      'size-3 shrink-0 text-chat-hint transition-transform',
                      row.expanded && 'rotate-90'
                    )}
                  />
                )
              ) : (
                <span className="size-3 shrink-0" />
              )}
              {row.isDirectory ? (
                <Folder className="size-3.5 shrink-0 text-chat-hint" />
              ) : (
                <File className="size-3.5 shrink-0 text-chat-hint" />
              )}
              <span className="truncate">{row.name}</span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
