import { joinPath } from '@/lib/path'
import {
  getFileExplorerOperationOwner,
  getFileExplorerOperationRoute
} from '@/components/right-sidebar/file-explorer/navigation/file-explorer-operation-owner'
import { readFileExplorerDirectory } from '@/components/right-sidebar/file-explorer/tree/file-explorer-directory-listing'
import { readRuntimeFilePreview } from '@/runtime/files/reads/runtime-file-read-client'
import { writeRuntimeFile } from '@/runtime/files/mutations/runtime-file-mutation-client'
import { listRuntimeMarkdownDocuments } from '@/runtime/files/metadata/runtime-file-metadata-client'
import type { RendererRuntimeFilePreviewResult } from '@/runtime/files/reads/runtime-paged-file-read'
import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import {
  createUntitledMarkdownFile,
  type UntitledMarkdownFileInfo
} from '@/lib/editor/file-operations/create-untitled-markdown'
import type { DirEntry } from '../../../../../../shared/file-listing/directory-entry'
import type { MarkdownDocument } from '../../../../../../shared/file-listing/file-document'
import {
  assertFileWriteApplied,
  parseFileWriteResult
} from '../../../../../../shared/file-write/file-write-disk-precondition'

export type SidePanelDirListing =
  | { status: 'loading' }
  | { status: 'ready'; entries: readonly DirEntry[] }
  | { status: 'error'; message: string }

export type SidePanelFileRow = {
  path: string
  name: string
  depth: number
  isDirectory: boolean
  isSymlink?: boolean
  expanded: boolean
  loading: boolean
}

export function getSidePanelFileOperationContext(
  worktreeId: string,
  root: string
): RuntimeFileOperationArgs {
  const route = getFileExplorerOperationRoute(getFileExplorerOperationOwner(worktreeId))
  if (!route) {
    throw new Error('The workspace host is not available yet.')
  }
  return {
    target: route.target,
    worktreeId,
    worktreePath: root,
    connectionId: route.connectionId
  }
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
  return readRuntimeFilePreview(getSidePanelFileOperationContext(worktreeId, root), filePath, {
    kind: 'user-file'
  })
}

export async function writeSidePanelFile(
  worktreeId: string,
  root: string,
  filePath: string,
  content: string
): Promise<void> {
  const result = await writeRuntimeFile(
    getSidePanelFileOperationContext(worktreeId, root),
    filePath,
    content,
    { kind: 'user-file' }
  )
  assertFileWriteApplied(result)
}

export async function listSidePanelMarkdownDocuments(
  worktreeId: string,
  root: string
): Promise<MarkdownDocument[]> {
  return listRuntimeMarkdownDocuments(getSidePanelFileOperationContext(worktreeId, root), root)
}

export async function createSidePanelMarkdownFile(
  worktreeId: string,
  root: string
): Promise<UntitledMarkdownFileInfo> {
  const context = getSidePanelFileOperationContext(worktreeId, root)
  return createUntitledMarkdownFile(root, worktreeId, context.connectionId, context.target)
}

export async function readLocalUserMarkdownFile(filePath: string): Promise<string> {
  const result = await window.api.fs.readFile({
    filePath,
    access: { kind: 'user-file' }
  })
  if (result.isBinary) {
    throw new Error('This file cannot be edited as Markdown text.')
  }
  return result.content
}

export async function writeLocalUserMarkdownFile(filePath: string, content: string): Promise<void> {
  const result = parseFileWriteResult(
    await window.api.fs.writeFile({
      filePath,
      content,
      access: { kind: 'user-file' }
    })
  )
  assertFileWriteApplied(result)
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
        isSymlink: entry.isSymlink,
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

import type { DockZoneId } from '../../dock-zones/chat-dock-layout-state'

export type SidePanelFileTreePosition = 'auto' | 'left' | 'right'

export function resolveSidePanelFileTreePosition(
  position: string | undefined
): SidePanelFileTreePosition {
  return position === 'left' || position === 'right' ? position : 'auto'
}

export function resolveSidePanelFileTreeSide(
  position: SidePanelFileTreePosition | undefined,
  context?: { dockZone?: DockZoneId; expanded?: boolean }
): 'left' | 'right' {
  if (position === 'left' || position === 'right') {
    return position
  }
  if (
    context?.expanded ||
    !context?.dockZone ||
    context.dockZone === 'left' ||
    context.dockZone === 'top' ||
    context.dockZone === 'bottom'
  ) {
    return 'left'
  }
  return 'right'
}

const MARKDOWN_EXTENSIONS = new Set(['md', 'markdown', 'mdx', 'mdown'])

export function isMarkdownPath(path: string): boolean {
  return MARKDOWN_EXTENSIONS.has(path.split('.').pop()?.toLowerCase() ?? '')
}

export function formatSidePanelRelativeDir(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, '/')
  const lastSlash = normalized.lastIndexOf('/')
  if (lastSlash <= 0) {
    return ''
  }
  return normalized.slice(0, lastSlash).split('/').filter(Boolean).join(' / ')
}

export function sidePanelInlineInputInsertIndex(
  rows: readonly SidePanelFileRow[],
  parentPath: string,
  root: string
): number {
  if (parentPath === root) {
    return rows.length
  }
  const parentIndex = rows.findIndex((row) => row.path === parentPath)
  if (parentIndex === -1) {
    return rows.length
  }
  const parentDepth = rows[parentIndex].depth
  let index = parentIndex + 1
  while (index < rows.length && rows[index].depth > parentDepth) {
    index += 1
  }
  return index
}

export function rebaseSidePanelPath(currentPath: string, oldPath: string, newPath: string): string {
  if (currentPath === oldPath) {
    return newPath
  }
  const prefix = oldPath.endsWith('/') || oldPath.endsWith('\\') ? oldPath : `${oldPath}/`
  const winPrefix = oldPath.endsWith('\\') ? oldPath : `${oldPath}\\`
  if (currentPath.startsWith(prefix)) {
    return `${newPath}${currentPath.slice(oldPath.length)}`
  }
  if (currentPath.startsWith(winPrefix)) {
    return `${newPath}${currentPath.slice(oldPath.length)}`
  }
  return currentPath
}
