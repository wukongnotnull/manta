import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'

export const LazyEditorFileTabContextMenu = lazyWithPreload(
  () => import('./EditorFileTabContextMenu').then((m) => ({ default: m.EditorFileTabContextMenu })),
  { reloadKey: 'editor-file-tab-context-menu' }
)
