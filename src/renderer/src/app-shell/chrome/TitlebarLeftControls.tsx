import { useCallback, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  SignIn as LogIn,
  DotsThree as MoreHorizontal
} from '@phosphor-icons/react'
import { SidebarToggleIcon } from '@/components/icons/SidebarToggleIcon'
import logo from '../../../../../resources/logo.svg'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { keepPaneFocusPressProps } from '@/lib/overlay-interaction/focus-keeping-press'
import { shouldShowWorktreeHistoryControls } from './titlebar-worktree-history-controls'
import {
  canGoBackWorktreeHistory,
  canGoForwardWorktreeHistory
} from '@/store/slices/ui/workspace-navigation-history'
import { useShortcutLabel } from '../../lib/keyboard/useShortcutLabel'
import { useAppStore } from '../../store/index'
import { hasCustomTitleBar, hasMacTrafficLights } from './app-window-chrome'
import type { AppChromeLayout } from './use-app-chrome-layout'
import {
  registerTitlebarSidebarToggle,
  unregisterTitlebarSidebarToggle
} from './titlebar-sidebar-toggle-ref'
import {
  isSecondaryAppWindow,
  isTabWindow,
  useWindowOwnershipSnapshot
} from '@/lib/workspace/ownership/window-ownership-client'
import { useMoveBackAction, useMoveBackDestinationLabel } from './window-move-back-action'
import { appStoreActions } from '@/store/actions'

/** Reuse left chrome across full-width and sidebar-width headers so controls/popovers stay consistent. */
export function TitlebarLeftControls({ layout }: { layout: AppChromeLayout }): React.JSX.Element {
  const t = useTranslate()
  const toggleSidebar = appStoreActions.toggleSidebar
  const isSecondaryWindow = isSecondaryAppWindow()
  const { movingBack, moveBack } = useMoveBackAction()
  const moveBackLabel = useMoveBackDestinationLabel()
  // Pass the subscribed snapshot into the history selectors so they stay pure across ownership moves (W28, LOW 11).
  const ownershipSnapshot = useWindowOwnershipSnapshot()
  const canGoBackWorktree = useAppStore((s) => canGoBackWorktreeHistory(s, ownershipSnapshot))
  const canGoForwardWorktree = useAppStore((s) => canGoForwardWorktreeHistory(s, ownershipSnapshot))
  const leftSidebarShortcutLabel = useShortcutLabel('sidebar.left.toggle')
  const historyBackShortcutLabel = useShortcutLabel('worktree.history.back')
  const historyForwardShortcutLabel = useShortcutLabel('worktree.history.forward')
  const registeredToggleRef = useRef<HTMLButtonElement | null>(null)
  const sidebarToggleRef = useCallback((node: HTMLButtonElement | null) => {
    if (node) {
      registeredToggleRef.current = node
      registerTitlebarSidebarToggle(node)
    } else if (registeredToggleRef.current) {
      unregisterTitlebarSidebarToggle(registeredToggleRef.current)
      registeredToggleRef.current = null
    }
  }, [])
  const {
    titlebarLeftControlsRef,
    leftTitlebarChromeLayout,
    isFullScreen,
    showSidebar,
    activeView
  } = layout

  return (
    // Measure the whole row for tab-strip spacing. w-max prevents the collapsed w-0 wrapper shrinking Windows text to one glyph.
    <div
      ref={titlebarLeftControlsRef}
      className={`flex h-full shrink-0 items-center${
        leftTitlebarChromeLayout.isFloating ? ' w-max' : ' w-full'
      }`}
    >
      <div className="flex h-full items-center">
        {hasMacTrafficLights && !isFullScreen ? (
          <div className="titlebar-traffic-light-pad" />
        ) : hasCustomTitleBar ? (
          /* Replace native Windows/Linux chrome with logo and application-menu access. */
          <>
            {/* Clears native buttons the desktop layout puts on the left (e.g. GNOME "close:"). */}
            <div className="window-controls-leading-spacer" aria-hidden />
            <img src={logo} alt="" aria-hidden className="titlebar-logo" />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="hit-zone"
                  size="inlineInherit"
                  className="[-webkit-app-region:no-drag]"
                  aria-label={t('auto.App.8b0b8eb54f', 'Application menu')}
                  onClick={() => window.api.ui.popupMenu()}
                  {...keepPaneFocusPressProps}
                >
                  <span className="titlebar-icon-button">
                    <MoreHorizontal className="size-3.5" />
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={6}>
                {t('auto.App.8b0b8eb54f', 'Application menu')}
              </TooltipContent>
            </Tooltip>
          </>
        ) : (
          <div className="pl-2" />
        )}
        {showSidebar && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="hit-zone"
                size="inlineInherit"
                ref={sidebarToggleRef}
                className="[-webkit-app-region:no-drag]"
                onClick={() => toggleSidebar()}
                {...keepPaneFocusPressProps}
                aria-label={t('auto.App.e4b9e7dff7', 'Toggle sidebar')}
              >
                <span className="sidebar-toggle">
                  <SidebarToggleIcon side="left" size={16} className="size-4" />
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {t('auto.App.ce37cf5279', 'Toggle sidebar ({{value0}})', {
                value0: leftSidebarShortcutLabel
              })}
            </TooltipContent>
          </Tooltip>
        )}
        {isSecondaryWindow && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="hit-zone"
                size="inlineInherit"
                className="[-webkit-app-region:no-drag]"
                disabled={movingBack}
                onClick={moveBack}
                {...keepPaneFocusPressProps}
                aria-label={moveBackLabel}
                data-testid="titlebar-move-back"
              >
                <span className="sidebar-toggle">
                  <LogIn className="size-3.5 rotate-180" aria-hidden />
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {moveBackLabel}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
      {/* Show shared workspace/page history wherever its shortcut is available. */}
      {shouldShowWorktreeHistoryControls(activeView) && !isTabWindow() && (
        // Collapsed headers shrink-wrap, so ml-auto alone cannot leave a history-button gutter.
        <div className="ml-auto mr-3 flex items-center pl-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="hit-zone"
                size="inlineInherit"
                className="[-webkit-app-region:no-drag]"
                onClick={() => useAppStore.getState().goBackWorktree()}
                disabled={!canGoBackWorktree}
                aria-label={t('auto.App.064bd07810', 'Go back')}
              >
                <span className="sidebar-toggle sidebar-toggle-compact">
                  <ArrowLeft className="size-3" />
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {t('auto.App.fe21e8f6f5', 'Go back ({{value0}})', {
                value0: historyBackShortcutLabel
              })}
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="hit-zone"
                size="inlineInherit"
                className="[-webkit-app-region:no-drag]"
                onClick={() => useAppStore.getState().goForwardWorktree()}
                disabled={!canGoForwardWorktree}
                aria-label={t('auto.App.cf9099fe98', 'Go forward')}
              >
                <span className="sidebar-toggle sidebar-toggle-compact">
                  <ArrowRight className="size-3" />
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {t('auto.App.f7aa73e785', 'Go forward ({{value0}})', {
                value0: historyForwardShortcutLabel
              })}
            </TooltipContent>
          </Tooltip>
        </div>
      )}
    </div>
  )
}
