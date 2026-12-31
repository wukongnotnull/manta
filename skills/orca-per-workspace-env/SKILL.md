---
name: orca-per-workspace-env
description: >-
  Set up, review, debug, or validate a Manta per-workspace environment recipe: the
  on-demand, disposable runtime (cloud sandbox, VM, SSH host, or local container)
  Manta creates fresh for each workspace. Use to stand up a new recipe end to end,
  fix an `environmentRecipes` entry in the project YAML file, scaffold provider lifecycle
  scripts, or resolve a `manta vm recipe doctor` failure. Use `orca-cli` for
  ordinary worktree and workspace creation with no recipe involved.
---

# Per-Workspace Environments

This discovery stub loads the version-matched guide from the Manta executable used for this session.

## Resolve the CLI for this session

Choose the executable once and reuse it for every later command:

- If the `ORCA_CLI_COMMAND` environment variable is set, use its value. Manta exports it
  in sessions it starts when it knows their executable, such as WSL terminals and agent
  chats.
- Otherwise, in a dev checkout whose session exposes `ORCA_DEV_REPO_ROOT`, use `manta-dev`.
- Otherwise, use `manta`.

Use the selected executable wherever an example starts with `manta`. The same rule
applies in POSIX shells, PowerShell and cmd.exe.

If the selected executable cannot run, report its exact error and stop. Do not fall through
to another executable, which could silently target a different Manta build. Exception: on
Windows, when `ORCA_CLI_COMMAND` or `ORCA_TERMINAL_HANDLE` is set (Manta supplied the
executable), a sandboxed shell that reports it as not recognized or access denied before
Manta itself runs cannot read Manta's install. Re-run that command, and later Manta commands,
with escalated permissions before giving up.

## Load the version-matched guide before running Manta commands

```text
manta skills get orca-per-workspace-env
```

Run `skills get` as shown, without `--json`: `--json` packs the guide into one escaped line.
If your tool cuts the middle out of the guide, read only the missing line range rather than
loading the whole guide again. Prefer `--json` for other commands. Use the selected
executable's `--help` for commands or flags the guide does not cover. A
`runtime_unavailable` error is usually transient while Manta is busy or restarting: wait a
few seconds and retry the command. Before retrying a command that changes something, check
whether it already took effect, and reuse any request ID the error names. `manta open` can
bring Manta's window to the front over the user's work, so never run it to retry a failed
command. Run it only when the user asks, or when Manta is really not running:
`manta status --json` reports `result.app.running: false` and no `result.app.restarting`, or every command, `manta status`
included, still cannot connect after about 30 seconds of retries. If a command fails with
`runtime_access_denied`, your sandbox blocked the connection: re-run it with escalated
permissions, and do not run `manta open` or restart Manta. If `skills get` is unknown, explain
that updating Manta restores the guide; use `--help` for read-only discovery and do not guess
unsupported commands.
