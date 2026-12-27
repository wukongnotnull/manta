import { useEffect, useMemo } from 'react'
import { parseDiffFromFile, type FileDiffMetadata, type PostRenderPhase } from '@pierre/diffs'
import { FileDiff, WorkerPoolContext } from '@pierre/diffs/react'
import { SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import {
  NATIVE_CHAT_DIFF_BASE_OPTIONS,
  NATIVE_CHAT_DIFF_STYLE,
  labelRenderedDiff
} from '../../tools/diffs/native-chat-diff-render-style'
import {
  useNativeChatDiffHighlighterFailed,
  useNativeChatDiffHighlighterReady,
  useNativeChatDiffWorkerPool,
  warmNativeChatDiffHighlighter
} from '../../tools/diffs/native-chat-diff-worker-pool'

export type SidePanelDiffDisplay = {
  sideBySide: boolean
  wordWrap: boolean
  hideWhitespace: boolean
}

function buildDiff(
  path: string,
  oldPath: string | undefined,
  original: string,
  modified: string,
  hideWhitespace: boolean
): FileDiffMetadata | null {
  try {
    const diff = parseDiffFromFile(
      { name: oldPath ?? path, contents: original },
      { name: path, contents: modified },
      { preferredDiffLib: '@pierre/patches', ignoreWhitespace: hideWhitespace }
    )
    // Hidden whitespace or a mode-only change leaves no changed lines.
    return diff.hunks.some((hunk) => hunk.additionLines > 0 || hunk.deletionLines > 0) ? diff : null
  } catch {
    return null
  }
}

/** Loaded on first expand so the session page does not carry the diff library. */
export default function NativeChatSidePanelFileDiff({
  path,
  oldPath,
  original,
  modified,
  display
}: {
  path: string
  oldPath?: string
  original: string
  modified: string
  display: SidePanelDiffDisplay
}): React.JSX.Element {
  const t = useTranslate()
  const failed = useNativeChatDiffHighlighterFailed()
  const ready = useNativeChatDiffHighlighterReady()
  const diff = useMemo(
    () => buildDiff(path, oldPath, original, modified, display.hideWhitespace),
    [display.hideWhitespace, modified, oldPath, original, path]
  )
  const pool = useNativeChatDiffWorkerPool(ready && !failed ? (diff ?? undefined) : undefined)
  const gapLabel = t('components.native-chat.tool.diffGap', 'Lines not shown')
  const options = useMemo(
    () => ({
      ...NATIVE_CHAT_DIFF_BASE_OPTIONS,
      diffStyle: display.sideBySide ? ('split' as const) : ('unified' as const),
      overflow: display.wordWrap ? ('wrap' as const) : ('scroll' as const),
      onPostRender: (host: HTMLElement, _diff: unknown, phase: PostRenderPhase) =>
        labelRenderedDiff(host, phase, gapLabel)
    }),
    [display.sideBySide, display.wordWrap, gapLabel]
  )
  useEffect(() => warmNativeChatDiffHighlighter(path), [path])

  if (!diff) {
    return (
      <p className="m-0 px-4 py-2.5 text-xs text-chat-hint">
        {display.hideWhitespace
          ? t('components.native-chat.sidePanel.whitespaceOnly', 'Only whitespace changed.')
          : t('components.native-chat.sidePanel.noChanges', 'No changes')}
      </p>
    )
  }
  if (failed) {
    return (
      <p className="m-0 px-4 py-2.5 text-xs text-chat-hint">
        {t('components.native-chat.sidePanel.diffUnavailable', 'This diff can’t be shown here.')}
      </p>
    )
  }
  if (!ready) {
    return <LoaderCircle className="mx-4 my-2.5 size-3.5 animate-spin text-chat-hint" />
  }
  return (
    <div data-native-chat-code-content className="bg-chat-code-surface py-1">
      <WorkerPoolContext value={pool}>
        <FileDiff fileDiff={diff} options={options} style={NATIVE_CHAT_DIFF_STYLE} />
      </WorkerPoolContext>
    </div>
  )
}
