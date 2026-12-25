import React, { useCallback, useMemo, useState } from 'react'
import { SquareTerminal } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { useAppStoreEntry, useAppStoreKey } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAgentDetectionTargetForWorktree } from '@/lib/agent-session/launch/inventory/useAgentDetectionTarget'
import { focusTerminalTabSurface } from '@/components/terminal-pane/input/focus/focus-terminal-tab-surface'
import { requestNativeChatComposerFocus } from '@/components/native-chat/composer/focus/native-chat-composer-focus-intent'
import {
  ProjectedAgentMenuItems,
  useTabAgentMenuLaunch
} from '@/components/agent/launch-menu/AgentMenuItems'
import { preloadAgentLaunchPrompt } from '@/components/agent/AgentLaunchCard'
import { useNewTabAgentMenuRows } from '@/components/agent/launch-menu/use-new-tab-agent-menu-rows'
import { useAgentLaunchPickerInventorySource } from '@/components/agent/use-agent-launch-picker-inventory'
import type { AgentPickerInventorySource } from '@/components/agent/agent-picker-inventory-source'
import type { AgentPickerEntry } from '../../../../../shared/agent-launch/picker/agent-launch-picker'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'

function preferTerminalSurface(entry: AgentPickerEntry): AgentPickerEntry | null {
  if (!entry.surfaces.includes('terminal')) {
    return null
  }
  const rows = entry.rows.filter((row) => row.kind !== 'chat-unavailable')
  const terminalEntry = rows.length === entry.rows.length ? entry : { ...entry, rows }
  return entry.defaultSurface === 'terminal'
    ? terminalEntry
    : { ...terminalEntry, defaultSurface: 'terminal' }
}

function useTerminalPreferredPickerInventory(
  inventory: AgentPickerInventorySource
): AgentPickerInventorySource {
  return useMemo(() => {
    let input: readonly AgentPickerEntry[] | null = null
    let output: AgentPickerEntry[] = []
    return {
      subscribe: inventory.subscribe,
      getSnapshot: () => {
        const next = inventory.getSnapshot()
        if (next !== input) {
          input = next
          output = next.flatMap((entry) => {
            const terminalEntry = preferTerminalSurface(entry)
            return terminalEntry ? [terminalEntry] : []
          })
        }
        return output
      }
    }
  }, [inventory])
}

function terminalLauncherButton({
  label,
  disabled = false,
  onIntent
}: {
  label: string
  disabled?: boolean
  onIntent?: () => void
}): React.JSX.Element {
  return (
    <Button
      variant="muted-field-icon"
      size="icon-xs"
      type="button"
      disabled={disabled}
      aria-label={label}
      onPointerEnter={onIntent}
      onFocus={onIntent}
    >
      <SquareTerminal className="size-3.5" strokeWidth={2} />
    </Button>
  )
}

function TerminalLauncherTrigger({ disabled = false }: { disabled?: boolean }): React.JSX.Element {
  const t = useTranslate()
  const label = t('sidebar.projectSessions.newTerminalSession', 'New terminal session')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">{terminalLauncherButton({ label, disabled })}</span>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {disabled
          ? t(
              'sidebar.projectSessions.selectWorkspaceForTerminalSession',
              'Select a workspace to start a terminal session'
            )
          : label}
      </TooltipContent>
    </Tooltip>
  )
}

function SidebarTerminalSessionLauncherMenu({
  worktreeId
}: {
  worktreeId: string
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [selectedPickerAgent, setSelectedPickerAgent] = useState<TuiAgent>()
  const activeGroupId = useAppStoreEntry('activeGroupIdByWorktree', worktreeId)
  const detectionTarget = useAgentDetectionTargetForWorktree(worktreeId)
  const model = useNewTabAgentMenuRows(worktreeId, open, detectionTarget)
  const inventory = useAgentLaunchPickerInventorySource(
    worktreeId,
    model,
    open,
    selectedPickerAgent
  )
  const terminalPreferredInventory = useTerminalPreferredPickerInventory(inventory)
  const launch = useTabAgentMenuLaunch({
    worktreeId,
    groupId: activeGroupId,
    launchSource: 'sidebar',
    onFocusTerminal: focusTerminalTabSurface,
    onFocusChat: requestNativeChatComposerFocus
  })
  const runLaunch = useCallback<typeof launch>(
    (row, draft, pickerEntry) => {
      const result = launch(row, draft, pickerEntry)
      if (result !== false) {
        appStoreActions.setActiveView('terminal')
      }
      return result
    },
    [launch]
  )

  const t = useTranslate()
  const label = t('sidebar.projectSessions.newTerminalSession', 'New terminal session')
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            {terminalLauncherButton({ label, onIntent: preloadAgentLaunchPrompt })}
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {label}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent side="right" align="start" sideOffset={8} className="w-72">
        <ProjectedAgentMenuItems
          model={model}
          pickerInventory={terminalPreferredInventory}
          onSelectPickerAgent={setSelectedPickerAgent}
          hidePickerSearch
          openPickerSetupOnSelect
          runLaunch={runLaunch}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function SidebarTerminalSessionLauncher(): React.JSX.Element {
  const activeWorktreeId = useAppStoreKey('activeWorktreeId')
  if (!activeWorktreeId) {
    return (
      <span className="absolute right-1.5 top-1/2 inline-flex -translate-y-1/2">
        <TerminalLauncherTrigger disabled />
      </span>
    )
  }
  return (
    <span className="absolute right-1.5 top-1/2 inline-flex -translate-y-1/2">
      <SidebarTerminalSessionLauncherMenu key={activeWorktreeId} worktreeId={activeWorktreeId} />
    </span>
  )
}
