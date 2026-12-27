import { Button } from '@/components/ui/button'
import {
  CaretLeft as ChevronLeft,
  ArrowBendDownLeft as CornerDownLeft,
  Spinner as Loader2
} from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'

type OnboardingFooterProps = {
  shouldShowSetUpLater: boolean
  busyLabel: string | null
  onSetUpLater: () => void
  stepIndex: number
  onBack: () => void
  showPrimary: boolean
  primaryBusy: boolean
  primaryLabel: string
  shortcutModifierLabel: string
  onPrimary: () => void
}

export function OnboardingFooter({
  shouldShowSetUpLater,
  busyLabel,
  onSetUpLater,
  stepIndex,
  onBack,
  showPrimary,
  primaryBusy,
  primaryLabel,
  shortcutModifierLabel,
  onPrimary
}: OnboardingFooterProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <footer className="mt-6 flex flex-none items-center justify-between border-t border-border pt-5">
      {shouldShowSetUpLater ? (
        <Button
          variant="ghost-muted"
          size="default"
          disabled={Boolean(busyLabel)}
          onClick={onSetUpLater}
        >
          {t('auto.components.onboarding.OnboardingFooter.111d3f8d92', 'Set up later')}
        </Button>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-2">
        {stepIndex > 0 && (
          <Button variant="outline" size="default" disabled={Boolean(busyLabel)} onClick={onBack}>
            <ChevronLeft className="size-4" />
            {t('auto.components.onboarding.OnboardingFooter.ba58547306', 'Back')}
          </Button>
        )}
        {showPrimary && (
          <Button
            variant="default"
            size="default"
            aria-busy={primaryBusy}
            disabled={Boolean(busyLabel)}
            onClick={onPrimary}
          >
            {primaryBusy ? <Loader2 className="size-4 animate-spin" /> : null}
            {primaryLabel}
            <span className="ml-1 inline-flex items-center gap-0.5 rounded border border-primary-foreground/20 px-1.5 py-0.5 text-[10px] font-medium leading-none text-current/80">
              <span>{shortcutModifierLabel}</span>
              <CornerDownLeft className="size-3" />
            </span>
          </Button>
        )}
      </div>
    </footer>
  )
}
