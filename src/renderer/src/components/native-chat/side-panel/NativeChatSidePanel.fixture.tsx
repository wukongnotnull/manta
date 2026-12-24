import { useState } from 'react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { nativeChatAppearanceStyle } from '../appearance/native-chat-appearance-style'
import { NativeChatSidePanel } from './NativeChatSidePanel'
import {
  closeNativeChatSidePanelTab,
  openNativeChatSidePanelKind,
  type NativeChatSidePanelState
} from './native-chat-side-panel-state'

const INITIAL_STATE: NativeChatSidePanelState = {
  open: true,
  width: 380,
  expanded: false,
  activeTabId: 'changes',
  tabs: [
    { id: 'changes', kind: 'changes' },
    { id: 'terminal', kind: 'terminal' }
  ]
}

function PanelScene(): React.JSX.Element {
  const [state, setState] = useState(INITIAL_STATE)
  return (
    <div
      className="native-chat-appearance flex h-[420px] overflow-hidden"
      style={nativeChatAppearanceStyle({ theme: 'dark' })}
    >
      <div className="flex min-w-0 flex-1 items-center justify-center text-sm text-chat-hint">
        Session conversation
      </div>
      {state.open ? (
        <NativeChatSidePanel
          state={state}
          onOpenKind={(kind) => setState((current) => openNativeChatSidePanelKind(current, kind))}
          onCloseTab={(tabId) => setState((current) => closeNativeChatSidePanelTab(current, tabId))}
          onHide={() => setState((current) => ({ ...current, open: false, expanded: false }))}
          onToggleExpanded={() =>
            setState((current) => ({ ...current, expanded: !current.expanded }))
          }
        />
      ) : null}
    </div>
  )
}

async function openAddTabMenu(frame: HTMLElement): Promise<void> {
  const trigger = [...frame.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
    button.querySelector('svg.lucide-plus')
  )
  trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
  trigger?.click()
  await new Promise((resolve) => setTimeout(resolve, 100))
}

async function chooseAddTabMenuItem(label: string): Promise<void> {
  const item = [...document.querySelectorAll<HTMLElement>('[data-slot="dropdown-menu-item"]')].find(
    (entry) => entry.textContent?.includes(label)
  )
  item?.click()
  await new Promise((resolve) => setTimeout(resolve, 100))
}

export const sessionTools = defineFixture({
  width: 860,
  render: () => <PanelScene />
})

export const addTabMenu = defineFixture({
  width: 860,
  render: () => <PanelScene />,
  interact: openAddTabMenu
})

export const browserTab = defineFixture({
  width: 860,
  render: () => <PanelScene />,
  interact: async (frame) => {
    await openAddTabMenu(frame)
    await chooseAddTabMenuItem('Browser')
  }
})
