import { ArrowSquareOut as ExternalLink } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

type MobileAndroidInstallHelpProps = {
  onOpenGuide: () => void
}

export function MobileAndroidInstallHelp({
  onOpenGuide
}: MobileAndroidInstallHelpProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <Button
      type="button"
      variant="link-muted"
      size="inlineText"
      className="h-6"
      onClick={onOpenGuide}
    >
      {t('auto.components.mobile.MobileHero.androidHelp.guide', 'Install guide')}
      <ExternalLink className="size-3" />
    </Button>
  )
}
