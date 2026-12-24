import { useEffect, useState } from 'react'
import { getInstallCopy, type Platform } from './mobile-platform-copy'

async function renderQrDataUrl(text: string): Promise<string> {
  const { default: QRCodeBrowser } = await import('qrcode/lib/browser')
  return QRCodeBrowser.toDataURL(text, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 232
  })
}

export function useMobileInstallQr(platform: Platform): string | null {
  const [installQrUrl, setInstallQrUrl] = useState<string | null>(null)

  // Hide the stale platform image while its replacement renders.
  useEffect(() => {
    setInstallQrUrl(null)
    let cancelled = false
    void (async () => {
      try {
        const dataUrl = await renderQrDataUrl(getInstallCopy(platform).url)
        if (!cancelled) {
          setInstallQrUrl(dataUrl)
        }
      } catch {
        if (!cancelled) {
          setInstallQrUrl(null)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [platform])

  return installQrUrl
}
