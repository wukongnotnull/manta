import { CheckboxIndicator } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import React from 'react'
import { CaretDown as ChevronDown, SpinnerGap as LoaderCircle, Pencil } from '@phosphor-icons/react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { GitHubAssignableUser } from '../../../../../shared/github/pull-requests/pull-request-types'
import { useTranslate } from '@/i18n/use-translate'

export function GHEditSectionAssigneesColumn({
  localAssignees,
  repoAssignees,
  isPending,
  popoverOpen,
  onPopoverOpenChange,
  onToggle
}: {
  localAssignees: string[]
  repoAssignees: { data: GitHubAssignableUser[]; loading: boolean; error: string | null }
  isPending: boolean
  popoverOpen: boolean
  onPopoverOpenChange: (open: boolean) => void
  onToggle: (login: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
        <span>{t('auto.components.GitHubItemDialog.83ac703dda', 'Assignees')}</span>
        <Popover open={popoverOpen} onOpenChange={onPopoverOpenChange}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              disabled={isPending || repoAssignees.loading}
              aria-label={t('auto.components.GitHubItemDialog.76adcf5fe2', 'Edit assignees')}
              variant="ghost"
              size="icon-xs"
            >
              {isPending ? (
                <LoaderCircle className="size-3 animate-spin" />
              ) : (
                <Pencil className="size-3" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="popover-scroll-content scrollbar-sleek w-60 p-1" align="end">
            {repoAssignees.error ? (
              <div className="px-2 py-3 text-center text-[12px] text-destructive wrap-anywhere">
                {repoAssignees.error}
              </div>
            ) : (
              <div>
                {repoAssignees.data.map((user) => (
                  <Button
                    key={user.login}
                    type="button"
                    onClick={() => onToggle(user.login)}
                    variant="picker-item"
                    size="picker-item"
                    aria-pressed={localAssignees.includes(user.login)}
                  >
                    <CheckboxIndicator checked={localAssignees.includes(user.login)} />
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate">{user.login}</span>
                      {user.name && (
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {user.name}
                        </span>
                      )}
                    </span>
                  </Button>
                ))}
              </div>
            )}
          </PopoverContent>
        </Popover>
      </div>
      {localAssignees.length === 0 ? (
        <div className="text-[12px] text-muted-foreground">
          {t('auto.components.GitHubItemDialog.c67de9e2fe', 'No one assigned')}
        </div>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {localAssignees.map((login) => {
            const user = repoAssignees.data.find((u) => u.login === login)
            return (
              <li key={login} className="flex min-w-0 items-center gap-2">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt=""
                    className="size-5 shrink-0 rounded-full border border-border/40 object-cover"
                  />
                ) : (
                  <div className="size-5 shrink-0 rounded-full bg-muted" />
                )}
                <span className="min-w-0 truncate text-[12px] font-medium text-foreground">
                  {login}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export function GHEditSectionAssigneesPill({
  localAssignees,
  repoAssignees,
  isPending,
  popoverOpen,
  onPopoverOpenChange,
  onToggle
}: {
  localAssignees: string[]
  repoAssignees: { data: GitHubAssignableUser[]; loading: boolean; error: string | null }
  isPending: boolean
  popoverOpen: boolean
  onPopoverOpenChange: (open: boolean) => void
  onToggle: (login: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <Popover open={popoverOpen} onOpenChange={onPopoverOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          disabled={isPending || repoAssignees.loading}
          variant="combobox"
          size="xs"
        >
          {localAssignees.length === 0 ? (
            <span className="text-muted-foreground">
              {t('auto.components.GitHubItemDialog.c6f37a563d', '+ Assignee')}
            </span>
          ) : (
            localAssignees.map((login) => (
              <span key={login} className="text-[10px] text-muted-foreground">
                {login}
              </span>
            ))
          )}
          {isPending ? (
            <LoaderCircle className="size-3 animate-spin text-muted-foreground" />
          ) : (
            <ChevronDown className="size-2.5 opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="popover-scroll-content scrollbar-sleek w-52 p-1" align="start">
        {repoAssignees.error ? (
          <div className="px-2 py-3 text-center text-[12px] text-destructive wrap-anywhere">
            {repoAssignees.error}
          </div>
        ) : (
          <div>
            {repoAssignees.data.map((user) => (
              <Button
                key={user.login}
                type="button"
                onClick={() => onToggle(user.login)}
                variant="picker-item"
                size="picker-item"
                aria-pressed={localAssignees.includes(user.login)}
              >
                <CheckboxIndicator checked={localAssignees.includes(user.login)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{user.login}</span>
                  {user.name && (
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {user.name}
                    </span>
                  )}
                </span>
              </Button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
