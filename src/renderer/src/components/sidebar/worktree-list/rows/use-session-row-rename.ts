import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '@/store/index'

/** Inline rename draft state for a session row: commit on Enter/blur, revert on Escape. */
export function useSessionRowRename(primaryTitle: string, tabId: string) {
  const [editing, setEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState(primaryTitle)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) {
      setDraftTitle(primaryTitle)
    }
  }, [editing, primaryTitle])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const commitRename = (): void => {
    const trimmed = draftTitle.trim()
    setEditing(false)
    if (!trimmed || trimmed === primaryTitle) {
      setDraftTitle(primaryTitle)
      return
    }
    useAppStore.getState().setTabCustomTitle(tabId, trimmed)
  }

  const cancelRename = (): void => {
    setEditing(false)
    setDraftTitle(primaryTitle)
  }

  return { editing, setEditing, draftTitle, setDraftTitle, inputRef, commitRename, cancelRename }
}
