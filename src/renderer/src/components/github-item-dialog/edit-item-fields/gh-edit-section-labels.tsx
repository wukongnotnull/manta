import { CheckboxIndicator } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import React from 'react'
import { CaretDown as ChevronDown, SpinnerGap as LoaderCircle, Pencil } from '@phosphor-icons/react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { GitHubLabelsSettingsLink } from './github-labels-settings-link'

export function GHEditSectionLabelsColumn({
  localLabels,
  repoLabels,
  repositoryLabelsUrl,
  isPending,
  popoverOpen,
  onPopoverOpenChange,
  onToggle
}: {
  localLabels: string[]
  repoLabels: { data: string[]; loading: boolean; error: string | null }
  repositoryLabelsUrl: string | null
  isPending: boolean
  popoverOpen: boolean
  onPopoverOpenChange: (open: boolean) => void
  onToggle: (label: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
        <span>{t('auto.components.GitHubItemDialog.217e55d87c', 'Labels')}</span>
        <Popover open={popoverOpen} onOpenChange={onPopoverOpenChange}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              disabled={isPending || repoLabels.loading}
              aria-label={t('auto.components.GitHubItemDialog.4ba0132f37', 'Edit labels')}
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
            {repoLabels.error ? (
              <div className="px-2 py-3 text-center text-[12px] text-destructive wrap-anywhere">
                {repoLabels.error}
              </div>
            ) : null}
            {!repoLabels.error ? (
              <div>
                {repoLabels.data.map((label) => (
                  <Button
                    key={label}
                    type="button"
                    onClick={() => onToggle(label)}
                    variant="picker-item"
                    size="picker-item"
                    aria-pressed={localLabels.includes(label)}
                  >
                    <CheckboxIndicator checked={localLabels.includes(label)} />
                    {label}
                  </Button>
                ))}
              </div>
            ) : null}
            <GitHubLabelsSettingsLink
              url={repositoryLabelsUrl}
              separated={!repoLabels.error && repoLabels.data.length > 0}
              onOpen={() => onPopoverOpenChange(false)}
            />
          </PopoverContent>
        </Popover>
      </div>
      {localLabels.length === 0 ? (
        <div className="text-[12px] text-muted-foreground">
          {t('auto.components.GitHubItemDialog.886a64b081', 'None yet')}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {localLabels.map((name) => (
            <span
              key={name}
              className="inline-flex items-center rounded-full border border-border/50 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground"
            >
              {name}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

export function GHEditSectionLabelsPill({
  localLabels,
  repoLabels,
  repositoryLabelsUrl,
  isPending,
  popoverOpen,
  onPopoverOpenChange,
  onToggle
}: {
  localLabels: string[]
  repoLabels: { data: string[]; loading: boolean; error: string | null }
  repositoryLabelsUrl: string | null
  isPending: boolean
  popoverOpen: boolean
  onPopoverOpenChange: (open: boolean) => void
  onToggle: (label: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <Popover open={popoverOpen} onOpenChange={onPopoverOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          disabled={isPending || repoLabels.loading}
          variant="combobox"
          size="xs"
        >
          {localLabels.length === 0 ? (
            <span className="text-muted-foreground">
              {t('auto.components.GitHubItemDialog.f41ec96c13', '+ Label')}
            </span>
          ) : (
            localLabels.map((name) => (
              <span key={name} className="text-[10px] text-muted-foreground">
                {name}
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
        {repoLabels.error ? (
          <div className="px-2 py-3 text-center text-[12px] text-destructive wrap-anywhere">
            {repoLabels.error}
          </div>
        ) : null}
        {!repoLabels.error ? (
          <div>
            {repoLabels.data.map((label) => (
              <Button
                key={label}
                type="button"
                onClick={() => onToggle(label)}
                variant="picker-item"
                size="picker-item"
                aria-pressed={localLabels.includes(label)}
              >
                <CheckboxIndicator checked={localLabels.includes(label)} />
                {label}
              </Button>
            ))}
          </div>
        ) : null}
        <GitHubLabelsSettingsLink
          url={repositoryLabelsUrl}
          separated={!repoLabels.error && repoLabels.data.length > 0}
          onOpen={() => onPopoverOpenChange(false)}
        />
      </PopoverContent>
    </Popover>
  )
}
