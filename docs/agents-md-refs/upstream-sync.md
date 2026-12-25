# Upstream Sync Runbook

How manta tracks `stablyai/orca` upstream, and the fork divergences that repeatedly
break CI after a merge. Written after the v0.1.6 sync (PR #6).

## Flow

1. `git merge <upstream-ref>` on `chore/upstream-sync`, resolve conflicts, push, open a PR to `main`.
2. Iterate `PR Checks` until green — expect several rounds; every merged upstream file
   counts as "changed" for gates like max-lines and changed-specs e2e.
3. Merge, then tag `v*` on `main` → `manta-release.yml` builds mac universal
   (signed + notarized), win x64 NSIS (unsigned), linux AppImage + deb.

**`gh` defaults to the fork parent `stablyai/orca`.** Always pass
`--repo wukongnotnull/manta` to `gh pr`/`gh run`.

## Fork divergences that break upstream tests

### Brand copy (Orca → Manta)

- Rebranding is a **runtime `t()` rewrite** in `orca-i18n-instance.ts`. Upstream tests
  that assert literal "Orca" strings fail — update expectations to Manta, not the code.
- The rewrite regex only guards `Orca` before extensions (`.exe`/`.app`/`.com`).
  A lookahead that skips `Orca` before _any_ `.` leaks sentence-ending "Orca." strings.
- Data fixtures may legitimately carry legacy `Orca` paths (e.g. `Local\Orca`
  daemon-host profiles) — rebranding is display-only; don't rewrite wire/persisted data.
- Internal product names stay Orca: `orcad`, `orca-terminal-host`, `orca-data.json`,
  `orca-windows-setup.exe`, `ORCA_*` env vars, `X-Orca-Agent-Hook-Token` header.

### Sidebar model: project→session, not worktree-card

Manta's sidebar (`ProjectSessionList`) has **no worktree rows**. Upstream specs using
`[data-worktree-sidebar] [data-worktree-id]` locators, double-click card renames, or
sidebar context menus cannot work:

- Drive worktree actions through `host.client.call('worktree.sleep', …)` or
  `window.__store.getState()` instead of UI locators.
- Specs that depend on worktree-card UI don't exist in manta — skip with
  `// quarantine: #<issue>` (the `test-skip-needs-quarantine` ast-grep rule requires it).
- `waitForActiveWorktree` (renderer-probes/store.ts) **falls back to activating the
  first worktree** when none is active — a false-positive source; never trust it alone.

### Scoped windows and worktree creation

- Project windows have no repo header; creation goes through `pendingWorktreeCreations`
  async provisioning — the pending record's `worktreeId` is the authoritative
  created-worktree mapping. `activeWorktree` does not switch.
- Window ownership is **derived** in `desiredOwners` (worktree lineage inside a claimed
  project/bot home → that window) and propagates by snapshot push — always
  `expect.poll` ownership/assertions, never one-shot reads.
- `isWorkspaceWindow()` claim path (`claimCreatedWorkspaceInCurrentWindow`) covers
  workspace windows only; project-window claims come from the snapshot resolution.

### Settings defaults

Upstream specs assume upstream defaults. Pin divergent ones in
`tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile.ts`:
`uiLanguage: 'en'` (text locators on any host locale), `markdownAutoSave: false`
(manta auto-saves editor drafts to disk; upstream asserts drafts stay in memory).

## Gates

- **max-lines** (`.ts` 300 / `.tsx` 400, file-level React Doctor diagnostic): after a
  merge every file is "new". Fix by semantic refactors (move fields into the same
  intersection type, extract components, sink branches into their owning hook) —
  exemptions need precedent.
- **Ratchets**: `--prune` records baseline improvements; drop orphan i18n keys across
  all locales and regen `en-runtime-required.json`; attach compat labels
  (e.g. `allow-runtime-launcher-protocol-bump`) to the PR when the wire contract moved.
- **`check:changed` local noise**: `changed-code quality` can hit E2BIG on huge merges
  (18k files > argv limit) and `unit tests (related)` may run long — both are CI's job.
- **e2e_forbidden_local_ssh_connect**: the e2e SSH handler refuses local connects;
  paired specs must go through the packaged-serve harness, not local ssh.

## Debugging playbook

- **React #185 (useSyncExternalStore loop)**: a store selector returning a fresh `[]`
  per call loops forever → error boundary unmounts the workbench → panes never mount
  with _no_ console error. Symptom was remote `session.tabs` never appearing.
  Reproduce with an unminified e2e renderer build + sourcemap to get the component
  stack; fix by sharing an `EMPTY_*` constant.
- **Cross-window state races**: prefer `expect.poll` over single snapshot reads —
  ownership/layout state settles asynchronously after pending-creation completion.
- Local e2e repro needs `ORCA_BACKGROUND_LAUNCH=1`, an `--mode e2e` build
  (`window.__store`), and a sane `git` on PATH (`worktree add --no-track` requires ≥2.17).

## Packaging: universal vs upstream per-arch

- Upstream ships **separate x64/arm64 DMGs**; manta ships universal. Anything written
  per-slice that differs by arch breaks `@electron/universal` — it aborts on any file
  unique to one side (`x64ArchFiles` only exempts same-SHA mach-o, never unique files).
- Pattern used for `node-compile-cache`: generate per-slice in `afterPack`, stash
  outside the app, inject all arch tag dirs + a merged `manifest.json` (`byArch`
  section, read via `manifest.byArch[process.arch] ?? manifest`) at `context.arch === 4`
  before signing.
- `orca-worktree-cow-clone` is a same-path Mach-O in both slices: build thin per
  `.build/${arch}` and let `@electron/universal` `lipo` the signed slice binaries. Do
  not prebuild a universal helper or hide it in `x64ArchFiles`; the arch=4 `afterPack`
  verifies executable mode, both `lipo -archs`, and `codesign --verify --strict`.
- `ORCA_LOCAL_BUILD_VERSION` stamps the release version; keep `localBuildVersion`
  honoring it on mac release (`isMacRelease` must not swallow the env).
- `configure-process.ts`: never override a `--user-data-dir` pin — serve's profile
  fence relies on it.
- **Release repair**: `workflow_dispatch` takes `tag` + `platform` inputs; a mac-only
  rebuild at `main` uploads `--clobber` into an existing release without re-tagging.
- Wire-compat harness pins upstream release tags (`v1.4.*`) — the fork lacks them;
  fetch tag objects from upstream in the job.

## Infrastructure flakes seen (retry / mirror before patching code)

- `mirrors.mit.edu` apt dead: `apt-get update` exits 0 with empty indexes — probe
  `apt-cache show <pkg>` and fall back to `archive.ubuntu.com`.
- `packages.microsoft.com` 403: remove the MS apt source; WebKit deps live in Ubuntu.
- Windows node-gyp rebuild SIGKILL at the 5min cap on cold native cache — retry;
  the `NATIVE_SOURCE_HASH` cache is warm after one success.
- macOS compile-cache generation timeout on first Rosetta launch (Gatekeeper verify);
  timeout is now 240s.
- node:sqlite truncates TEXT keys at embedded NUL on node 25.x (fixed in 24.16+); sqlite
  tests fail locally under a node-25 toolchain. `run-vitest.mjs` pins the worker executable
  to `process.execPath`, so put a node-24 first in PATH rather than setting
  `ORCA_TEST_NODE_EXECUTABLE`. CI is unaffected (setup-node pins 24).
