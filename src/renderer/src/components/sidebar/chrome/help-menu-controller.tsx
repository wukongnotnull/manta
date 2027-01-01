import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { isMainWindow } from '@/lib/workspace/ownership/window-ownership-client'
import { guardedRestart } from '@/app-shell/updates/desktop-update-actions'
import React, { useState } from 'react'
import { toast } from 'sonner'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import { useMountedRef } from '@/hooks/useMountedRef'
import { useTranslate } from '@/i18n/use-translate'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import type * as LanguageGridDialogModule from '@/components/languages/LanguageGridDialog'
import { appStoreActions } from '@/store/actions'
import { openFeedbackIssue } from './help-link-open'

const loadLanguageGridDialog = (): Promise<typeof LanguageGridDialogModule> =>
  import('@/components/languages/LanguageGridDialog')

const LanguageGridDialog = lazyWithRetry(
  () => loadLanguageGridDialog().then((module) => ({ default: module.LanguageGridDialog })),
  { reloadKey: 'language-grid-dialog' }
)

const LazyHelpMenuItems = lazyWithRetry(
  () => import('./HelpMenuItems').then((module) => ({ default: module.HelpMenuItems })),
  { reloadKey: 'help-menu-items' }
)

/** Help's menu rows and dialogs, so the same Help can open from its own button or as a More submenu. */
export type HelpMenuController = {
  triggerRef: React.RefObject<HTMLButtonElement | null>
  items: React.ReactNode
  dialog: React.ReactNode
  handleMenuOpenChange: (open: boolean) => void
}

/** `grouped`: links in one group, then updates + restart (the rail's account menu, which has its own groups above). */
export type HelpMenuDividers = 'default' | 'grouped'

export function useHelpMenuController(dividers: HelpMenuDividers = 'default'): HelpMenuController {
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const [languageOpen, setLanguageOpen] = useState(false)
  const [languageDialogMounted, setLanguageDialogMounted] = useState(false)
  const confirm = useConfirmationDialog()
  const t = useTranslate()
  const [isRestartingOrca, setIsRestartingOrca] = useState(false)
  const mountedRef = useMountedRef()

  // Owned here, not by the menu items: selecting Restart closes the menu and unmounts the items,
  // so a failure handled there would never clear isRestartingOrca or show the error.
  const handleRestartOrca = (): void => {
    if (isRestartingOrca) {
      return
    }
    setIsRestartingOrca(true)
    void guardedRestart(confirm, false)
      .then((started) => {
        if ((!started || !isMainWindow()) && mountedRef.current) {
          setIsRestartingOrca(false)
        }
      })
      .catch((error) => {
        if (mountedRef.current) {
          setIsRestartingOrca(false)
          toast.error(
            t(
              'auto.components.sidebar.SidebarSettingsHelpMenu.4e8f5710d3',
              "Couldn't restart Orca."
            ),
            { description: readIpcErrorDetail(error) }
          )
        }
      })
  }

  const handleMenuOpenChange = (open: boolean): void => {
    if (open) {
      void loadLanguageGridDialog().catch(() => {})
    }
  }

  const handleOpenFeedback = (): void => {
    void openFeedbackIssue()
  }

  const handleOpenLanguage = (): void => {
    setLanguageDialogMounted(true)
    setLanguageOpen(true)
  }

  const handleOpenMobile = (): void => {
    appStoreActions.openMobileDialog(() => triggerRef.current?.focus({ preventScroll: true }))
  }

  return {
    triggerRef,
    items: (
      <React.Suspense fallback={null}>
        <LazyHelpMenuItems
          dividers={dividers}
          isRestartingOrca={isRestartingOrca}
          onRestartOrca={handleRestartOrca}
          onOpenFeedback={handleOpenFeedback}
          onOpenLanguage={handleOpenLanguage}
          onOpenMobile={handleOpenMobile}
        />
      </React.Suspense>
    ),
    dialog: languageDialogMounted ? (
      <React.Suspense fallback={null}>
        <LanguageGridDialog open={languageOpen} onOpenChange={setLanguageOpen} />
      </React.Suspense>
    ) : null,
    handleMenuOpenChange
  }
}
