import React from 'react'
import { CaretDown as ChevronDown, SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'

export const LINEAR_ESTIMATE_PRESETS = [1, 2, 3, 5, 8] as const

export function formatLinearEstimateLabel(
  estimate: number | null | undefined,
  t: Translate = translate
): string {
  return estimate === null || estimate === undefined
    ? t('auto.components.LinearItemDrawer.setEstimate', 'Set estimate')
    : t('auto.components.LinearItemDrawer.estimateValue', 'Estimate {{estimate}}', {
        estimate
      })
}

export function formatLinearEstimateInput(estimate: number | null | undefined): string {
  return estimate === null || estimate === undefined ? '' : String(estimate)
}

export function LinearEditChipAdornment({
  loading,
  pending
}: {
  loading?: boolean
  pending?: boolean
}): React.JSX.Element {
  if (loading || pending) {
    return <LoaderCircle className="size-3 shrink-0 animate-spin opacity-70" />
  }

  return <ChevronDown className="size-3 shrink-0 opacity-55" />
}
