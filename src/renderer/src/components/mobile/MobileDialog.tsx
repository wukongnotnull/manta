import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import '@/assets/mobile-page.css'
import { toast } from 'sonner'
import { DeviceMobile } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { PhoneCarousel } from './PhoneCarousel'
import { useMountedRef } from '@/hooks/useMountedRef'
import { restoreFocusOnClose } from '@/lib/overlay-interaction/overlay-focus-ownership'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { Platform } from './mobile-platform-copy'
import type { PairingNetworkInterface } from '../../../../shared/remote-runtime/pairing/pairing-address-auto-selection'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MobilePageContent } from './MobilePageContent'
import { useMobileInstallQr } from './use-mobile-install-qr'
import {
  canMintMobilePairingOffer,
  type MobilePairingConnectionMode
} from '../../../../shared/remote-runtime/pairing/mobile-pairing-connection-mode'
import { useMobilePairingConnectionMode } from './use-mobile-pairing-connection-mode'
import { useMobilePairingRelayLocalPath } from './use-mobile-pairing-relay-local-path'
import { useMobilePairingGeneration } from './use-mobile-pairing-generation'
import { useMobilePairingQrInvalidation } from './use-mobile-pairing-qr-invalidation'
import { useMobileInstallActions } from './use-mobile-install-actions'
import { useMobilePageDevices } from './use-mobile-page-devices'
import { usePairingOfferExpiry } from './use-pairing-offer-expiry'
import { useMobileRelayMintRecovery } from './use-mobile-relay-status'
import type { MobileRelayMintFailure } from '../../../../shared/remote-runtime/relay/mobile-relay-mint-failure'
import {
  type MobilePairingAddressChange,
  useMobilePairingAddressPreference
} from './use-mobile-pairing-address-preference'
import { appStoreActions } from '@/store/actions'

export default function MobileDialog(): React.JSX.Element {
  const t = useTranslate()
  const preview = t('auto.components.mobile.MobilePage.e17393c6a3', 'Phone preview')
  const returnFocus = useAppStoreKey('modalData', (data) => data.returnFocus)
  return (
    <Dialog open onOpenChange={(open) => !open && appStoreActions.closeModal()}>
      <DialogContent
        surface="panel"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          if (event.target instanceof HTMLElement) {
            event.preventDefault()
            event.target.focus({ preventScroll: true })
          }
        }}
        onCloseAutoFocus={(event) => {
          if (typeof returnFocus === 'function') {
            restoreFocusOnClose(event, () => returnFocus())
          }
        }}
        className="flex max-h-[calc(100dvh-3rem)] flex-col overflow-hidden sm:w-[calc(100%-3rem)] sm:max-w-3xl"
      >
        <DialogHeader className="shrink-0 flex-row items-center justify-between border-b py-3 pr-12 pl-5 text-left">
          <DialogTitle>
            {t('auto.components.sidebar.SidebarNav.1b5c41caee', 'Manta Mobile')}
          </DialogTitle>
          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" size="sm" variant="ghost-muted">
                <DeviceMobile className="size-3.5" />
                {preview}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" aria-label={preview} className="w-auto p-4">
              <div className="mobile-page-root mp-phone-preview" inert>
                <PhoneCarousel />
              </div>
            </PopoverContent>
          </Popover>
        </DialogHeader>
        <MobileDialogBody />
      </DialogContent>
    </Dialog>
  )
}

function MobileDialogBody(): React.JSX.Element {
  const [platform, setPlatform] = useState<Platform>('ios')

  const [pairQrDataUrl, setPairQrDataUrl] = useState<string | null>(null)
  const [pairQrSize, setPairQrSize] = useState<number | null>(null)
  const [pairingUrl, setPairingUrl] = useState<string | null>(null)
  const [pairExpiresAt, setPairExpiresAt] = useState<number | null>(null)
  const [pairingEndpoint, setPairingEndpoint] = useState<string | null>(null)
  const [pairingQrError, setPairingQrError] = useState(false)
  const [relayMintFailure, setRelayMintFailure] = useState<MobileRelayMintFailure | null>(null)
  const [pairLoading, setPairLoading] = useState(false)
  const signedIn = useAppStoreFields(
    ['orcaProfileAuthStatus'],
    (state) => state.orcaProfileAuthStatus?.state === 'connected'
  )
  const refreshAuthStatus = appStoreActions.fetchOrcaProfileAuthStatus
  const [connectionMode, setConnectionMode] = useMobilePairingConnectionMode()
  const relayLocalPath = useMobilePairingRelayLocalPath()
  const [networkInterfaces, setNetworkInterfaces] = useState<PairingNetworkInterface[]>([])
  const pairingAddressChangeRef = useRef<(change: MobilePairingAddressChange) => void>(() => {})
  const notifyPairingAddressChange = useCallback(
    (change: MobilePairingAddressChange): void => pairingAddressChangeRef.current(change),
    []
  )
  const {
    selectedAddress,
    selectedAddressIsCustom,
    customAddresses,
    selectAddress: handleAddressChange,
    selectCustomAddress: handleCustomAddressSelect,
    removeCustomAddress: handleCustomAddressRemove,
    selectAddressAfterRefresh
  } = useMobilePairingAddressPreference({
    networkInterfaces,
    onSelectionInvalidated: notifyPairingAddressChange
  })
  const [refreshingNetworkInterfaces, setRefreshingNetworkInterfaces] = useState(false)
  const hasGeneratedRef = useRef(false)
  const pairingRequestIdRef = useRef(0)
  // Gate minting on the settled lookup; a shared busy flag cannot distinguish overlapping requests.
  const [pairingFlowVisit] = useState(0)
  const [addressedFlowVisit, setAddressedFlowVisit] = useState<number | null>(null)
  const pairingAddressSettled = addressedFlowVisit === pairingFlowVisit
  const networkInterfacesRequestIdRef = useRef(0)
  const mountedRef = useMountedRef()
  const updateSettings = appStoreActions.updateSettings
  const { devices, devicesLoaded, revokeDevice, revokingDeviceIds } = useMobilePageDevices()
  const installQrUrl = useMobileInstallQr(platform)
  const { copyInstallUrl, openAndroidInstallGuide, openInstallUrl } =
    useMobileInstallActions(platform)

  const { generatePairing } = useMobilePairingGeneration({
    connectionMode,
    localPath: relayLocalPath,
    signedIn,
    selectedAddress,
    mountedRef,
    hasGeneratedRef,
    pairingRequestIdRef,
    setPairQrDataUrl,
    setPairQrSize,
    setPairingUrl,
    setPairExpiresAt,
    setPairingEndpoint,
    setPairingQrError,
    setPairLoading,
    setRelayMintFailure,
    refreshAuthStatus
  })
  useLayoutEffect(() => {
    pairingAddressChangeRef.current = ({ address, source }) => {
      const pairingContext = { connectionMode, signedIn }
      if (source === 'user') {
        if (canMintMobilePairingOffer(pairingContext)) {
          void generatePairing(true, address ?? '')
        }
        return
      }
      if (source === 'refresh') {
        if (hasGeneratedRef.current && canMintMobilePairingOffer(pairingContext)) {
          void generatePairing(true, address)
        }
        return
      }
      const shouldRegenerate = hasGeneratedRef.current || pairLoading
      pairingRequestIdRef.current += 1
      hasGeneratedRef.current = false
      setPairQrDataUrl(null)
      setPairQrSize(null)
      setPairingUrl(null)
      setPairingQrError(false)
      setRelayMintFailure(null)
      setPairLoading(false)
      if (shouldRegenerate && canMintMobilePairingOffer(pairingContext)) {
        void generatePairing(true, address ?? '')
      }
    }
  }, [connectionMode, generatePairing, pairLoading, signedIn])

  const handleConnectionModeChange = useCallback(
    (nextMode: MobilePairingConnectionMode): void => {
      if (nextMode === connectionMode) {
        return
      }
      // Central invalidation handles QR replacement for both this pick and cross-window preference changes.
      setRelayMintFailure(null)
      setConnectionMode(nextMode)
      void updateSettings({ mobilePairingConnectionMode: nextMode })
    },
    [connectionMode, updateSettings, setConnectionMode]
  )

  const copyRelayDiagnostics = useCallback(async (): Promise<void> => {
    if (relayMintFailure == null) {
      return
    }
    // Why: users share this payload — the selected address would leak a LAN/Tailscale IP or hostname.
    const payload = {
      kind: 'mobile_pairing_relay_failure',
      preferredConnectionMode: connectionMode,
      failure: relayMintFailure,
      at: new Date().toISOString()
    }
    try {
      await window.api.ui.writeClipboardText(JSON.stringify(payload, null, 2))
      if (mountedRef.current) {
        toast.success(
          translate('auto.components.mobile.MobilePage.diagnosticsCopied', 'Diagnostics copied')
        )
      }
    } catch {
      if (mountedRef.current) {
        toast.error(
          translate(
            'auto.components.mobile.MobilePage.diagnosticsCopyFailed',
            'Failed to copy diagnostics'
          )
        )
      }
    }
  }, [connectionMode, mountedRef, relayMintFailure])

  useMobilePairingQrInvalidation({
    connectionMode,
    localPath: relayLocalPath,
    signedIn,
    pairLoading,
    hasGeneratedRef,
    pairingRequestIdRef,
    setPairQrDataUrl,
    setPairQrSize,
    setPairingUrl,
    setPairingQrError,
    setPairLoading,
    setRelayMintFailure,
    regenerate: (mode, opts) => void generatePairing(opts.rotate, undefined, mode)
  })

  // The pairing card is always on screen, so a mint failure is always actionable here.
  const relayMintFailureShown = connectionMode === 'automatic'
  useMobileRelayMintRecovery({
    failure: relayMintFailureShown ? relayMintFailure : null,
    busy: pairLoading,
    onRecover: () => void generatePairing(true)
  })

  const loadNetworkInterfaces = useCallback(async () => {
    const requestId = ++networkInterfacesRequestIdRef.current
    const visit = pairingFlowVisit
    if (mountedRef.current) {
      setRefreshingNetworkInterfaces(true)
    }
    try {
      const result = await window.api.mobile.listNetworkInterfaces()
      // Only the latest lookup may move the address; stale selection changes would remint over the advertised offer.
      if (mountedRef.current && requestId === networkInterfacesRequestIdRef.current) {
        setNetworkInterfaces(result.interfaces)
        selectAddressAfterRefresh(result.interfaces)
      }
    } catch {
      // Network list is non-critical; the QR will still mint with default routing.
    } finally {
      // Only the newest request can settle its visit; older completions must not release minting or roll the marker back.
      if (mountedRef.current && requestId === networkInterfacesRequestIdRef.current) {
        setAddressedFlowVisit(visit)
        setRefreshingNetworkInterfaces(false)
      }
    }
  }, [mountedRef, pairingFlowVisit, selectAddressAfterRefresh])

  useEffect(() => {
    void loadNetworkInterfaces()
  }, [loadNetworkInterfaces])

  const beforeCustomAddressChange = useCallback(
    async (address: string): Promise<boolean> => {
      if (!canMintMobilePairingOffer({ connectionMode, signedIn })) {
        return true
      }
      try {
        const result = await window.api.mobile.getPairingQR({ address, connectionMode })
        return result.available && result.qrDataUrl !== null
      } catch {
        return false
      }
    },
    [connectionMode, signedIn]
  )

  const copyPairingCode = useCallback(async () => {
    if (!pairingUrl) {
      return
    }
    try {
      await window.api.ui.writeClipboardText(pairingUrl)
      if (mountedRef.current) {
        toast.success(
          translate('auto.components.mobile.MobilePage.3c1f7168bb', 'Pairing code copied')
        )
      }
    } catch (err) {
      console.error('writeClipboardText failed', err)
      if (mountedRef.current) {
        toast.error(
          translate('auto.components.mobile.MobilePage.6a66e38943', 'Failed to copy pairing code')
        )
      }
    }
  }, [mountedRef, pairingUrl])

  // Auto-mint once prerequisites settle; explicit regeneration owns subsequent mints.
  const canGenerate = canMintMobilePairingOffer({ connectionMode, signedIn })
  useEffect(() => {
    if (hasGeneratedRef.current || !canGenerate || !pairingAddressSettled) {
      return
    }
    void generatePairing(false)
  }, [canGenerate, generatePairing, pairingAddressSettled])

  // Refresh only a code on screen; the old one stays valid for a phone mid-scan.
  const pairingCodeShown = pairingUrl != null
  usePairingOfferExpiry(pairingCodeShown ? pairExpiresAt : null, () => void generatePairing(false))

  // Show address waiting as busy separately from pairLoading, or a mode switch could regenerate before address resolution.
  const awaitingPairingAddress = canGenerate && !pairingAddressSettled

  return (
    <MobilePageContent
      copyInstallUrl={() => void copyInstallUrl()}
      copyPairingCode={() => void copyPairingCode()}
      devices={devices}
      devicesLoaded={devicesLoaded}
      generatePairing={(rotate) => void generatePairing(rotate)}
      canGeneratePairing={canGenerate}
      handleAddressChange={handleAddressChange}
      customAddresses={customAddresses}
      selectedAddressIsCustom={selectedAddressIsCustom}
      onCustomAddressSelect={handleCustomAddressSelect}
      onCustomAddressRemove={handleCustomAddressRemove}
      beforeCustomAddressChange={beforeCustomAddressChange}
      installQrUrl={installQrUrl}
      loadNetworkInterfaces={() => void loadNetworkInterfaces()}
      networkInterfaces={networkInterfaces}
      openAndroidInstallGuide={openAndroidInstallGuide}
      openInstallUrl={openInstallUrl}
      pairLoading={pairLoading || awaitingPairingAddress}
      connectionMode={connectionMode}
      handleConnectionModeChange={handleConnectionModeChange}
      pairQrDataUrl={pairQrDataUrl}
      pairQrSize={pairQrSize}
      pairingUrl={pairingUrl}
      pairingEndpoint={pairingEndpoint}
      pairingQrError={pairingQrError}
      relayMintFailure={
        connectionMode === 'automatic' && pairQrDataUrl == null ? relayMintFailure : null
      }
      onUseLan={() => handleConnectionModeChange('local-only')}
      onRetryRelay={() => void generatePairing(true)}
      onCopyRelayDiagnostics={() => void copyRelayDiagnostics()}
      platform={platform}
      refreshingNetworkInterfaces={refreshingNetworkInterfaces}
      revokeDevice={(id) => void revokeDevice(id)}
      revokingDeviceIds={revokingDeviceIds}
      selectedAddress={selectedAddress}
      setPlatform={setPlatform}
    />
  )
}
