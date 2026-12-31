import { pluginFrameContentRevision } from '../development/plugin-dev-revision'
import type { ExtensionTabAction } from '../../../shared/plugins/frames/extension-tab'
import {
  panelActionCallSchema,
  type PluginFrameEntry
} from '../../../shared/plugins/frames/plugin-frame-bridge'
import type { PluginHostCallOutcome } from '../../../shared/plugins/frames/plugin-protocol'
import {
  admitPluginPanelCall,
  createPluginPanelCallAdmission,
  type PluginPanelCallAdmission
} from '../../../shared/plugins/frames/plugin-panel-call-admission'
import {
  buildPluginPanelShellHtml,
  type PluginFrameSurface
} from '../../../shared/plugins/frames/plugin-panel-shell'
import type { ValidDiscoveredPlugin } from '../discovery/plugin-discovery'
import type { PluginServiceHostCall } from '../runtime/plugin-service-host-call'
import { getPluginHostMethodSpec } from '../../../shared/plugins/workers/plugin-host-api'
import type { PluginContentVerifier } from '../artifacts/plugin-content-integrity'
import { PLUGIN_PANEL_ENTRY_MAX_BYTES } from '../../../shared/plugins/frames/plugin-frame-entry-limits'
import { readContainedPluginArtifactText } from '../artifacts/plugin-contained-artifact'
import {
  PluginPanelSessions,
  type PluginPanelSessionBinding,
  findFrameContribution,
  panelCaller,
  readAction,
  extractSessionToken
} from './panel-lifetime/plugin-panel-sessions'
import type { PluginPanelCaller } from '../../../shared/plugins/workers/plugin-panel-bridge-protocol'

type PluginPanelControllerOptions = {
  resolveApprovedPlugin: (pluginKey: string) => ValidDiscoveredPlugin | null
  contentVerifier: Pick<PluginContentVerifier, 'verify'>
  executeHostCall: PluginServiceHostCall
  log: (pluginKey: string) => (line: string) => void
  panelAdmission?: PluginPanelCallAdmission
  /** A session's public id once it can no longer be used (its panel's requests stop). */
  onSessionClosed?: (panelId: string) => void
}

type FrameOpenOptions = {
  shell?: boolean
  extensionTab?: PluginPanelSessionBinding['extensionTab']
}

type LoadedPluginPanel = {
  entry: { html: string; ui?: 'components' }
  binding: PluginPanelSessionBinding
}

export class PluginPanelController {
  private readonly sessions: PluginPanelSessions
  private readonly boundOwnerSignals = new WeakSet<AbortSignal>()
  private readonly panelAdmission: PluginPanelCallAdmission

  constructor(private readonly options: PluginPanelControllerOptions) {
    this.panelAdmission = options.panelAdmission ?? createPluginPanelCallAdmission()
    this.sessions = new PluginPanelSessions((panelId) => options.onSessionClosed?.(panelId))
  }

  /** The live, still-approved panel behind an owner's session: what its push channel serves. */
  sessionCaller(
    ownerKey: string,
    sessionToken: string
  ): {
    pluginKey: string
    caller: PluginPanelCaller
    extensionTab?: PluginPanelSessionBinding['extensionTab']
  } | null {
    const binding = this.sessions.resolve(ownerKey, sessionToken)
    return binding && this.isCurrent(binding)
      ? {
          pluginKey: binding.pluginKey,
          caller: panelCaller(binding),
          ...(binding.extensionTab ? { extensionTab: binding.extensionTab } : {})
        }
      : null
  }

  async readEntry(pluginKey: string, panelId: string): Promise<{ html: string } | null> {
    return (await this.load(pluginKey, 'panel', panelId))?.entry ?? null
  }

  /** `shell: false` (desktop guests): the guest loads its own document, so no srcdoc HTML is
   *  read, verified or sent; the protocol verifies the tree when the guest navigates. */
  open(
    ownerKey: string,
    pluginKey: string,
    panelId: string,
    isCurrent?: () => boolean,
    options: FrameOpenOptions = {}
  ): Promise<PluginFrameEntry | null> {
    return this.openFrame(ownerKey, pluginKey, 'panel', panelId, isCurrent, options)
  }

  openCustomEditor(
    ownerKey: string,
    pluginKey: string,
    editorId: string,
    isCurrent?: () => boolean,
    options: FrameOpenOptions = {}
  ): Promise<PluginFrameEntry | null> {
    return this.openFrame(ownerKey, pluginKey, 'editor', editorId, isCurrent, options)
  }

  /** The plugin behind this owner's live components-panel session, for its persisted state. */
  componentsPanelPlugin(ownerKey: string, sessionToken: string): string | null {
    return this.componentsPanelBinding(ownerKey, sessionToken)?.pluginKey ?? null
  }

  /** That plugin's root folder, for the image files its panel draws. */
  componentsPanelRoot(ownerKey: string, sessionToken: string): string | null {
    return this.componentsPanelBinding(ownerKey, sessionToken)?.rootDir ?? null
  }

  private componentsPanelBinding(
    ownerKey: string,
    sessionToken: string
  ): { pluginKey: string; rootDir: string } | null {
    const binding = this.sessions.resolve(ownerKey, sessionToken)
    if (!binding || binding.surface !== 'panel' || !this.isCurrent(binding)) {
      return null
    }
    const plugin = this.options.resolveApprovedPlugin(binding.pluginKey)
    const panel = plugin ? findFrameContribution(plugin, 'panel', binding.contributionId) : null
    return plugin && plugin.rootDir === binding.rootDir && panel?.ui === 'components'
      ? { pluginKey: binding.pluginKey, rootDir: plugin.rootDir }
      : null
  }

  hasDirtyTab(key: string): boolean {
    return this.sessions.hasDirtyTab(key)
  }

  revokeStaleTabs(deletedSession?: string): void {
    this.sessions.revokeStaleTabs(
      (binding) => binding.extensionTab?.sessionKey !== deletedSession && this.isCurrent(binding)
    )
  }

  revokeSession(ownerKey: string, sessionToken: string): void {
    this.sessions.revoke(ownerKey, sessionToken)
  }

  /**
   * `desktop`: the call came from this machine's own window over IPC, never from a paired client;
   * `callerWebContentsId` is that window, so its dialogs and budgets bind there.
   */
  async execute(
    ownerKey: string,
    call: unknown,
    origin: {
      desktop?: boolean
      callerWebContentsId?: number
      sendTabAction?: (action: ExtensionTabAction) => void
    } = {}
  ): Promise<PluginHostCallOutcome> {
    const sessionToken = extractSessionToken(call)
    if (!sessionToken) {
      return { ok: false, code: 'invalid_request', error: 'invalid panel session' }
    }
    const binding = this.sessions.resolve(ownerKey, sessionToken)
    if (!binding) {
      return { ok: false, code: 'invalid_request', error: 'invalid panel session' }
    }
    // Why: a dialog or browser tab on this machine must never answer a remote client's click.
    // Their own lane: a save carries a whole file, far past the 64 KiB message budget.
    const userMethod = getPluginHostMethodSpec(readAction(call))?.userActivation === true
    if (userMethod && !origin.desktop) {
      return {
        ok: false,
        code: 'not_permitted',
        error: 'this method is only available in the Orca desktop app'
      }
    }
    const admissionRefusal = userMethod
      ? null
      : admitPluginPanelCall(this.panelAdmission, binding.pluginKey, call)
    if (admissionRefusal) {
      return admissionRefusal
    }
    const parsed = panelActionCallSchema.safeParse(call)
    if (!parsed.success) {
      return { ok: false, code: 'invalid_request', error: 'malformed panel action call' }
    }
    if (!this.isCurrent(binding)) {
      return { ok: false, code: 'unavailable', error: 'panel session is no longer available' }
    }
    const stillOpen = () =>
      !!this.sessions.resolve(ownerKey, sessionToken) && this.isCurrent(binding)
    const result = await this.options.executeHostCall(
      binding.pluginKey,
      parsed.data.action,
      parsed.data.params,
      binding.surface,
      {
        ...(origin.desktop ? { webContentsId: origin.callerWebContentsId } : {}),
        ...(origin.desktop && parsed.data.click ? { click: parsed.data.click } : {}),
        ...(binding.extensionTab && origin.desktop
          ? { extensionTab: binding.extensionTab, sendTabAction: origin.sendTabAction, stillOpen }
          : {}),
        panel: panelCaller(binding)
      }
    )
    return binding.extensionTab && !stillOpen()
      ? { ok: false, code: 'cancelled', error: 'extension tab is no longer open' }
      : result
  }

  private isCurrent(binding: PluginPanelSessionBinding): boolean {
    const plugin = this.options.resolveApprovedPlugin(binding.pluginKey)
    return (
      plugin !== null &&
      plugin.rootDir === binding.rootDir &&
      JSON.stringify(plugin.manifest) === binding.manifestRevision &&
      (!binding.extensionTab ||
        pluginFrameContentRevision(plugin) === binding.extensionTab.revision) &&
      findFrameContribution(plugin, binding.surface, binding.contributionId) !== null
    )
  }

  revokeOwner(ownerKey: string): void {
    this.sessions.revokeOwner(ownerKey)
  }

  bindOwnerSignal(ownerKey: string, signal: AbortSignal | undefined): void {
    if (!signal || this.boundOwnerSignals.has(signal)) {
      return
    }
    this.boundOwnerSignals.add(signal)
    if (signal.aborted) {
      this.revokeOwner(ownerKey)
      return
    }
    signal.addEventListener('abort', () => this.revokeOwner(ownerKey), { once: true })
  }

  revokeAll(): void {
    this.sessions.clear()
    this.panelAdmission.clear()
  }

  dispose(): void {
    this.revokeAll()
  }

  private async openFrame(
    ownerKey: string,
    pluginKey: string,
    surface: PluginPanelSessionBinding['surface'],
    contributionId: string,
    isCurrent: (() => boolean) | undefined,
    options: FrameOpenOptions
  ): Promise<PluginFrameEntry | null> {
    if (isCurrent?.() === false) {
      return null
    }
    const loaded = await this.load(pluginKey, surface, contributionId, options.shell !== false)
    if (!loaded || isCurrent?.() === false) {
      return null
    }
    if (options.extensionTab) {
      loaded.binding.extensionTab = options.extensionTab
      if (!this.isCurrent(loaded.binding)) {
        return null
      }
    }
    return { ...loaded.entry, sessionToken: this.sessions.issue(ownerKey, loaded.binding) }
  }

  private async load(
    pluginKey: string,
    surface: PluginPanelSessionBinding['surface'],
    contributionId: string,
    withShell = true
  ): Promise<LoadedPluginPanel | null> {
    const plugin = this.options.resolveApprovedPlugin(pluginKey)
    const contribution = plugin ? findFrameContribution(plugin, surface, contributionId) : null
    if (!plugin || !contribution) {
      return null
    }
    const declarative = contribution.ui === 'components'
    // Why no entry text: a declarative entry is a module the desktop guest imports, and an
    // isolated-only editor never runs in the srcdoc fallback; both show they need the desktop app.
    const shellEntry = declarative || contribution.frame === 'isolated' ? null : contribution.entry
    const html = withShell ? await this.readShell(plugin, shellEntry, surface) : ''
    if (html === null) {
      return null
    }
    return {
      entry: declarative ? { html, ui: 'components' } : { html },
      binding: {
        pluginKey,
        surface,
        contributionId,
        rootDir: plugin.rootDir,
        manifestRevision: JSON.stringify(plugin.manifest)
      }
    }
  }

  private async readShell(
    plugin: ValidDiscoveredPlugin,
    entryPath: string | null,
    surface: PluginFrameSurface
  ): Promise<string | null> {
    const { pluginKey } = plugin
    const log = this.options.log(pluginKey)
    try {
      await this.options.contentVerifier.verify(plugin)
      const html = buildPluginPanelShellHtml(
        entryPath === null
          ? ''
          : await readContainedPluginArtifactText(
              plugin.rootDir,
              entryPath,
              PLUGIN_PANEL_ENTRY_MAX_BYTES
            ),
        surface
      )
      const current = this.options.resolveApprovedPlugin(pluginKey)
      if (current !== plugin || current.rootDir !== plugin.rootDir) {
        return null
      }
      return html
    } catch (error) {
      log(
        `${surface} entry ${entryPath} rejected: ${error instanceof Error ? error.message : String(error)}`
      )
      return null
    }
  }
}
