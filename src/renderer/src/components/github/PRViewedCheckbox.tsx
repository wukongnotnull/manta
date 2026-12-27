import React from 'react'
import { SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { CheckboxIndicator } from '@/components/ui/checkbox'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'

export function PRViewedCheckbox({
  checked,
  pending,
  filePath,
  onToggle
}: {
  checked: boolean
  pending: boolean
  filePath: string
  onToggle: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="xs"
          type="button"
          role="checkbox"
          data-viewed-path={filePath}
          aria-checked={checked}
          aria-label={
            checked
              ? t('github.viewed.unmarkFile', 'Unmark {{path}} as viewed', {
                  path: filePath
                })
              : t('github.viewed.markFile', 'Mark {{path}} as viewed', { path: filePath })
          }
          disabled={pending}
          onClick={(event) => {
            event.stopPropagation()
            onToggle()
          }}
        >
          {pending ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <CheckboxIndicator checked={checked} />
          )}
          <span>{t('auto.components.GitHubItemDialog.af924014f8', 'Viewed')}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {checked
          ? t('auto.components.GitHubItemDialog.ba8e329d92', 'Unmark viewed')
          : t('auto.components.GitHubItemDialog.16c1abe76c', 'Mark viewed')}
      </TooltipContent>
    </Tooltip>
  )
}
