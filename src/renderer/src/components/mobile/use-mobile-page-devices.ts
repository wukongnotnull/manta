import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useMountedRef } from '@/hooks/useMountedRef'
import { useMobilePairingDevicePolling } from './pairing/mobile-pairing-device-polling'
import {
  getPairedMobileDevicesSnapshot,
  replacePairedMobileDevices,
  usePairedMobileDevices,
  type PairedMobileDevice
} from './paired-mobile-devices'
import { translate } from '@/i18n/i18n'

type RevokeMobileDeviceArgs = {
  deviceId: string
  revokingDeviceIdsRef: React.RefObject<Set<string>>
  setRevokingDeviceIds: React.Dispatch<React.SetStateAction<string[]>>
  mountedRef: React.RefObject<boolean>
  refreshDevices: (options?: { force?: boolean }) => Promise<unknown>
}

async function revokeMobileDevice(args: RevokeMobileDeviceArgs): Promise<void> {
  const { deviceId, revokingDeviceIdsRef, setRevokingDeviceIds, mountedRef, refreshDevices } = args
  // Ref, not a state updater: React may defer the updater past this check.
  if (revokingDeviceIdsRef.current.has(deviceId)) {
    return
  }
  revokingDeviceIdsRef.current.add(deviceId)
  setRevokingDeviceIds((prev) => [...prev, deviceId])
  const finish = (): void => {
    revokingDeviceIdsRef.current.delete(deviceId)
    if (mountedRef.current) {
      setRevokingDeviceIds((prev) => prev.filter((id) => id !== deviceId))
    }
  }
  let revoked = false
  try {
    ;({ revoked } = await window.api.mobile.revokeDevice({ deviceId }))
  } catch {
    revoked = false
  }
  // revoked=false is failure; do not refresh, announce success or route away.
  if (!revoked) {
    if (mountedRef.current) {
      toast.error(
        translate('auto.components.mobile.MobilePage.4e1eb5d55c', 'Failed to revoke device')
      )
    }
    finish()
    return
  }
  try {
    // Re-read authoritative devices because another phone may have paired meanwhile.
    await refreshDevices({ force: true })
  } catch (err) {
    console.error('mobile.listDevices failed after revoke', err)
    const nextDevices = getPairedMobileDevicesSnapshot().filter((d) => d.deviceId !== deviceId)
    replacePairedMobileDevices(nextDevices)
  }
  if (mountedRef.current) {
    toast.success(translate('auto.components.settings.MobilePane.2e3dd0bc29', 'Device revoked'))
  }
  finish()
}

/**
 * Flat mobile page device state: the pairing code is always on screen, so polling
 * runs against a rolling baseline that re-arms whenever the count changes.
 */
export function useMobilePageDevices(): {
  devices: readonly PairedMobileDevice[]
  devicesLoaded: boolean
  revokingDeviceIds: readonly string[]
  revokeDevice: (deviceId: string) => Promise<void>
} {
  const {
    devices,
    loaded,
    refresh: refreshDevices
  } = usePairedMobileDevices({
    refreshOnMount: true
  })
  const [revokingDeviceIds, setRevokingDeviceIds] = useState<string[]>([])
  const revokingDeviceIdsRef = useRef(new Set<string>())
  const mountedRef = useMountedRef()
  const [deviceBaseline, setDeviceBaseline] = useState<number | null>(null)

  // Seed the baseline once the first authoritative list lands.
  useEffect(() => {
    if (deviceBaseline === null && loaded) {
      setDeviceBaseline(devices.length)
    }
  }, [deviceBaseline, devices.length, loaded])

  // Re-arm the baseline after any change; growth means a scan completed on this page.
  useEffect(() => {
    if (deviceBaseline !== null && devices.length !== deviceBaseline) {
      setDeviceBaseline(devices.length)
    }
  }, [deviceBaseline, devices.length])

  const loadDevices = useCallback(async () => {
    try {
      await refreshDevices()
    } catch (err) {
      console.error('mobile.listDevices failed', err)
    }
  }, [refreshDevices])

  useMobilePairingDevicePolling({
    deviceCountAtQr: deviceBaseline,
    currentDeviceCount: devices.length,
    loadDevices
  })

  const revokeDevice = useCallback(
    (deviceId: string) =>
      revokeMobileDevice({
        deviceId,
        revokingDeviceIdsRef,
        setRevokingDeviceIds,
        mountedRef,
        refreshDevices
      }),
    [mountedRef, refreshDevices]
  )

  return { devices, devicesLoaded: loaded, revokingDeviceIds, revokeDevice }
}
