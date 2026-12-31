import { randomUUID } from 'node:crypto'
import type { ExtensionTabAction } from '../../../shared/plugins/frames/extension-tab'

type Activation = {
  extensionKey: string
  expires: number
  open: (id: string) => void
}
const active = new Map<string, Activation>()

export async function withExtensionTabActivation<T>(
  extensionKey: string,
  sessionKey: string,
  send: (action: ExtensionTabAction) => void,
  run: (key: string) => Promise<T>
): Promise<T> {
  const key = randomUUID()
  active.set(key, {
    extensionKey,
    expires: Date.now() + 5000,
    open: (id) => send({ type: 'open', extensionKey, id, sessionKey })
  })
  try {
    return await run(key)
  } finally {
    active.delete(key)
  }
}

export function claimExtensionTabActivation(
  extensionKey: string,
  key: unknown
): ((id: string) => void) | undefined {
  if (typeof key !== 'string') {
    return
  }
  const grant = active.get(key)
  if (!grant || grant.extensionKey !== extensionKey || Date.now() > grant.expires) {
    return
  }
  active.delete(key)
  return grant.open
}
