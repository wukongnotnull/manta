import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { NativeChatMessageList } from '../../NativeChatMessageList'
import type { NativeChatLiveSession } from '../../session/terminal/read/native-chat-live-session-contract'
import type { NativeChatMessage } from '../../../../../../shared/native-chat/native-chat-types'
import { NativeChatVisualOwnerContext } from '../../media/visuals/native-chat-visual-owner'
import {
  NATIVE_CHAT_APPEARANCE_ROOT_CLASS,
  nativeChatAppearanceStyle
} from '../../appearance/native-chat-appearance-style'

const owner = {
  target: { kind: 'local' as const },
  sessionId: 'syntax-theme',
  worktreeId: 'syntax-theme'
}

const CODE = [
  '```typescript',
  'import { readFile } from "node:fs/promises"',
  '',
  '/** Load and count lines. */',
  'export async function countLines(path: string): Promise<number> {',
  '  const text = await readFile(path, "utf8")',
  '  const lines = text.split("\\n").filter((line) => line.length > 0)',
  '  return lines.length + OFFSET',
  '}',
  '',
  'const OFFSET: number = 42',
  '```',
  '',
  '```python',
  'def greet(name: str, times: int = 2) -> None:',
  '    # print the greeting',
  '    for i in range(times):',
  '        print(f"hello {name}, {i + 1}")',
  '',
  'result = greet("world", 3)',
  '```',
  '',
  '```json',
  '{',
  '  "name": "manta",',
  '  "private": true,',
  '  "version": 2,',
  '  "tags": ["chat", null]',
  '}',
  '```',
  '',
  '```html',
  '<div class="card" id="main">',
  '  <!-- a comment -->',
  '  <span>text</span>',
  '</div>',
  '```'
].join('\n')

function SyntaxTheme(): React.JSX.Element {
  const reply: NativeChatMessage = {
    id: 'reply',
    role: 'assistant',
    timestamp: 1_800_000_000_000,
    source: 'transcript',
    blocks: [{ type: 'text', text: `Here are samples:\n\n${CODE}` }]
  }
  const session: NativeChatLiveSession = {
    agent: 'claude',
    sessionId: 'syntax-theme',
    status: 'ready',
    readPhase: 'ready',
    hasMore: false,
    loadingEarlier: false,
    olderHistoryGeneration: 0,
    loadEarlier: async () => 'applied',
    messages: [reply]
  }
  const theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  return (
    <NativeChatVisualOwnerContext.Provider value={owner}>
      <div
        className={`${NATIVE_CHAT_APPEARANCE_ROOT_CLASS} flex flex-col`}
        style={nativeChatAppearanceStyle({ theme })}
      >
        <NativeChatMessageList session={session} isWorking={false} expandSignal={false} />
      </div>
    </NativeChatVisualOwnerContext.Provider>
  )
}

export const all = defineFixture({
  width: 680,
  render: () => <SyntaxTheme />
})
