import type React from 'react'
import {
  CheckCircle as CheckCircle2,
  CaretLeft as ChevronLeft,
  Circle as CircleDot,
  Copy,
  MagnifyingGlass as Search
} from '@phosphor-icons/react'

import { useTranslate } from '@/i18n/use-translate'
import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function TaskPageGitHubDuplicatePicker({
  closeAsDuplicate,
  directDuplicateTarget,
  duplicateError,
  duplicatePickerTitle,
  duplicateSearch,
  filteredDuplicateCandidates,
  handleDuplicateSearchSubmit,
  setDuplicateError,
  setDuplicatePickerOpen,
  setDuplicateSearch
}: {
  closeAsDuplicate: (targetIssueNumber: number | string) => void
  directDuplicateTarget: number | null
  duplicateError: string | null
  duplicatePickerTitle: string
  duplicateSearch: string
  filteredDuplicateCandidates: GitHubWorkItem[]
  handleDuplicateSearchSubmit: () => void
  setDuplicateError: React.Dispatch<React.SetStateAction<string | null>>
  setDuplicatePickerOpen: React.Dispatch<React.SetStateAction<boolean>>
  setDuplicateSearch: React.Dispatch<React.SetStateAction<string>>
}): React.JSX.Element {
  const t = useTranslate()
  const searchPlaceholder = t('auto.components.TaskPage.searchIssues', 'Search issues')
  return (
    <div>
      <div className="flex items-center gap-2 px-1 py-1.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="size-7"
          onClick={() => {
            setDuplicatePickerOpen(false)
            setDuplicateSearch('')
            setDuplicateError(null)
          }}
          aria-label={t('auto.components.TaskPage.backToCloseReasons', 'Back')}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="min-w-0 truncate text-[12px] font-semibold">{duplicatePickerTitle}</span>
      </div>
      <div className="relative px-1 pb-2">
        <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
        <Input
          autoFocus
          value={duplicateSearch}
          onChange={(event) => {
            setDuplicateSearch(event.target.value)
            setDuplicateError(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              handleDuplicateSearchSubmit()
            }
          }}
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          className="h-9 pl-8 text-[12px]"
          aria-invalid={duplicateError ? true : undefined}
        />
      </div>
      {duplicateError ? (
        <p className="px-2 pb-2 text-[11px] text-destructive">{duplicateError}</p>
      ) : null}
      <div className="scrollbar-sleek max-h-72 overflow-y-auto pr-1">
        {directDuplicateTarget ? (
          <Button
            type="button"
            onClick={() => closeAsDuplicate(directDuplicateTarget)}
            variant="picker-item"
            size="picker-item"
          >
            <Copy className="size-4 text-primary" />
            <span className="min-w-0 flex-1 text-[12px] font-medium">
              {t('auto.components.TaskPage.useIssueNumber', 'Use issue #{{value0}}', {
                value0: directDuplicateTarget
              })}
            </span>
          </Button>
        ) : null}
        {filteredDuplicateCandidates.map((candidate) => (
          <Button
            key={`${candidate.repoId}:${candidate.number}`}
            type="button"
            onClick={() => closeAsDuplicate(candidate.number)}
            variant="picker-item"
            size="picker-item"
            className="items-start"
          >
            {candidate.state === 'closed' ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
            ) : (
              <CircleDot className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-medium leading-snug">{candidate.title}</span>
            </span>
            <span className="shrink-0 text-[12px] text-muted-foreground">#{candidate.number}</span>
          </Button>
        ))}
        {!directDuplicateTarget && filteredDuplicateCandidates.length === 0 ? (
          <p className="px-2 py-3 text-[12px] text-muted-foreground">
            {t('auto.components.TaskPage.noMatchingIssuesLoaded', 'No matching issues loaded.')}
          </p>
        ) : null}
      </div>
    </div>
  )
}
