import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { runDesktopUpdate } from '@/app-shell/updates/desktop-update-actions'
import {
  updateMenuAction,
  updateMenuBusy,
  updateMenuLabel,
  updateMenuHint
} from '../../../../../shared/updater/update-menu'
import { getReleaseNotesUrlForVersion } from '../../../../../shared/updater/release-channel'
import React from 'react'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import {
  BookOpen,
  DeviceMobile,
  ArrowSquareOut as ExternalLink,
  GithubLogo as Github,
  Keyboard,
  Translate as Languages,
  Spinner as Loader2,
  ChatCenteredText as MessageSquareText,
  ArrowsClockwise as RefreshCw,
  Check,
  DownloadSimple,
  WarningCircle,
  ArrowClockwise as RotateCw,
  Scroll as ScrollText,
  XLogo
} from '@phosphor-icons/react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut
} from '@/components/ui/dropdown-menu'
import { useCurrentUiLanguageName } from '@/components/languages/use-current-ui-language-name'
import { SHOW_UI_LANGUAGE_SETTING } from '@/i18n/supported-languages'
import { useTranslate } from '@/i18n/use-translate'
import {
  getUpdateCheckClickOptions,
  getUpdateCheckHint
} from '@/app-shell/updates/update-check-click-options'
import { openHelpLink } from './help-link-open'
import type { HelpMenuDividers } from './help-menu-controller'
import { appStoreActions } from '@/store/actions'

const CHANGELOG_URL = 'https://github.com/wukongnotnull/manta/releases'
const GITHUB_URL = 'https://github.com/wukongnotnull/manta'
const X_URL = 'https://x.com/wukongnotnull'
const NO_UPDATE_CHECK_MODIFIERS = {
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false
}

function ExternalMenuItem({
  label,
  url,
  icon
}: {
  label: string
  url: string
  icon: React.ReactNode
}): React.JSX.Element {
  return (
    <DropdownMenuItem onSelect={() => openHelpLink(url)}>
      {icon}
      {label}
      <ExternalLink className="ml-auto size-3 text-muted-foreground" />
    </DropdownMenuItem>
  )
}

export function HelpMenuItems({
  dividers,
  isRestartingOrca,
  onRestartOrca,
  onOpenFeedback,
  onOpenLanguage,
  onOpenMobile
}: {
  dividers: HelpMenuDividers
  isRestartingOrca: boolean
  onRestartOrca: () => void
  onOpenFeedback: () => void
  onOpenLanguage: () => void
  onOpenMobile: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const openSettingsPage = appStoreActions.openSettingsPage
  const openSettingsTarget = appStoreActions.openSettingsTarget
  const languageName = useCurrentUiLanguageName()
  const updateStatus = useAppStoreKey('updateStatus')
  const updateCheckModifiersRef = React.useRef(NO_UPDATE_CHECK_MODIFIERS)
  const confirm = useConfirmationDialog()
  const [version, setVersion] = React.useState('')
  const [latest, setLatest] = React.useState(false)
  const initialStatus = React.useRef(updateStatus)
  React.useEffect(() => {
    if (isPairedWebClientWindow()) {
      return
    }
    void window.api.updater.getVersion().then(setVersion).catch(console.warn)
    void window.api.updater.refreshIfStale?.().catch(console.warn)
  }, [])
  React.useEffect(() => {
    const showLatest =
      updateStatus !== initialStatus.current &&
      updateStatus.state === 'not-available' &&
      updateStatus.userInitiated === true
    setLatest(showLatest)
    if (!showLatest) {
      return
    }
    const timer = window.setTimeout(() => setLatest(false), 3000)
    return () => window.clearTimeout(timer)
  }, [updateStatus])
  const action = updateMenuAction(updateStatus, latest)
  const ready = action === 'install' || action === 'retryInstall'
  const hasUpdate = updateStatus.state === 'available' || updateStatus.state === 'downloaded'
  const hint = updateMenuHint(updateStatus, version)
  const notes =
    'version' in updateStatus && updateStatus.source !== 'local' ? updateStatus.version : null
  const Icon =
    action === 'latest'
      ? Check
      : action === 'checking' || action === 'installing'
        ? Loader2
        : ready
          ? RotateCw
          : updateStatus.state === 'error'
            ? WarningCircle
            : action === 'download' || action === 'downloading'
              ? DownloadSimple
              : RefreshCw

  const openShortcutsSettings = (): void => {
    openSettingsTarget({ pane: 'shortcuts', repoId: null })
    openSettingsPage()
  }

  const handleCheckForUpdatesPointerDown = (event: React.PointerEvent): void => {
    updateCheckModifiersRef.current = {
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey
    }
  }

  const handleCheckForUpdates = (event: Event): void => {
    if (!ready && action !== 'details') {
      event.preventDefault()
    }
    const modifiers = updateCheckModifiersRef.current
    updateCheckModifiersRef.current = NO_UPDATE_CHECK_MODIFIERS
    void runDesktopUpdate(action, confirm, getUpdateCheckClickOptions(modifiers))
  }

  // Dividers that only the standalone Help menu shows.
  const innerSeparator = dividers === 'default' ? <DropdownMenuSeparator /> : null

  return (
    <>
      <DropdownMenuItem onSelect={openShortcutsSettings}>
        <Keyboard className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.e565171a7c', 'Keyboard Shortcuts')}
      </DropdownMenuItem>
      {SHOW_UI_LANGUAGE_SETTING ? (
        <DropdownMenuItem onSelect={onOpenLanguage}>
          <Languages className="size-3.5" />
          {t('settings.appearance.language.title', 'Language')}
          <DropdownMenuShortcut>{languageName}</DropdownMenuShortcut>
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuItem onSelect={onOpenMobile} aria-haspopup="dialog">
        <DeviceMobile className="size-3.5" />
        {t('auto.components.sidebar.SidebarNav.1b5c41caee', 'Manta Mobile')}
      </DropdownMenuItem>
      {innerSeparator}
      <DropdownMenuItem onSelect={onOpenFeedback}>
        <MessageSquareText className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.4cf5b868d7', 'Send Feedback')}
        <ExternalLink className="ml-auto size-3 text-muted-foreground" />
      </DropdownMenuItem>
      <DropdownMenuItem disabled>
        <BookOpen className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.cdc87f897e', 'Docs')}
        <DropdownMenuShortcut>
          {t('auto.components.sidebar.SidebarSettingsHelpMenu.docsPlanned', 'Planned')}
        </DropdownMenuShortcut>
      </DropdownMenuItem>
      <ExternalMenuItem
        label={t('auto.components.sidebar.SidebarSettingsHelpMenu.5f83d86d92', 'Changelog')}
        url={CHANGELOG_URL}
        icon={<ScrollText className="size-3.5" />}
      />
      {innerSeparator}
      <ExternalMenuItem
        label={t('auto.components.sidebar.SidebarSettingsHelpMenu.5687ab246a', 'GitHub')}
        url={GITHUB_URL}
        icon={<Github className="size-3.5" />}
      />
      <DropdownMenuItem onSelect={() => openHelpLink(X_URL)}>
        <XLogo className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.c4f8e1b72a', 'X')}
        <ExternalLink className="ml-auto size-3 text-muted-foreground" />
      </DropdownMenuItem>
      {!isPairedWebClientWindow() && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={updateMenuBusy(action) || isRestartingOrca}
            onPointerDown={handleCheckForUpdatesPointerDown}
            onSelect={handleCheckForUpdates}
            title={action === 'check' || action === 'retryCheck' ? getUpdateCheckHint() : hint}
          >
            <Icon
              className={
                action === 'checking' || action === 'installing'
                  ? 'size-3.5 animate-spin motion-reduce:animate-none'
                  : 'size-3.5'
              }
            />
            <span className={ready ? 'text-brand-clay' : undefined} aria-live="polite">
              {updateMenuLabel(action, t)}
            </span>
            <DropdownMenuShortcut className="min-w-0" title={hint}>
              {hasUpdate ? (
                <span className="flex min-w-0 items-center gap-1.5 text-brand-clay">
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-brand-clay" />
                  <span className="truncate tabular-nums">{hint}</span>
                </span>
              ) : (
                <span className="block truncate tabular-nums">{hint}</span>
              )}
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          {notes && (
            <ExternalMenuItem
              label={t('desktopUpdate.notes', 'View release notes')}
              url={getReleaseNotesUrlForVersion(notes)}
              icon={<ScrollText className="size-3.5" />}
            />
          )}
          {!ready && updateStatus.state !== 'downloaded' && !updateStatus.installOnQuit && (
            <DropdownMenuItem onSelect={onRestartOrca} disabled={isRestartingOrca}>
              <RotateCw className="size-3.5" />
              {t('auto.components.sidebar.SidebarSettingsHelpMenu.ad3d3ed7f1', 'Restart Orca')}
            </DropdownMenuItem>
          )}
        </>
      )}
    </>
  )
}
