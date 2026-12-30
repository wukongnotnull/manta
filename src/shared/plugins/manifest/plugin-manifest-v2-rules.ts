import type { RefinementCtx } from 'zod'
import type { PluginCapability } from '../capabilities/plugin-capabilities'
import {
  pluginExecutionAllows,
  type PluginExecutionProfile
} from '../contributions/plugin-execution-profile'
import { pluginCapabilityReachable } from '../capabilities/plugin-capability-reach'
import {
  isPluginSourceModulePath,
  isPluginWorkerSourcePath
} from '../frames/plugin-frame-source-modules'

type V2RuleSubject = {
  execution: PluginExecutionProfile
  pluginApi?: number
  capabilities: readonly PluginCapability[]
}

/** Format 2 rules that are not about shape. */
export function validatePluginManifestV2Rules(manifest: V2RuleSubject, ctx: RefinementCtx): void {
  if (
    manifest.pluginApi !== undefined &&
    !pluginExecutionAllows(manifest.execution, 'sandboxed-ui')
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['pluginApi'],
      message: `${manifest.execution} plugins never call the host API; remove pluginApi`
    })
  }
  manifest.capabilities.forEach((capability, index) => {
    if (!pluginCapabilityReachable(capability.kind, manifest.execution)) {
      ctx.addIssue({
        code: 'custom',
        path: ['capabilities', index, 'kind'],
        message: `${capability.kind} needs the trusted-worker execution profile; ${manifest.execution} plugins can't use it, so remove it or add a worker`
      })
    }
  })
}

/** Manta always derives publisher from the repository owner, so omitting `publisher` is always allowed. */
export function validateOmittedPublisherFloor(
  _manifest: { publisher?: string; engines: { manta: string } },
  _ctx: RefinementCtx
): void {}

/** Rejects JSX files as Node worker entries; Manta transpiles `.ts`/`.mts` workers natively. */
export function validateSourceModuleEntryFloor(
  manifest: {
    engines: { manta: string }
    main?: string
    contributes: {
      panels: readonly { entry: string }[]
      customEditors: readonly { entry: string }[]
    }
  },
  ctx: RefinementCtx
): void {
  const main = manifest.main?.toLowerCase()
  if (main === undefined || !isPluginSourceModulePath(main)) {
    return
  }
  if (!isPluginWorkerSourcePath(main)) {
    ctx.addIssue({
      code: 'custom',
      path: ['main'],
      message: 'a worker runs in Node with no JSX; use a .ts, .mts, .js or .mjs file'
    })
  }
}
