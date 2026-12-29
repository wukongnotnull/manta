import type { ITheme } from '@xterm/xterm'
import { probeComputedColor } from '../../../../../shared/color/browser-color-probe'
import { isTerminalBackgroundLight } from '../../../../../shared/terminal-themes/terminal-title-contrast'

function rgbToHex(r: number, g: number, b: number): string {
  const hex = (channel: number): string =>
    Math.max(0, Math.min(255, Math.round(channel)))
      .toString(16)
      .padStart(2, '0')
  return `#${hex(r)}${hex(g)}${hex(b)}`
}

function readRootCssTokenHex(token: string): string | null {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') {
    return null
  }
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  if (!value) {
    return null
  }
  const rgba = probeComputedColor(value)
  if (!rgba || rgba[3] < 0.99) {
    return null
  }
  return rgbToHex(rgba[0], rgba[1], rgba[2])
}

/** Resolves the side panel's `--chat-canvas` token to an opaque `#rrggbb` hex color. */
export function readSidePanelCanvasHex(): string | null {
  return readRootCssTokenHex('--chat-canvas')
}

/** Aligns a terminal theme's background and ink with the chat/side-panel surface when both share light/dark polarity. */
export function matchSidePanelCanvasBackground(
  theme: ITheme | null,
  forcedColors: boolean
): ITheme | null {
  if (!theme || forcedColors || !theme.background) {
    return theme
  }
  const canvasHex = readSidePanelCanvasHex()
  if (!canvasHex) {
    return theme
  }
  if (isTerminalBackgroundLight(theme.background) !== isTerminalBackgroundLight(canvasHex)) {
    return theme
  }
  const inkHex = readRootCssTokenHex('--chat-foreground')
  const bgChanged = theme.background.toLowerCase() !== canvasHex
  const fgChanged =
    inkHex !== null &&
    Boolean(theme.foreground) &&
    theme.foreground!.toLowerCase() !== inkHex &&
    isTerminalBackgroundLight(inkHex) !== isTerminalBackgroundLight(canvasHex)
  if (!bgChanged && !fgChanged) {
    return theme
  }
  return {
    ...theme,
    ...(bgChanged
      ? {
          background: canvasHex,
          ...(theme.cursorAccent?.toLowerCase() === theme.background.toLowerCase()
            ? { cursorAccent: canvasHex }
            : {})
        }
      : {}),
    ...(fgChanged && inkHex
      ? {
          foreground: inkHex,
          ...(theme.cursor?.toLowerCase() === theme.foreground?.toLowerCase()
            ? { cursor: inkHex }
            : {})
        }
      : {})
  }
}
