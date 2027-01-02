import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'

export const ReviewNotesSendMenuContent = lazyWithPreload(
  () =>
    import('./ReviewNotesSendMenuContent').then((module) => ({
      default: module.ReviewNotesSendMenuContent
    })),
  { reloadKey: 'review-notes-send-menu' }
)
