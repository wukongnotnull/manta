import { homedir } from 'node:os'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import type { OrcaWorkspaceLayout } from '../../../shared/worktree/paths/orca-workspace-layout'
import { normalizeRuntimePathForComparison } from '../../../shared/file-access/cross-platform-path'
import {
  getDefaultWorkspaceDir,
  getLegacyDefaultWorkspaceDir
} from '../../../shared/orca-profiles/constants'
import { normalizeWorkspaceDirInput } from '../../../shared/worktree/paths/workspace-dir-input'
import { expandLeadingHomePath } from '../../filesystem/home-path-expansion'

/** A raw ~ or padded absolute path resolves inside each repo (#34944, STA-14308); normalize at the store boundary. */
export function normalizeWorkspaceDirSetting(
  settings: Partial<GlobalSettings>
): Partial<GlobalSettings> {
  return typeof settings.workspaceDir === 'string'
    ? {
        ...settings,
        workspaceDir: expandLeadingHomePath(
          normalizeWorkspaceDirInput(settings.workspaceDir, process.platform === 'win32'),
          homedir()
        )
      }
    : settings
}

/** Moves an untouched legacy <home>/orca/workspaces default once; custom paths and later choices stay put. */
export function migrateLegacyDefaultWorkspaceDir(
  settings: Partial<GlobalSettings>,
  normalizedWorkspaceDir: string | undefined,
  homeDir: string
): string | undefined {
  if (settings.workspaceDirMigratedToManta === true || typeof normalizedWorkspaceDir !== 'string') {
    return normalizedWorkspaceDir
  }
  const legacyDefault = getLegacyDefaultWorkspaceDir(homeDir)
  if (
    normalizeRuntimePathForComparison(normalizedWorkspaceDir) !==
    normalizeRuntimePathForComparison(legacyDefault)
  ) {
    return normalizedWorkspaceDir
  }
  return getDefaultWorkspaceDir(homeDir)
}

/** Keep a repaired saved spelling or migrated default in history so existing checkouts keep their visibility. */
export function normalizeLoadedWorkspaceDirSetting(
  settings: Partial<GlobalSettings>,
  defaults: GlobalSettings
): Partial<GlobalSettings> {
  const normalized = normalizeWorkspaceDirSetting(settings)
  const migratedDir = migrateLegacyDefaultWorkspaceDir(settings, normalized.workspaceDir, homedir())
  const next =
    migratedDir === normalized.workspaceDir
      ? normalized
      : { ...normalized, workspaceDir: migratedDir }
  if (next.workspaceDir === settings.workspaceDir) {
    return next
  }
  const previous = migratedDir === normalized.workspaceDir ? settings : normalized
  const history = buildWorkspaceDirHistoryForUpdate(
    { ...defaults, ...previous },
    { workspaceDir: next.workspaceDir }
  )
  return history ? { ...next, workspaceDirHistory: history } : next
}

export function buildWorkspaceDirHistoryForUpdate(
  current: GlobalSettings,
  updates: Partial<GlobalSettings>
): OrcaWorkspaceLayout[] | null {
  if (!('workspaceDir' in updates) && !('nestWorkspaces' in updates)) {
    return null
  }
  const nextPath = updates.workspaceDir ?? current.workspaceDir
  const nextNestWorkspaces = updates.nestWorkspaces ?? current.nestWorkspaces
  if (
    normalizeRuntimePathForComparison(nextPath) ===
      normalizeRuntimePathForComparison(current.workspaceDir) &&
    nextNestWorkspaces === current.nestWorkspaces
  ) {
    return null
  }

  const previousLayout = {
    path: current.workspaceDir,
    nestWorkspaces: current.nestWorkspaces
  }
  const existing = current.workspaceDirHistory ?? []
  const next = [...existing]
  const previousKey = getWorkspaceLayoutHistoryKey(previousLayout)
  if (!next.some((layout) => getWorkspaceLayoutHistoryKey(layout) === previousKey)) {
    next.push(previousLayout)
  }
  return next
}

export function getWorkspaceLayoutHistoryKey(layout: OrcaWorkspaceLayout): string {
  return `${normalizeRuntimePathForComparison(layout.path)}:${layout.nestWorkspaces}`
}
