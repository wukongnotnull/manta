import { useCallback, useRef, useState } from 'react'
import { Copy, Check } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { toCodeClipboardText } from '@/lib/clipboard/clipboard-line-endings'

export function MarkdownCodeCopyButton({
  getText,
  inEditor = false
}: {
  getText: () => string
  inEditor?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const label = inEditor
    ? t('auto.components.editor.RichMarkdownCodeBlock.c72beafc0f', 'Copy code')
    : t('auto.components.editor.CodeBlockCopyButton.1f9f4def45', 'Copy code')
  const [copied, setCopied] = useState(false)
  const copiedResetTimerRef = useRef<number | null>(null)
  // Clipboard IPC may settle after unmount; do not start an orphan reset timer.
  const isMountedRef = useRef(false)

  const clearCopiedResetTimer = useCallback((): void => {
    if (copiedResetTimerRef.current !== null) {
      window.clearTimeout(copiedResetTimerRef.current)
      copiedResetTimerRef.current = null
    }
  }, [])

  const setCopyButtonRef = useCallback(
    (node: HTMLButtonElement | null) => {
      isMountedRef.current = node !== null
      if (node === null) {
        clearCopiedResetTimer()
      }
    },
    [clearCopiedResetTimer]
  )

  const handleCopy = (event: React.MouseEvent): void => {
    if (inEditor) {
      event.stopPropagation()
    }
    const text = getText()
    void window.api.ui
      .writeClipboardText(toCodeClipboardText(text))
      .then(() => {
        if (!isMountedRef.current) {
          return
        }
        clearCopiedResetTimer()
        setCopied(true)
        copiedResetTimerRef.current = window.setTimeout(() => {
          copiedResetTimerRef.current = null
          setCopied(false)
        }, 1500)
      })
      .catch(() => {
        // Clipboard permission failures must not disrupt the document.
      })
  }
  const iconSize = inEditor ? 'icon-xxs' : 'icon-xs'
  const labelSize = inEditor ? 'xxs' : 'xs'
  return (
    <span className="code-block-copy-btn" contentEditable={inEditor ? false : undefined}>
      <Button
        ref={setCopyButtonRef}
        type="button"
        variant="ghost-muted"
        size={copied ? labelSize : iconSize}
        onClick={handleCopy}
        aria-label={label}
        title={label}
      >
        {copied ? (
          <>
            <Check className="size-3.5" />
            {inEditor
              ? t('auto.components.editor.RichMarkdownCodeBlock.232d9ed853', 'Copied')
              : t('auto.components.editor.CodeBlockCopyButton.28921f5bf9', 'Copied')}
          </>
        ) : (
          <Copy className="size-3.5" />
        )}
      </Button>
    </span>
  )
}
