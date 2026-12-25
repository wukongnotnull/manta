import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { flushPendingEditorBuffer } from '@/components/editor/save/flush/editor-pending-flush'
import { EMPTY_EDITOR_BUFFER_VIEW_INDEX } from '@/store/slices/editor/buffers/editor-buffer-views'

const AUTO_SAVE_DELAY_MS = 800

export type SidePanelMarkdownDocumentController = {
  content: string
  isDirty: boolean
  saving: boolean
  justSaved: boolean
  saveError: string | null
  handleContentChange: (next: string) => void
  handleDirtyStateHint: (dirty: boolean) => void
  saveNow: (contentOverride?: string) => Promise<boolean>
}

export function useSidePanelMarkdownDocument({
  fileId,
  initialContent,
  canSave,
  persist,
  onUserEdit
}: {
  fileId: string | null
  initialContent: string | null
  canSave: boolean
  persist: (content: string) => Promise<void>
  onUserEdit?: () => void
}): SidePanelMarkdownDocumentController {
  const [draftContent, setDraftContent] = useState(initialContent ?? '')
  const [savedContent, setSavedContent] = useState(initialContent ?? '')
  const [dirtyHint, setDirtyHint] = useState(false)
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const latestContentRef = useRef(initialContent ?? '')
  const savedContentRef = useRef(initialContent ?? '')
  const activeFileIdRef = useRef(fileId)
  const savingRef = useRef(false)
  const persistRef = useRef(persist)
  const onUserEditRef = useRef(onUserEdit)
  const autoSaveTimerRef = useRef<number | null>(null)
  const justSavedTimerRef = useRef<number | null>(null)

  persistRef.current = persist
  onUserEditRef.current = onUserEdit

  const globalAutoSave = useAppStoreKey('settings', (settings) => settings?.editorAutoSave === true)
  const markdownAutoSave = useAppStoreKey(
    'settings',
    (settings) => settings?.markdownAutoSave !== false
  )
  const autoSaveEnabled = globalAutoSave || markdownAutoSave

  useEffect(() => {
    activeFileIdRef.current = fileId
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    if (justSavedTimerRef.current !== null) {
      window.clearTimeout(justSavedTimerRef.current)
      justSavedTimerRef.current = null
    }
    const next = initialContent ?? ''
    latestContentRef.current = next
    savedContentRef.current = next
    setDraftContent(next)
    setSavedContent(next)
    setDirtyHint(false)
    setSaving(false)
    savingRef.current = false
    setJustSaved(false)
    setSaveError(null)
  }, [fileId, initialContent])

  useEffect(
    () => () => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current)
      }
      if (justSavedTimerRef.current !== null) {
        window.clearTimeout(justSavedTimerRef.current)
      }
    },
    []
  )

  const handleContentChange = useCallback((next: string) => {
    latestContentRef.current = next
    setDraftContent(next)
    setSaveError(null)
    if (next !== savedContentRef.current) {
      setJustSaved(false)
      onUserEditRef.current?.()
    }
  }, [])

  const handleDirtyStateHint = useCallback((dirty: boolean) => {
    setDirtyHint(dirty)
    if (dirty) {
      setJustSaved(false)
      onUserEditRef.current?.()
    }
  }, [])

  const saveNow = useCallback(
    async (contentOverride?: string): Promise<boolean> => {
      const capturedFileId = activeFileIdRef.current
      if (!canSave || !capturedFileId) {
        return false
      }
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current)
        autoSaveTimerRef.current = null
      }
      if (contentOverride === undefined) {
        flushPendingEditorBuffer(EMPTY_EDITOR_BUFFER_VIEW_INDEX, capturedFileId)
      } else {
        latestContentRef.current = contentOverride
        setDraftContent(contentOverride)
      }
      const target = contentOverride ?? latestContentRef.current
      if (savingRef.current) {
        return false
      }
      savingRef.current = true
      setSaving(true)
      setSaveError(null)
      try {
        await persistRef.current(target)
        if (activeFileIdRef.current !== capturedFileId) {
          return true
        }
        savedContentRef.current = target
        setSavedContent(target)
        if (latestContentRef.current === target) {
          setDirtyHint(false)
        }
        setJustSaved(true)
        if (justSavedTimerRef.current !== null) {
          window.clearTimeout(justSavedTimerRef.current)
        }
        justSavedTimerRef.current = window.setTimeout(() => setJustSaved(false), 1500)
        return true
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (activeFileIdRef.current === capturedFileId) {
          setSaveError(message)
        }
        toast.error(message)
        return false
      } finally {
        if (activeFileIdRef.current === capturedFileId) {
          setSaving(false)
        }
        savingRef.current = false
      }
    },
    [canSave]
  )

  const isDirty = canSave && (draftContent !== savedContent || dirtyHint)

  useEffect(() => {
    if (!autoSaveEnabled || !canSave || !isDirty || saving) {
      return
    }
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current)
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null
      void saveNow()
    }, AUTO_SAVE_DELAY_MS)
    return () => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current)
        autoSaveTimerRef.current = null
      }
    }
  }, [autoSaveEnabled, canSave, draftContent, isDirty, saveNow, saving])

  return {
    content: draftContent,
    isDirty,
    saving,
    justSaved,
    saveError,
    handleContentChange,
    handleDirtyStateHint,
    saveNow
  }
}
