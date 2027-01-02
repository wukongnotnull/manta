import { useSyncExternalStore } from 'react'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import { useLazyMenuMount } from '@/components/ui/use-lazy-menu-mount'
import { readPointMenu, setPointMenu, subscribePointMenu } from './add-to-chat-point-menu'

const AddToChatPointMenu = lazyWithPreload(() =>
  import('./AddToChatMenu').then((m) => ({ default: m.AddToChatPointMenu }))
)

export function AddToChatPointMenuHost(): React.JSX.Element | null {
  const menu = useSyncExternalStore(subscribePointMenu, readPointMenu)
  const mounted = useLazyMenuMount(Boolean(menu), AddToChatPointMenu, () => setPointMenu(null))
  return menu && mounted ? <AddToChatPointMenu menu={menu} /> : null
}
