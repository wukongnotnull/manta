import type { ValidDiscoveredPlugin } from '../../discovery/plugin-discovery'
import type { PluginPanelCaller } from '../../../../shared/plugins/workers/plugin-panel-bridge-protocol'
import { randomBytes } from 'node:crypto'

import type { ExtensionTabBinding } from '../../../../shared/plugins/frames/extension-tab'

export type ExtensionTabInstance = ExtensionTabBinding & {
  revision: string
  visible: boolean
  dirty?: boolean
}

export type PluginPanelSessionBinding = {
  extensionTab?: ExtensionTabInstance
  pluginKey: string
  /** Which contribution list `contributionId` names; it also picks the callable methods. */
  surface: 'panel' | 'editor'
  contributionId: string
  rootDir: string
  manifestRevision: string
}

type PluginPanelSession = PluginPanelSessionBinding & {
  ownerKey: string
  /** Names the open panel to its worker; never authorizes anything, unlike the token. */
  publicId: string
}

export type ResolvedPluginPanelSession = PluginPanelSessionBinding & { publicId: string }

const MAX_PANEL_SESSIONS = 1_024

function bindingKey(ownerKey: string, binding: PluginPanelSessionBinding): string {
  return JSON.stringify([
    ownerKey,
    binding.pluginKey,
    binding.surface,
    binding.contributionId,
    binding.rootDir,
    binding.manifestRevision,
    binding.extensionTab?.instanceId,
    binding.extensionTab?.sessionKey,
    binding.extensionTab?.worktreeId,
    binding.extensionTab?.executionHostId,
    binding.extensionTab?.revision
  ])
}

/** Bind bearer sessions to transport owners; later actions cannot choose a plugin identity. */
export class PluginPanelSessions {
  private readonly sessions = new Map<string, PluginPanelSession>()
  private readonly tokensByBinding = new Map<string, string>()

  /** `onClosed` hears each session's public id once it can no longer be used. */
  constructor(private readonly onClosed: (publicId: string) => void = () => undefined) {}

  issue(ownerKey: string, binding: PluginPanelSessionBinding): string {
    const key = bindingKey(ownerKey, binding)
    const existing = this.tokensByBinding.get(key)
    if (existing) {
      return existing
    }
    while (this.sessions.size >= MAX_PANEL_SESSIONS) {
      const oldest = this.sessions.entries().next().value as
        | [string, PluginPanelSession]
        | undefined
      if (!oldest) {
        break
      }
      this.delete(oldest[0], oldest[1])
    }
    const token = randomBytes(32).toString('base64url')
    const session = { ownerKey, ...binding, publicId: randomBytes(9).toString('base64url') }
    this.sessions.set(token, session)
    this.tokensByBinding.set(key, token)
    return token
  }

  resolve(ownerKey: string, token: string): ResolvedPluginPanelSession | null {
    const session = this.sessions.get(token)
    if (!session || session.ownerKey !== ownerKey) {
      return null
    }
    return {
      pluginKey: session.pluginKey,
      surface: session.surface,
      contributionId: session.contributionId,
      rootDir: session.rootDir,
      manifestRevision: session.manifestRevision,
      ...(session.extensionTab ? { extensionTab: session.extensionTab } : {}),
      publicId: session.publicId
    }
  }

  /** One token, e.g. when the frame it was issued for could not be set up. */
  revoke(ownerKey: string, token: string): void {
    const session = this.sessions.get(token)
    if (session?.ownerKey === ownerKey) {
      this.delete(token, session)
    }
  }

  hasDirtyTab(extensionKey: string): boolean {
    for (const session of this.sessions.values()) {
      if (session.pluginKey === extensionKey && session.extensionTab?.dirty) {
        return true
      }
    }
    return false
  }

  revokeStaleTabs(isCurrent: (binding: PluginPanelSessionBinding) => boolean): void {
    for (const [token, session] of this.sessions) {
      if (session.extensionTab && !isCurrent(session)) {
        this.delete(token, session)
      }
    }
  }

  revokeOwner(ownerKey: string): void {
    for (const [token, session] of this.sessions) {
      if (session.ownerKey === ownerKey) {
        this.delete(token, session)
      }
    }
  }

  clear(): void {
    const closed = [...this.sessions.values()]
    this.sessions.clear()
    this.tokensByBinding.clear()
    for (const session of closed) {
      this.onClosed(session.publicId)
    }
  }

  private delete(token: string, session: PluginPanelSession): void {
    this.sessions.delete(token)
    this.tokensByBinding.delete(bindingKey(session.ownerKey, session))
    this.onClosed(session.publicId)
  }
}

export function readAction(call: unknown): string {
  try {
    const action =
      typeof call === 'object' && call !== null && 'action' in call ? call.action : null
    return typeof action === 'string' ? action : ''
  } catch {
    return ''
  }
}

export function extractSessionToken(call: unknown): string | null {
  if (typeof call !== 'object' || call === null) {
    return null
  }
  try {
    const token = (call as { sessionToken?: unknown }).sessionToken
    return typeof token === 'string' && token.length >= 32 && token.length <= 128 ? token : null
  } catch {
    return null
  }
}

export function panelCaller(binding: ResolvedPluginPanelSession): PluginPanelCaller {
  return { id: binding.publicId, surface: binding.surface, contributionId: binding.contributionId }
}

export function findFrameContribution(
  plugin: ValidDiscoveredPlugin,
  surface: PluginPanelSessionBinding['surface'],
  id: string
): { entry: string; ui?: string; frame?: string } | null {
  const list =
    surface === 'panel'
      ? plugin.manifest.contributes.panels
      : plugin.manifest.contributes.customEditors
  return list.find((entry) => entry.id === id) ?? null
}
