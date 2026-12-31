import { NativeChatPromptEditor } from '../../composer/editor/NativeChatPromptEditor'
import {
  writeNativeChatComposerText,
  type NativeChatComposerInput
} from '../../composer/editor/native-chat-composer-input'
import {
  Activity,
  Suspense,
  useContext,
  useMemo,
  useState,
  useLayoutEffect,
  useRef,
  useSyncExternalStore
} from 'react'
import {
  ArrowUp,
  Spinner as Loader2,
  ChatCircle as MessageCircle,
  NotePencil as SquarePen
} from '@phosphor-icons/react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ActivityPortalContainer } from '@/components/ui/activity-portal-container'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreEntry, useAppStoreFields } from '@/store/use-app-store-keys'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import {
  structuredAgentSessionOwnerForTab,
  structuredAgentSessionTargetForHost
} from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { NativeChatViewTabContext } from '../../pane/ownership/native-chat-view-memory'
import { NativeChatPaneLifetime } from '../../pane/ownership/native-chat-pane-lifetime'
import { NativeChatHostOutageOwner } from '../../host-access/native-chat-host-outage-owner'
import { NativeChatComposerEditorOwner } from '../../composer/editor/native-chat-composer-editor-owner'
import {
  NativeChatEmbeddedSideChatContext,
  NativeChatSideChatSourceContext,
  type NativeChatSideChatSource
} from './native-chat-side-chat-source'
import {
  setNativeChatSideChatLink,
  useNativeChatSideChatLink,
  findSideChatTab,
  type SideChatTab
} from './native-chat-side-chat-links'

const NativeChatView = lazy(() => import('../../NativeChatView'))

function SideChatEmpty({ title, body }: { title: string; body?: string }): React.JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
      <MessageCircle className="mb-1.5 size-5 text-chat-hint" />
      <div className="text-sm font-medium text-chat-foreground-strong">{title}</div>
      {body ? <p className="m-0 max-w-64 text-xs leading-relaxed text-chat-hint">{body}</p> : null}
    </div>
  )
}

/** Before the first question: the fork doesn't exist yet, so its composer stands in here. */
function SideChatStart({ source }: { source: NativeChatSideChatSource }): React.JSX.Element {
  const t = useTranslate()
  const saved = source.question
  const input = useRef<NativeChatComposerInput>(null)
  const revision = useSyncExternalStore(saved.subscribe, saved.revision)
  const [draft, setDraft] = useState(saved.read)
  useLayoutEffect(() => {
    if (!revision && !saved.read()) {
      return
    }
    // Tiptap mounts React node views synchronously, after this commit.
    let active = true
    queueMicrotask(() => {
      if (!active || !input.current) {
        return
      }
      const text = saved.read()
      setDraft(text)
      writeNativeChatComposerText(input.current, text, text.length)
    })
    return () => {
      active = false
    }
  }, [revision, saved])
  const [error, setError] = useState<string | null>(null)
  const { sideChat } = source
  const unavailable = sideChat
    ? sideChat.notReadyReason
    : t('components.native-chat.sidePanel.sideChatUnsupported', "This chat can't start side chats.")
  const opening = sideChat?.opening === true
  const question = draft.trim()
  const canSend = Boolean(sideChat) && question !== '' && unavailable === null && !opening
  const send = (): void => {
    if (!sideChat || !canSend) {
      return
    }
    setError(null)
    void sideChat.open(question).then((result) => {
      if ('refused' in result) {
        setError(result.refused)
      } else if (result.started) {
        saved.edit('')
        setDraft('')
      }
    })
  }
  const sendLabel = t('components.native-chat.sidePanel.sideChatSend', 'Ask in side chat')
  const hint = error ?? unavailable
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SideChatEmpty
        title={t('components.native-chat.sidePanel.sideChatEmptyTitle', 'Ask a quick question')}
        body={t(
          'components.native-chat.sidePanel.sideChatEmptyBody',
          'A side chat forks this conversation, so you can look something up, ask about a concept or try an idea without adding to the main chat.'
        )}
      />
      <form
        className="m-2.5 flex flex-col gap-1.5"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        {hint ? (
          <p role="status" className="m-0 px-1 text-xs leading-relaxed text-chat-hint">
            {hint}
          </p>
        ) : null}
        <div className="flex items-end gap-2 rounded-2xl border border-chat-composer-border bg-chat-composer-surface py-1.5 pr-1.5 pl-3">
          <div className="min-w-0 flex-1">
            <NativeChatPromptEditor
              inputRef={input}
              disabled={opening}
              initialValue=""
              onSelect={() => {}}
              aria-label={t('components.native-chat.sidePanel.sideChatPrompt', 'Side chat prompt')}
              placeholder={t(
                'components.native-chat.sidePanel.sideChatPlaceholder',
                'Ask a quick question'
              )}
              className="scrollbar-sleek overflow-y-auto max-h-40 min-h-7 min-w-0 flex-1 resize-none border-0 bg-transparent py-1 text-sm leading-5 text-chat-foreground-strong outline-none placeholder:text-chat-hint"
              onChange={(field) => {
                saved.edit(field.value)
                setDraft(field.value)
              }}
              onKeyDownCapture={(event) => {
                if (
                  event.key === 'Enter' &&
                  !(event.target instanceof HTMLButtonElement) &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing &&
                  event.keyCode !== 229
                ) {
                  event.preventDefault()
                  event.stopPropagation()
                  send()
                }
              }}
            />
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="submit"
                variant="composer-primary"
                size="icon-round-compact"
                className="shrink-0"
                aria-label={sendLabel}
                disabled={!canSend}
              >
                {opening ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ArrowUp className="size-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={4}>
              {sendLabel}
            </TooltipContent>
          </Tooltip>
        </div>
      </form>
    </div>
  )
}

/** The fork's own chat view, hosted the way the window's chat surface hosts a pane's chat. */
function EmbeddedSideChat({
  tab,
  visible
}: {
  tab: SideChatTab
  visible: boolean
}): React.JSX.Element | null {
  const owner = useAppStoreFields(workspaceOwnerKeys, (state) =>
    structuredAgentSessionOwnerForTab(state, tab)
  )
  const target = useMemo(() => structuredAgentSessionTargetForHost(owner), [owner])
  const conversationKey = `${owner}:${tab.entityId}`
  const viewTab = useMemo(
    () => ({ tabId: tab.id, worktreeId: tab.worktreeId, conversation: conversationKey }),
    [tab.id, tab.worktreeId, conversationKey]
  )
  if (!target) {
    return null
  }
  return (
    <div data-native-chat-side-chat-tab-id={tab.id} className="flex min-h-0 flex-1 flex-col">
      <NativeChatEmbeddedSideChatContext value={true}>
        <NativeChatViewTabContext value={viewTab}>
          <NativeChatPaneLifetime isVisible={visible} conversationKey={conversationKey}>
            <NativeChatHostOutageOwner target={target}>
              <NativeChatComposerEditorOwner>
                <ActivityPortalContainer visible={visible}>
                  <Activity mode={visible ? 'visible' : 'hidden'}>
                    <Suspense fallback={null}>
                      {/* No groupId: the pane header belongs to panes, not the side panel. */}
                      <NativeChatView
                        mode="structured"
                        tabId={tab.id}
                        sessionId={tab.entityId}
                        agent={tab.agentSessionAgent}
                        isVisible={visible}
                        isFocusedGroup={visible}
                        target={target}
                      />
                    </Suspense>
                  </Activity>
                </ActivityPortalContainer>
              </NativeChatComposerEditorOwner>
            </NativeChatHostOutageOwner>
          </NativeChatPaneLifetime>
        </NativeChatViewTabContext>
      </NativeChatEmbeddedSideChatContext>
    </div>
  )
}

export function NativeChatSidePanelSideChat({ visible }: { visible: boolean }): React.JSX.Element {
  const t = useTranslate()
  const source = useContext(NativeChatSideChatSourceContext)
  const link = useNativeChatSideChatLink(source?.sessionId ?? null)
  const worktreeId = source?.worktreeId ?? null
  const tab = useAppStoreEntry('unifiedTabsByWorktree', worktreeId, (tabs) =>
    link ? findSideChatTab(tabs, link) : null
  )
  // A pane showing the fork already hosts its view; drawing it twice would split its state.
  const shownInPane = useAppStoreEntry('groupsByWorktree', worktreeId, (groups) =>
    tab ? (groups?.some((group) => group.activeTabId === tab.id) ?? false) : false
  )
  if (!source) {
    return (
      <SideChatEmpty
        title={t('components.native-chat.sidePanel.sideChat', 'Side chat')}
        body={t(
          'components.native-chat.sidePanel.sideChatNoSource',
          'Send a first message, then ask side questions here.'
        )}
      />
    )
  }
  if (!tab) {
    return (
      <NativeChatComposerEditorOwner key={source.sessionId}>
        <SideChatStart source={source} />
      </NativeChatComposerEditorOwner>
    )
  }
  const newLabel = t('components.native-chat.sidePanel.newSideChat', 'New side chat')
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="flex h-8 shrink-0 items-center justify-end px-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="icon-sm"
              aria-label={newLabel}
              onClick={() => setNativeChatSideChatLink(source.sessionId, null)}
            >
              <SquarePen className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {newLabel}
          </TooltipContent>
        </Tooltip>
      </div>
      {shownInPane ? (
        <SideChatEmpty
          title={t('components.native-chat.sidePanel.sideChat', 'Side chat')}
          body={t(
            'components.native-chat.sidePanel.sideChatInPane',
            'This side chat is open in a pane.'
          )}
        />
      ) : (
        <EmbeddedSideChat key={tab.id} tab={tab} visible={visible} />
      )}
    </div>
  )
}
