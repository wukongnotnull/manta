import { useEffectEvent, useLayoutEffect, useState } from 'react'
import { useLatchedOpen } from '@/app-shell/root-surfaces/use-latched-open'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'

type MenuContent = {
  isLoaded: () => boolean
  load: (canRecover: () => boolean) => Promise<unknown>
}

// Mount the surface and its rows together, without Suspense delaying the first reveal.
export function useLazyMenuMount(
  open: boolean,
  content: MenuContent,
  onOpenChange: (open: boolean) => void
): boolean {
  const [result, setResult] = useState<'ready' | { error: unknown } | null>(null)
  const mounted = useLatchedOpen(open && (result === 'ready' || content.isLoaded()))
  const dismiss = useEffectEvent(() => onOpenChange(false))

  useLayoutEffect(() => {
    if (!open || mounted) {
      return
    }
    let active = true
    const settle = (value: 'ready' | { error: unknown }): void => {
      if (active) {
        setResult(value)
      }
    }
    void content
      .load(() => active)
      .then(
        () => settle('ready'),
        (error: unknown) => settle({ error })
      )

    // Radix owns dismissal only once the content mounts. The trigger already handles a second press.
    const onPointerDown = (event: PointerEvent): void => {
      if (
        event.target instanceof Element &&
        event.target.closest('[aria-haspopup="menu"][aria-expanded="true"]')
      ) {
        return
      }
      dismiss()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !isImeOwnedKeyboardEvent(event)) {
        event.preventDefault()
        event.stopPropagation()
        dismiss()
      }
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      active = false
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open, mounted, content])

  if (result && result !== 'ready') {
    throw result.error
  }
  return mounted
}
