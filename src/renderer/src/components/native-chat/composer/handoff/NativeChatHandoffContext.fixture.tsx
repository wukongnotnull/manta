import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { NativeChatUserBubble } from '../../messages/rows/NativeChatUserBubble'
import { NativeChatHandoffContextQuote } from './NativeChatHandoffContextQuote'
import { NativeChatHandoffContextStrip } from './NativeChatHandoffContextStrip'
import {
  clearNativeChatHandoffContext,
  createNativeChatHandoffContext,
  setNativeChatHandoffContext
} from './native-chat-handoff-context-store'

const SAMPLE_EXCERPT =
  '[user] 总结项目内容与目标，确认当前制作进度。\n\n[assistant] brief → 剧本 → 分镜均已完成：film.json 已编排 92 个镜头（s01–s92.tsx），总时长约 941 秒。\n\n[tool read_file input preview] film.json'

function stripFixture(expandPreview: boolean) {
  const scopeKey = expandPreview ? 'fixture-handoff-expanded' : 'fixture-handoff-collapsed'
  return defineFixture({
    width: 600,
    setup: () => {
      clearNativeChatHandoffContext(scopeKey)
      setNativeChatHandoffContext(
        scopeKey,
        createNativeChatHandoffContext({
          sourceName: 'mussel',
          messageCount: 6,
          excerpt: SAMPLE_EXCERPT
        })
      )
    },
    render: () => (
      <div className="native-chat-appearance bg-background p-4">
        <div className="rounded-[20px] border border-chat-composer-border bg-chat-composer-surface p-2">
          <NativeChatHandoffContextStrip scopeKey={scopeKey} onDone={() => {}} />
          <div className="px-2 py-1 text-sm text-chat-foreground-strong">
            请基于刚才的进度，把剪映草稿导出脚本补全
          </div>
        </div>
      </div>
    ),
    interact: async (frame) => {
      const strip = frame.querySelector<HTMLElement>('[data-native-chat-handoff-strip]')
      if (!strip) {
        throw new Error('Handoff context strip must render')
      }
      if (expandPreview) {
        frame.querySelector<HTMLButtonElement>('[data-native-chat-handoff-preview-toggle]')?.click()
        await new Promise((resolve) => setTimeout(resolve, 40))
        if (!frame.querySelector('[data-native-chat-handoff-preview]')) {
          throw new Error('Clicking Preview must expand the handoff excerpt drawer')
        }
      }
    }
  })
}

function sentQuoteFixture(expandQuote: boolean) {
  const messageId = expandQuote ? 'fixture-sent-expanded' : 'fixture-sent-collapsed'
  return defineFixture({
    width: 600,
    render: () => (
      <div className="native-chat-appearance flex justify-end bg-background p-4">
        <NativeChatUserBubble>
          <NativeChatHandoffContextQuote
            messageId={messageId}
            handoff={{
              sourceName: 'mussel',
              messageCount: 6,
              excerpt: SAMPLE_EXCERPT
            }}
          />
          <p className="text-sm leading-relaxed">请基于刚才的进度，把剪映草稿导出脚本补全</p>
        </NativeChatUserBubble>
      </div>
    ),
    interact: async (frame) => {
      const toggle = frame.querySelector<HTMLButtonElement>(
        '[data-native-chat-handoff-quote-toggle]'
      )
      if (!toggle) {
        throw new Error('Sent handoff quote toggle must render')
      }
      if (expandQuote) {
        toggle.click()
        await new Promise((resolve) => setTimeout(resolve, 40))
        if (!frame.querySelector('[data-native-chat-handoff-quote-body]')) {
          throw new Error('Clicking sent handoff toggle must expand the quote body')
        }
      }
    }
  })
}

export const composerStripCollapsed = stripFixture(false)
export const composerStripExpanded = stripFixture(true)
export const sentBubbleCollapsed = sentQuoteFixture(false)
export const sentBubbleExpanded = sentQuoteFixture(true)
