import React, { Suspense, useMemo } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import {
  structuredAgentSessionOwnerForTab,
  structuredAgentSessionTargetForHost
} from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { NativeChatComposerEditorOwner } from '@/components/native-chat/composer/editor/native-chat-composer-editor-owner'
import { NativeChatHostOutageOwner } from '@/components/native-chat/host-access/native-chat-host-outage-owner'
import { NativeChatPaneLifetime } from '@/components/native-chat/pane/ownership/native-chat-pane-lifetime'
import { NativeChatViewTabContext } from '@/components/native-chat/pane/ownership/native-chat-view-memory'

const NativeChatView = lazy(() => import('@/components/native-chat/NativeChatView'))
const BotGroupChat = lazy(() =>
  import('@/components/bots/BotGroupChat').then((module) => ({ default: module.BotGroupChat }))
)

type StructuredTab = Tab & {
  contentType: 'agent-session'
  agentSessionAgent: NonNullable<Tab['agentSessionAgent']>
}

function isStructuredTab(tab: Tab): tab is StructuredTab {
  return tab.contentType === 'agent-session' && Boolean(tab.agentSessionAgent)
}

/** The overlay slot's wrapping minus its split/pane chrome: the page has one visible, focused
 *  projection and no group concept, so groupId is undefined throughout. */
function StructuredProjection({ tab }: { tab: StructuredTab }): React.JSX.Element | null {
  const owner = useAppStoreFields(workspaceOwnerKeys, (state) =>
    structuredAgentSessionOwnerForTab(state, tab)
  )
  const target = useMemo(() => structuredAgentSessionTargetForHost(owner), [owner])
  const viewTab = useMemo(
    () => ({ tabId: tab.id, worktreeId: tab.worktreeId, conversation: `${owner}:${tab.entityId}` }),
    [tab.id, tab.worktreeId, owner, tab.entityId]
  )
  if (!target) {
    return null
  }
  return (
    <NativeChatViewTabContext value={viewTab}>
      <NativeChatPaneLifetime key={`${owner}:${tab.entityId}`} isVisible={true}>
        <NativeChatHostOutageOwner target={target}>
          <NativeChatComposerEditorOwner>
            <Suspense fallback={null}>
              <NativeChatView
                mode="structured"
                tabId={tab.id}
                groupId={undefined}
                sessionId={tab.entityId}
                agent={tab.agentSessionAgent}
                isVisible={true}
                isFocusedGroup={true}
                target={target}
              />
            </Suspense>
          </NativeChatComposerEditorOwner>
        </NativeChatHostOutageOwner>
      </NativeChatPaneLifetime>
    </NativeChatViewTabContext>
  )
}

function RoomProjection({ tab }: { tab: Tab }): React.JSX.Element {
  const viewTab = useMemo(
    () => ({ tabId: tab.id, worktreeId: tab.worktreeId, conversation: `room:${tab.entityId}` }),
    [tab.id, tab.worktreeId, tab.entityId]
  )
  return (
    <NativeChatViewTabContext value={viewTab}>
      <Suspense fallback={null}>
        <BotGroupChat roomId={tab.entityId} tabId={tab.id} isVisible={true} isFocusedGroup={true} />
      </Suspense>
    </NativeChatViewTabContext>
  )
}

/** The chat the backing workspace's front tab projects, or null when it is not a chat. */
export function BotsPageChatProjection({ tab }: { tab: Tab }): React.JSX.Element | null {
  if (isStructuredTab(tab)) {
    return (
      <div data-bots-page-projection="" className="flex min-h-0 flex-1 flex-col">
        <StructuredProjection tab={tab} />
      </div>
    )
  }
  if (tab.contentType === 'room') {
    return (
      <div data-bots-page-projection="" className="flex min-h-0 flex-1 flex-col">
        <RoomProjection tab={tab} />
      </div>
    )
  }
  return null
}
