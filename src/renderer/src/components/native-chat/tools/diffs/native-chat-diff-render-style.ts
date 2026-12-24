import type { PostRenderPhase } from '@pierre/diffs'
import type { FileDiffOptions } from '@pierre/diffs/react'
import { NATIVE_CHAT_DIFF_RENDER_OPTIONS } from './native-chat-diff-worker-pool'

/** Shared by chat edit cards and the side panel's Changes tab. */
export const NATIVE_CHAT_DIFF_BASE_OPTIONS = {
  ...NATIVE_CHAT_DIFF_RENDER_OPTIONS,
  diffStyle: 'unified',
  overflow: 'wrap',
  disableFileHeader: true,
  hunkSeparators: 'simple',
  diffIndicators: 'classic',
  parseDiffOptions: { preferredDiffLib: '@pierre/patches' },
  // Rows take the chat's diff tints as they are; the library otherwise fades them toward the surface.
  unsafeCSS:
    '[data-line],[data-no-newline],[data-gutter-buffer],[data-column-number]{--mix-light:0%;--mix-dark:0%}'
} as const satisfies FileDiffOptions<undefined, undefined>

/** Chat tokens for the diff's shadow root; custom properties and color-scheme inherit across it. */
export const NATIVE_CHAT_DIFF_STYLE: React.CSSProperties & Record<`--${string}`, string> = {
  colorScheme: 'inherit',
  '--diffs-font-family': 'var(--chat-code-font-family, var(--font-mono))',
  '--diffs-header-font-family': 'inherit',
  '--diffs-font-size': 'var(--text-chat-code)',
  '--diffs-line-height': 'calc(var(--text-chat-code) * 1.625)',
  '--diffs-tab-size': '4',
  // The card box pads and paints the code surface; a second translucent layer inside would darken it.
  '--diffs-gap-block': '0px',
  '--diffs-light-bg': 'transparent',
  '--diffs-dark-bg': 'transparent',
  '--diffs-bg-context-override': 'transparent',
  '--diffs-bg-context-gutter-override': 'transparent',
  '--diffs-bg-buffer-override': 'transparent',
  '--diffs-bg-separator-override': 'var(--chat-code-border)',
  '--diffs-light': 'var(--chat-foreground)',
  '--diffs-dark': 'var(--chat-foreground)',
  '--diffs-fg-number-override': 'var(--chat-foreground-faint)',
  '--diffs-addition-color-override': 'var(--chat-diff-added)',
  '--diffs-deletion-color-override': 'var(--chat-diff-removed)',
  '--diffs-bg-addition-override': 'var(--diff-added-background)',
  '--diffs-bg-deletion-override': 'var(--diff-removed-background)',
  '--diffs-bg-addition-number-override': 'var(--diff-added-gutter)',
  '--diffs-bg-deletion-number-override': 'var(--diff-removed-gutter)',
  '--diffs-bg-addition-emphasis-override': 'var(--diff-added-emphasis)',
  '--diffs-bg-deletion-emphasis-override': 'var(--diff-removed-emphasis)'
}

/** Line numbers are decoration a screen reader would read ahead of the code; region breaks get the old row's label. */
export function labelRenderedDiff(
  host: HTMLElement,
  phase: PostRenderPhase,
  gapLabel: string
): void {
  const root = host.shadowRoot
  if (phase === 'unmount' || !root) {
    return
  }
  for (const gutter of root.querySelectorAll('[data-gutter]')) {
    gutter.setAttribute('aria-hidden', 'true')
  }
  for (const separator of root.querySelectorAll('[data-content] [data-separator]')) {
    separator.setAttribute('role', 'separator')
    separator.setAttribute('aria-label', gapLabel)
  }
}
