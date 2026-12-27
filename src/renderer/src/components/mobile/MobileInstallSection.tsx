import { useEffect, useRef, useState } from 'react'
import { CaretDown as ChevronDown, Copy } from '@phosphor-icons/react'
import { cn } from '../../lib/class-names'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible'
import { AndroidLogo, IosBrandIcon } from './MobileBrandIcons'
import { MobileAndroidInstallHelp } from './MobileAndroidInstallHelp'
import type { InstallCopy, Platform } from './mobile-platform-copy'
import { useTranslate } from '@/i18n/use-translate'

type MobileInstallSectionProps = {
  platform: Platform
  onPlatformChange: (next: Platform) => void
  installQrUrl: string | null
  installCopy: InstallCopy
  defaultOpen: boolean
  onOpenAndroidInstallGuide: () => void
  onOpenInstallUrl: () => void
  onCopyInstallUrl: () => void
}

export function MobileInstallSection({
  platform,
  onPlatformChange,
  installQrUrl,
  installCopy,
  defaultOpen,
  onOpenAndroidInstallGuide,
  onOpenInstallUrl,
  onCopyInstallUrl
}: MobileInstallSectionProps): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(defaultOpen)
  // Devices load async; open for first-time users once the empty list settles, unless they toggled first.
  const userToggledRef = useRef(false)
  useEffect(() => {
    if (defaultOpen && !userToggledRef.current) {
      setOpen(true)
    }
  }, [defaultOpen])
  return (
    <Collapsible
      open={open}
      onOpenChange={(next) => {
        userToggledRef.current = true
        setOpen(next)
      }}
      className="mt-3"
    >
      <CollapsibleTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- mobile-pane disclosure uses the scoped mp-* stylesheet rather than the tailwind shared-control system. */}
        <button type="button" className="mp-disclosure-trigger">
          {t(
            'auto.components.mobile.MobileInstallSection.needApp',
            'Don’t have the app yet? Install it first'
          )}
          <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mp-install-body">
          <div className="mp-install-copy">
            <p className="mp-disclosure-hint">
              {t(
                'auto.components.mobile.MobileInstallSection.scanInstall',
                'Scan this download QR with your phone’s camera, or open the store listing directly.'
              )}
            </p>
            <div className="mp-tab-toggle">
              <button
                type="button"
                className={cn(platform === 'ios' && 'is-active')}
                aria-pressed={platform === 'ios'}
                onClick={() => onPlatformChange('ios')}
              >
                <IosBrandIcon />
                {t('auto.components.mobile.MobileHero.711e6f4b47', 'iOS')}
              </button>
              <button
                type="button"
                className={cn(platform === 'android' && 'is-active')}
                aria-pressed={platform === 'android'}
                onClick={() => onPlatformChange('android')}
              >
                <AndroidLogo />
                {t('auto.components.mobile.MobileHero.ac1eb64952', 'Android')}
              </button>
            </div>
            <div className="mp-inline-actions">
              <button type="button" className="mp-ghost-action" onClick={onOpenInstallUrl}>
                {installCopy.ctaLabel}
              </button>
              <button type="button" className="mp-text-link" onClick={onCopyInstallUrl}>
                <Copy className="size-3.5" />
                {t('auto.components.mobile.MobileHero.aa97420ba4', 'Copy install link')}
              </button>
            </div>
            {platform === 'android' ? (
              <MobileAndroidInstallHelp onOpenGuide={onOpenAndroidInstallGuide} />
            ) : null}
          </div>
          <div className="mp-qr mp-install-qr">
            {installQrUrl ? (
              <img
                src={installQrUrl}
                alt={t('auto.components.mobile.MobileHero.3241f3c26a', 'Install QR')}
              />
            ) : null}
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
