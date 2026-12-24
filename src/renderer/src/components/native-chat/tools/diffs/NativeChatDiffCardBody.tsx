import { useEffect, useMemo } from 'react'
import type { PostRenderPhase } from '@pierre/diffs'
import { FileDiff, WorkerPoolContext } from '@pierre/diffs/react'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatEditFile } from '../../../../../../shared/native-chat/tools/native-chat-edit-model'
import { NativeChatDiffView } from './NativeChatDiffView'
import { nativeChatEditFileDiff } from './native-chat-edit-file-diff'
import {
  NATIVE_CHAT_DIFF_BASE_OPTIONS,
  NATIVE_CHAT_DIFF_STYLE,
  labelRenderedDiff
} from './native-chat-diff-render-style'
import {
  useNativeChatDiffHighlighterFailed,
  useNativeChatDiffHighlighterReady,
  useNativeChatDiffWorkerPool,
  warmNativeChatDiffHighlighter
} from './native-chat-diff-worker-pool'

/** Mounted only while a card is open, so collapsed cards build no diff and hold no workers. */
export default function NativeChatDiffCardBody({
  file
}: {
  file: NativeChatEditFile
}): React.JSX.Element | null {
  // A highlighter that cannot load (a stale or offline web client) would never draw the rows.
  const highlighterFailed = useNativeChatDiffHighlighterFailed()
  const converted = nativeChatEditFileDiff(file)
  const highlighterReady = useNativeChatDiffHighlighterReady()
  const ready = !highlighterFailed && highlighterReady
  const pool = useNativeChatDiffWorkerPool(ready ? converted?.diff : undefined)
  const t = useTranslate()
  const gapLabel = t('components.native-chat.tool.diffGap', 'Lines not shown')
  const options = useMemo(
    () => ({
      ...NATIVE_CHAT_DIFF_BASE_OPTIONS,
      disableLineNumbers: !converted?.showLineNumbers,
      onPostRender: (host: HTMLElement, _diff: unknown, phase: PostRenderPhase) =>
        labelRenderedDiff(host, phase, gapLabel)
    }),
    [converted?.showLineNumbers, gapLabel]
  )
  useEffect(() => warmNativeChatDiffHighlighter(file.path), [file.path])
  if (!converted) {
    return null
  }
  if (!ready) {
    return (
      <div className="ml-6 mt-1 max-h-72 overflow-auto scrollbar-sleek">
        <NativeChatDiffView
          lines={file.lines.map((line) =>
            line.kind === 'gap' ? { kind: 'meta', text: '⋯' } : { kind: line.kind, text: line.text }
          )}
        />
      </div>
    )
  }
  return (
    // Focusable so the rows can be scrolled from the keyboard.
    <div
      data-native-chat-code-content
      tabIndex={0}
      className="ml-6 mt-1 max-h-72 overflow-auto rounded-lg border border-chat-code-border bg-chat-code-surface py-1 scrollbar-sleek focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <WorkerPoolContext value={pool}>
        <FileDiff fileDiff={converted.diff} options={options} style={NATIVE_CHAT_DIFF_STYLE} />
      </WorkerPoolContext>
    </div>
  )
}
