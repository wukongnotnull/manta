import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { isDefinitiveAbsence } from '../../shared/errors/definitive-filesystem-absence'
import { resolveSystemDevinDataHome } from '../rate-limits/providers/devin/devin-auth'
import type { DevinUsageProcessedDatabase } from './types'

const SESSIONS_DB = 'sessions.db'

function reportFailure(
  path: string,
  error: unknown,
  onFsError?: (path: string, error: unknown) => void
): void {
  if (!isDefinitiveAbsence(error)) {
    onFsError?.(path, error)
  }
}

/**
 * Devin sessions.db paths in claim-priority order: managed account cli dirs (already ordered
 * active-first by transcriptEnvironments) then the system default slot. Each entry is returned
 * only when sessions.db is a readable file; first-listed path wins a duplicated session_id.
 */
export async function listDevinDatabases(
  accountDataDirs: readonly string[],
  onFsError?: (path: string, error: unknown) => void,
  signal?: AbortSignal,
  environment: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
  homeDir: string = homedir()
): Promise<string[]> {
  const candidates = [
    ...accountDataDirs,
    join(resolveSystemDevinDataHome(platform, environment, homeDir), 'devin', 'cli')
  ]
  const paths: string[] = []
  const seen = new Set<string>()
  for (const directory of candidates) {
    const dbPath = join(directory, SESSIONS_DB)
    if (seen.has(dbPath)) {
      continue
    }
    try {
      if ((await stat(dbPath)).isFile()) {
        seen.add(dbPath)
        paths.push(dbPath)
      }
    } catch (error) {
      signal?.throwIfAborted()
      reportFailure(dbPath, error, onFsError)
    }
  }
  return paths
}

// Devin writes in WAL mode; new turns can change only the -wal until a checkpoint.
export async function getDevinProcessedDatabaseInfo(
  dbPath: string
): Promise<DevinUsageProcessedDatabase> {
  const [dbStat, walStat] = await Promise.all([
    stat(dbPath),
    stat(`${dbPath}-wal`).catch((error: unknown) => {
      if (isDefinitiveAbsence(error)) {
        return null
      }
      throw error
    })
  ])
  const wal = walStat && walStat.size > 0 ? walStat : null
  return {
    path: dbPath,
    mtimeMs: dbStat.mtimeMs,
    size: dbStat.size,
    walMtimeMs: wal?.mtimeMs ?? null,
    walSize: wal?.size ?? null
  }
}
