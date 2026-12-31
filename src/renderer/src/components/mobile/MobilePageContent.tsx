import { RailPageTitle, RailPageTitleBar } from '@/components/rail-page/RailPageTitle'
import { Trans } from 'react-i18next'
import { useTranslate } from '@/i18n/use-translate'
import { i18n } from '@/i18n/i18n'
import type { PairingNetworkInterface } from '../../../../shared/remote-runtime/pairing/pairing-address-auto-selection'
import type { Platform } from './mobile-platform-copy'
import type { PairedMobileDevice } from './paired-mobile-devices'
import { getInstallCopy } from './mobile-platform-copy'
import { MobilePageToolbar } from './MobilePageToolbar'
import { MobileDevicesSection } from './MobileDevicesSection'
import { MobilePairingCard } from './MobilePairingCard'
import { MobileInstallSection } from './MobileInstallSection'
import { PhoneCarousel } from './PhoneCarousel'
import type { MobilePairingConnectionMode } from '../../../../shared/remote-runtime/pairing/mobile-pairing-connection-mode'
import type { MobileRelayMintFailure } from '../../../../shared/remote-runtime/relay/mobile-relay-mint-failure'

type MobilePageContentProps = {
  closeMobilePage: () => void
  copyInstallUrl: () => void
  copyPairingCode: () => void
  devices: readonly PairedMobileDevice[]
  devicesLoaded: boolean
  generatePairing: (rotate: boolean) => void
  canGeneratePairing: boolean
  handleAddressChange: (address: string) => void
  customAddresses: readonly string[]
  selectedAddressIsCustom: boolean
  onCustomAddressSelect: (address: string) => void
  onCustomAddressRemove: (address: string) => void
  beforeCustomAddressChange: (address: string) => Promise<boolean>
  installQrUrl: string | null
  loadNetworkInterfaces: () => void
  networkInterfaces: PairingNetworkInterface[]
  openAndroidInstallGuide: () => void
  openInstallUrl: () => void
  pairLoading: boolean
  connectionMode: MobilePairingConnectionMode
  handleConnectionModeChange: (mode: MobilePairingConnectionMode) => void
  pairQrDataUrl: string | null
  pairQrSize: number | null
  pairingUrl: string | null
  pairingEndpoint: string | null
  pairingQrError: boolean
  relayMintFailure: MobileRelayMintFailure | null
  onUseLan: () => void
  onRetryRelay: () => void
  onCopyRelayDiagnostics: () => void
  platform: Platform
  refreshingNetworkInterfaces: boolean
  revokeDevice: (id: string) => void
  revokingDeviceIds: readonly string[]
  selectedAddress: string | undefined
  setPlatform: (platform: Platform) => void
  showMobileButton: boolean
  toggleMobileSidebarButton: () => void
}

export function MobilePageContent({
  closeMobilePage,
  copyInstallUrl,
  copyPairingCode,
  devices,
  devicesLoaded,
  generatePairing,
  canGeneratePairing,
  handleAddressChange,
  customAddresses,
  selectedAddressIsCustom,
  onCustomAddressSelect,
  onCustomAddressRemove,
  beforeCustomAddressChange,
  installQrUrl,
  loadNetworkInterfaces,
  networkInterfaces,
  openAndroidInstallGuide,
  openInstallUrl,
  pairLoading,
  connectionMode,
  handleConnectionModeChange,
  pairQrDataUrl,
  pairQrSize,
  pairingUrl,
  pairingEndpoint,
  pairingQrError,
  relayMintFailure,
  onUseLan,
  onRetryRelay,
  onCopyRelayDiagnostics,
  platform,
  refreshingNetworkInterfaces,
  revokeDevice,
  revokingDeviceIds,
  selectedAddress,
  setPlatform,
  showMobileButton,
  toggleMobileSidebarButton
}: MobilePageContentProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <RailPageTitleBar />
      <div className="mobile-page-root scrollbar-sleek min-h-0">
        <div className="mp-body">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <RailPageTitle>
              {t('auto.components.sidebar.SidebarNav.1b5c41caee', 'Manta Mobile')}
            </RailPageTitle>
            <MobilePageToolbar
              showMobileButton={showMobileButton}
              onClose={closeMobilePage}
              onToggleMobileSidebarButton={toggleMobileSidebarButton}
            />
          </div>
          <div className="mp-columns">
            <div className="mp-main">
              <h2 className="mp-title">
                {t('auto.components.mobile.MobilePage.pocketTitle', 'Your agent, in your pocket.')}
              </h2>
              <p className="mp-sub">
                {t(
                  'auto.components.mobile.MobilePage.pocketSubtitle',
                  'Manta on iOS and Android mirrors your desktop sessions and approvals. Agents keep moving when you step away from your desk.'
                )}
              </p>

              <MobileDevicesSection
                devices={devices}
                devicesLoaded={devicesLoaded}
                onRevoke={revokeDevice}
                revokingDeviceIds={revokingDeviceIds}
              />

              <section className="mp-section">
                <h3 className="mp-section-title">
                  {t('auto.components.mobile.MobilePage.addDevice', 'Add a device')}
                </h3>
                <p className="mp-section-desc">
                  <Trans
                    i18n={i18n}
                    defaults={t(
                      'auto.components.mobile.MobileHero.openAppAndScan',
                      'Open Orca Mobile, tap <strong>Pair Desktop</strong>, and scan the code.'
                    )}
                    components={{ strong: <strong /> }}
                  />
                </p>
                <MobilePairingCard
                  pairQrDataUrl={pairQrDataUrl}
                  pairQrSize={pairQrSize}
                  pairingUrl={pairingUrl}
                  pairingEndpoint={pairingEndpoint}
                  pairingQrError={pairingQrError}
                  relayMintFailure={relayMintFailure}
                  onUseLan={onUseLan}
                  onRetryRelay={onRetryRelay}
                  onCopyRelayDiagnostics={onCopyRelayDiagnostics}
                  pairLoading={pairLoading}
                  connectionMode={connectionMode}
                  onConnectionModeChange={handleConnectionModeChange}
                  onRegeneratePairing={() => generatePairing(true)}
                  canGeneratePairing={canGeneratePairing}
                  onCopyPairingCode={copyPairingCode}
                  networkInterfaces={networkInterfaces}
                  customAddresses={customAddresses}
                  selectedAddress={selectedAddress}
                  selectedAddressIsCustom={selectedAddressIsCustom}
                  onSelectedAddressChange={handleAddressChange}
                  onCustomAddressSelect={onCustomAddressSelect}
                  onCustomAddressRemove={onCustomAddressRemove}
                  beforeCustomAddressChange={beforeCustomAddressChange}
                  onRefreshNetworkInterfaces={loadNetworkInterfaces}
                  refreshingNetworkInterfaces={refreshingNetworkInterfaces}
                />
                <MobileInstallSection
                  platform={platform}
                  onPlatformChange={setPlatform}
                  installQrUrl={installQrUrl}
                  installCopy={getInstallCopy(platform, t)}
                  defaultOpen={devicesLoaded && devices.length === 0}
                  onOpenAndroidInstallGuide={openAndroidInstallGuide}
                  onOpenInstallUrl={openInstallUrl}
                  onCopyInstallUrl={copyInstallUrl}
                />
              </section>
            </div>

            <aside
              className="mp-phone-aside"
              aria-label={t('auto.components.mobile.MobilePage.e17393c6a3', 'Phone preview')}
            >
              <PhoneCarousel />
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}
