# Development preview focus

- During development, local app previews must be shown in the desktop foreground so the user can inspect them. Do not use hidden or background launch for development previews unless the user explicitly asks.
- Run automated tests and unattended agent-launched apps with `ORCA_BACKGROUND_LAUNCH=1`. Never show, focus or activate those windows on the user's desktop; use CDP screenshots of hidden renderers.

# Checks

CI runs everything on every push, and this machine is shared with other agents. Local checks only catch what you'd be embarrassed to push.

- Run `pnpm check:changed` once, right before pushing. Never `--no-verify`.
- While iterating, run only what you touched: `pnpm test <file> --maxWorkers=2`, `pnpm tc:node|tc:web|tc:cli`, `oxlint`/`oxfmt` on your files. Never run the full suite or tests for code you didn't change. That's CI's job ([details](.github/CONTRIBUTING.md#targeting-local-tests)).
- If a check fails, fix the cause before re-running. If it fails twice, stop and report.
- **Never run raw `tsc`** (`tsc`, `npx tsc`, `node_modules/.bin/tsc`, `pnpm exec tsc`). Use `pnpm tc:node|tc:web|tc:cli` (or `node config/scripts/typecheck/project-execution/run-typecheck-projects-in-parallel.mjs --project=...` when avoiding `pnpm`), which runs `tsrs` locally and falls back to `bun`.

# Commits

- Commit automatically after finishing a change and its local checks; don't wait to be asked. Never push unless asked.

# Repo Rules

- **Tests are the exception.** Prove a change by running it (app via CDP screenshot, CLI, script), not by committing a test. Commit one only for logic where a silent regression is costly: parsers/codecs/round-trips, security boundaries (escaping, path traversal, auth, crypto), persistence/migrations/data loss, concurrency or state-machine invariants, cross-platform paths. It must call real code with minimal mocks, hardcode its expectations, and fail if the fix is reverted; prefer one invariant over many examples. Never test UI behavior ("button does X"), wiring/IPC glue, mock calls, copy, constants, or timing. Critical user flows belong in the golden E2E journeys (`tests/e2e/golden-journeys`), not unit tests. Delete low-value tests you touch instead of updating them. Perf contracts: `*.performance.test.*` only ([rules](./docs/agents-md-refs/test-antipatterns.md#perf-contracts)); more in [anti-patterns](./docs/agents-md-refs/test-antipatterns.md).

# Terminology (hard rule)

- The Manta **extension system** is upstream Orca's `plugins` system (`src/*/plugins`, `contributes`, host API). In all prose — docs, UI copy, reports, commit messages, replies — call it the "extension system" / 「扩展系统」 and its units "extensions" / 「扩展」. Never say "plugin system" / 「插件系统」 or 「插件」.
- The rule covers code too: Manta uses `extension` everywhere (paths, identifiers, CLI, files) and never `plugin`. Remaining upstream `plugin` names are legacy awaiting rename; never add new ones.
- The Manta extension system and the Chrome extension system (`src/*/browser/extensions`) are two independent systems with no relationship: no shared code, manifest, catalog, install flow or UI. Never merge, compare as one, or cross-reference them.
- Chromium extensions in the built-in browser are 「浏览器扩展」 / "browser extensions", never bare 「扩展」.

# Upstream Sync

- Sync only business logic from `upstream`. Never import upstream UI, UX, or design system changes.
- If a change mixes business logic with presentation or interaction changes, extract only the logic and preserve Manta's existing UI, UX, and design system.
- Replace upstream branding in imported changes: `orca` -> `manta`, `Orca` -> `Manta`, `ORCA` -> `MANTA`.

# Releases

- Write concrete, user-facing release notes summarizing the actual changes (features, improvements, bug fixes, and notable changes) — never leave a release with only a `Full Changelog` compare link.
- `manta-release.yml` falls back to `gh release create --generate-notes`, which collapses to a bare compare link when commits aren't merged via PRs; create the release with curated notes or update it via `gh release edit` when publishing.

# Renderer store

Use `useAppStoreKey`, `useAppStoreEntry` or `useAppStoreFields` from `@/store/use-app-store-keys` for reactive reads and `appStoreActions` for commands. See [store guidance](src/renderer/src/store/AGENTS.md) when editing a store reader or writer, including in components.

# Design System

- **All UI and UX work must follow the [`manta-ui`](https://github.com/wukongnotnull/manta-ui) skill**, including layout, color, typography, spacing, component selection, and interaction behavior. Invoke it before creating or changing UI; it is installed per machine at `.agents/skills/manta-ui/`.
- If [`docs/STYLEGUIDE.md`](./docs/STYLEGUIDE.md) or existing Manta styles conflict with manta-ui, **manta-ui takes precedence**.
- 对于前端界面，每种组件只维护一套共享代码。
- 所有使用场景直接复用已有组件，禁止重复实现。
- 差异化需求通过配置、变体或扩展共享组件解决。
- Reuse compatible tokens from `src/renderer/src/assets/main.css` and shadcn primitives from `src/renderer/src/components/ui/`. Don't invent new color values, font sizes, or shadow tiers when a documented one already covers the role.

# Electron UI Validation

- Always run automated tests and unattended agent-launched apps in the background with `ORCA_BACKGROUND_LAUNCH=1`.
- Never steal monitor focus or reveal test windows: no `show()`, `showInactive()`, `bringToFront()`, `app.focus()`, or OS activation. Use CDP screenshots of hidden renderers.
- Development previews are not tests: launch them visibly in the desktop foreground so the user can inspect the running app.
- Keep native-focus and visible-window tests paused on the user's desktop; run them on an isolated display or CI.
- Rebuild modified launch-policy code before running an app (stale build wrappers are not safe).
- Use the `$electron` skill and Playwright CDP for rendered Manta UI checks. Do not use computer-use for Manta UI validation.
- Rendered UI E2E checks need an explicit, reproducible viewport and state.
- Screenshot presentational components without Electron: `pnpm fixtures:shot <id>` ([fixtures](docs/agents-md-refs/component-fixtures.md)).
- Screenshots/GIFs: dev build with seeded data, fixtures or mockups only; never real data.

# Code Style

## Avoid Comments

- Only use when code does not describe
- BE CONCISE. 1 LINE if possible (why not how)

# First Class Citizens

Every change must consider these areas:

1. Cross-Platform Support (mac/linux/windows)
   - Guard platform-specific behavior at runtime; use platform-aware shortcuts, paths, and existing process wrappers. Before changing platform-specific code, processes, shells, shortcuts, paths, or native modules, read [`docs/agents-md-refs/cross-platform-support.md`](./docs/agents-md-refs/cross-platform-support.md).
2. Remote hosts
   - Features should work locally and on remote hosts
3. Mobile
4. Folder Workspaces
   - Don't assume every workspace is a git worktree.

# Footguns

## Git / GitHub

If changing code around `git`, `gh`, source-control, or review behavior read [`docs/agents-md-refs/git-workflow.md`](./docs/agents-md-refs/git-workflow.md).

## Upstream sync

Merging `stablyai/orca` into manta: read [`docs/agents-md-refs/upstream-sync.md`](./docs/agents-md-refs/upstream-sync.md) — fork divergences (brand copy, sidebar model, universal packaging), gate conventions, and the release flow.
