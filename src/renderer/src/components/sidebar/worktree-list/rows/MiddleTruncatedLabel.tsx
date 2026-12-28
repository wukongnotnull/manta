import type React from 'react'
import { splitMiddleTruncateLabel } from './project-session-row-presentation'

export function MiddleTruncatedLabel({ text }: { text: string }): React.JSX.Element {
  const { head, tail } = splitMiddleTruncateLabel(text)
  if (!tail) {
    return <span className="min-w-0 truncate">{head}</span>
  }
  return (
    <span className="inline-flex min-w-0 max-w-full overflow-hidden whitespace-pre">
      <span className="min-w-0 shrink truncate">{head}</span>
      <span className="max-w-[60%] shrink-0 overflow-hidden">{tail}</span>
    </span>
  )
}
