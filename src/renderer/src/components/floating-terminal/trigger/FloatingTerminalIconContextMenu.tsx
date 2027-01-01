import { useCallback, useRef, useState } from 'react'
import { EyeSlash as EyeOff, ArrowCounterClockwise as RotateCcw } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { resetFloatingTerminalPanelLayout } from '../geometry/floating-terminal-panel-layout-reset'
import { appStoreActions } from '@/store/actions'

type FloatingTerminalIconContextMenuProps = {
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
}

export function FloatingTerminalIconContextMenu({
  children,
  className,
  style
}: FloatingTerminalIconContextMenuProps): React.JSX.Element {
  const t = useTranslate()
  const updateSettings = appStoreActions.updateSettings
  const [open, setOpen] = useState(false)
  const [menuPoint, setMenuPoint] = useState({ x: 0, y: 0 })
  const reopenFrameRef = useRef<number | null>(null)

  const setTriggerRef = useCallback((node: HTMLSpanElement | null): void => {
    if (node === null) {
      if (reopenFrameRef.current !== null) {
        window.cancelAnimationFrame(reopenFrameRef.current)
        reopenFrameRef.current = null
      }
    }
  }, [])

  return (
    <>
      <span
        ref={setTriggerRef}
        className={className}
        style={style}
        data-floating-terminal-toggle
        onContextMenuCapture={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setMenuPoint({ x: event.clientX, y: event.clientY })
          setOpen(false)
          if (reopenFrameRef.current !== null) {
            window.cancelAnimationFrame(reopenFrameRef.current)
          }
          reopenFrameRef.current = window.requestAnimationFrame(() => {
            reopenFrameRef.current = null
            setOpen(true)
          })
        }}
        onContextMenu={(event) => {
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        {children}
      </span>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            aria-hidden
            tabIndex={-1}
            className="pointer-events-none fixed size-px opacity-0"
            style={{ left: menuPoint.x, top: menuPoint.y }}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent sideOffset={0} align="start">
          <DropdownMenuItem
            className="whitespace-nowrap"
            onSelect={resetFloatingTerminalPanelLayout}
          >
            <RotateCcw className="size-3.5" />
            {t(
              'auto.components.floating.terminal.FloatingTerminalIconContextMenu.a2fbd81c1b',
              'Reset position/size'
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="whitespace-nowrap"
            onSelect={() => {
              const state = useAppStore.getState()
              state.recordFeatureInteraction('floating-workspace-hidden')
              if (state.floatingWorkspaceEnabledForWindow) {
                state.hideFloatingWorkspaceForWindow()
              }
              if (state.settings?.floatingTerminalEnabled !== false) {
                void updateSettings({ floatingTerminalEnabled: false })
              }
            }}
          >
            <EyeOff className="size-3.5" />
            {t(
              'auto.components.floating.terminal.FloatingTerminalIconContextMenu.8e7d775287',
              'Hide Floating Workspace'
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
