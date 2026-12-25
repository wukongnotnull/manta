import type { ReactNode } from 'react'
import { cn } from '@/lib/class-names'
import { NativeChatImageAttachmentPreview } from '../../attachments/chips/NativeChatImageAttachmentPreview'
import type { NativeChatComposerImageAttachment } from '../../attachments/chips/native-chat-image-attachment'
import type { NativeChatImageRuntimeContext } from '../../media/images/native-chat-image-runtime-context'

/** Wraps a docked composer with a fused top header bar (e.g. new-session target selector). */
export function NativeChatComposerHeaderShell({
  header,
  joined,
  children
}: {
  header?: ReactNode
  joined: boolean
  children: ReactNode
}): React.JSX.Element {
  if (!header) {
    return <>{children}</>
  }
  return (
    <div
      data-native-chat-composer-shell=""
      className={cn(
        'native-chat-composer-card flex flex-col gap-2.5 rounded-[20px] border border-chat-composer-border bg-chat-composer-surface px-3.5 pt-3.5 pb-2.5 [contain:paint]',
        joined && 'rounded-t-none'
      )}
    >
      <div className="border-b border-chat-composer-border/70">{header}</div>
      {children}
    </div>
  )
}

export function NativeChatComposerAttachmentStrip({
  attachments,
  attachmentEnvironmentId,
  terminalHost,
  draftScopeKey,
  numberImages,
  onRemove
}: {
  attachments: readonly NativeChatComposerImageAttachment[]
  attachmentEnvironmentId?: string
  terminalHost?: NativeChatImageRuntimeContext
  draftScopeKey: string
  numberImages: boolean
  onRemove: (id: string) => void
}): React.JSX.Element | null {
  if (attachments.length === 0) {
    return null
  }
  return (
    <div
      data-native-chat-composer-attachments=""
      className="mb-2 flex w-full flex-wrap gap-2 px-1 pt-1.5"
    >
      {attachments.map((attachment, index) => (
        <NativeChatImageAttachmentPreview
          key={attachment.id}
          attachment={attachment}
          hostEnvironmentId={attachmentEnvironmentId}
          terminalHost={terminalHost}
          notesScopeKey={draftScopeKey}
          number={numberImages ? index + 1 : undefined}
          onRemove={onRemove}
        />
      ))}
    </div>
  )
}
