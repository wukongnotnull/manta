import { useTranslate } from '@/i18n/use-translate'
import type { PairingNetworkInterface } from '../../../../shared/remote-runtime/pairing/pairing-address-auto-selection'
import type { Platform } from './mobile-platform-copy'
import type { PairedMobileDevice } from './paired-mobile-devices'
import { getInstallCopy } from './mobile-platform-copy'
import { MobileDevicesSection } from './MobileDevicesSection'
import { MobilePairingCard } from './MobilePairingCard'
import { MobileInstallSection } from './MobileInstallSection'
import type { MobilePairingConnectionMode } from '../../../../shared/remote-runtime/pairing/mobile-pairing-connection-mode'
import type { MobileRelayMintFailure } from '../../../../shared/remote-runtime/relay/mobile-relay-mint-failure'

type MobilePageContentProps = {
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
}

export function MobilePageContent({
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
  setPlatform
}: MobilePageContentProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="mobile-page-root scrollbar-sleek min-h-0">
      <div className="mp-setup">
        <MobileInstallSection
          platform={platform}
          onPlatformChange={setPlatform}
          installQrUrl={installQrUrl}
          installCopy={getInstallCopy(platform, t)}
          onOpenAndroidInstallGuide={openAndroidInstallGuide}
          onOpenInstallUrl={openInstallUrl}
          onCopyInstallUrl={copyInstallUrl}
        />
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
      </div>
      <MobileDevicesSection
        devices={devices}
        devicesLoaded={devicesLoaded}
        onRevoke={revokeDevice}
        revokingDeviceIds={revokingDeviceIds}
      />
    </div>
  )
}
