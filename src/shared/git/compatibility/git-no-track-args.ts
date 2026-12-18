const NO_TRACK_CONFIG_ARGS = ['-c', 'branch.autoSetupMerge=false'] as const

/** Git 2.25 lacks `worktree add --no-track`; this command-scoped config has the same implicit-tracking result. */
export function withNoTrackConfigArgs(args: readonly string[]): string[] {
  return [...NO_TRACK_CONFIG_ARGS, ...args]
}
