import { Button } from '@/components/ui/button'
import { ArrowUpRight, CaretDown, DotsThree } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type { Worktree } from '../../../../shared/worktree/types'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
export function TaskWorkspaceAction({
  attached,
  onOpen,
  onCreate,
  startLabel,
  dense
}: {
  attached: readonly Worktree[]
  onOpen: (id?: string) => void
  onCreate: () => void
  startLabel: string
  dense?: boolean
}) {
  const t = useTranslate()
  const multiple = attached.length > 1
  return (
    <div
      className={cn(
        'mr-2 flex shrink-0 items-center',
        dense &&
          'can-hover:opacity-0 can-hover:group-hover/taskrow:opacity-100 can-hover:group-focus-within/taskrow:opacity-100 has-[[data-state=open]]:opacity-100'
      )}
    >
      {!multiple && (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={(event) => {
            event.stopPropagation()
            onOpen(attached[0]?.id)
          }}
          data-contextual-tour-target="tasks-start-workspace"
        >
          {attached.length ? t('tasksUi.open', 'Open') : startLabel}
          <ArrowUpRight className="size-[11px]" />
        </Button>
      )}
      {attached.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              onClick={(event) => event.stopPropagation()}
              size={multiple ? 'sm' : 'icon-toolbar'}
              variant={multiple ? 'secondary' : 'ghost'}
              aria-label={
                multiple
                  ? t('tasksUi.open', 'Open')
                  : t('auto.components.skills.SkillsPage.moreActions', 'More actions')
              }
            >
              {multiple ? (
                <>
                  {t('tasksUi.open', 'Open')}
                  <CaretDown className="size-3" />
                </>
              ) : (
                <DotsThree className="size-4" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
            {multiple &&
              attached.map((w) => (
                <DropdownMenuItem key={w.id} onSelect={() => onOpen(w.id)}>
                  {w.displayName}
                </DropdownMenuItem>
              ))}
            <DropdownMenuItem onSelect={() => onCreate()}>
              {t('tasksUi.newWorkspace', 'New workspace')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
