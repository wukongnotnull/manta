import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { flushEditorFrames } from '@/components/editor/save/flush/editor-pending-flush'
import { sha256Hex } from '@/components/editor/save/bytes/editor-bytes-documents'
import type { CustomEditorBinaryDocument } from '@/components/editor/plugin-editors/plugin-custom-editor-host-types'
import { readRuntimeFileBytes } from '@/runtime/files/reads/runtime-paged-file-read'
import type { RuntimeFileReadArgs } from '@/runtime/files/runtime-file-client-types'
import { EMPTY_EDITOR_BUFFER_VIEW_INDEX } from '@/store/slices/editor/buffers/editor-buffer-views'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { CUSTOM_EDITOR_DOCUMENT_MAX_BYTES } from '../../../../../../shared/plugins/frames/plugin-custom-editor-bridge'

const AUTO_SAVE_DELAY_MS = 800

async function runBytesDocumentSave(
  work: () => Promise<boolean>,
  onFinish: () => void
): Promise<boolean> {
  try {
    return await work()
  } catch (error) {
    toast.error(error instanceof Error ? error.message : String(error))
    return false
  } finally {
    onFinish()
  }
}

export type SidePanelBytesLoadState =
  | { status: 'ok' }
  | { status: 'too_large'; size: number }
  | { status: 'unsupported' }
  | { status: 'error'; message: string }

export type SidePanelBytesDocumentController = {
  document: CustomEditorBinaryDocument | null
  loadState: SidePanelBytesLoadState
  isDirty: boolean
  saving: boolean
  justSaved: boolean
  handleBytesChange: (next: CustomEditorBinaryDocument) => void
  handleDirtyStateHint: (dirty: boolean) => void
  saveNow: () => Promise<boolean>
  retry: () => void
}

export function useSidePanelBytesDocument({
  fileId,
  fileType,
  byteSource,
  enabled,
  persist,
  onUserEdit
}: {
  fileId: string | null
  fileType: string
  byteSource: RuntimeFileReadArgs | null
  enabled: boolean
  persist: (bytes: Uint8Array, expectedSha256?: string) => Promise<void>
  onUserEdit?: () => void
}): SidePanelBytesDocumentController {
  const [saved, setSaved] = useState<CustomEditorBinaryDocument | null>(null)
  const [draft, setDraft] = useState<CustomEditorBinaryDocument | null>(null)
  const [dirtyHint, setDirtyHint] = useState(false)
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [loadState, setLoadState] = useState<SidePanelBytesLoadState>({ status: 'ok' })
  const [attempt, setAttempt] = useState(0)

  const activeFileIdRef = useRef(fileId)
  const savedSha256Ref = useRef<string | undefined>(undefined)
  const draftRef = useRef<CustomEditorBinaryDocument | null>(null)
  const savingRef = useRef(false)
  const persistRef = useRef(persist)
  const onUserEditRef = useRef(onUserEdit)
  const autoSaveTimerRef = useRef<number | null>(null)
  const justSavedTimerRef = useRef<number | null>(null)

  useEffect(() => {
    persistRef.current = persist
    onUserEditRef.current = onUserEdit
  })

  const autoSaveEnabled = useAppStoreKey(
    'settings',
    (settings) => settings?.editorAutoSave === true
  )

  const sessionKey = enabled && fileId ? `${fileId}\u0000${fileType}` : null
  const [prevSessionKey, setPrevSessionKey] = useState(sessionKey)
  if (prevSessionKey !== sessionKey) {
    setPrevSessionKey(sessionKey)
    setSaved(null)
    setDraft(null)
    setDirtyHint(false)
    setSaving(false)
    setJustSaved(false)
    setLoadState({ status: 'ok' })
    setAttempt(0)
  }

  useEffect(() => {
    activeFileIdRef.current = enabled ? fileId : null
    savedSha256Ref.current = undefined
    draftRef.current = null
    savingRef.current = false
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    if (justSavedTimerRef.current !== null) {
      window.clearTimeout(justSavedTimerRef.current)
      justSavedTimerRef.current = null
    }
  }, [enabled, fileId, sessionKey])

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

  useEffect(() => {
    if (!enabled || !fileId) {
      return
    }
    if (!byteSource) {
      setLoadState({ status: 'unsupported' })
      return
    }
    let cancelled = false
    readRuntimeFileBytes(byteSource, CUSTOM_EDITOR_DOCUMENT_MAX_BYTES)
      .then(async (read) => {
        if (cancelled) {
          return
        }
        if (read.kind === 'ok') {
          const sha256 = await sha256Hex(read.bytes)
          if (!cancelled) {
            savedSha256Ref.current = sha256
            setSaved({ bytes: read.bytes, fileType })
            setLoadState({ status: 'ok' })
          }
        } else if (read.kind === 'too_large') {
          setLoadState({ status: 'too_large', size: read.size })
        } else {
          setLoadState({ status: 'unsupported' })
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadState({
            status: 'error',
            message: error instanceof Error ? error.message : ''
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [attempt, byteSource, enabled, fileId, fileType])

  const handleBytesChange = useCallback((next: CustomEditorBinaryDocument) => {
    draftRef.current = next
    setDraft(next)
    setJustSaved(false)
    onUserEditRef.current?.()
  }, [])

  const handleDirtyStateHint = useCallback((dirty: boolean) => {
    setDirtyHint(dirty)
    if (dirty) {
      setJustSaved(false)
      onUserEditRef.current?.()
    }
  }, [])

  const saveNow = useCallback(async (): Promise<boolean> => {
    const capturedFileId = activeFileIdRef.current
    if (!enabled || !capturedFileId) {
      return false
    }
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    if (savingRef.current) {
      return false
    }
    savingRef.current = true
    setSaving(true)
    return runBytesDocumentSave(
      async () => {
        const flushed = await flushEditorFrames(EMPTY_EDITOR_BUFFER_VIEW_INDEX, capturedFileId)
        if (!flushed) {
          return false
        }
        const target = draftRef.current
        if (!target) {
          return true
        }
        await persistRef.current(target.bytes, savedSha256Ref.current)
        const nextSha = await sha256Hex(target.bytes)
        if (activeFileIdRef.current === capturedFileId) {
          savedSha256Ref.current = nextSha
          setSaved(target)
          if (draftRef.current === target) {
            draftRef.current = null
            setDraft(null)
            setDirtyHint(false)
          }
          setJustSaved(true)
          if (justSavedTimerRef.current !== null) {
            window.clearTimeout(justSavedTimerRef.current)
          }
          justSavedTimerRef.current = window.setTimeout(() => setJustSaved(false), 1500)
        }
        return true
      },
      () => {
        if (activeFileIdRef.current === capturedFileId) {
          setSaving(false)
        }
        savingRef.current = false
      }
    )
  }, [enabled])

  const isDirty = enabled && (draft !== null || dirtyHint)

  useEffect(() => {
    if (!autoSaveEnabled || !enabled || !isDirty || saving) {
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
  }, [autoSaveEnabled, draft, enabled, isDirty, saveNow, saving])

  const retry = useCallback(() => {
    setLoadState({ status: 'ok' })
    setAttempt((current) => current + 1)
  }, [])

  return {
    document: draft ?? saved,
    loadState,
    isDirty,
    saving,
    justSaved,
    handleBytesChange,
    handleDirtyStateHint,
    saveNow,
    retry
  }
}
