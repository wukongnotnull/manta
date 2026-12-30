import React from 'react'
import {
  BookOpen,
  ArrowSquareOut as ExternalLink,
  GithubLogo as Github,
  Keyboard,
  Translate as Languages,
  Spinner as Loader2,
  ChatCenteredText as MessageSquareText,
  ArrowClockwise as RefreshCw,
  ArrowClockwise as RotateCw,
  Scroll as ScrollText,
  DiscordLogo,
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

const DOCS_URL = 'https://orca.dev/docs'
const CHANGELOG_URL = 'https://github.com/wukongnotnull/manta/releases'
const GITHUB_URL = 'https://github.com/wukongnotnull/manta'
const DISCORD_URL = 'https://discord.gg/fzjDKHxv8Q'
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
  onOpenLanguage
}: {
  dividers: HelpMenuDividers
  isRestartingOrca: boolean
  onRestartOrca: () => void
  onOpenFeedback: () => void
  onOpenLanguage: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const openSettingsPage = appStoreActions.openSettingsPage
  const openSettingsTarget = appStoreActions.openSettingsTarget
  const languageName = useCurrentUiLanguageName()
  const updateStatus = useAppStoreKey('updateStatus')
  const updateCheckModifiersRef = React.useRef(NO_UPDATE_CHECK_MODIFIERS)
  const updateCheckHint = getUpdateCheckHint()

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
          <DropdownMenuShortcut>{languageName}</DropdownMenuShortcut>
        </DropdownMenuItem>
      ) : null}
      {innerSeparator}
      <DropdownMenuItem onSelect={onOpenFeedback}>
        <MessageSquareText className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.4cf5b868d7', 'Send Feedback')}
        <ExternalLink className="ml-auto size-3 text-muted-foreground" />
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
        <DiscordLogo className="size-3.5" />
        {t('auto.components.sidebar.SidebarSettingsHelpMenu.eb9884e55b', 'Discord')}
        <ExternalLink className="ml-auto size-3 text-muted-foreground" />
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => openHelpLink(X_URL)}>
        <XLogo className="size-3.5" />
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
