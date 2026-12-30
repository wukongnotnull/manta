import { useCallback, useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { MarkdownDocument } from '../../../../../../shared/file-listing/file-document'
import {
  listSidePanelMarkdownDocuments,
  readLocalUserMarkdownFile,
  readSidePanelFile,
  writeLocalUserMarkdownFile,
  writeSidePanelFile
} from '../files/native-chat-side-panel-files'

const SCRATCHPAD_STORAGE_KEY = 'manta.nativeChat.sidePanel.markdownScratchpad.v1'

export type SidePanelMarkdownTabMeta = {
  title: string
  path: string | null
  relativePath: string | null
  dirty: boolean
}

export type ActiveMarkdownDocument =
  | { kind: 'workspace'; filePath: string; relativePath: string; worktreeId: string }
  | { kind: 'local'; filePath: string; relativePath: string }
  | { kind: 'scratch'; id: string }

export type DocumentLoadState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'ready'; content: string }
  | { key: string; status: 'error'; message: string }

export function readMarkdownScratchpad(): string {
  try {
    return globalThis.localStorage?.getItem(SCRATCHPAD_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function writeMarkdownScratchpad(content: string): void {
  try {
    globalThis.localStorage?.setItem(SCRATCHPAD_STORAGE_KEY, content)
  } catch {
    // Storage can be full or unavailable; keep editing in memory.
  }
}

export function activeMarkdownDocumentKey(doc: ActiveMarkdownDocument): string {
  switch (doc.kind) {
    case 'workspace':
      return `workspace:${doc.worktreeId}:${doc.filePath}`
    case 'local':
      return `local:${doc.filePath}`
    case 'scratch':
      return `scratch:${doc.id}`
  }
}

export function useSidePanelMarkdownLoader({
  worktreeId,
  root,
  activeDoc,
  activeKey
}: {
  worktreeId: string | null
  root: string | null
  activeDoc: ActiveMarkdownDocument | null
  activeKey: string | null
}): {
  load: DocumentLoadState | null
  workspaceDocs: MarkdownDocument[]
  docsLoading: boolean
  refreshWorkspaceDocs: () => Promise<void>
  persistDocument: (nextContent: string) => Promise<void>
} {
  const t = useTranslate()
  const [load, setLoad] = useState<DocumentLoadState | null>(null)
  const [workspaceDocs, setWorkspaceDocs] = useState<MarkdownDocument[]>([])
  const [docsLoading, setDocsLoading] = useState(false)

  const refreshWorkspaceDocs = useCallback(async () => {
    if (!worktreeId || !root) {
      setWorkspaceDocs([])
      return
    }
    setDocsLoading(true)
    let docs: Awaited<ReturnType<typeof listSidePanelMarkdownDocuments>> = []
    try {
      docs = await listSidePanelMarkdownDocuments(worktreeId, root)
    } catch {
      docs = []
    }
    setWorkspaceDocs(docs)
    setDocsLoading(false)
  }, [root, worktreeId])

  useEffect(() => {
    void refreshWorkspaceDocs()
  }, [refreshWorkspaceDocs])

  useEffect(() => {
    if (!activeDoc || !activeKey) {
      setLoad(null)
      return
    }
    if (activeDoc.kind === 'scratch') {
      setLoad({ key: activeKey, status: 'ready', content: readMarkdownScratchpad() })
      return
    }
    let live = true
    setLoad({ key: activeKey, status: 'loading' })
    const readPromise =
      activeDoc.kind === 'workspace'
        ? worktreeId && root
          ? readSidePanelFile(worktreeId, root, activeDoc.filePath).then((file) => {
              if (file.isBinary) {
                throw new Error(
                  t(
                    'components.native-chat.sidePanel.binaryFile',
                    'This file can’t be shown as text.'
                  )
                )
              }
              return file.content
            })
          : Promise.reject(new Error('No workspace folder'))
        : readLocalUserMarkdownFile(activeDoc.filePath)

    readPromise.then(
      (content) => live && setLoad({ key: activeKey, status: 'ready', content }),
      (error: unknown) =>
        live &&
        setLoad({
          key: activeKey,
          status: 'error',
          message: error instanceof Error ? error.message : String(error)
        })
    )
    return () => {
      live = false
    }
  }, [activeDoc, activeKey, root, t, worktreeId])

  const persistDocument = useCallback(
    async (nextContent: string) => {
      if (!activeDoc) {
        return
      }
      if (activeDoc.kind === 'workspace') {
        if (!worktreeId || !root) {
          throw new Error('The workspace host is not available yet.')
        }
        await writeSidePanelFile(worktreeId, root, activeDoc.filePath, nextContent)
        return
      }
      if (activeDoc.kind === 'local') {
        await writeLocalUserMarkdownFile(activeDoc.filePath, nextContent)
      }
    },
    [activeDoc, root, worktreeId]
  )

  return { load, workspaceDocs, docsLoading, refreshWorkspaceDocs, persistDocument }
}
