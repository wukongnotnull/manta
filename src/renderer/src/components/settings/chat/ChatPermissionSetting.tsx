import { CaretDown } from '@phosphor-icons/react'
import { AGENT_PERMISSIONS_SECTION_ID } from '../agents/agent-settings-navigation'
import { useChatPermissionSettings } from './use-chat-permission-settings'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import {
  AGENT_CHAT_PERMISSION_MODES,
  newChatPermissionModeForSettings,
  publishedLegacyChatPermissionMode,
  type AgentChatPermissionChoice,
  type NewChatPermissionSettings
} from '../../../../../shared/agent-launch/permissions/agent-chat-permission-mode'
import { TUI_AGENT_DISPLAY_NAMES } from '../../../../../shared/agent-launch/catalog/tui-agent-display-names'
import {
  PERMISSION_CHOICE_AGENTS,
  isAgentPermissionChoice
} from '../../../../../shared/agent-launch/permissions/tui-agent-permission-choice'
import { Button } from '../../ui/button'
import { NativeChatPermissionModePicker } from '../../native-chat/session/options/controls/NativeChatPermissionModePicker'
import { nativeChatPermissionModeLabel } from '../../native-chat/session/options/controls/native-chat-permission-mode-labels'
import { SettingsRow } from '../form-controls/SettingsFormControls'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { Popover, PopoverContent, PopoverTrigger } from '../../ui/popover'
import { getChatPermissionSearchEntry } from './chat-permission-search'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

function permissionLabel(mode: AgentChatPermissionChoice, t: Translate): string {
  return mode === 'own'
    ? t('settings.agents.permissionOwnShort', 'Own settings')
    : nativeChatPermissionModeLabel(mode, t)
}

function ChatPermissionSummary({
  settings
}: {
  settings: NewChatPermissionSettings
}): React.JSX.Element {
  const t = useTranslate()
  const defaultMode = isAgentPermissionChoice(settings.agentPermissionDefault)
    ? settings.agentPermissionDefault
    : publishedLegacyChatPermissionMode(settings)
  const exceptions = PERMISSION_CHOICE_AGENTS.flatMap((agent) => {
    const mode = newChatPermissionModeForSettings(agent, settings)
    return mode && mode !== defaultMode ? [{ agent, mode }] : []
  })
  const mode = permissionLabel(defaultMode, t)
  if (!exceptions.length) {
    return (
      <span className="text-settings-detail text-muted-foreground">
        {t('settings.chat.permissionAll', 'All agents · {{mode}}', { mode })}
      </span>
    )
  }
  const label = t('settings.chat.permissionExceptions', 'Exceptions ({{count}})', {
    count: exceptions.length
  })
  return (
    <>
      <span className="text-settings-detail text-muted-foreground">
        {t('settings.chat.permissionDefault', 'Default · {{mode}}', { mode })}
      </span>
      <Popover>
        <PopoverTrigger asChild>
          <Button type="button" variant="ghost-muted" size="xs">
            {label}
            <CaretDown aria-hidden className="size-3" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          collisionPadding={16}
          aria-label={label}
          scrollable
          className="w-80 max-w-[calc(100vw-2rem)]"
        >
          <dl className="divide-y divide-border px-3 py-1 text-xs">
            {exceptions.map(({ agent, mode: choice }) => (
              <div key={agent} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2">
                <dt>{TUI_AGENT_DISPLAY_NAMES[agent]}</dt>
                <dd className="text-muted-foreground">{permissionLabel(choice, t)}</dd>
              </div>
            ))}
          </dl>
        </PopoverContent>
      </Popover>
    </>
  )
}

/** The host seeds every chat from its agent's one stored permission. */
export function ChatPermissionSetting({
  settings,
  updateSettings,
  forceVisible
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
  forceVisible: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const { capability, settings: permissionSettings } = useChatPermissionSettings(settings)
  const supported = capability === 'supported'
  const modern = capability !== 'unsupported'
  const openSettingsTarget = appStoreActions.openSettingsTarget
  if (settings.nativeChatPermissionMode === undefined) {
    return null
  }
  const entry = getChatPermissionSearchEntry(supported)
  return (
    <SearchableSetting
      {...entry}
      id="chat-permissions"
      forceVisible={forceVisible}
      className="max-w-none"
    >
      <SettingsRow
        label={entry.title}
        description={modern ? undefined : entry.description}
        control={
          modern ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {supported && permissionSettings ? (
                <ChatPermissionSummary settings={permissionSettings} />
              ) : (
                <span className="text-settings-detail text-muted-foreground">
                  {t('settings.chat.permissionPending', 'Permissions not loaded')}
                </span>
              )}
              <Button
                variant="link"
                size="xs"
                disabled={!supported}
                onClick={() =>
                  openSettingsTarget({
                    pane: 'agent-catalog',
                    repoId: null,
                    sectionId: AGENT_PERMISSIONS_SECTION_ID
                  })
                }
              >
                {t('settings.pages.agentCatalog', 'Agent catalog')}
              </Button>
            </div>
          ) : (
            <NativeChatPermissionModePicker
              current={settings.nativeChatPermissionMode}
              modes={AGENT_CHAT_PERMISSION_MODES}
              onSelect={(mode) => updateSettings({ nativeChatPermissionMode: mode })}
            />
          )
        }
      />
    </SearchableSetting>
  )
}
