import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'

export const NativeChatSidePanelFileDiff = lazyWithPreload(
  () => import('./NativeChatSidePanelFileDiff'),
  {
    reloadKey: 'native-chat-side-panel-file-diff',
    canRecover: () => false
  }
)
