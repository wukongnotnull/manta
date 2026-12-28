import { dirname, join } from 'node:path'
import type { PersistedState } from '../../../../shared/orca-profiles/persisted-state-types'
import {
  KeyedJsonRowCache,
  type KeyedJsonRow
} from '../../../sqlite/row-cache/keyed-json-row-cache'
import type { KeyedJsonRowCacheOptions } from '../../../sqlite/row-cache/keyed-json-row-plan'
import { getGithubCacheFile } from '../user-data-path'

type GitHubCache = PersistedState['githubCache']
type GitHubCacheKind = keyof GitHubCache

/** Routine saves and the startup read never wait out another writer's lock; they retry later. */
export const GITHUB_CACHE_ROUTINE_BUSY_TIMEOUT_MS = 25
/** Quit and explicit flushes may wait briefly (off main) so a transient lock does not drop the save. */
export const GITHUB_CACHE_BARRIER_BUSY_TIMEOUT_MS = 500

// 3: row keys are JSON tuples; node:sqlite truncates TEXT at embedded NUL.
const GITHUB_CACHE_SCHEMA_VERSION = 3
const KINDS: readonly GitHubCacheKind[] = ['pr', 'issue']

export function getGithubCacheDatabaseFile(dataFile: string): string {
  return join(dirname(dataFile), 'orca-github-cache.db')
}

/**
 * Next-launch copy of the PR/issue caches, one row per entry, so a save rewrites only entries
 * whose content changed. Disposable: a corrupt or mismatched database rebuilds empty and the
 * next poll refills it. Saves run on the off-main writer, which passes `connection` to close
 * after every save so no handle outlives it (Windows profile moves).
 */
export function openGitHubCacheRows(
  dataFile: string,
  connection: Pick<KeyedJsonRowCacheOptions, 'holdConnection' | 'walCheckpoints'> = {}
): KeyedJsonRowCache {
  return new KeyedJsonRowCache(getGithubCacheDatabaseFile(dataFile), {
    schemaVersion: GITHUB_CACHE_SCHEMA_VERSION,
    busyTimeoutMs: GITHUB_CACHE_ROUTINE_BUSY_TIMEOUT_MS,
    legacyPath: getGithubCacheFile(dataFile),
    ...connection
  })
}

export type StoredGitHubCache = {
  /** What to hydrate, or null when nothing can be hydrated now. */
  cache: GitHubCache | null
  /** `cache` came from an older build's sidecar, so it must be saved as rows. */
  fromSidecar: boolean
  /** Receipt of an older build's sidecar to retire once rows that supersede it commit. */
  sidecarHash: string | null
  /** The rows or the sidecar could not be read: this session must not save over them. */
  unavailable: boolean
}

/**
 * Startup read. An older build's sidecar is newer than the rows unless the rows record having
 * imported exactly its bytes. While either cannot be read, nothing is hydrated and the caller
 * saves nothing this session, so neither the rows nor an unread sidecar are lost.
 */
export function readGitHubCacheDatabase(dataFile: string): StoredGitHubCache {
  const cache: GitHubCache = { pr: {}, issue: {} }
  const loaded = openGitHubCacheRows(dataFile).loadStreamed(parseGitHubCacheSidecar, (row) => {
    const rowKey = parseGitHubCacheRowKey(row.key)
    if (!rowKey) {
      return
    }
    let value: unknown
    try {
      value = JSON.parse(row.json)
    } catch {
      return
    }
    Object.assign(cache[rowKey.kind], { [rowKey.key]: value })
  })
  if (loaded.kind === 'unavailable') {
    return { cache: null, fromSidecar: false, sidecarHash: null, unavailable: true }
  }
  if (loaded.kind === 'import') {
    return {
      cache: loaded.value,
      fromSidecar: true,
      sidecarHash: loaded.receipt,
      unavailable: false
    }
  }
  const hasRows =
    !loaded.rebuilt && Object.keys(cache.pr).length + Object.keys(cache.issue).length > 0
  return {
    cache: hasRows ? cache : null,
    fromSidecar: false,
    sidecarHash: null,
    unavailable: false
  }
}

export function githubCacheRowsOf(cache: GitHubCache): KeyedJsonRow[] {
  const rows: KeyedJsonRow[] = []
  for (const kind of KINDS) {
    for (const [key, entry] of Object.entries(cache[kind] ?? {})) {
      const json = JSON.stringify(entry)
      if (json !== undefined) {
        rows.push({ key: githubCacheRowKey(kind, key), json })
      }
    }
  }
  return rows
}

function githubCacheRowKey(kind: GitHubCacheKind, key: string): string {
  return JSON.stringify([kind, key])
}

function parseGitHubCacheRowKey(rowKey: string): { kind: GitHubCacheKind; key: string } | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(rowKey)
  } catch {
    return null
  }
  if (!Array.isArray(parsed) || parsed.length !== 2) {
    return null
  }
  const [kind, key] = parsed
  const cacheKind = KINDS.find((candidate) => candidate === kind)
  return cacheKind && typeof key === 'string' ? { kind: cacheKind, key } : null
}

/** The shape check the sidecar reader always applied; unusable sidecars are rejected. */
function parseGitHubCacheSidecar(text: string): GitHubCache | null {
  const parsed: unknown = JSON.parse(text)
  if (!isRecord(parsed) || !isRecord(parsed.pr) || !isRecord(parsed.issue)) {
    return null
  }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: same shape check the sidecar reader always applied; entries stay opaque cache payloads.
  return parsed as GitHubCache
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
