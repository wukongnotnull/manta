import type React from 'react'
import { CaretDown as ChevronDown } from '@phosphor-icons/react'
import { AgentTypeIcon } from '@/components/agent/icons/agent-type-icon'
import { AttachedWorktreeCards } from '@/components/sidebar/AttachedWorktreeCards'
import { formatUiShortTimeAgo } from '@/i18n/short-time-ago'
import { useIntlLocale, useTranslate, type Translate } from '@/i18n/use-translate'
import { openBotHomeTab } from '@/lib/bot-catalog'
import { cn } from '@/lib/class-names'
import type { AgentType } from '../../../../shared/agent-status/contracts/agent-status-types'
import { formatAgentTypeLabel } from '../../../../shared/agent-status/presentation/agent-type-label'
import type { Bot } from '../../../../shared/bot-types'
import { chatFoldSummary, type BotChatTreeChat } from '../../../../shared/bots/bot-chat-tree'
import {
  botSidebarWorkerPagingLabel,
  type BotSidebarChatTrailing,
  type BotSidebarChatView
} from '../../../../shared/bots/bot-sidebar-tree'
import type { Worktree } from '../../../../shared/worktree/types'
import { BotChatOriginGlyph, useBotChatLabel } from './BotChatOriginIcon'
import { BotChatPaging, FOLD_TOGGLE_CLASS, useBotChatPress } from './BotChatRowControls'
import { BotChatContextMenu, BotChatMoreButton, botChatHasMenu } from './BotChatRowMenu'
import { openBotSession } from './bot-session-open'

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function stripInlineMarkdown(value: string): string {
  return collapseWhitespace(
    value
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      .replace(/(^|\s)[#>*+-]+\s+/g, '$1')
  )
}

function resolveBotChatSummary(
  chat: BotChatTreeChat,
  trailing: BotSidebarChatTrailing | null,
  title: string,
  t: Translate
): { statusSummary: string | null; needsAttention: boolean } {
  if (chat.live === 'needs-you') {
    return { statusSummary: t('bots.chats.waiting', 'Waiting for you'), needsAttention: true }
  }
  if (chat.live === 'replying') {
    return { statusSummary: t('bots.chats.replying', 'Replying…'), needsAttention: false }
  }
  if (trailing?.kind === 'summary') {
    return {
      statusSummary: chatFoldSummary(t, trailing.counts),
      needsAttention: trailing.counts.waiting > 0
    }
  }
  if (chat.preview) {
    const cleaned = stripInlineMarkdown(chat.preview)
    if (cleaned && cleaned.toLowerCase() !== collapseWhitespace(title).toLowerCase()) {
      return { statusSummary: cleaned, needsAttention: false }
    }
  }
  return { statusSummary: null, needsAttention: false }
}

function resolveBotChatSourceLabel(bot: Bot, chat: BotChatTreeChat, t: Translate): string {
  if (chat.originLabel) {
    return chat.originLabel
  }
  if (chat.homeOf) {
    return t('bots.chats.personHome', '{{name}}’s Home', { name: chat.homeOf })
  }
  if (chat.person?.name) {
    return chat.person.name
  }
  return bot.name
}

function trailingText(
  t: Translate,
  trailing: BotSidebarChatTrailing | null,
  intlLocale: string
): string | null {
  return !trailing
    ? null
    : trailing.kind === 'summary'
      ? chatFoldSummary(t, trailing.counts)
      : formatUiShortTimeAgo(trailing.at, intlLocale)
}

export function BotSidebarChatCard({
  bot,
  view,
  folded,
  active,
  agentType,
  onOlderFocus,
  notes,
  lineageChildrenByParentIdentity,
  onStep,
  onOpen
}: {
  bot: Bot
  view: BotSidebarChatView<Worktree>
  /** Listed under "Hide older". */
  folded: boolean
  /** The chat's tab is the one in front of the bot's home. */
  active: boolean
  agentType: AgentType
  /** The row's chat id when focus enters a listed older row (or its menu), null when it leaves. */
  onOlderFocus: (chatId: string | null) => void
  notes: ReadonlyMap<string, string>
  lineageChildrenByParentIdentity: ReadonlyMap<string, Worktree[]>
  onStep: (steps: number) => void
  onOpen: () => void
}): React.JSX.Element {
  const intlLocale = useIntlLocale()
  const t = useTranslate()
  const { chat, foldable, open, lines, paging, steps } = view
  const { toggle } = useBotChatPress(bot, chat.chatId)
  const title = chat.origin === 'home' ? t('bots.chats.home', 'Home Chat') : chat.title
  const label = useBotChatLabel(chat, title)
  const trailing = trailingText(t, view.trailing, intlLocale)
  const timeLabel =
    view.trailing?.kind === 'time' ? formatUiShortTimeAgo(view.trailing.at, intlLocale) : null
  const { statusSummary, needsAttention } = resolveBotChatSummary(chat, view.trailing, title, t)
  const sourceLabel = resolveBotChatSourceLabel(bot, chat, t)
  const agentLabel = formatAgentTypeLabel(agentType)
  const isRunning = chat.live === 'replying'
  const isNeedsYou = chat.live === 'needs-you'
  const hasStatusDot = isRunning || isNeedsYou || chat.unread
  const hasMenu = botChatHasMenu(chat)

  // A press only switches to the chat; only the chevron shows or hides its workers.
  const pressRow = (event: { detail: number; repeat?: boolean }): void => {
    if (event.detail > 1 || event.repeat) {
      return
    }
    if (chat.origin === 'home') {
      void openBotHomeTab(bot)
    } else {
      openBotSession(bot, chat.chatId)
    }
  }

  return (
    <div
      className="flex flex-col gap-1"
      data-bot-sidebar-older-chat={folded ? '' : undefined}
      onFocus={folded ? () => onOlderFocus(chat.chatId) : undefined}
      onBlur={folded ? () => onOlderFocus(null) : undefined}
    >
      <BotChatContextMenu bot={bot} chat={chat} onOpen={() => pressRow({ detail: 1 })}>
        {/* oxlint-disable-next-line manta/shared-controls -- composite card with custom layout and states, not a shared Button treatment. */}
        <div
          role="button"
          data-bot-sidebar-chat={chat.chatId}
          aria-label={[label, trailing].filter(Boolean).join(' · ')}
          aria-current={active ? 'true' : undefined}
          tabIndex={0}
          aria-expanded={foldable ? open : undefined}
          title={title}
          className={cn(
            'group/bot-chat relative flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors duration-150 ease-swift select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring motion-reduce:transition-none',
            active
              ? 'bg-worktree-sidebar-selected text-worktree-sidebar-foreground [--session-row-surface:var(--worktree-sidebar-active,color-mix(in_srgb,var(--worktree-sidebar-foreground)_var(--sidebar-selection-mix),var(--worktree-sidebar)))]'
              : 'text-worktree-sidebar-foreground/80 [--session-row-surface:var(--worktree-sidebar)] hover:bg-worktree-sidebar-accent hover:text-worktree-sidebar-accent-foreground hover:[--session-row-surface:var(--worktree-sidebar-accent)]'
          )}
          onClick={pressRow}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              pressRow(event)
            }
          }}
        >
          <span
            className={cn(
              'min-w-0 truncate leading-5',
              foldable && 'pr-5',
              chat.unread ? 'font-semibold text-foreground' : 'font-normal',
              active && 'font-medium text-foreground'
            )}
          >
            {title}
          </span>
          {statusSummary ? (
            <span
              className={cn(
                'min-w-0 truncate text-xs leading-4',
                needsAttention ? 'text-agent-question-text' : 'text-muted-foreground'
              )}
              title={statusSummary}
            >
              {statusSummary}
            </span>
          ) : null}
          <div className="flex min-w-0 items-center gap-1.5 pt-0.5 text-3xs leading-3.5 text-muted-foreground">
            <span
              className="inline-flex shrink-0 items-center"
              title={agentLabel}
              aria-label={agentLabel}
            >
              <AgentTypeIcon agentType={agentType} size={10} className="grayscale opacity-70" />
            </span>
            <span className="inline-flex min-w-0 shrink items-center gap-0.5" title={sourceLabel}>
              <BotChatOriginGlyph chat={chat} className="size-2.5 shrink-0 opacity-75" />
              <span className="min-w-0 truncate">{sourceLabel}</span>
            </span>
            {timeLabel ? <span className="ml-auto shrink-0 tabular-nums">{timeLabel}</span> : null}
          </div>
          {hasStatusDot ? (
            <span
              className={cn(
                'pointer-events-none absolute top-1.5 z-10 flex h-6 items-center bg-linear-to-l from-[var(--session-row-surface)] via-[var(--session-row-surface)] via-60% to-transparent pl-3 pr-1',
                foldable ? 'right-7' : 'right-1.5',
                hasMenu &&
                  'can-hover:group-hover/bot-chat:hidden can-hover:group-focus-within/bot-chat:hidden can-hover:group-has-[[data-state=open]]/bot-chat:hidden'
              )}
            >
              {isRunning ? (
                <span
                  className="status-dot shrink-0"
                  data-kind="clay"
                  role="img"
                  aria-label={t('bots.chats.replyingState', 'Replying')}
                  title={t('bots.chats.replyingState', 'Replying')}
                />
              ) : isNeedsYou ? (
                <span
                  className="size-1.5 shrink-0 rounded-full bg-agent-question"
                  role="img"
                  aria-label={t('bots.chats.waiting', 'Waiting for you')}
                  title={t('bots.chats.waiting', 'Waiting for you')}
                />
              ) : (
                <span
                  className="size-1.5 shrink-0 rounded-full bg-primary"
                  role="img"
                  aria-label={t('sidebar.projectSessions.unread', 'Unread')}
                />
              )}
            </span>
          ) : null}
          {hasMenu ? (
            <div
              className={cn(
                'pointer-events-none absolute top-1.5 z-10 hidden h-6 items-center bg-linear-to-l from-[var(--session-row-surface)] via-[var(--session-row-surface)] via-70% to-transparent pl-4 can-hover:group-hover/bot-chat:flex can-hover:group-focus-within/bot-chat:flex has-[[data-state=open]]:flex',
                foldable ? 'right-7' : 'right-1.5'
              )}
            >
              <BotChatMoreButton
                bot={bot}
                chat={chat}
                onOpen={() => pressRow({ detail: 1 })}
                className="pointer-events-auto opacity-100"
              />
            </div>
          ) : null}
          {foldable ? (
            // oxlint-disable-next-line manta/shared-controls -- absolute fold toggle layered over the chat row's own hit target; it shares the row-control treatment, not Button chrome.
            <button
              type="button"
              aria-expanded={open}
              aria-label={
                open
                  ? t('bots.chats.fold', 'Fold {{name}}', { name: title })
                  : t('bots.chats.unfold', 'Unfold {{name}}', { name: title })
              }
              className={cn('absolute top-1.5 right-1.5 z-10 size-6', FOLD_TOGGLE_CLASS)}
              onClick={(event) => {
                event.stopPropagation()
                toggle(open)
              }}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <ChevronDown className={cn('size-3.5', !open && '-rotate-90')} />
            </button>
          ) : null}
        </div>
      </BotChatContextMenu>
      {open ? (
        <div className="ml-3 flex flex-col gap-1">
          <AttachedWorktreeCards
            roots={lines}
            lineageChildrenByParentIdentity={lineageChildrenByParentIdentity}
            compactLine
            lineOwnerHostId={bot.hostId}
            lineNotes={notes}
            onOpen={onOpen}
          />
          <BotChatPaging
            more={
              paging
                ? [
                    {
                      label: botSidebarWorkerPagingLabel(t, paging),
                      onClick: () => onStep(steps + 1)
                    }
                  ]
                : []
            }
            onFewer={steps > 0 ? () => onStep(0) : null}
            className="pr-2 pb-1 pl-1"
          />
        </div>
      ) : null}
    </div>
  )
}
