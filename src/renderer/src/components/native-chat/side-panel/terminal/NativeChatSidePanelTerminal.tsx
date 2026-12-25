import { useContext, useEffect, useMemo, useState } from 'react'
import { Terminal as TerminalIcon } from 'lucide-react'
import TerminalPane from '@/components/terminal-pane/TerminalPane'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { NativeChatViewTabContext } from '../../pane/ownership/native-chat-view-memory'
import {
  ensureNativeChatSidePanelTerminal,
  selectNativeChatSidePanelTerminal
} from './native-chat-side-panel-terminal'

function TerminalEmpty({
  title,
  body,
  restartLabel,
  onRestart
}: {
  title: string
  body?: string
  restartLabel?: string
  onRestart?: () => void
}): React.JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
      <TerminalIcon className="mb-1.5 size-5 text-chat-hint" />
      <div className="text-sm font-medium text-chat-foreground-strong">{title}</div>
      {body ? <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">{body}</p> : null}
      {restartLabel && onRestart ? (
        <Button type="button" variant="chat-tool" size="xs" className="mt-2" onClick={onRestart}>
          {restartLabel}
        </Button>
      ) : null}
    </div>
  )
}

function EmbeddedTerminalHost({
  worktreeId,
  ownerTabId,
  visible
}: {
  worktreeId: string
  ownerTabId: string | null
  visible: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const cwd = workspaceFileRoot(worktree)
  const tabs = useAppStoreEntry('tabsByWorktree', worktreeId)
  const terminalTab = useMemo(
    () => selectNativeChatSidePanelTerminal(tabs, ownerTabId),
    [ownerTabId, tabs]
  )
  const [closed, setClosed] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  useEffect(() => {
    if (!visible || terminalTab || closed) {
      return
    }
    try {
      ensureNativeChatSidePanelTerminal(worktreeId, cwd, ownerTabId)
      // oxlint-disable-next-line react-doctor/no-adjust-state-on-prop-change -- this effect synchronizes the external terminal host; recording its outcome is part of that sync, not derived render state.
      setCreateError(null)
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : String(error))
    }
  }, [closed, cwd, ownerTabId, terminalTab, visible, worktreeId])

  if (!terminalTab) {
    if (closed && visible) {
      return (
        <TerminalEmpty
          title={t('components.native-chat.sidePanel.terminalClosed', 'Terminal closed')}
          restartLabel={t('components.native-chat.sidePanel.restartTerminal', 'Restart terminal')}
          onRestart={() => setClosed(false)}
        />
      )
    }
    return createError && visible ? (
      <TerminalEmpty
        title={t('components.native-chat.sidePanel.terminal', 'Terminal')}
        body={createError}
      />
    ) : null
  }

  return (
    <div
      hidden={!visible}
      inert={!visible}
      aria-hidden={!visible}
      data-native-chat-side-panel-terminal={terminalTab.id}
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-background"
    >
      <TerminalPane
        key={`${terminalTab.id}-${terminalTab.generation ?? 0}`}
        tabId={terminalTab.id}
        worktreeId={worktreeId}
        cwd={terminalTab.startupCwd ?? cwd ?? ''}
        isActive={visible}
        isVisible={visible}
        isWorktreeActive={visible}
        showSplitButton={false}
        onPtyExit={(ptyId) => {
          closeTerminalTab(terminalTab.id, {
            reason: 'pty-exit',
            lifecyclePtyId: ptyId,
            onClosed: () => setClosed(true)
          })
        }}
        onCloseTab={(reason) => {
          closeTerminalTab(terminalTab.id, {
            reason,
            onClosed: () => setClosed(true)
          })
        }}
      />
    </div>
  )
}

type TerminalHost = { worktreeId: string; ownerTabId: string | null }

const hostKey = (host: TerminalHost): string => `${host.ownerTabId ?? 'draft'}:${host.worktreeId}`

/** Each visited session keeps its terminal host while this panel surface stays mounted. */
export function NativeChatSidePanelTerminal({
  worktreeId,
  visible
}: {
  worktreeId: string | null
  visible: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const ownerTabId = useContext(NativeChatViewTabContext)?.tabId ?? null
  const [terminalEntries, setTerminalEntries] = useState<TerminalHost[]>(() =>
    worktreeId ? [{ worktreeId, ownerTabId }] : []
  )
  useEffect(() => {
    if (!worktreeId) {
      return
    }
    const next = { worktreeId, ownerTabId }
    setTerminalEntries((current) =>
      current.some((host) => hostKey(host) === hostKey(next)) ? current : [...current, next]
    )
  }, [ownerTabId, worktreeId])

  return (
    <>
      {terminalEntries.map((host) => (
        <EmbeddedTerminalHost
          key={hostKey(host)}
          worktreeId={host.worktreeId}
          ownerTabId={host.ownerTabId}
          visible={visible && host.worktreeId === worktreeId && host.ownerTabId === ownerTabId}
        />
      ))}
      {worktreeId ? null : (
        <TerminalEmpty
          title={t('components.native-chat.sidePanel.noWorkspaceTitle', 'No workspace folder')}
        />
      )}
    </>
  )
}
