import { DeviceMobile as Smartphone } from '@phosphor-icons/react'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { PairedMobileDevice } from './paired-mobile-devices'
import { LegacyEncryptionNotice } from '../settings/legacy-encryption-notice'

type MobileDevicesSectionProps = {
  devices: readonly PairedMobileDevice[]
  devicesLoaded: boolean
  onRevoke: (deviceId: string) => void
  revokingDeviceIds: readonly string[]
}

export function MobileDevicesSection({
  devices,
  devicesLoaded,
  onRevoke,
  revokingDeviceIds
}: MobileDevicesSectionProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  return (
    <section className="mp-section">
      <h3 className="mp-section-title">
        {t('auto.components.settings.MobilePane.5f539ff331', 'Paired devices')}
      </h3>
      {devices.length === 0 ? (
        <p className="mp-section-empty">
          {devicesLoaded
            ? t('auto.components.settings.MobilePane.1b1b70279a', 'No devices paired yet.')
            : '…'}
        </p>
      ) : (
        <div className="mp-srows">
          {devices.map((device) => {
            const revoking = revokingDeviceIds.includes(device.deviceId)
            return (
              <div key={device.deviceId} className="mp-srow">
                <span className="mp-srow-icon" aria-hidden>
                  <Smartphone className="size-4" />
                </span>
                <div className="mp-srow-label">
                  <div className="mp-srow-name">{device.name}</div>
                  <div className="mp-srow-meta">
                    {t('auto.components.mobile.MobileHero.94829abdb1', 'Paired')}{' '}
                    {new Date(device.pairedAt).toLocaleDateString(intlLocale)}
                    {device.keyFingerprint ? (
                      <span className="ml-2 font-mono text-[11px]">{device.keyFingerprint}</span>
                    ) : null}
                  </div>
                  {device.usesLegacyEncryption ? (
                    <LegacyEncryptionNotice
                      message={t(
                        'auto.components.settings.MobilePane.legacyEncryption',
                        'Uses older encryption. Update the Orca app on this device.'
                      )}
                    />
                  ) : device.olderPairingMethod ? (
                    <div className="mp-srow-meta">
                      {t(
                        'auto.components.settings.MobilePane.olderPairingMethod',
                        'Uses an older pairing method. Update the Orca app on this phone.'
                      )}
                    </div>
                  ) : null}
                </div>
                {/* oxlint-disable-next-line manta/shared-controls -- mobile-pane controls use the scoped mp-* stylesheet rather than the tailwind shared-control system. */}
                <button
                  type="button"
                  className="mp-btn-ghost-sm"
                  onClick={() => onRevoke(device.deviceId)}
                  disabled={revoking}
                  aria-label={t(
                    'auto.components.mobile.MobileHero.34f878d04f',
                    'Revoke {{value0}}',
                    {
                      value0: device.name
                    }
                  )}
                >
                  {t('auto.components.mobile.MobileHero.f9cbf4bb53', 'Revoke device')}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
