import { create } from 'zustand'
import { appStoreActions } from '@/store/actions'
import { isMainWindow } from '@/lib/workspace/ownership/window-ownership-client'
import { routeAppViewToMainWindow } from '@/lib/workspace/ownership/route-app-view-to-main-window'
import type { ExtensionDetailTarget } from '../../../../../shared/window-ownership/main-window-view-request'

export const useExtensionDetailRequest = create<{
  request: ExtensionDetailTarget | null
  settingsTarget: string | null
  logsTarget: string | null
}>(() => ({ request: null, settingsTarget: null, logsTarget: null }))

export function openExtensionDetails(target: ExtensionDetailTarget): void {
  if (!isMainWindow()) {
    routeAppViewToMainWindow({ view: 'plugins', extensionDetail: target })
    return
  }
  useExtensionDetailRequest.setState({ request: target, settingsTarget: null, logsTarget: null })
  appStoreActions.openPluginsPage()
}
