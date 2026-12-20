import { memo } from 'react'
import { NativeChatSlackMirrorItem } from '../../slack-mirror/NativeChatSlackMirrorItem'
import { NativeChatAntigravityAuthChip } from '../../antigravity-auth/NativeChatAntigravityAuthChip'

// Trim to cap height so flex centering aligns glyphs with icons; clip x only to keep descenders.
const FOOTER_TEXT =
  'min-w-0 overflow-x-clip text-ellipsis text-2xs whitespace-nowrap [text-box:trim-both_cap_alphabetic]'

export const NativeChatComposerDetails = memo(function NativeChatComposerDetails({
  hidden
}: {
  hidden?: boolean
}): React.JSX.Element | null {
  if (hidden) {
    return null
  }
  return (
    <div
      data-native-chat-composer-footer-extras=""
      className="mt-1 flex h-5.5 shrink-0 min-w-0 items-center justify-end gap-2 px-3 text-2xs text-chat-foreground-faint empty:hidden"
    >
      <NativeChatSlackMirrorItem />
      <NativeChatAntigravityAuthChip textClassName={FOOTER_TEXT} />
    </div>
  )
})
