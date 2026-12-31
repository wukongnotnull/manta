// Room kept between a revealed target and the scroller's edge, so focus rings never clip.
const SETTINGS_REVEAL_EDGE_PADDING = 24
let navigationRevision = 0

export function settingsScrollInset(scroller: HTMLElement): number {
  return Number.parseFloat(scroller.style.scrollPaddingTop) || 0
}

export function cancelSettingsListReveal(): void {
  navigationRevision += 1
}

function findVerticalScroller(element: HTMLElement, boundary?: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node && node !== boundary; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node
    }
  }
  return null
}

/**
 * How far to scroll so the target shows with the edge padding around it. A target that fits the view
 * but not with full padding gets what room is left, so it is never cut off; one taller than the view
 * shows its top. Positions are relative to the scroller's top edge.
 */
export function settingsRevealDelta({
  targetTop,
  targetHeight,
  viewHeight
}: {
  targetTop: number
  targetHeight: number
  viewHeight: number
}): number {
  if (targetHeight > viewHeight) {
    return targetTop - SETTINGS_REVEAL_EDGE_PADDING
  }
  const padding = Math.min(SETTINGS_REVEAL_EDGE_PADDING, (viewHeight - targetHeight) / 2)
  if (targetTop < padding) {
    return targetTop - padding
  }
  return Math.max(0, targetTop + targetHeight - (viewHeight - padding))
}

// Reveal inside the capped list before measuring the target against the page.
export function revealInSettingsList(target: HTMLElement, boundary?: HTMLElement): void {
  for (
    let scroller = findVerticalScroller(target, boundary);
    scroller;
    scroller = findVerticalScroller(scroller, boundary)
  ) {
    const rect = target.getBoundingClientRect()
    const inset = settingsScrollInset(scroller)
    scroller.scrollTop += settingsRevealDelta({
      targetTop: rect.top - scroller.getBoundingClientRect().top - inset,
      targetHeight: rect.height,
      viewHeight: scroller.clientHeight - inset
    })
  }
}

export function syncSettingsScrollFade(scroller: HTMLElement): void {
  const above = scroller.scrollTop > 1
  const below = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1
  const fade = above && below ? 'both' : above ? 'top' : below ? 'bottom' : ''
  if (scroller.dataset.scrollFade !== fade) {
    if (fade) {
      scroller.dataset.scrollFade = fade
    } else {
      delete scroller.dataset.scrollFade
    }
  }
}

export function scheduleSettingsListReveal(
  target: () => HTMLElement | null,
  onSettled?: () => void
): number {
  const revision = navigationRevision
  return requestAnimationFrame(() => {
    onSettled?.()
    if (revision !== navigationRevision) {
      return
    }
    const element = target()
    if (element?.isConnected) {
      revealInSettingsList(element)
    }
  })
}
