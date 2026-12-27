import { useContext, useEffect, useMemo, useState } from 'react'
import { Terminal as TerminalIcon } from '@phosphor-icons/react'
import TerminalPane from '@/components/terminal-pane/TerminalPane'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { NativeChatViewTabContext } from '../../pane/ownership/native-chat-view-memory'
import { DRAFT_EMBEDDED_OWNER_SESSION_KEY } from '../../../../../../shared/native-chat/embedded-owner-session-key'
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
  ownerSessionKey,
  visible
}: {
  worktreeId: string
  ownerTabId: string | null
  ownerSessionKey: string | null
  visible: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const cwd = workspaceFileRoot(worktree)
  const tabs = useAppStoreEntry('tabsByWorktree', worktreeId)
  const terminalTab = useMemo(
    () => selectNativeChatSidePanelTerminal(tabs, { ownerTabId, ownerSessionKey }),
    [ownerSessionKey, ownerTabId, tabs]
  )
  const [closed, setClosed] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  useEffect(() => {
    if (!visible || closed) {
      return
    }
    try {
      ensureNativeChatSidePanelTerminal(worktreeId, cwd, { ownerTabId, ownerSessionKey })
      // oxlint-disable-next-line react-doctor/no-adjust-state-on-prop-change -- this effect synchronizes the external terminal host; recording its outcome is part of that sync, not derived render state.
      setCreateError(null)
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : String(error))
    }
  }, [closed, cwd, ownerSessionKey, ownerTabId, terminalTab, visible, worktreeId])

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

type TerminalHost = {
  slot: string
  worktreeId: string
  ownerTabId: string | null
  ownerSessionKey: string | null
}

const hostKey = (host: {
  worktreeId: string | null
  ownerTabId: string | null
  ownerSessionKey: string | null
}): string =>
  `${
    host.ownerSessionKey === DRAFT_EMBEDDED_OWNER_SESSION_KEY
      ? `${host.ownerSessionKey}:${host.ownerTabId ?? 'tab'}`
      : (host.ownerSessionKey ?? host.ownerTabId ?? 'draft')
  }:${host.worktreeId}`

const terminalHost = (
  worktreeId: string,
  ownerTabId: string | null,
  ownerSessionKey: string | null
): TerminalHost => ({
  slot: hostKey({ worktreeId, ownerTabId, ownerSessionKey }),
  worktreeId,
  ownerTabId,
  ownerSessionKey
})

/** Each visited session keeps its terminal host while this panel surface stays mounted. */
export function NativeChatSidePanelTerminal({
  worktreeId,
  visible,
  ownerSessionKey: ownerSessionKeyProp
}: {
  worktreeId: string | null
  visible: boolean
  ownerSessionKey?: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const viewTab = useContext(NativeChatViewTabContext)
  const ownerTabId = viewTab?.tabId ?? null
  const ownerSessionKey = ownerSessionKeyProp ?? viewTab?.conversation ?? null
  const [terminalEntries, setTerminalEntries] = useState<TerminalHost[]>(() =>
    worktreeId ? [terminalHost(worktreeId, ownerTabId, ownerSessionKey)] : []
  )
  useEffect(() => {
    if (!worktreeId) {
      return
    }
    const next = terminalHost(worktreeId, ownerTabId, ownerSessionKey)
    setTerminalEntries((current) => {
      if (current.some((host) => hostKey(host) === hostKey(next))) {
        return current
      }
      const promotedDraftIndex = current.findIndex(
        (host) =>
          host.worktreeId === worktreeId &&
          host.ownerTabId === ownerTabId &&
          host.ownerSessionKey === DRAFT_EMBEDDED_OWNER_SESSION_KEY &&
          ownerSessionKey !== DRAFT_EMBEDDED_OWNER_SESSION_KEY
      )
      if (promotedDraftIndex !== -1) {
        const copy = [...current]
        copy[promotedDraftIndex] = { ...next, slot: current[promotedDraftIndex]!.slot }
        return copy
      }
      return [...current, next]
    })
  }, [ownerSessionKey, ownerTabId, worktreeId])

  return (
    <>
      {terminalEntries.map((host) => (
        <EmbeddedTerminalHost
          key={host.slot}
          worktreeId={host.worktreeId}
          ownerTabId={host.ownerTabId}
          ownerSessionKey={host.ownerSessionKey}
          visible={
            visible &&
            host.worktreeId === worktreeId &&
            hostKey(host) === hostKey({ worktreeId, ownerTabId, ownerSessionKey })
          }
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
