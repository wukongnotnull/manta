import { useEffect, useRef, useState } from 'react'
import {
  CaretDown as ChevronDown,
  WarningCircle as CircleAlert,
  Copy,
  ArrowClockwise as RefreshCw
} from '@phosphor-icons/react'
import { cn } from '../../lib/class-names'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible'
import type { PairingNetworkInterface } from '../../../../shared/remote-runtime/pairing/pairing-address-auto-selection'
import { NetworkInterfacePicker } from './NetworkInterfacePicker'
import { MobilePairingConnectionOptions } from './pairing/MobilePairingConnectionOptions'
import { MobileRelayBetaNotice } from './pairing/MobileRelayBetaNotice'
import { MachineNameField } from '../machine-identity/MachineNameField'
import { MobilePairingLocalPathSwitch } from './MobilePairingLocalPathSwitch'
import { useMobilePairingRelayLocalPath } from './use-mobile-pairing-relay-local-path'
import { MobileRelayMintFailureNotice } from './mobile-relay-mint-failure-notice'
import { WindowsFirewallNotice } from './WindowsFirewallNotice'
import type { MobilePairingConnectionMode } from '../../../../shared/remote-runtime/pairing/mobile-pairing-connection-mode'
import type { MobileRelayMintFailure } from '../../../../shared/remote-runtime/relay/mobile-relay-mint-failure'
import { translate } from '@/i18n/i18n'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import { useTranslate, type Translate } from '@/i18n/use-translate'

function emptyPairingQrMessage(
  args: {
    relayMintFailure: MobileRelayMintFailure | null
    canGeneratePairing: boolean
    connectionMode: MobilePairingConnectionMode
    pairingQrError: boolean
    pairingUrl: string | null
  },
  t: Translate = translate
): string {
  if (args.relayMintFailure != null) {
    return t('auto.components.mobile.MobileHero.noRelayCode', 'No pairing code available')
  }
  if (!args.canGeneratePairing && args.connectionMode === 'automatic') {
    return t(
      'auto.components.mobile.MobileHero.qrSignInRequired',
      'Sign in to create a Relay pairing code'
    )
  }
  if (args.pairingQrError && args.pairingUrl != null) {
    return t(
      'auto.components.mobile.MobileHero.qrRenderFailed',
      'QR couldn’t be rendered — copy the code below'
    )
  }
  if (!args.canGeneratePairing) {
    return t('auto.components.mobile.MobileHero.noPairingCode', 'No pairing code available')
  }
  return t(
    'auto.components.mobile.MobileHero.qrGeneratePrompt',
    'Generate a pairing code to continue'
  )
}

export function MobilePairingCard({
  pairQrDataUrl,
  pairQrSize = null,
  pairingUrl,
  pairingEndpoint = null,
  pairingQrError,
  relayMintFailure,
  onUseLan,
  onRetryRelay,
  onCopyRelayDiagnostics,
  pairLoading,
  connectionMode,
  onConnectionModeChange,
  onRegeneratePairing,
  canGeneratePairing,
  onCopyPairingCode,
  networkInterfaces,
  customAddresses,
  selectedAddress,
  selectedAddressIsCustom,
  onSelectedAddressChange,
  onCustomAddressSelect,
  onCustomAddressRemove,
  beforeCustomAddressChange,
  onRefreshNetworkInterfaces,
  refreshingNetworkInterfaces
}: {
  pairQrDataUrl: string | null
  pairQrSize?: number | null
  pairingUrl: string | null
  /** Direct endpoint the minted code advertises; null when it pairs over Relay alone. */
  pairingEndpoint?: string | null
  pairingQrError: boolean
  relayMintFailure: MobileRelayMintFailure | null
  onUseLan: () => void
  onRetryRelay: () => void
  onCopyRelayDiagnostics: () => void
  pairLoading: boolean
  connectionMode: MobilePairingConnectionMode
  onConnectionModeChange: (mode: MobilePairingConnectionMode) => void
  onRegeneratePairing: () => void
  canGeneratePairing: boolean
  onCopyPairingCode: () => void
  networkInterfaces: readonly PairingNetworkInterface[]
  customAddresses: readonly string[]
  selectedAddress: string | undefined
  selectedAddressIsCustom: boolean
  onSelectedAddressChange: (address: string) => void
  onCustomAddressSelect: (address: string) => void
  onCustomAddressRemove: (address: string) => void
  beforeCustomAddressChange: (address: string) => Promise<boolean>
  onRefreshNetworkInterfaces: () => void
  refreshingNetworkInterfaces: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const pairingLayoutStyle =
    pairQrSize == null
      ? undefined
      : ({
          '--mp-pairing-qr-image-size': `${pairQrSize}px`,
          '--mp-pairing-qr-frame-size': `${pairQrSize + 20}px`
        } as React.CSSProperties)
  const copyPairingCodeRef = useRef<HTMLButtonElement | null>(null)
  const pairingWasReadyRef = useRef(pairingUrl != null && !pairLoading)
  const usingRelay = connectionMode === 'automatic'
  const advertisesLocalPath = useMobilePairingRelayLocalPath() || !usingRelay
  const [networkDisclosureOpen, setNetworkDisclosureOpen] = useState(false)
  // Show custom addresses directly; their pinned row cannot be collapsed by a disclosure trigger.
  const networkDisclosurePinned = selectedAddressIsCustom
  // A browser client has no interface list; the server it is paired to picks the address.
  const showNetworkRow = !isPairedWebClientWindow()
  const emptyQrMessage =
    !pairLoading && pairQrDataUrl == null
      ? emptyPairingQrMessage(
          {
            relayMintFailure,
            canGeneratePairing,
            connectionMode,
            pairingQrError,
            pairingUrl
          },
          t
        )
      : null

  useEffect(() => {
    const pairingReady = pairingUrl != null && !pairLoading
    const becameReady = !pairingWasReadyRef.current && pairingReady
    pairingWasReadyRef.current = pairingReady
    if (becameReady && document.activeElement === document.body) {
      copyPairingCodeRef.current?.focus()
    }
  }, [pairLoading, pairingUrl])

  const networkRow = (
    <div className="mp-network-row">
      <span className="mp-network-label">
        {t('auto.components.mobile.MobileHero.dfd2aa9d5d', 'Network')}
      </span>
      <NetworkInterfacePicker
        networkInterfaces={networkInterfaces}
        customAddresses={customAddresses}
        selectedAddress={selectedAddress}
        selectedAddressIsCustom={selectedAddressIsCustom}
        onSelectedAddressChange={onSelectedAddressChange}
        onCustomAddressSelect={onCustomAddressSelect}
        onCustomAddressRemove={onCustomAddressRemove}
        beforeCustomAddressChange={beforeCustomAddressChange}
        disabled={false}
        className="mp-network-select"
      />
      <button
        type="button"
        className={cn('mp-network-refresh', refreshingNetworkInterfaces && 'is-spinning')}
        onClick={onRefreshNetworkInterfaces}
        disabled={refreshingNetworkInterfaces}
        aria-label={t('auto.components.mobile.MobileHero.85067b9e06', 'Refresh network interfaces')}
        title={t('auto.components.mobile.MobileHero.85067b9e06', 'Refresh network interfaces')}
      >
        <RefreshCw className="size-3.5" />
      </button>
    </div>
  )

  return (
    <div className="mp-paircard" style={pairingLayoutStyle}>
      <div className="mp-paircard-top">
        <div className="mp-qr-stack mp-pairing-qr">
          <div className="mp-qr mp-qr-large" aria-busy={pairLoading}>
            {pairQrDataUrl ? (
              <img
                src={pairQrDataUrl}
                alt={t('auto.components.mobile.MobileHero.27735e5f4e', 'Pairing QR')}
                className={cn(pairLoading && 'mp-qr-refreshing')}
              />
            ) : null}
            {pairLoading ? (
              <span className="mp-qr-loading">
                {t('auto.components.mobile.MobileHero.65b3f2e8bc', 'Generating…')}
              </span>
            ) : null}
            {emptyQrMessage != null ? (
              <span className="mp-qr-empty text-center text-xs text-muted-foreground px-3">
                {emptyQrMessage}
              </span>
            ) : null}
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {pairQrDataUrl != null && !pairLoading
              ? t('auto.components.mobile.MobileHero.pairingCodeReady', 'Pairing code ready')
              : ''}
          </span>
          {relayMintFailure == null ? (
            <button
              type="button"
              className="mp-link-under"
              onClick={onRegeneratePairing}
              disabled={pairLoading || !canGeneratePairing}
            >
              {pairLoading
                ? t('auto.components.mobile.MobileHero.65b3f2e8bc', 'Generating…')
                : pairQrDataUrl
                  ? t('auto.components.mobile.MobileHero.e59a252eca', 'Regenerate code')
                  : t('auto.components.mobile.MobileHero.a6cffbbb0b', 'Generate code')}
            </button>
          ) : null}
          {pairingQrError ? (
            <p
              className="flex w-full min-w-0 items-start gap-1.5 text-xs text-destructive"
              role="alert"
            >
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span className="min-w-0">
                {t(
                  'auto.components.mobile.MobileHero.pairingQrError',
                  'This pairing code couldn’t be rendered as a QR code. Copy it into Orca Mobile instead.'
                )}
              </span>
            </p>
          ) : null}
        </div>

        <div className="mp-paircard-side">
          <MachineNameField id="mobile-hero-machine-name" className="mp-pairing-machine" />
          <MobilePairingConnectionOptions
            value={connectionMode}
            onChange={onConnectionModeChange}
            compact
            relayMintFailed={relayMintFailure != null}
            relayMintRetrying={relayMintFailure != null && pairLoading}
          />
          <MobileRelayBetaNotice />
          <div className="mp-inline-actions">
            <span className="mp-action-divider">
              {t('auto.components.mobile.MobileHero.4c1df4eba7', "Can't scan?")}
            </span>
            <button
              ref={copyPairingCodeRef}
              type="button"
              className="mp-text-link"
              onClick={onCopyPairingCode}
              disabled={!pairingUrl || pairLoading}
            >
              <Copy className="size-3.5" />
              {t('auto.components.mobile.MobileHero.010dddcf27', 'Copy pairing code')}
            </button>
          </div>
        </div>
      </div>

      {relayMintFailure != null ? (
        <MobileRelayMintFailureNotice
          className="mp-pairing-failure"
          failure={relayMintFailure}
          onUseLan={onUseLan}
          onRetry={onRetryRelay}
          onCopyDiagnostics={onCopyRelayDiagnostics}
          compact
          busy={pairLoading}
        />
      ) : null}

      <div className="mp-pairing-controls">
        {!showNetworkRow ? null : usingRelay && !networkDisclosurePinned ? (
          // Relay stays primary; this disclosure configures its optional nearby LAN/Tailscale endpoint.
          <Collapsible open={networkDisclosureOpen} onOpenChange={setNetworkDisclosureOpen}>
            <CollapsibleTrigger asChild>
              <button type="button" className="mp-disclosure-trigger">
                {t('auto.components.mobile.MobileHero.directAddressDisclosure', 'Local connection')}
                <ChevronDown
                  className={cn(
                    'size-3.5 transition-transform',
                    networkDisclosureOpen && 'rotate-180'
                  )}
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              {/* Move the gap to the disclosure; ! overrides unlayered mobile-page.css, which outranks Tailwind utilities. */}
              <div className="mt-2 space-y-2 [&>.mp-network-row]:mb-0!">
                <MobilePairingLocalPathSwitch />
                {advertisesLocalPath ? (
                  <>
                    <p className="mp-disclosure-hint">
                      {t(
                        'auto.components.mobile.MobileHero.directAddressHint',
                        'Choose a faster nearby connection over Wi-Fi or Tailscale. Relay still works when you’re away.'
                      )}
                    </p>
                    {networkRow}
                  </>
                ) : null}
              </div>
            </CollapsibleContent>
          </Collapsible>
        ) : usingRelay ? (
          <div className="space-y-2 [&>.mp-network-row]:mb-0!">
            <MobilePairingLocalPathSwitch />
            {advertisesLocalPath ? networkRow : null}
          </div>
        ) : (
          networkRow
        )}

        <WindowsFirewallNotice
          pairingReady={pairQrDataUrl != null && pairingEndpoint != null}
          address={selectedAddress}
          usingRelay={usingRelay}
          className="mt-3"
        />
      </div>
    </div>
  )
}
