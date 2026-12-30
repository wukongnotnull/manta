import { createContext, useContext } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'

export type MarkdownTocPosition = 'auto' | 'left' | 'right'
export type MarkdownTocSide = 'left' | 'right'

export function resolveMarkdownTocPosition(position: string | undefined): MarkdownTocPosition {
  return position === 'left' || position === 'right' ? position : 'auto'
}

/**
 * Resolves the side of the Markdown TOC outline. In `auto` mode, if a companion file tree
 * is visible in the same side panel, place the outline on the opposite side so the document
 * stays centered between them rather than stacking both sidebars on one edge.
 */
export function resolveMarkdownTocSide(
  position: MarkdownTocPosition | undefined,
  context?: { fileTreeVisible?: boolean; fileTreeSide?: 'left' | 'right' }
): MarkdownTocSide {
  if (position === 'left' || position === 'right') {
    return position
  }
  if (context?.fileTreeVisible) {
    return context.fileTreeSide === 'left' ? 'right' : 'left'
  }
  return 'left'
}

/** Optional side override supplied by side-panel surfaces that also host a file tree. */
export const MarkdownTocSideContext = createContext<MarkdownTocSide | null>(null)

export function useResolvedMarkdownTocSide(): MarkdownTocSide {
  const override = useContext(MarkdownTocSideContext)
  const position = useAppStoreKey('settings', (settings) =>
    resolveMarkdownTocPosition(settings?.markdownTocPosition)
  )
  return override ?? resolveMarkdownTocSide(position)
}
