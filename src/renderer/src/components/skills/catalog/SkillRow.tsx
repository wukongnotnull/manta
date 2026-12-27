import { useId, useRef } from 'react'
import {
  BookOpen,
  Clipboard as ClipboardCopy,
  FolderOpen,
  Info,
  DotsThree as MoreHorizontal,
  ShareNetwork as Share2,
  Trash as Trash2
} from '@phosphor-icons/react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { translate } from '@/i18n/i18n'
import { useIntlLocale, useTranslate, type Translate } from '@/i18n/use-translate'
import { formatClipboardFilePath } from '@/lib/clipboard/clipboard-file-path'
import { copyPathText } from '@/lib/clipboard/copy-path-text'
import type { ExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type { DiscoveredSkill, SkillProvider } from '../../../../../shared/skills/discovery/skills'
import { sourceKindLabel } from '../presentation/skill-display-labels'
import {
  SkillRowContextActions,
  SkillRowDropdownActions,
  type SkillRowAction
} from './SkillRowActions'
import { uiDateTimeFormat } from '@/i18n/ui-intl-formatters'

const providerLabels: Record<SkillProvider, string> = {
  codex: 'Codex',
  claude: 'Claude',
  'agent-skills': 'Agent Skills'
}

const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric'
}

function formatUpdatedAt(
  value: number | null,
  t: Translate = translate,
  intlLocale?: string
): string {
  return value
    ? uiDateTimeFormat(DATE_OPTIONS, intlLocale).format(new Date(value))
    : t('auto.components.skills.SkillRow.updatedUnknown', 'No date')
}

export function SkillRow({
  skill,
  selectionMode,
  selected,
  selectable,
  shareable,
  deletable,
  deleteDisabledReason,
  disabledLabel,
  disabledReason,
  focusable,
  onOpenDetail,
  onSelectionChange,
  onShare,
  onDelete,
  onReveal,
  ownerHostId,
  onFocus,
  onKeyDown
}: {
  skill: DiscoveredSkill
  selectionMode: boolean
  selected: boolean
  selectable: boolean
  shareable: boolean
  deletable: boolean
  /** Shown on the `Delete…` item itself, so it reads outside selection mode too. */
  deleteDisabledReason: string | null
  /** Use mode-specific copy for delete versus share ineligibility. */
  disabledLabel: string
  /** Show only row-specific causes; page-wide restrictions belong above the list. */
  disabledReason: string | null
  focusable: boolean
  onOpenDetail: () => void
  onSelectionChange: (selected: boolean, range: boolean) => void
  onShare: () => void
  onDelete: () => void
  onReveal: () => void
  /** Host the skill file lives on. */
  ownerHostId: ExecutionHostId
  onFocus: () => void
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const reasonId = useId()
  // Capture the pointer modifier because Radix’s checkbox callback provides no event.
  const rangeRef = useRef(false)
  const selectionBlocked = selectionMode && !selectable
  const showReason = selectionBlocked && disabledReason !== null

  const copyPath = (): Promise<boolean> =>
    copyPathText(
      formatClipboardFilePath(skill.skillFilePath, ownerHostId),
      t('auto.components.skills.SkillRow.pathCopied', 'Path copied')
    )

  const actions: SkillRowAction[] = [
    {
      key: 'details',
      label: t('auto.components.skills.SkillRow.viewDetails', 'View details'),
      icon: <Info />,
      onSelect: onOpenDetail
    },
    {
      key: 'share',
      label: t('auto.components.skills.SkillCard.d25a1b8ae6', 'Share skill'),
      icon: <Share2 />,
      disabled: !shareable,
      onSelect: onShare
    },
    {
      key: 'reveal',
      label: t('auto.components.skills.SkillsPage.dc4c3328ee', 'Reveal file'),
      icon: <FolderOpen />,
      onSelect: onReveal
    },
    {
      key: 'copy-path',
      label: t('auto.components.skills.SkillRow.copyPath', 'Copy path'),
      icon: <ClipboardCopy />,
      onSelect: () => void copyPath()
    },
    {
      key: 'delete',
      label: t('auto.components.skills.SkillRow.deleteSkill', 'Delete…'),
      icon: <Trash2 />,
      disabled: !deletable,
      destructive: true,
      ...(deleteDisabledReason ? { disabledReason: deleteDisabledReason } : {}),
      onSelect: onDelete
    }
  ]

  const activate = (): void => {
    if (selectionMode) {
      if (!selectionBlocked) {
        onSelectionChange(!selected, rangeRef.current)
      }
      return
    }
    onOpenDetail()
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          role="option"
          aria-selected={selectionMode ? selected : false}
          aria-describedby={showReason ? reasonId : undefined}
          tabIndex={focusable ? 0 : -1}
          data-skill-row={skill.id}
          onFocus={onFocus}
          onPointerDownCapture={(event) => {
            rangeRef.current = event.shiftKey
          }}
          onClick={activate}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              activate()
              return
            }
            onKeyDown(event)
          }}
          className={cn(
            'group flex w-full cursor-pointer items-start gap-3 border-b border-border px-4 py-2.5 text-left transition-colors last:border-b-0 hover:bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
            selected && 'bg-accent',
            selectionBlocked && 'opacity-60'
          )}
        >
          {selectionMode ? (
            <span
              className="mt-0.5 flex shrink-0 items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <Checkbox
                checked={selected}
                disabled={selectionBlocked}
                aria-describedby={showReason ? reasonId : undefined}
                aria-label={t('auto.components.skills.SkillCard.01c5a16e01', 'Select {{value0}}', {
                  value0: skill.name
                })}
                onCheckedChange={(value) => onSelectionChange(value === true, rangeRef.current)}
              />
            </span>
          ) : null}
          <BookOpen className="mt-0.5 size-[15px] shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-baseline gap-2">
              <strong
                className="min-w-0 truncate text-[13px] font-medium text-foreground"
                data-skill-name
              >
                {skill.name}
              </strong>
              {!skill.installed ? (
                <Badge variant="outline" className="h-4 shrink-0 px-1 text-[10px]">
                  {t('auto.components.skills.SkillsPage.35b9a724a0', 'Available')}
                </Badge>
              ) : null}
              {showReason ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {disabledLabel}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" sideOffset={4}>
                    {disabledReason}
                  </TooltipContent>
                </Tooltip>
              ) : null}
            </div>
            <p className="min-w-0 truncate text-[12px] text-muted-foreground/80">
              {skill.description ??
                t('auto.components.skills.SkillsPage.9963dff6d3', 'No description found.')}
            </p>
            <span className="block truncate text-[11px] text-muted-foreground">
              {skill.providers.map((provider) => providerLabels[provider]).join(' / ')}
              {' · '}
              {sourceKindLabel(skill.sourceKind, t)}
              {' · '}
              <span className="tabular-nums">
                {formatUpdatedAt(skill.updatedAt, t, intlLocale)}
              </span>
            </span>
            {showReason ? (
              <span id={reasonId} className="sr-only">
                {disabledReason}
              </span>
            ) : null}
          </div>
          <div
            className="hidden shrink-0 group-hover:block group-focus-within:block has-[[data-state=open]]:block [@media(hover:none)]:block"
            onClick={(event) => event.stopPropagation()}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t(
                    'auto.components.skills.SkillRow.skillActions',
                    'Actions for {{value0}}',
                    { value0: skill.name }
                  )}
                >
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <SkillRowDropdownActions actions={actions} />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <SkillRowContextActions actions={actions} />
      </ContextMenuContent>
    </ContextMenu>
  )
}
