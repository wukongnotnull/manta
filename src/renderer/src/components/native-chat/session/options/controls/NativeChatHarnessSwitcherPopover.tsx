import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { structuredAgentLabel } from '@/lib/agent-session/launch/structured-agent-session-launch-label'
import { addAppKeyListener, removeAppKeyListener } from '@/lib/keyboard/app-keyboard-router'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { useAgentPickerDraftScope } from '../../../../agent/agent-launch-picker-drafts'
import { isTuiAgent } from '../../../../../../../shared/agent-launch/catalog/tui-agent-config'
import {
  codexLiveSwitchDefaults,
  type AgentPickerDraft,
  type AgentPickerEntry
} from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'
import { agentPickerEffectiveChoices } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker-effective-choices'
import type {
  SessionOptionDescriptor,
  SessionOptionsCliUpdate,
  SessionOptionsSurface,
  SessionOptionValue
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import type { NativeChatHarnessSwitchControl } from '../structured/use-native-chat-harness-switch'
import {
  buildHarnessSwitcherChatEntries,
  liveHarnessPick,
  switchOptionsFromChoices
} from './native-chat-harness-switcher-options'
import { codexPickerOffersEffort } from './native-chat-harness-switcher-effort'
import { nativeChatHarnessSwitchPick } from './native-chat-harness-switch-pick'
import { useHarnessSwitcherEntries } from './use-harness-switcher-entries'
import type { StarredChatModel } from './native-chat-starred-models'
import {
  NativeChatAgentPickerRail,
  type NativeChatModelPickerPaneId
} from './NativeChatAgentPickerRail'
import { NativeChatLiveAndStarredColumns } from './NativeChatLiveAndStarredColumns'
import { NativeChatOtherAgentColumns } from './NativeChatOtherAgentColumns'
import { NativeChatComposerPermissionPicker } from './NativeChatPermissionModePicker'
import { useStarredChatModels } from './native-chat-starred-models'
import { openAgentSettingsAction } from '@/components/settings/navigation/open-agent-settings'

const EMPTY_SNAPSHOT: readonly SessionOptionDescriptor[] = []
const noop = (): void => {}

type NativeChatHarnessSwitcherPopoverProps = {
  harnessSwitch: NativeChatHarnessSwitchControl
  surface?: SessionOptionsSurface | null
  fullSnapshot?: readonly SessionOptionDescriptor[]
  model: SessionOptionDescriptor
  modelReason?: string | null
  options: readonly SessionOptionDescriptor[]
  pendingIds: ReadonlySet<string>
  cliUpdate?: SessionOptionsCliUpdate
  onActiveCliUpdated?: () => void
  onSetOption: (descriptor: SessionOptionDescriptor, value: SessionOptionValue) => void
  onAction?: (descriptor: SessionOptionDescriptor) => void
  onClose: () => void
  onNotePick: () => void
}

function HarnessSwitcherBody({
  entries,
  harnessSwitch,
  surface = null,
  fullSnapshot = EMPTY_SNAPSHOT,
  pane,
  onSelectPane,
  model,
  modelReason = null,
  options,
  pendingIds,
  onSetOption,
  onAction,
  onClose,
  onNotePick,
  detection
}: NativeChatHarnessSwitcherPopoverProps & {
  entries: AgentPickerEntry[]
  pane: NativeChatModelPickerPaneId | null
  onSelectPane: (pane: NativeChatModelPickerPaneId) => void
  /** Set when the host's agents couldn't be listed, so only the chat's own shows. */
  detection?: { retry: () => void }
}): React.JSX.Element {
  const t = useTranslate()
  const draftScope = useAgentPickerDraftScope()
  const { starredModels } = useStarredChatModels()

  const live = useMemo(() => [model, ...options], [model, options])
  const effort = options.find((row) => row.id === 'effort')
  const effortLevel =
    effort?.kind.type === 'select' && effort.valueSource !== 'unknown'
      ? effort.kind.currentValue
      : undefined
  const chatEntries = useMemo(
    () =>
      buildHarnessSwitcherChatEntries(
        entries,
        harnessSwitch.activeAgent,
        harnessSwitch.selectedAgent,
        effortLevel,
        model,
        options
      ),
    [entries, harnessSwitch.activeAgent, harnessSwitch.selectedAgent, effortLevel, model, options]
  )
  const activeEntry = chatEntries.find((entry) => entry.agent === harnessSwitch.activeAgent)
  const writing = live.some((row) => pendingIds.has(row.id))

  const installedAgents = useMemo(
    () => new Set<string>(chatEntries.map((entry) => entry.agent)),
    [chatEntries]
  )

  // Pointer pane picks refocus the search so typing works at once; keyboard picks keep the rail focus.
  const [autoFocusSearch, setAutoFocusSearch] = useState(false)
  const selectPane = (next: NativeChatModelPickerPaneId, viaPointer: boolean): void => {
    setAutoFocusSearch(viaPointer)
    onSelectPane(next)
  }

  const activeTuiAgent = isTuiAgent(harnessSwitch.activeAgent) ? harnessSwitch.activeAgent : null
  const currentPane: NativeChatModelPickerPaneId | null =
    pane ?? (isTuiAgent(harnessSwitch.selectedAgent) ? harnessSwitch.selectedAgent : activeTuiAgent)
  const paneEntry =
    currentPane && currentPane !== 'favorites'
      ? (chatEntries.find((entry) => entry.agent === currentPane) ?? null)
      : null
  const showingFavorites = currentPane === 'favorites'
  const showingLiveActive = !showingFavorites && currentPane === harnessSwitch.activeAgent
  const permissionAgent =
    currentPane && currentPane !== 'favorites' ? currentPane : harnessSwitch.selectedAgent

  const setLiveOption: typeof onSetOption = (row, value) => {
    if (writing) {
      return
    }
    const write = (): void => {
      if (row.id === model.id && typeof value === 'string' && activeEntry) {
        const chat: AgentPickerDraft = {
          agent: activeEntry.agent,
          surface: 'chat',
          choices: { model: value }
        }
        const choices = agentPickerEffectiveChoices(activeEntry, chat)
        const defaults = codexLiveSwitchDefaults(activeEntry, chat, model, live)
        const picked = switchOptionsFromChoices({
          ...choices,
          options: { ...defaults, ...choices.options }
        })
        liveHarnessPick(picked, live, activeEntry, true).forEach(([writeRow, next]) =>
          onSetOption(writeRow, next)
        )
        return
      }
      onSetOption(row, value)
    }
    if (harnessSwitch.pendingSwitch && (row.id === model.id || row.id === 'effort')) {
      onNotePick()
      void harnessSwitch.switchTo(harnessSwitch.activeAgent).then((saved) => {
        if (saved) {
          write()
        }
      })
      return
    }
    write()
  }

  const effortWriteAllowed = (row: SessionOptionDescriptor, value: SessionOptionValue): boolean => {
    const currentModel = model.kind.type === 'select' ? model.kind.currentValue : undefined
    return Boolean(
      currentModel &&
      typeof value === 'string' &&
      codexPickerOffersEffort(activeEntry, live, { model: currentModel, effort: value }, row)
    )
  }

  const pickStarredModel = (item: StarredChatModel): void => {
    if (writing) {
      return
    }
    const entry = chatEntries.find((candidate) => candidate.agent === item.agent)
    if (!entry || !isTuiAgent(item.agent)) {
      void harnessSwitch.switchTo(item.agent, { model: item.model }, item.label ?? item.model)
      return
    }
    const picked = nativeChatHarnessSwitchPick(entry, {
      agent: entry.agent,
      surface: 'chat',
      choices: { model: item.model }
    })
    void harnessSwitch.switchTo(
      item.agent,
      picked.options ?? { model: item.model },
      picked.modelLabel ?? item.label ?? item.model
    )
  }

  // Cmd/Ctrl+1-9 picks a starred model while open; the digit-index tab bindings own the keys when closed.
  const starShortcutRef = useRef({ starredModels, pickStarredModel })
  useLayoutEffect(() => {
    starShortcutRef.current = { starredModels, pickStarredModel }
  })
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (
        event.isComposing ||
        event.shiftKey ||
        event.altKey ||
        !/^[1-9]$/.test(event.key) ||
        (getRendererAppPlatform() === 'darwin'
          ? !event.metaKey || event.ctrlKey
          : !event.ctrlKey || event.metaKey)
      ) {
        return
      }
      const item = starShortcutRef.current.starredModels[Number(event.key) - 1]
      if (!item) {
        return
      }
      event.preventDefault()
      // Why first: the app router runs ahead of React, so only its immediate stop shields the tab digit bindings.
      event.stopImmediatePropagation()
      starShortcutRef.current.pickStarredModel(item)
    }
    addAppKeyListener('keydown', onKeyDown, { first: true })
    return () => removeAppKeyListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="flex min-h-0 flex-col" data-agent-launch-picker="true">
      <div className="flex h-[min(18rem,var(--radix-popover-content-available-height,18rem))] min-h-0 min-w-0">
        {chatEntries.length > 0 ? (
          <NativeChatAgentPickerRail
            entries={chatEntries}
            selectedPane={currentPane}
            hasFavorites={starredModels.length > 0}
            onSelectPane={selectPane}
            onManageAgents={() => {
              onClose()
              openAgentSettingsAction(harnessSwitch.target).onClick()
            }}
          />
        ) : null}

        {showingFavorites || showingLiveActive || !paneEntry ? (
          <NativeChatLiveAndStarredColumns
            autoFocusSearch={autoFocusSearch}
            mode={showingFavorites ? 'favorites' : 'live'}
            installedAgents={installedAgents}
            harnessSwitch={harnessSwitch}
            model={model}
            modelReason={modelReason}
            options={options}
            pendingIds={pendingIds}
            onSetLiveOption={setLiveOption}
            onAction={onAction ?? noop}
            onNotePick={onNotePick}
            effortWriteAllowed={effortWriteAllowed}
            onPickAgentModel={pickStarredModel}
          />
        ) : (
          <NativeChatOtherAgentColumns
            autoFocusSearch={autoFocusSearch}
            key={paneEntry.agent}
            entry={paneEntry}
            draftScope={draftScope}
            pendingSwitch={
              harnessSwitch.pendingSwitch?.agent === paneEntry.agent
                ? harnessSwitch.pendingSwitch
                : undefined
            }
            disabled={harnessSwitch.switching}
            onCommit={(agent, nextOptions, modelLabel) => {
              if (writing) {
                return Promise.resolve(false)
              }
              onNotePick()
              return harnessSwitch.switchTo(agent, nextOptions, modelLabel)
            }}
          />
        )}
      </div>

      {(harnessSwitch.pendingSwitch || surface || detection) && (
        <div className="flex items-center justify-between gap-2 border-t border-border/70 px-3 py-1.5 text-xs text-muted-foreground">
          {harnessSwitch.pendingSwitch ? (
            <div role="status" className="flex min-w-0 items-center gap-2">
              <span className="truncate">
                {t(
                  'components.native-chat.harnessSwitch.pendingNextTurn',
                  'Switches to {{agent}} for your next message',
                  { agent: structuredAgentLabel(harnessSwitch.pendingSwitch.agent) }
                )}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={harnessSwitch.switching}
                onClick={() => {
                  onNotePick()
                  void harnessSwitch.switchTo(harnessSwitch.activeAgent)
                }}
              >
                {t('common.cancel', 'Cancel')}
              </Button>
            </div>
          ) : detection ? (
            <div role="status" className="flex min-w-0 items-center gap-2">
              <span className="truncate">
                {t(
                  'components.native-chat.harnessSwitch.detectionFailed',
                  'Couldn’t detect agents on this host'
                )}
              </span>
              <Button type="button" variant="ghost" size="xs" onClick={detection.retry}>
                {t('common.retry', 'Retry')}
              </Button>
            </div>
          ) : (
            <span />
          )}
          <div className="ml-auto flex shrink-0 items-center">
            <NativeChatComposerPermissionPicker
              surface={surface}
              snapshot={fullSnapshot}
              agent={permissionAgent}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function ObservedHarnessSwitcherPopover(
  props: NativeChatHarnessSwitcherPopoverProps & {
    pane: NativeChatModelPickerPaneId | null
    onSelectPane: (pane: NativeChatModelPickerPaneId) => void
  }
): React.JSX.Element {
  const { harnessSwitch, pane } = props
  const observedAgent =
    pane && pane !== 'favorites'
      ? pane
      : isTuiAgent(harnessSwitch.activeAgent)
        ? harnessSwitch.activeAgent
        : undefined
  const { entries, detection } = useHarnessSwitcherEntries(harnessSwitch, observedAgent)
  return (
    <HarnessSwitcherBody
      {...props}
      entries={entries}
      detection={
        detection?.detectedIds === null && detection.detectionFailed
          ? { retry: () => void detection.refresh() }
          : undefined
      }
    />
  )
}

/** Mounted only while the composer model/harness popover is open so closed chats add zero overhead. */
export function NativeChatHarnessSwitcherPopover(
  props: NativeChatHarnessSwitcherPopoverProps
): React.JSX.Element {
  const selectedTuiAgent = isTuiAgent(props.harnessSwitch.selectedAgent)
    ? props.harnessSwitch.selectedAgent
    : null
  const [pane, setPane] = useState<NativeChatModelPickerPaneId | null>(selectedTuiAgent)
  const [seenSelected, setSeenSelected] = useState(selectedTuiAgent)
  if (selectedTuiAgent !== seenSelected) {
    setSeenSelected(selectedTuiAgent)
    setPane(selectedTuiAgent)
  }
  if (props.harnessSwitch.entries) {
    return (
      <HarnessSwitcherBody
        {...props}
        entries={props.harnessSwitch.entries}
        pane={pane}
        onSelectPane={setPane}
      />
    )
  }
  return <ObservedHarnessSwitcherPopover {...props} pane={pane} onSelectPane={setPane} />
}
