import { joinPath } from '@/lib/path'
import {
  getFileExplorerOperationOwner,
  getFileExplorerOperationRoute
} from '@/components/right-sidebar/file-explorer/navigation/file-explorer-operation-owner'
import { readFileExplorerDirectory } from '@/components/right-sidebar/file-explorer/tree/file-explorer-directory-listing'
import { readRuntimeFilePreview } from '@/runtime/files/reads/runtime-file-read-client'
import type { RendererRuntimeFilePreviewResult } from '@/runtime/files/reads/runtime-paged-file-read'
import type { DirEntry } from '../../../../../../shared/file-listing/directory-entry'

export type SidePanelDirListing =
  | { status: 'loading' }
  | { status: 'ready'; entries: readonly DirEntry[] }
  | { status: 'error'; message: string }

export type SidePanelFileRow = {
  path: string
  name: string
  depth: number
  isDirectory: boolean
  expanded: boolean
  loading: boolean
}

export function readSidePanelDirectory(
  worktreeId: string,
  root: string,
  dirPath: string
): Promise<readonly DirEntry[]> {
  return readFileExplorerDirectory(worktreeId, root, dirPath).then((listing) => listing.entries)
}

export async function readSidePanelFile(
  worktreeId: string,
  root: string,
  filePath: string
): Promise<RendererRuntimeFilePreviewResult> {
  const route = getFileExplorerOperationRoute(getFileExplorerOperationOwner(worktreeId))
  if (!route) {
    throw new Error('The workspace host is not available yet.')
  }
  return readRuntimeFilePreview(
    { target: route.target, worktreeId, worktreePath: root, connectionId: route.connectionId },
    filePath,
    { kind: 'user-file' }
  )
}

/**
 * Visible rows of the lazily listed tree. A filter searches every listed folder, expanded or not,
 * and keeps the folders that lead to a match open.
 */
export function sidePanelFileRows(
  root: string,
  listings: Readonly<Record<string, SidePanelDirListing>>,
  expanded: ReadonlySet<string>,
  filter: string,
  showDotfiles: boolean
): SidePanelFileRow[] {
  const query = filter.trim().toLowerCase()
  const rows: SidePanelFileRow[] = []
  const visit = (dirPath: string, depth: number): boolean => {
    const listing = listings[dirPath]
    if (listing?.status !== 'ready') {
      return false
    }
    let matched = false
    for (const entry of listing.entries) {
      if (!showDotfiles && entry.name.startsWith('.')) {
        continue
      }
      const path = joinPath(dirPath, entry.name)
      const selfMatch = query === '' || entry.name.toLowerCase().includes(query)
      const row: SidePanelFileRow = {
        path,
        name: entry.name,
        depth,
        isDirectory: entry.isDirectory,
        expanded: false,
        loading: false
      }
      const index = rows.length
      rows.push(row)
      if (!entry.isDirectory) {
        if (!selfMatch) {
          rows.pop()
        }
        matched ||= selfMatch
        continue
      }
      const open = query === '' ? expanded.has(path) : true
      const childMatch = open ? visit(path, depth + 1) : false
      if (query !== '' && !selfMatch && !childMatch) {
        rows.length = index
        continue
      }
      row.expanded = query === '' ? open : childMatch
      if (query !== '' && !childMatch) {
        rows.length = index + 1
      }
      row.loading = row.expanded && listings[path]?.status === 'loading'
      matched = true
    }
    return matched
  }
  visit(root, 0)
  return rows
}

const MARKDOWN_EXTENSIONS = new Set(['md', 'markdown', 'mdx', 'mdown'])

export function isMarkdownPath(path: string): boolean {
  return MARKDOWN_EXTENSIONS.has(path.split('.').pop()?.toLowerCase() ?? '')
}
