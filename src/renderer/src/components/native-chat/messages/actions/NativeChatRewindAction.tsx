import { useNativeChatRewindConfirm } from '../../slack-mirror/native-chat-slack-mirror'
import { ClockCounterClockwise as History } from '@phosphor-icons/react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatRewindSurface } from './use-native-chat-rewind-host'

export function NativeChatRewindAction({
  itemId,
  rewind
}: {
  itemId: string
  rewind: NativeChatRewindSurface
}) {
  const t = useTranslate()
  const confirm = useNativeChatRewindConfirm()
  const label = t('components.native-chat.rewind.action', 'Rewind to here')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- custom chrome inside an asChild trigger slot, not a shared Button treatment. */}
        <button
          type="button"
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-chat-foreground-faint transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:shadow-control-focus aria-disabled:opacity-50"
          aria-label={label}
          aria-description={rewind.disabledReason ?? undefined}
          aria-disabled={Boolean(rewind.disabledReason)}
          onClick={() => {
            if (!rewind.disabledReason) {
              void rewind.request(itemId, confirm)
            }
          }}
        >
          <History className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {rewind.disabledReason ?? label}
      </TooltipContent>
    </Tooltip>
  )
}
