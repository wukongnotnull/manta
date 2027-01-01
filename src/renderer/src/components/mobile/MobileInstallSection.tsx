import { ArrowSquareOut, Copy } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { AndroidLogo, IosBrandIcon } from './MobileBrandIcons'
import { MobileAndroidInstallHelp } from './MobileAndroidInstallHelp'
import type { InstallCopy, Platform } from './mobile-platform-copy'
import { useTranslate } from '@/i18n/use-translate'

type MobileInstallSectionProps = {
  platform: Platform
  onPlatformChange: (next: Platform) => void
  installQrUrl: string | null
  installCopy: InstallCopy
  onOpenAndroidInstallGuide: () => void
  onOpenInstallUrl: () => void
  onCopyInstallUrl: () => void
}

export function MobileInstallSection({
  platform,
  onPlatformChange,
  installQrUrl,
  installCopy,
  onOpenAndroidInstallGuide,
  onOpenInstallUrl,
  onCopyInstallUrl
}: MobileInstallSectionProps): React.JSX.Element {
  const t = useTranslate()
  const title = t('auto.components.mobile.MobileInstallSection.needApp', 'Install the app')
  return (
    <section className="mp-step">
      <h3 className="mp-section-title">
        <span className="mp-step-number">1</span>
        {title}
      </h3>
      <SegmentedControl<Platform>
        size="sm"
        ariaLabel={title}
        value={platform}
        onChange={onPlatformChange}
        options={[
          {
            value: 'ios',
            label: (
              <span className="flex items-center gap-1.5">
                <IosBrandIcon />
                {t('auto.components.mobile.MobileHero.711e6f4b47', 'iOS')}
              </span>
            )
          },
          {
            value: 'android',
            label: (
              <span className="flex items-center gap-1.5">
                <AndroidLogo />
                {t('auto.components.mobile.MobileHero.ac1eb64952', 'Android')}
              </span>
            )
          }
        ]}
      />
      <div className="mp-qr mp-install-qr">
        {installQrUrl ? (
          <img
            src={installQrUrl}
            alt={t('auto.components.mobile.MobileHero.3241f3c26a', 'Install QR')}
          />
        ) : (
          <span className="mp-qr-empty">
            {t(
              'auto.components.mobile.MobileInstallSection.scanInstall',
              'You can also copy the install link below and open it on your phone.'
            )}
          </span>
        )}
      </div>
      <div className="mp-inline-actions">
        <Button type="button" variant="outline" size="sm" onClick={onOpenInstallUrl}>
          {installCopy.ctaLabel}
          <ArrowSquareOut className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost-muted" size="sm" onClick={onCopyInstallUrl}>
          <Copy className="size-3.5" />
          {t('auto.components.mobile.MobileHero.aa97420ba4', 'Copy install link')}
        </Button>
        {platform === 'android' ? (
          <MobileAndroidInstallHelp onOpenGuide={onOpenAndroidInstallGuide} />
        ) : null}
      </div>
    </section>
  )
}
