import { useEffect, useState } from 'react'
import { applyTerminalAppearance } from './terminal-appearance'
import { useThemeBackgroundStore } from '@/store/appearance/theme-background'
import { usePluginFontLoadKey } from '@/store/plugins/appearance/plugin-fonts'
import { useForcedColorsPalette } from '@/hooks/theme/use-forced-colors-palette'
import type { MountedTerminalPaneLifecycleDeps } from '../mounting/terminal-pane-lifecycle-types'
import type { TerminalPaneLifecycleRefs } from '../mounting/use-terminal-pane-lifecycle-refs'

export function useMountedTerminalAppearance(
  deps: Pick<
    MountedTerminalPaneLifecycleDeps,
    | 'mountedManager'
    | 'managerRef'
    | 'settingsRef'
    | 'settings'
    | 'paneTransportsRef'
    | 'effectiveMacOptionAsAltRef'
    | 'paneMode2031Ref'
    | 'paneLastThemeModeRef'
    | 'systemPrefersDark'
    | 'effectiveMacOptionAsAlt'
  >,
  systemPrefersDarkRef: TerminalPaneLifecycleRefs['systemPrefersDarkRef']
): void {
  // Why: a theme image arrives after plugin themes load, so the single-paint switch must re-run then.
  const themeBackgroundActive = useThemeBackgroundStore((state) => state.active)
  // Why: a plugin terminal font joins the font list only once it loads, so cells re-measure then.
  const terminalFontLoadKey = usePluginFontLoadKey(deps.settings?.terminalFontFamily)
  // Why: OS forced colors repaint every pane; the resolver reads the palette itself.
  const forcedColors = useForcedColorsPalette()
  // Why: document theme mutations (.dark / plugin theme tokens) can settle after child effects,
  // so observe root theme attributes to re-read `--chat-canvas`.
  const [rootThemeRevision, setRootThemeRevision] = useState(0)
  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') {
      return
    }
    const observer = new MutationObserver(() => {
      setRootThemeRevision((revision) => revision + 1)
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-plugin-app-theme']
    })
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const manager = deps.managerRef.current
    const currentSettings = deps.settingsRef.current
    if (
      !deps.mountedManager ||
      manager !== deps.mountedManager ||
      !deps.settings ||
      !currentSettings
    ) {
      return
    }
    applyTerminalAppearance(
      manager,
      currentSettings,
      systemPrefersDarkRef.current,
      deps.paneTransportsRef.current,
      deps.effectiveMacOptionAsAltRef.current,
      deps.paneMode2031Ref.current,
      deps.paneLastThemeModeRef.current
    )
  }, [
    deps.mountedManager,
    deps.settings,
    themeBackgroundActive,
    terminalFontLoadKey,
    forcedColors,
    rootThemeRevision,
    deps.systemPrefersDark,
    deps.effectiveMacOptionAsAlt,
    deps.managerRef,
    deps.settingsRef,
    deps.paneTransportsRef,
    deps.effectiveMacOptionAsAltRef,
    deps.paneMode2031Ref,
    deps.paneLastThemeModeRef,
    systemPrefersDarkRef
  ])
}
