import { useState } from 'react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { nativeChatAppearanceStyle } from '../appearance/native-chat-appearance-style'
import { NativeChatSidePanel } from './NativeChatSidePanel'
import {
  NATIVE_CHAT_SIDE_PANEL_KINDS,
  type NativeChatSidePanelState
} from './native-chat-side-panel-state'
import { NativeChatSideChatSourceContext } from './side-chat/native-chat-side-chat-source'
import type { NativeChatSideChat } from '../messages/actions/use-native-chat-side-chat'

const WITH_TABS: NativeChatSidePanelState = {
  open: true,
  width: 420,
  expanded: false,
  selectedTabId: 'changes',
  tabs: [
    { id: 'changes', kind: 'changes' },
    { id: 'terminal', kind: 'terminal' }
  ]
}

const NO_TABS: NativeChatSidePanelState = { ...WITH_TABS, tabs: [], selectedTabId: null }

const SIDE_CHAT_ACTIVE: NativeChatSidePanelState = {
  ...WITH_TABS,
  selectedTabId: 'side-chat',
  tabs: [{ id: 'side-chat', kind: 'side-chat' }]
}

const READY_SIDE_CHAT: NativeChatSideChat = {
  notReadyReason: null,
  opening: false,
  finishedForkItemId: 'reply-1',
  reportForkPoint: () => {},
  open: async () => ({ started: false })
}

const MANY_TABS: NativeChatSidePanelState = {
  ...WITH_TABS,
  selectedTabId: 'background-tasks',
  tabs: NATIVE_CHAT_SIDE_PANEL_KINDS.map((kind) => ({ id: kind, kind }))
}

function PanelScene({ initial }: { initial: NativeChatSidePanelState }): React.JSX.Element {
  const [state, setState] = useState(initial)
  return (
    <div
      className="native-chat-appearance flex h-[420px] overflow-hidden"
      style={nativeChatAppearanceStyle({ theme: 'dark' })}
    >
      <div className="flex min-w-80 flex-1 items-center justify-center text-sm text-chat-hint">
        Session conversation
      </div>
      {state.open ? (
        <NativeChatSidePanel state={state} setState={setState} worktreeId={null} />
      ) : null}
    </div>
  )
}

async function openAddTabMenu(frame: HTMLElement): Promise<void> {
  const trigger = frame.querySelector<HTMLButtonElement>('button[aria-label="New tab"]')
  trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
  trigger?.click()
  await new Promise((resolve) => setTimeout(resolve, 100))
}

async function chooseMenuItem(label: string): Promise<void> {
  const item = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entry) => entry.textContent?.trim() === label
  )
  item?.click()
  await new Promise((resolve) => setTimeout(resolve, 100))
}

export const sessionTools = defineFixture({
  width: 900,
  render: () => <PanelScene initial={WITH_TABS} />
})

export const launcher = defineFixture({
  width: 900,
  render: () => <PanelScene initial={NO_TABS} />
})

export const addTabMenu = defineFixture({
  width: 900,
  render: () => <PanelScene initial={WITH_TABS} />,
  interact: openAddTabMenu
})

export const overflowingTabs = defineFixture({
  width: 900,
  render: () => <PanelScene initial={MANY_TABS} />
})

export const filesWithoutWorkspace = defineFixture({
  width: 900,
  render: () => <PanelScene initial={NO_TABS} />,
  interact: async (frame) => {
    await openAddTabMenu(frame)
    await chooseMenuItem('Files')
  }
})

export const emulatorWithoutWorkspace = defineFixture({
  width: 900,
  render: () => <PanelScene initial={NO_TABS} />,
  interact: async (frame) => {
    await openAddTabMenu(frame)
    await chooseMenuItem('Mobile emulator')
  }
})

export const sideChatStart = defineFixture({
  width: 900,
  render: () => (
    <NativeChatSideChatSourceContext
      value={{ sessionId: 'session-1', worktreeId: null, sideChat: READY_SIDE_CHAT }}
    >
      <PanelScene initial={SIDE_CHAT_ACTIVE} />
    </NativeChatSideChatSourceContext>
  )
})

export const tabContextMenu = defineFixture({
  width: 900,
  render: () => <PanelScene initial={WITH_TABS} />,
  interact: async (frame) => {
    const tab = frame.querySelector<HTMLElement>('[role="tab"]')
    const rect = tab?.getBoundingClientRect()
    tab?.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        clientX: (rect?.left ?? 0) + 10,
        clientY: (rect?.bottom ?? 0) - 4
      })
    )
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
})
