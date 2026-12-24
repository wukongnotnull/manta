import type { AgentType } from '../../agent-status/contracts/agent-status-types'

export type PluginContributionKind = 'skill' | 'command' | 'agent'

export type DiscoveredPluginContribution = {
  kind: PluginContributionKind
  name: string
}

/** Where one plugin install takes effect; mirrors the owning tool's own install scopes. */
export type DiscoveredPluginScope = 'user' | 'project' | 'local'

export type DiscoveredPlugin = {
  /** Stable identity: `plugin:<owner>:<key>`. */
  id: string
  /** Install key as the tool records it: `name@marketplace` (Claude/Codex) or the folder name. */
  key: string
  /** Manifest display name, falling back to the key's name part. */
  name: string
  description: string | null
  /** Owning agent id, in the same namespace as skill source owners. */
  owner: AgentType
  version: string | null
  /** Null means the tool exposes no trustworthy enablement signal here. */
  enabled: boolean | null
  scope: DiscoveredPluginScope
  /** Shipped with the tool itself, e.g. a bundled marketplace or builtin plugin directory. */
  builtin: boolean
  /** Project-scoped installs name the project they apply to. */
  projectPath?: string
  /** Marketplace or source the install came from, when the tool records one. */
  marketplace: string | null
  installPath: string | null
  contributions: DiscoveredPluginContribution[]
  updatedAt: number | null
}
