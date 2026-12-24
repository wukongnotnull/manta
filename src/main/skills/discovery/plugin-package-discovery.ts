import type { DiscoveredPlugin } from '../../../shared/skills/discovery/plugins'
import { scanClaudePluginPackages } from './plugin-package-claude'
import { scanCodexPluginPackages } from './plugin-package-codex'
import { scanAntigravityPluginPackages } from './plugin-package-antigravity'

export { parseCodexPluginSections } from './plugin-package-codex'

/** Plugin packages the host's agent tools have installed, scanned beside the skill roots. */
export async function discoverPluginPackages(args: {
  homeDir: string
  /** Null while Claude's config dir sits on a stopped WSL distro. */
  claudeConfigDir: string | null
  /** Local project paths whose scoped installs and settings chains also resolve. */
  projectCwds?: readonly string[]
  signal?: AbortSignal
}): Promise<DiscoveredPlugin[]> {
  const scan = (promise: Promise<DiscoveredPlugin[]>): Promise<DiscoveredPlugin[]> =>
    // One agent's malformed metadata must not empty the whole inventory.
    promise.catch((error) => {
      args.signal?.throwIfAborted()
      console.warn('[skills] plugin package scan partially failed', error)
      return []
    })
  const [claude, codex, antigravity] = await Promise.all([
    args.claudeConfigDir === null
      ? []
      : scan(
          scanClaudePluginPackages({
            claudeConfigDir: args.claudeConfigDir,
            projectCwds: args.projectCwds ?? [],
            ...(args.signal ? { signal: args.signal } : {})
          })
        ),
    scan(
      scanCodexPluginPackages({
        homeDir: args.homeDir,
        ...(args.signal ? { signal: args.signal } : {})
      })
    ),
    scan(
      scanAntigravityPluginPackages({
        homeDir: args.homeDir,
        ...(args.signal ? { signal: args.signal } : {})
      })
    )
  ])
  return [...claude, ...codex, ...antigravity].sort((a, b) => a.name.localeCompare(b.name))
}
