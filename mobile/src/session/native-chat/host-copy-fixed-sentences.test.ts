import { describe, expect, it } from 'vitest'
import { HOST_COPY } from '../../../../src/shared/host-copy/host-copy'
import type { Translate } from '../../i18n/mobile-i18n'
import { nativeChatNoticeBlock } from '../../../../src/shared/native-chat/transcript/notices/native-chat-notice'
import type { NativeChatTextBlock } from '../../../../src/shared/native-chat/native-chat-types'
import { hostCopyMessageText, hostCopyStatusRowText } from './host-copy-text'
import { quietNoticeText } from './transcript/notices/native-chat-notice-line-text'

const byKey: Translate = (key) => key

describe('phone fixed journal and command sentences', () => {
  it('leaves other rows and replies as the host wrote them', () => {
    expect(hostCopyStatusRowText({ text: HOST_COPY.claudeUnrenderableContent }, byKey)).toBeNull()
    expect(
      hostCopyStatusRowText({ text: HOST_COPY.piDialogTooLarge, tone: 'notice' }, byKey)
    ).toBeNull()
    expect(hostCopyMessageText('Compaction failed', byKey)).toBe('Compaction failed')
  })

  it('distinguishes provider fallback rows from ordinary transcript text', () => {
    const fallback: NativeChatTextBlock = {
      type: 'text',
      text: HOST_COPY.claudeUnrenderableContent,
      providerFrame: {
        provider: 'claude',
        kind: 'message:assistant:content:new_feature',
        payload: { head: '{}', byteLength: 2, digest: 'd', truncated: false }
      }
    }
    expect(nativeChatNoticeBlock([fallback])).toBeUndefined()
    expect(quietNoticeText([fallback], byKey)).toBe('hostCopy.claudeUnrenderableContent')
    expect(quietNoticeText([{ ...fallback, text: 'Claude used a new tool' }], byKey)).toBe(
      'Claude used a new tool'
    )
  })
})
