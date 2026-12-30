import { useMemo } from 'react'
import { parseHandoffExcerptEntries } from '../../../../../../shared/native-chat/transcript/handoff-context-block'

/** Structured excerpt preview shared by the composer handoff strip and sent message quote. */
export function NativeChatHandoffContextExcerpt({
  excerpt
}: {
  excerpt: string
}): React.JSX.Element {
  const entries = useMemo(() => parseHandoffExcerptEntries(excerpt), [excerpt])
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
      {entries.map((entry, index) => (
        <p key={index} className="whitespace-pre-wrap break-words">
          {entry.label ? (
            <span className="mr-1.5 inline-block rounded bg-foreground/8 px-1 py-0.25 font-mono text-3xs font-medium text-foreground">
              {entry.label}
            </span>
          ) : null}
          <span>{entry.text}</span>
        </p>
      ))}
    </div>
  )
}
