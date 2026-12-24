import React from 'react'
import {
  BookOpen,
  ExternalLink,
  Github,
  Keyboard,
  Languages,
  Loader2,
  MessageSquareText,
  RefreshCw,
  RotateCw,
  School,
  ScrollText
} from 'lucide-react'
import { DiscordIcon } from '../../icons/DiscordIcon'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut
} from '@/components/ui/dropdown-menu'
import { useCurrentUiLanguageName } from '@/components/languages/use-current-ui-language-name'
import { SHOW_UI_LANGUAGE_SETTING } from '@/i18n/supported-languages'
import { showOnboardingFromRenderer } from '../../onboarding/show-onboarding-event'
import { useTranslate } from '@/i18n/use-translate'
import {
  getUpdateCheckClickOptions,
  getUpdateCheckHint
} from '@/app-shell/updates/update-check-click-options'
import { openHelpLink } from './help-link-open'
import type { HelpMenuDividers } from './help-menu-controller'
import { appStoreActions } from '@/store/actions'

const DOCS_URL = 'https://orca.dev/docs'
const CHANGELOG_URL = 'https://github.com/wukongnotnull/manta/releases'
const GITHUB_URL = 'https://github.com/wukongnotnull/manta'
const DISCORD_URL = 'https://discord.gg/fzjDKHxv8Q'
const X_URL = 'https://x.com/orca_build'
const NO_UPDATE_CHECK_MODIFIERS = {
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false
}

function XIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 fill-current">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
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
  lastShowOnboardingAtRef
}: {
  dividers: HelpMenuDividers
  isRestartingOrca: boolean
  onRestartOrca: () => void
  onOpenFeedback: () => void
  onOpenLanguage: () => void
  lastShowOnboardingAtRef: React.RefObject<number>
}): React.JSX.Element {
  const t = useTranslate()
  const openSettingsPage = appStoreActions.openSettingsPage
  const openSettingsTarget = appStoreActions.openSettingsTarget
  const languageName = useCurrentUiLanguageName()
  const updateStatus = useAppStoreKey('updateStatus')
  const updateCheckModifiersRef = React.useRef(NO_UPDATE_CHECK_MODIFIERS)
  const updateCheckHint = getUpdateCheckHint()

  const handleShowOnboarding = (): void => {
    const now = Date.now()
    if (now - lastShowOnboardingAtRef.current < 500) {
      return
    }
    lastShowOnboardingAtRef.current = now
    void showOnboardingFromRenderer()
  }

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

  const handleCheckForUpdates = (): void => {
    const modifiers = updateCheckModifiersRef.current
    updateCheckModifiersRef.current = NO_UPDATE_CHECK_MODIFIERS
    void window.api.updater.check(getUpdateCheckClickOptions(modifiers))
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
          <DropdownMenuShortcut className="text-xs">{languageName}</DropdownMenuShortcut>
        </DropdownMenuItem>
      ) : null}
      {innerSeparator}
      <DropdownMenuItem onSelect={onOpenFeedback}>
        <MessageSquareText className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.4cf5b868d7', 'Send Feedback')}
      </DropdownMenuItem>
      <DropdownMenuItem
        className="whitespace-nowrap"
        onClick={handleShowOnboarding}
        onSelect={handleShowOnboarding}
      >
        <School className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.b7e4d2a19c', 'Onboarding')}
      </DropdownMenuItem>
      <ExternalMenuItem
        label={t('auto.components.sidebar.SidebarSettingsHelpMenu.cdc87f897e', 'Docs')}
        url={DOCS_URL}
        icon={<BookOpen className="size-3.5" />}
      />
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
      <DropdownMenuItem onSelect={() => openHelpLink(DISCORD_URL)}>
        <DiscordIcon className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.eb9884e55b', 'Discord')}
        <ExternalLink className="ml-auto size-3 text-muted-foreground" />
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => openHelpLink(X_URL)}>
        <XIcon />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.c4f8e1b72a', 'X')}
        <ExternalLink className="ml-auto size-3 text-muted-foreground" />
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        disabled={updateStatus.state === 'checking' || updateStatus.state === 'downloading'}
        onPointerDown={handleCheckForUpdatesPointerDown}
        onSelect={handleCheckForUpdates}
        title={updateCheckHint}
      >
        {updateStatus.state === 'checking' ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <RefreshCw className="size-3.5" />
        )}
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.29c56f30ee', 'Check for Updates')}
      </DropdownMenuItem>
      {innerSeparator}
      <DropdownMenuItem onSelect={onRestartOrca} disabled={isRestartingOrca}>
        <RotateCw className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.ad3d3ed7f1', 'Restart Orca')}
      </DropdownMenuItem>
    </>
  )
}
