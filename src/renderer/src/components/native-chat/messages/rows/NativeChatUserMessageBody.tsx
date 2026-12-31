// The words of something the person said in the chat: their prompts, and their comments on items.
import { splitQuotes } from '../../selection-quotes/selection-quote'
import { SelectionQuoteCard } from '../../selection-quotes/SelectionQuoteCard'
import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import { NativeChatMarkdown } from '../../markdown/NativeChatMarkdown'
import { NativeChatCodeBlock } from '../../markdown/code/NativeChatCodeBlock'
import { NativeChatTextAttachments } from '../../media/text/NativeChatTextAttachments'
import { NativeChatUserMessageFold } from './NativeChatUserMessageFold'

export function NativeChatUserMessageBody({
  messageId,
  markdown,
  drawnMarkdown,
  structuredAttachments = false,
  runtimeContext,
  stagedScope,
  onRefolded
}: {
  messageId: string
  markdown: string
  /** A Slack message's drawn form; copy and folding keep `markdown`. */
  drawnMarkdown?: string
  structuredAttachments?: boolean
  runtimeContext?: RuntimeFileOperationArgs | null
  stagedScope?: string | null
  onRefolded?: () => void
}): React.JSX.Element {
  return (
    <NativeChatUserMessageFold
      messageId={messageId}
      markdown={markdown}
      onRefolded={onRefolded}
      // List numbers hang into the bubble's padding; clipping at the text edge cut them off.
      className="-mx-3.5 px-3.5"
    >
      <NativeChatTextAttachments
        content={drawnMarkdown ?? markdown}
        structured={structuredAttachments}
        runtimeContext={runtimeContext}
        stagedScope={stagedScope}
        renderText={(body) => {
          let offset = 0
          return splitQuotes(body).map((text) => {
            const key = offset
            offset += typeof text === 'string' ? text.length : text.token.length
            return typeof text !== 'string' ? (
              <SelectionQuoteCard key={key} quote={text} />
            ) : !text.trim() ? null : (
              <div key={key} data-native-chat-quote-source="">
                <NativeChatMarkdown
                  rowKey={messageId}
                  data-native-chat-find-entry={messageId}
                  content={text}
                  variant="document"
                  slackMentions={drawnMarkdown !== undefined}
                  className="text-sm"
                  renderCodeBlock={NativeChatCodeBlock}
                />
              </div>
            )
          })
        }}
      />
    </NativeChatUserMessageFold>
  )
}
