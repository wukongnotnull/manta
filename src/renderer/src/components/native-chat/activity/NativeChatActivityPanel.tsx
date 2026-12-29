import { useEffect, useRef, useState } from 'react'
import { Shapes } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import type { NativeChatMessage } from '../../../../../shared/native-chat/native-chat-types'
import type {
  AgentJournalRenderItem,
  AgentJournalSubmission
} from '../../../../../shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionLatestTurn } from '../../../../../shared/agent-session/agent-session-wire'
import { useNativeChatSessionOutputs } from './use-native-chat-session-outputs'
import {
  ACTIVITY_SECTIONS,
  NativeChatActivitySection,
  type ActivitySectionKey
} from './NativeChatActivitySection'
import { NativeChatActivityOutputFileRow } from './NativeChatActivityOutputFileRow'
import { NativeChatActivityEnvironmentSection } from './NativeChatActivityEnvironmentSection'
import { NativeChatActivityChangesSection } from './NativeChatActivityChangesSection'

const OUTPUT_ROWS_COLLAPSED = 5

function OutputsSectionBody({
  messages,
  journalItems,
  journalSubmissions,
  latestTurn
}: {
  messages: readonly NativeChatMessage[]
  journalItems: readonly AgentJournalRenderItem[] | undefined
  journalSubmissions: readonly AgentJournalSubmission[] | undefined
  latestTurn: AgentSessionLatestTurn | null | undefined
}): React.JSX.Element {
  const t = useTranslate()
  const outputs = useNativeChatSessionOutputs(
    messages,
    journalItems,
    journalSubmissions,
    latestTurn
  )
  const [showAll, setShowAll] = useState(false)
  const rows = showAll ? outputs : outputs.slice(0, OUTPUT_ROWS_COLLAPSED)
  if (outputs.length === 0) {
    return (
      <p className="m-0 pt-1 text-footnote text-chat-hint">
        {t(
          'components.native-chat.activity.outputsEmpty',
          'Files the agent makes will show up here.'
        )}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-1.5 pt-1">
      {rows.map((file) => (
        <NativeChatActivityOutputFileRow key={file.path} file={file} />
      ))}
      {outputs.length > OUTPUT_ROWS_COLLAPSED ? (
        <Button
          type="button"
          variant="panel-section"
          size="xs-compact"
          onClick={() => setShowAll((value) => !value)}
          className="-ml-1 self-start"
        >
          {showAll
            ? t('components.native-chat.activity.showLess', 'Show less')
            : t('components.native-chat.activity.showMore', 'Show more')}
        </Button>
      ) : null}
    </div>
  )
}

/** The session's Outputs/Changes column, after the prototype's activity panel. */
export function NativeChatActivityPanel({
  messages,
  journalItems,
  journalSubmissions,
  latestTurn,
  worktreeId,
  floating = false,
  onDismiss
}: {
  messages: readonly NativeChatMessage[]
  journalItems: readonly AgentJournalRenderItem[] | undefined
  journalSubmissions: readonly AgentJournalSubmission[] | undefined
  latestTurn: AgentSessionLatestTurn | null | undefined
  worktreeId: string | null
  floating?: boolean
  onDismiss?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const asideRef = useRef<HTMLElement | null>(null)
  const sectionsRef = useRef<HTMLDivElement | null>(null)
  const [order, setOrder] = useState<ActivitySectionKey[]>([...ACTIVITY_SECTIONS])
  const [collapsed, setCollapsed] = useState<ActivitySectionKey[]>([])
  const [liveStatus, setLiveStatus] = useState('')
  const sectionNames: Record<ActivitySectionKey, string> = {
    environment: t('components.native-chat.activity.environment', 'Environment'),
    outputs: t('components.native-chat.activity.outputs', 'Outputs'),
    changes: t('components.native-chat.activity.changes', 'Changes')
  }

  const announceMove = (section: ActivitySectionKey, index: number, total: number): void => {
    setLiveStatus(
      t(
        'components.native-chat.activity.sectionReordered',
        '{{section}} moved to position {{position}} of {{total}}',
        { section: sectionNames[section], position: index + 1, total }
      )
    )
  }

  const moveSection = (section: ActivitySectionKey, delta: number): void => {
    const from = order.indexOf(section)
    const to = Math.max(0, Math.min(order.length - 1, from + delta))
    if (from === to) {
      return
    }
    const next = order.filter((entry) => entry !== section)
    next.splice(to, 0, section)
    setOrder(next)
    announceMove(section, to, next.length)
  }

  const startDrag =
    (section: ActivitySectionKey) =>
    (event: React.PointerEvent<HTMLButtonElement>): void => {
      if (event.button !== 0) {
        return
      }
      event.preventDefault()
      const initialIndex = Array.from(
        sectionsRef.current?.querySelectorAll<HTMLElement>('[data-activity-section]') ?? []
      ).findIndex((element) => element.dataset.activitySection === section)
      let lastIndex = initialIndex
      const onMove = (moveEvent: PointerEvent): void => {
        const others = Array.from(
          sectionsRef.current?.querySelectorAll<HTMLElement>('[data-activity-section]') ?? []
        ).filter((element) => element.dataset.activitySection !== section)
        const index = others.filter((element) => {
          const rect = element.getBoundingClientRect()
          return moveEvent.clientY > rect.top + rect.height / 2
        }).length
        lastIndex = index
        setOrder((previous) => {
          const next = previous.filter((entry) => entry !== section)
          next.splice(index, 0, section)
          return next.join() === previous.join() ? previous : next
        })
      }
      const onUp = (): void => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        if (initialIndex !== -1 && lastIndex !== initialIndex) {
          const total =
            sectionsRef.current?.querySelectorAll<HTMLElement>('[data-activity-section]').length ??
            ACTIVITY_SECTIONS.length
          announceMove(section, lastIndex, total)
        }
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    }

  useEffect(() => {
    if (!floating || !onDismiss) {
      return
    }
    const onPointerDown = (event: PointerEvent): void => {
      if (!(event.target instanceof Element)) {
        return
      }
      if (
        asideRef.current?.contains(event.target) ||
        event.target.closest(
          '[data-native-chat-activity-toggle], [role="menu"], [role="dialog"], [role="alertdialog"]'
        )
      ) {
        return
      }
      onDismiss()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') {
        return
      }
      if (document.querySelector('[role="menu"], [role="dialog"], [role="alertdialog"]')) {
        return
      }
      event.preventDefault()
      onDismiss()
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[data-native-chat-activity-toggle]')?.focus()
      )
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [floating, onDismiss])

  const sectionBodies: Record<ActivitySectionKey, React.ReactNode> = {
    environment: worktreeId ? (
      <NativeChatActivityEnvironmentSection worktreeId={worktreeId} />
    ) : null,
    outputs: (
      <OutputsSectionBody
        messages={messages}
        journalItems={journalItems}
        journalSubmissions={journalSubmissions}
        latestTurn={latestTurn}
      />
    ),
    changes: worktreeId ? <NativeChatActivityChangesSection worktreeId={worktreeId} /> : null
  }
  const visibleSections = order.filter((section) => sectionBodies[section] !== null)

  return (
    <aside
      ref={asideRef}
      aria-label={t('components.native-chat.activity.panel', 'Session activity')}
      data-floating={floating ? 'true' : undefined}
      className={cn(
        'flex flex-col border-chat-composer-border',
        floating
          ? 'scrollbar-sleek absolute top-[calc(var(--orca-pane-title-height)+var(--spacing)*1.5)] right-1.5 z-40 max-h-[calc(100%-var(--orca-pane-title-height)-var(--spacing)*4)] w-[340px] max-w-[calc(100%-var(--spacing)*3)] overflow-y-auto rounded-xl border bg-chat-sheet shadow-floating'
          : 'relative w-80 shrink-0 bg-chat-canvas'
      )}
    >
      {!floating ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 top-[var(--orca-pane-title-height)] z-10 w-px bg-chat-composer-border"
        />
      ) : null}
      <div
        ref={sectionsRef}
        className={cn(
          'flex flex-col gap-3 p-4',
          !floating &&
            'scrollbar-sleek min-h-0 flex-1 overflow-y-auto pt-[calc(var(--orca-pane-title-height)+var(--spacing)*3)] pb-3'
        )}
      >
        {visibleSections.map((section, index) => (
          <NativeChatActivitySection
            key={section}
            section={section}
            name={sectionNames[section]}
            expanded={!collapsed.includes(section)}
            separated={floating && index > 0}
            onToggle={() =>
              setCollapsed((previous) =>
                previous.includes(section)
                  ? previous.filter((entry) => entry !== section)
                  : [...previous, section]
              )
            }
            onMove={(delta) => moveSection(section, delta)}
            onDragStart={startDrag(section)}
          >
            {sectionBodies[section]}
          </NativeChatActivitySection>
        ))}
      </div>
      <div className="sr-only" aria-live="polite">
        {liveStatus}
      </div>
    </aside>
  )
}

/** Empty panel hint, after the prototype: shown when neither section has content. */
export function NativeChatActivityEmptyHint(): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col items-center px-8 pt-16 text-center">
      <Shapes className="mb-4 size-11 text-chat-hint" />
      <h2 className="m-0 text-sm font-medium text-chat-foreground-strong">
        {t('components.native-chat.activity.emptyTitle', 'Nothing here yet')}
      </h2>
      <p className="m-0 mt-1.5 text-sm leading-relaxed text-chat-hint">
        {t(
          'components.native-chat.activity.emptyBody',
          'Files agents make and tools they use will show up here.'
        )}
      </p>
    </div>
  )
}
