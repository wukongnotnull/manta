import { PushPin as Pin, X, Archive } from '@phosphor-icons/react'

// Why the close button's own focus, not the tab's: focusing a pinned tab must not hide its pin.
const SHOW_CLOSE = 'group-hover:block group-has-[[data-tab-close-button]:focus-visible]:block'
const HIDE_PIN = 'group-hover:hidden group-has-[[data-tab-close-button]:focus-visible]:hidden'

/** A pinned tab's close button shows a pin at rest and × on tab hover or its own keyboard focus. */
export function TabCloseGlyph({
  isPinned,
  archive
}: {
  isPinned: boolean
  archive?: boolean
}): React.JSX.Element {
  const Glyph = archive ? Archive : X
  if (!isPinned) {
    return <Glyph className="w-3 h-3" />
  }
  return (
    <>
      <Pin className={`w-3 h-3 ${HIDE_PIN}`} />
      <Glyph className={`hidden w-3 h-3 ${SHOW_CLOSE}`} />
    </>
  )
}
