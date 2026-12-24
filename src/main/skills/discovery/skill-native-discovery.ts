import { waitForPromiseWithSignal } from '../../../shared/concurrency/abort-signal-reason'
import { homedir } from 'node:os'
import { basename } from 'node:path'
import type { Repo } from '../../../shared/repository/repo-types'
import {
  getRepoExecutionHostId,
  LOCAL_EXECUTION_HOST_ID
} from '../../../shared/execution-host/execution-host'
import type {
  DiscoveredSkill,
  SkillDiscoveryResult,
  SkillDiscoverySource,
  SkillSourceKind
} from '../../../shared/skills/discovery/skills'
import { buildSkillDiscoverySources } from './skill-discovery-sources'
import { withoutLinkedDefaultHomes } from './skill-relocated-home-roots'
import { sortDiscoveredSkills, sortSkillDiscoverySources } from './skill-discovery-classification'
import { rootMayContainSourceKind } from './skill-discovery-source-filter'
import {
  splitStoppedWslDistroRoots,
  stoppedPluginMetadataDirs,
  stoppedPluginRoot,
  stoppedRootReader,
  unavailableSkillSource,
  type StoppedWslRootsReadScope
} from './skill-discovery-stopped-wsl-roots'
import { wslDistroForPath } from '../../wsl/filesystem/wsl-unc-access-gate'
import { buildRemoteRepoSkillSources } from './skill-remote-repo-sources'
import { discoverPluginSkillSources } from './plugin-skill-sources'
import { discoverPluginPackages } from './plugin-package-discovery'
import { resolveClaudeConfigDir } from './claude-plugin-skill-sources'
import { resolveEnvironmentSkillProviderRoots } from '../providers/skill-provider-runtime-roots'
import type { SkillProviderRootOverrides } from '../providers/skill-provider-destinations'
import { withoutBundledSkillCompatibilityCopies } from './bundled-skill-discovery-name'
import type { SkillSummaryReads } from './skill-summary-shared-reads'
import {
  bundledSkillNames,
  requestedBundledSkillName
} from '../../../shared/skills/bundled/bundled-skill-names'
import { mergeScannedSkill, scanRootShared } from './skill-root-scan'

// Cap logged root ids as repos grow; hashed ids avoid exposing names and paths.
export const MAX_LOGGED_ROOT_IDS = 12

export { clearSkillRootScanCache } from './skill-root-scan'

export async function discoverSkills(args: {
  signal?: AbortSignal
  repos?: Repo[]
  homeDir?: string
  cwd?: string
  includeCwd?: boolean
  providerRootOverrides?: SkillProviderRootOverrides
  linkedSkillsFolder?: string
  refresh?: boolean
  names?: string[]
  sourceKinds?: SkillSourceKind[]
  /**
   * A user act (Share) may read stopped WSL distros' folders: 'all', those on named distros, or only
   * the roots holding these skill directories. Every other stopped root is reported unavailable, so
   * its distro stays down.
   */
  readStoppedWslRootsFor?: StoppedWslRootsReadScope
}): Promise<SkillDiscoveryResult> {
  args.signal?.throwIfAborted()
  const startedAt = Date.now()
  const homeDir = args.homeDir ?? homedir()
  const refresh = args.refresh === true
  const includePlugins = !args.sourceKinds?.length || args.sourceKinds.includes('plugin')
  // Project/local plugin installs belong to explicit workspaces; global user plugins still scan without cwd.
  const pluginCwd = args.cwd && args.includeCwd !== false && includePlugins ? args.cwd : undefined
  const gateStopped = args.readStoppedWslRootsFor !== 'all'
  const mayReadStopped = stoppedRootReader(args.readStoppedWslRootsFor)
  const providerRootOverrides = args.providerRootOverrides ?? resolveEnvironmentSkillProviderRoots()
  // CLAUDE_CONFIG_DIR may relocate Claude's plugin metadata into a WSL distro.
  const claudeConfigDir = resolveClaudeConfigDir(homeDir, providerRootOverrides.claude)
  const stoppedMetadata = await stoppedPluginMetadataDirs(
    includePlugins ? [pluginCwd, claudeConfigDir] : [],
    mayReadStopped
  )
  // Project-scoped plugin installs resolve in every local project the skill roots scan.
  const pluginProjectCwds = [
    ...new Set(
      (args.repos ?? [])
        .filter((repo) => getRepoExecutionHostId(repo) === LOCAL_EXECUTION_HOST_ID)
        .map((repo) => repo.path)
        .concat(pluginCwd ? [pluginCwd] : [])
    )
  ].filter((pathValue) => !stoppedMetadata.has(pathValue))
  const pluginPackagesPromise = includePlugins
    ? discoverPluginPackages({
        homeDir,
        claudeConfigDir: stoppedMetadata.has(claudeConfigDir) ? null : claudeConfigDir,
        projectCwds: pluginProjectCwds,
        ...(args.signal ? { signal: args.signal } : {})
      })
    : null
  // Filter before the WSL gate: a home-only scan must not ask wsl.exe about repo roots it drops.
  const candidateRoots = [
    ...buildSkillDiscoverySources({ ...args, homeDir, providerRootOverrides }),
    ...(includePlugins
      ? await waitForPromiseWithSignal(
          discoverPluginSkillSources({
            homeDir,
            claudeConfigDir: stoppedMetadata.has(claudeConfigDir) ? null : claudeConfigDir,
            ...(pluginCwd && !stoppedMetadata.has(pluginCwd) ? { cwd: pluginCwd } : {}),
            signal: args.signal
          }),
          args.signal
        )
      : [])
  ].filter((root) => rootMayContainSourceKind(root, args.sourceKinds))
  // Host-only root sets never await the WSL gate.
  const { readable, unavailable } =
    gateStopped && candidateRoots.some((root) => wslDistroForPath(root.path))
      ? await splitStoppedWslDistroRoots(candidateRoots, mayReadStopped)
      : { readable: candidateRoots, unavailable: [] }
  // Fold only roots that may be touched, so a relocated home in a stopped distro stays down.
  const roots = await waitForPromiseWithSignal(withoutLinkedDefaultHomes(readable), args.signal)
  args.signal?.throwIfAborted()
  const summaryReads: SkillSummaryReads = new Map()
  const scans = await waitForPromiseWithSignal(
    Promise.all(roots.map((root) => scanRootShared(root, refresh, summaryReads))),
    args.signal
  )
  const sources: SkillDiscoverySource[] = [
    ...roots.map((root, index): SkillDiscoverySource => ({
      ...root,
      providers: [...root.providers],
      exists: scans[index].value.exists,
      skippedReason: scans[index].value.unavailable
        ? 'unavailable'
        : scans[index].value.exists
          ? undefined
          : 'missing'
    })),
    ...(!args.sourceKinds?.length || args.sourceKinds.includes('repo')
      ? buildRemoteRepoSkillSources(args.repos ?? [])
      : []),
    ...[...unavailable, ...[...stoppedMetadata].map(stoppedPluginRoot)]
      .filter((root) => rootMayContainSourceKind(root, args.sourceKinds))
      .map(unavailableSkillSource)
  ]
  const normalizedNames = args.names
    ?.flatMap((name) => bundledSkillNames(name.trim().toLowerCase()))
    .filter(Boolean)
  const expectedNames = normalizedNames?.length ? new Set(normalizedNames) : undefined
  const seen = new Map<string, DiscoveredSkill>()
  for (const { value } of scans) {
    for (const skill of value.skills) {
      if (args.sourceKinds?.length && !args.sourceKinds.includes(skill.sourceKind)) {
        continue
      }
      if (
        expectedNames &&
        !expectedNames.has(skill.name.trim().toLowerCase()) &&
        !expectedNames.has(basename(skill.directoryPath).trim().toLowerCase())
      ) {
        continue
      }
      mergeScannedSkill(seen, skill)
    }
  }
  const skills = sortDiscoveredSkills(
    (await withoutBundledSkillCompatibilityCopies(Array.from(seen.values()))).map((skill) => ({
      ...skill,
      name: requestedBundledSkillName(skill.name, args.names)
    }))
  )
  // Log filesystem work only, using hashed root ids rather than private labels/paths.
  const walked = roots.filter((_, index) => !scans[index].cached).map((root) => root.id)
  if (walked.length > 0) {
    // Present-root count distinguishes large root sets from large trees; cap ids as repo count grows.
    const present = sources.filter((source) => source.exists).length
    console.info(
      `[skills] scan roots=${roots.length} present=${present} walked=${walked.length} skills=${skills.length} ms=${Date.now() - startedAt} ids=${walked.slice(0, MAX_LOGGED_ROOT_IDS).join(',')}`
    )
  }
  // Emit the array whenever this host scanned packages, so callers can tell an empty inventory
  //  apart from an older host that cannot scan plugins at all.
  const plugins = pluginPackagesPromise ? await pluginPackagesPromise : undefined
  return {
    skills,
    sources: sortSkillDiscoverySources(sources),
    scannedAt: Date.now(),
    ...(plugins ? { plugins } : {})
  }
}
