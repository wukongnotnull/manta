export function BotGroupTurnOutcomeLine({
  rejection,
  noReplyLabel
}: {
  rejection: string | null | undefined
  noReplyLabel: string | null
}): React.JSX.Element | null {
  if (rejection) {
    return (
      <p role="alert" className="text-chat-activity text-chat-warning [overflow-wrap:anywhere]">
        {rejection}
      </p>
    )
  }
  return noReplyLabel ? (
    <p className="text-chat-activity text-chat-foreground-faint">{noReplyLabel}</p>
  ) : null
}
