import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { structuredAgentLabel } from '@/lib/agent-session/launch/structured-agent-session-launch-label'
import { useAgentDetectionTargetForWorktree } from '@/lib/agent-session/launch/inventory/useAgentDetectionTarget'
import { useAgentMenuObservation } from '../../../../agent/launch-menu/use-new-tab-agent-menu-rows'
import { useAgentLaunchPickerInventory } from '../../../../agent/use-agent-launch-picker-inventory'
import { useAgentPickerDraftScope } from '../../../../agent/agent-launch-picker-drafts'
import { agentMenuRowSupportsChat } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker-rows'
import { isTuiAgent } from '../../../../../../../shared/agent-launch/catalog/tui-agent-config'
import type { AgentPickerEntry } from '../../../../../../../shared/agent-launch/picker/agent-launch-picker'
import type {
  SessionOptionDescriptor,
  SessionOptionsCliUpdate,
  SessionOptionsSurface,
  SessionOptionValue
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import type { NativeChatHarnessSwitchControl } from '../structured/use-native-chat-harness-switch'
import { buildHarnessSwitcherChatEntries } from './native-chat-harness-switcher-options'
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

  const chatEntries = useMemo(
    () =>
      buildHarnessSwitcherChatEntries(
        entries,
        harnessSwitch.activeAgent,
        harnessSwitch.selectedAgent
      ),
    [entries, harnessSwitch.activeAgent, harnessSwitch.selectedAgent]
  )

  const installedAgents = useMemo(
    () => new Set<string>(chatEntries.map((entry) => entry.agent)),
    [chatEntries]
  )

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
    if (harnessSwitch.pendingSwitch && (row.id === model.id || row.id === 'effort')) {
      onNotePick()
      void harnessSwitch.switchTo(harnessSwitch.activeAgent)
    }
    onSetOption(row, value)
  }

  return (
    <div className="flex min-h-0 flex-col" data-agent-launch-picker="true">
      <div className="flex min-h-0 min-w-0">
        {chatEntries.length > 0 ? (
          <NativeChatAgentPickerRail
            entries={chatEntries}
            selectedPane={currentPane}
            hasFavorites={starredModels.length > 0}
            onSelectPane={onSelectPane}
            onManageAgents={() => {
              onClose()
              openAgentSettingsAction(harnessSwitch.target).onClick()
            }}
          />
        ) : null}

        {showingFavorites || showingLiveActive || !paneEntry ? (
          <NativeChatLiveAndStarredColumns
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
          />
        ) : (
          <NativeChatOtherAgentColumns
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
  const worktreeDetectionTarget = useAgentDetectionTargetForWorktree(
    harnessSwitch.worktreeId ?? null
  )
  const fallbackDetectionTarget = useMemo(() => {
    if (harnessSwitch.worktreeId) {
      return undefined
    }
    if (harnessSwitch.target?.kind === 'environment') {
      return { kind: 'runtime' as const, environmentId: harnessSwitch.target.environmentId }
    }
    return { kind: 'local' as const }
  }, [harnessSwitch.worktreeId, harnessSwitch.target])
  const detectionTarget = worktreeDetectionTarget ?? fallbackDetectionTarget
  const observation = useAgentMenuObservation(
    harnessSwitch.worktreeId ?? null,
    true,
    detectionTarget
  )
  const blocked = Boolean(harnessSwitch.unavailable)
  const chatModel = useMemo(
    () =>
      observation.model.state === 'settled'
        ? {
            ...observation.model,
            rows: observation.model.rows.filter((row) =>
              blocked
                ? row.agent === harnessSwitch.activeAgent
                : agentMenuRowSupportsChat(row) ||
                  row.agent === harnessSwitch.selectedAgent ||
                  row.agent === harnessSwitch.activeAgent
            )
          }
        : observation.model,
    [blocked, observation.model, harnessSwitch.activeAgent, harnessSwitch.selectedAgent]
  )
  // The shown pane's catalog reads first; the live column owns the active agent otherwise.
  const observedAgent =
    pane && pane !== 'favorites'
      ? pane
      : isTuiAgent(harnessSwitch.activeAgent)
        ? harnessSwitch.activeAgent
        : undefined
  const observedEntries = useAgentLaunchPickerInventory(
    harnessSwitch.worktreeId,
    chatModel,
    true,
    observedAgent
  )
  const { detection } = observation.model.state === 'settled' ? observation.model : {}
  return (
    <HarnessSwitcherBody
      {...props}
      entries={observedEntries}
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
