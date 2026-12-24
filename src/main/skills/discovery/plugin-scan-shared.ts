import { readdir, stat } from 'node:fs/promises'
import type { Dirent } from 'node:fs'
import { basename, join, resolve, sep } from 'node:path'
import type {
  DiscoveredPluginContribution,
  PluginContributionKind
} from '../../../shared/skills/discovery/plugins'

// Plugin counts and contribution folders are small; caps only bound malformed or hostile installs.
export const MAX_PLUGINS_PER_AGENT = 128
export const MAX_CONTRIBUTION_ENTRIES = 256
export const MAX_CONFIG_BYTES = 4 * 1024 * 1024
export const PLUGIN_SCAN_CONCURRENCY = 8

const CONTRIBUTION_FOLDERS: readonly (readonly [string, PluginContributionKind])[] = [
  ['skills', 'skill'],
  ['commands', 'command'],
  ['agents', 'agent']
]

/** Plugin ids become path segments, so separators or dot segments are rejected outright. */
export function safeKeySegment(value: string): boolean {
  return value !== '' && value !== '.' && value !== '..' && !/[/\\]/.test(value)
}

export async function listEntries(pathValue: string): Promise<Dirent[]> {
  return readdir(pathValue, { withFileTypes: true }).catch(() => [])
}

export async function hasFile(pathValue: string): Promise<boolean> {
  // stat follows symlinks, matching what the tools themselves load.
  try {
    return (await stat(pathValue)).isFile()
  } catch {
    return false
  }
}

function declaredContributionTargets(
  installPath: string,
  manifest: Record<string, unknown> | null,
  folder: string
): string[] {
  const declared = [
    folder,
    ...[manifest?.[folder]].flat().filter((v): v is string => typeof v === 'string')
  ]
  const root = resolve(installPath)
  const targets: string[] = []
  for (const entry of new Set(declared)) {
    const target = resolve(installPath, entry)
    if (target === root || target.startsWith(root + sep)) {
      targets.push(target)
    }
  }
  return targets
}

async function walkContributionTarget(
  target: string,
  kind: PluginContributionKind,
  contributions: Map<string, DiscoveredPluginContribution>
): Promise<void> {
  const add = (name: string): void => {
    if (name) {
      contributions.set(`${kind} ${name}`, { kind, name })
    }
  }
  if (kind === 'skill') {
    if (await hasFile(join(target, 'SKILL.md'))) {
      add(basename(target))
      return
    }
    for (const entry of (await listEntries(target)).slice(0, MAX_CONTRIBUTION_ENTRIES)) {
      if (safeKeySegment(entry.name) && (await hasFile(join(target, entry.name, 'SKILL.md')))) {
        add(entry.name)
      }
    }
    return
  }
  if (target.endsWith('.md') && (await hasFile(target))) {
    add(basename(target, '.md'))
    return
  }
  for (const entry of (await listEntries(target)).slice(0, MAX_CONTRIBUTION_ENTRIES)) {
    if (entry.isFile() && entry.name.endsWith('.md')) {
      add(entry.name.replace(/\.md$/, ''))
    }
  }
}

/** Skills, commands and agents a plugin ships, from its default folders and manifest-declared paths. */
export async function scanPluginContributions(
  installPath: string,
  manifest: Record<string, unknown> | null,
  signal?: AbortSignal
): Promise<DiscoveredPluginContribution[]> {
  const contributions = new Map<string, DiscoveredPluginContribution>()
  for (const [folder, kind] of CONTRIBUTION_FOLDERS) {
    signal?.throwIfAborted()
    for (const target of declaredContributionTargets(installPath, manifest, folder)) {
      await walkContributionTarget(target, kind, contributions)
    }
  }
  return [...contributions.values()].sort(
    (a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)
  )
}

export function pluginTimestamp(...values: (string | undefined)[]): number | null {
  for (const value of values) {
    const timestamp = Date.parse(value ?? '')
    if (Number.isFinite(timestamp)) {
      return timestamp
    }
  }
  return null
}

export function displayName(manifestName: unknown, fallback: string): string {
  return typeof manifestName === 'string' && manifestName.trim() ? manifestName.trim() : fallback
}

export function manifestDescription(manifest: Record<string, unknown> | null): string | null {
  const description = manifest?.description
  return typeof description === 'string' && description.trim() ? description.trim() : null
}

export function manifestVersion(manifest: Record<string, unknown> | null): string | null {
  const version = manifest?.version
  return typeof version === 'string' && version.trim() ? version.trim() : null
}
