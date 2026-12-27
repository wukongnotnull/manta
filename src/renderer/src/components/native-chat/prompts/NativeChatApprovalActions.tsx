import { CaretDown as ChevronDown } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { ChatApproval } from '../../../../../shared/native-chat/input/native-chat-interactive-prompt'
import { NativeChatApprovalReplyFooter } from './NativeChatApprovalReplyFooter'
import type { NativeChatApprovalDeclineWords } from './use-native-chat-approval-decline-words'

export type NativeChatApprovalOptionLook = { primary: boolean; ghost: boolean }

/** An approval card's answers: a row under the request, or, where the card takes words, a footer
 *  that reads toward its default (rightmost) and keeps only the decline once words are typed. */
export function NativeChatApprovalActions({
  approval,
  url,
  declineWords,
  quiet,
  joined,
  stacked,
  wrapOptions,
  renderOption,
  onOpenTerminal,
  details
}: {
  approval: ChatApproval
  url: string | null
  declineWords: NativeChatApprovalDeclineWords | undefined
  quiet: boolean
  joined: boolean
  stacked: boolean
  wrapOptions: boolean
  renderOption: (
    opt: ChatApproval['options'][number],
    i: number,
    look: NativeChatApprovalOptionLook
  ) => React.JSX.Element
  onOpenTerminal?: () => void
  /** The quiet card's Details toggle, when its request is cut short. */
  details: { open: boolean; setOpen: (open: boolean) => void } | null
}): React.JSX.Element {
  const t = useTranslate()
  const detailsToggle = details ? (
    <Button
      variant="ghost-muted-disclosure"
      size="xs"
      type="button"
      aria-expanded={details.open}
      onClick={() => details.setOpen(!details.open)}
    >
      {t('components.native-chat.notices.details', 'Details')}
      <ChevronDown className={cn('size-3.5', details.open && 'rotate-180')} aria-hidden />
    </Button>
  ) : null
  if (declineWords) {
    const typed = declineWords.value.trim() !== ''
    const footerOptions = approval.options
      .map((opt, i) => ({ opt, i }))
      .filter(({ opt }) => !typed || opt.send === declineWords.optionId)
      .toReversed()
    return (
      <>
        {detailsToggle ? (
          <div className={cn('flex shrink-0', quiet && 'pl-5')}>{detailsToggle}</div>
        ) : null}
        <NativeChatApprovalReplyFooter
          words={declineWords}
          quiet={quiet}
          joined={joined}
          wrapOptions={wrapOptions}
        >
          {footerOptions.map(({ opt, i }) => {
            const declines = opt.send === declineWords.optionId
            return renderOption(opt, i, {
              primary: typed ? declines : i === 0 && !approval.neutralOptions,
              ghost: !typed && declines
            })
          })}
        </NativeChatApprovalReplyFooter>
      </>
    )
  }
  return (
    <div
      data-native-chat-approval-actions="true"
      data-native-chat-dock-pinned={stacked ? undefined : ''}
      className={cn(
        'flex shrink-0 flex-wrap',
        quiet ? 'gap-1.5 pl-5' : 'gap-2',
        wrapOptions && '[&>button]:h-auto [&>button]:min-h-6 [&>button]:py-1'
      )}
    >
      {approval.options.map((opt, i) =>
        renderOption(opt, i, { primary: i === 0 && !approval.neutralOptions, ghost: url !== null })
      )}
      {approval.options.length === 0 && onOpenTerminal ? (
        <Button size={quiet ? 'xs' : 'default'} type="button" onClick={onOpenTerminal}>
          {t('components.native-chat.question.openTerminal', 'Answer in terminal')}
        </Button>
      ) : null}
      {detailsToggle}
    </div>
  )
}
