# Upstream sync design

Status: Confirmed

本 spec 是 issue 前述影响评估的落地版本。目标是在**不修改 Manta 现有 UI/UX 方向**的前提下，吸收 upstream 的业务逻辑、协议、性能与跨平台修复。

### 1. 目标、非目标与固定输入

**目标**

- 将 Manta 从分叉点后的 upstream 业务进展同步到一个固定 upstream target。
- 保留 Manta 的 open-claude-ui 视觉体系、project→session sidebar、compact nav、settings modal、native-chat 多列 model picker、双 chat/terminal 工作流。
- 保留 Manta release 形态：mac universal、Windows x64、Linux x64。

**非目标**

- 不追逐 upstream 移动 HEAD；不在同一 PR 里做下一波 upstream。
- 不导入 upstream 的 Settings/onboarding/sidebar/worktree-card 视觉重构。
- 不在本 PR 建立 Manta 的 Bun AOT runtime 资产发布管线；先按 upstream 最终状态保持新用户不可见/暂停 opt-in。
- 不恢复 upstream worktree-card rows 作为 Manta 的主 sidebar 模型。

**固定输入**

- 实施开始时只运行 `git fetch upstream main`。
- 实施时 upstream 已前进；按批准的重 pin 规则固定为 `6cbfdd41302a1e3479c2e3786bff8ede2d69a4cf`，并把该 SHA 写进 PR 描述。
- pin 后不再追 upstream HEAD；上游新修复进入下一次 sync。

### 2. 全局合并不变量

1. 业务逻辑优先吸收；视觉、布局、交互以 Manta 为准。
2. upstream typed/scoped store subscription、lazy preload、hidden renderer/GPU/memory lifecycle 修复属于可吸收的工程逻辑，但不能顺带接受 upstream 视觉结构。
3. 内部协议/文件名继续保持 Orca 命名：`orcad`、`orca-terminal-host`、`orca-runtime`、`orca-worktree-cow-clone`、`ORCA_*`。用户可见品牌继续是 Manta。
4. 每个 conflict hunk 都必须能用本文件的文件级策略解释；不允许纯 “ours/theirs” 批量跳过。
5. 对 Manta 已删除的 upstream UI 测试，不盲目恢复；对仍有价值的 perf/security/persistence 测试，优先适配后保留。
6. mobile、remote hosts、folder workspaces、Windows/macOS/Linux 是一等公民；相关 upstream 业务修复不能当作 UI 变更丢弃。

### 3. worktree CoW helper 的 macOS universal 包装方案

**结论：使用 `lipo` 自然合并，不采用 compile-cache 的 stash/manifest 方案。**

依据：upstream 在 mac slice 中把 `native/worktree-cow-clone/.build/${arch}/orca-worktree-cow-clone` 复制到同一路径 `Contents/Resources/bin/orca-worktree-cow-clone`。两个 universal slice 会在同一路径各有一个 thin Mach-O；`@electron/universal` 对同路径不同 Mach-O 会执行 `lipo`。我用 `/tmp` 实验确认：已签名的 x86_64/arm64 thin Mach-O 可以被 `lipo` 合并，合并结果仍可通过 `codesign --verify`。

实施规则：

1. 原样吸收 upstream helper 源码、构建脚本、运行时装配和测试；内部 binary 名保持 `orca-worktree-cow-clone`。
2. `beforeBuild` 仍按 slice arch 编译到 `.build/${arch}/orca-worktree-cow-clone`；不要预构建 universal binary。
3. mac/linux 继续通过 upstream 的 `extraResources` 放到 `bin/orca-worktree-cow-clone`；Windows 不支持该 helper，运行时返回 null 并走 Git fallback。
4. mac universal 合并时让 `@electron/universal` 对同路径 thin Mach-O 自动 `lipo`。**不要**把同一路径加入 `x64ArchFiles` 来跳过 lipo；该字段只用于那些不应合并或跨 slice 同 SHA 的特殊 mach-o。
5. slice `afterPack` 可按 upstream 对 thin helper 签名；arch=4 post-merge 阶段再显式签名/验证 merged helper。
6. arch=4 验收必须包括：
   - `Contents/Resources/bin/orca-worktree-cow-clone` 存在且可执行；
   - `lipo -archs` 同时包含 `x86_64 arm64`；
   - `codesign --verify --strict` 通过；
   - packaged worktree creation probe 在 host arch 可执行；
   - 不支持 CoW 的卷上确认走 Git fallback。
7. Linux 按 upstream glibc-floor/Docker 路径构建；release CI 必须验证 helper 满足 glibc floor。
8. 同步时更新 `docs/agents-md-refs/upstream-sync.md`：区分“unique/non-Mach-O per-slice 文件需要 stash/manifest”与“同路径 thin Mach-O 可由 lipo 合并”。

### 4. 43 个冲突文件的逐文件策略

策略含义：**保留 Manta** = 不采用 upstream 版本；**接受 upstream** = 以上游为主体再补 Manta 小差异；**提取逻辑** = 保留 Manta UI/结构，只移植 upstream 业务/工程逻辑；**语义合并** = 两边逻辑都保留并合并；**待决策** = 需用户先确认。

|   # | 文件                                                                                                    | 策略                        | 实施要点                                                                                                                                                                                                                                                                               |
| --: | ------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   1 | `AGENTS.md`                                                                                             | 语义合并                    | 保留 Manta upstream-sync/open-claude-ui 规则；吸收 upstream 新 Checks 说明和 Renderer store 规则。                                                                                                                                                                                     |
|   2 | `README.md`                                                                                             | 保留 Manta                  | Manta 已整体中文重写；upstream feature-gallery HTML 改写不导入。                                                                                                                                                                                                                       |
|   3 | `resources/darwin/bin/orca`                                                                             | 语义合并                    | 吸收 bash 3.2 兼容、`read_packaged_version`、Bun AOT CLI 解析；保留 `Manta`/`Manta Agents` 可执行路径，AOT user-data fallback 改为 `$HOME/Library/Application Support/Manta`；内部 `ORCA_*`/`orca-runtime` 名不改。                                                                    |
|   4 | `src/main/codex/app-server/shared-servers/codex-shared-lease-process-scan.integration.test.ts`          | 接受 upstream               | 采用 upstream poll-based scan assertion，减少时序 flake。                                                                                                                                                                                                                              |
|   5 | `src/main/persistence/existing-profile-default-cohorts.test.ts`                                         | 语义合并                    | 保留 Manta `experimentalAppRail: false` cohort 预期；加入 upstream status-bar persistence 与 continue-in-terminal cohort 测试。                                                                                                                                                        |
|   6 | `src/main/runtime/rpc/methods/bots-agent-choices.ts`                                                    | 语义合并                    | 保留 Manta 不向 bot picker 打开 setup chat 的行为；加入 `includeChatOnlyInstalled: true`，让已安装 chat-only agent 可见。                                                                                                                                                              |
|   7 | `src/renderer/src/assets/main.css`                                                                      | 提取逻辑                    | 以 Manta tokens/视觉为基座；只移植与被吸收 upstream 功能/属性对应的 CSS，如 `--cmdk-list-height`、GPU/compositor 修复、browser cursor layering、窄卡片换行。不导入 upstream theme/card/worktree 视觉重写。                                                                             |
|   8 | `src/renderer/src/components/agent/launch-menu/use-new-tab-agent-menu-rows.ts`                          | 语义合并                    | 不恢复 `offerAgentSetup` pass-through；加入 `includeChatOnlyInstalled` pass-through。                                                                                                                                                                                                  |
|   9 | `src/renderer/src/components/bots/use-bot-agent-choices.ts`                                             | 提取逻辑                    | 传 `includeChatOnlyInstalled: true`；不恢复 setup chat，也不恢复 upstream `installedOnly`/WSL plumbing（在 Manta 已排除未安装 agents 后它是死参数）。                                                                                                                                  |
|  10 | `src/renderer/src/components/native-chat/composer/NativeChatComposerPane.tsx`                           | 提取逻辑（高风险）          | 保留 Manta worktree-spawn send、worktree bridge/footer 结构；移植 upstream upload refusal notices、停止无效重试、Cmd/Ctrl+Enter steer 修复、skill origin preservation、image owner/context 相关业务逻辑。不导入 tucked tray 视觉结构。                                                 |
|  11 | `src/renderer/src/components/native-chat/composer/controls/NativeChatComposerDetails.tsx`               | 语义合并                    | 保留 Manta expanded details/worktree bar 行为；采用 upstream `useAppStoreKey` scoped subscription。                                                                                                                                                                                    |
|  12 | `src/renderer/src/components/native-chat/composer/controls/NativeChatComposerWorkspace.tsx`             | 语义合并                    | 保留 Manta `NativeChatComposerWorktreeMenu` 和布局；接受 upstream 删除 folder chip 重复 kind label 的小修复；忽略已 revert 的 scrollbar 实验。                                                                                                                                         |
|  13 | `src/renderer/src/components/native-chat/queue/NativeChatQueuedMessageList.tsx`                         | 提取逻辑                    | 移植 upstream queue 业务逻辑：waiting automation 不入队、`headSendableQueuedMessageCard`、steer interrupt、pre-work switch badge 隐藏、focus containment；保留 Manta卡片视觉，不导入 tucked tray 外观。                                                                                |
|  14 | `src/renderer/src/components/native-chat/session/options/controls/NativeChatHarnessSwitcherPopover.tsx` | 提取逻辑（最高风险）        | 保留 Manta rail/多列/starred/settings install entry。把 upstream Codex/model 行为移植到 Manta commit path：account switch 后 reasoning 保存、显式选择可保存 default/unknown model、displayed effort/speed 进入显式 launch、live option write 不丢 focus。loading skeleton 视觉不导入。 |
|  15 | `src/renderer/src/components/new-workspace/branch-selection/ComposerMemberBaseBranchesSection.tsx`      | 接受 upstream               | 采用 upstream multi-repo/execution-host logic、typed store subscriptions；回贴 Manta shared `Button` 外观。                                                                                                                                                                            |
|  16 | `src/renderer/src/components/new-workspace/composer/NewWorkspaceComposerFooter.tsx`                     | 语义合并                    | 保留 Manta shared `Switch`；接受 upstream 移除 create-more telemetry effect/calls。                                                                                                                                                                                                    |
|  17 | `src/renderer/src/components/onboarding/ThemeStep.tsx`                                                  | 提取逻辑                    | 保留 Manta 当前布局/shared controls；只移植 upstream `updateSettingsOrThrow` 失败必须进入 catch 的修复，不导入 carousel/onboarding redesign。                                                                                                                                          |
|  18 | `src/renderer/src/components/onboarding/landing/Landing.tsx`                                            | 提取逻辑                    | 保留 Manta 视觉和 Manta GitHub URL；吸收 scoped store subscriptions 与 `NewWorkspaceComposerModal.preload` hover/focus 预热。                                                                                                                                                          |
|  19 | `src/renderer/src/components/right-sidebar/folder-workspaces/FolderWorkspaceNestedReposSection.tsx`     | 接受 upstream               | 采用 upstream stale cross-folder snapshot 修复和 `RepositoryStatusList` 拆分；回贴 Manta shared `Button`。                                                                                                                                                                             |
|  20 | `src/renderer/src/components/right-sidebar/source-control/panel/TaskFolderUnifiedSourceControl.tsx`     | 接受 upstream               | 采用 upstream multi-repo review session、inline recovery notice、commit/push failure handling；回贴 Manta shared `Button`。                                                                                                                                                            |
|  21 | `src/renderer/src/components/settings/navigation/SettingsHeader.tsx`                                    | 接受 upstream               | 采用 upstream fractional-zoom divider 修复；回贴 Manta `bg-background`、`text-footnote`、标题 sizing。                                                                                                                                                                                 |
|  22 | `src/renderer/src/components/settings/navigation/SettingsSidebar.tsx`                                   | 语义合并                    | 采用 upstream page-groups/direct AI provider account navigation 架构和 scoped subscriptions；保留 Manta `sidebarNavigation` 样式、modal 模式和宽度/返回行为。                                                                                                                          |
|  23 | `src/renderer/src/components/settings/page/settings-page-renderer.tsx`                                  | 语义合并（高风险）          | 保留 Manta modal/portal shell；移植 upstream page-groups model、`ActiveSettingsPageSectionsProvider`、header host picker extraction、detached titlebar/hidden renderer focus fixes。                                                                                                   |
|  24 | `src/renderer/src/components/settings/repository/hooks/RepositoryHookPolicySettings.tsx`                | 语义合并                    | 接受 upstream `YamlHooksState` typing；保留 Manta `SegmentedControl` 共享控件。                                                                                                                                                                                                        |
|  25 | `src/renderer/src/components/settings/terminal/TerminalAdvancedSection.tsx`                             | 接受 upstream               | upstream 已转向 `SettingsSegmentedControl`，与 Manta 方向一致；加入 shell-history setting；回贴 Manta numeric `Input` variant。                                                                                                                                                        |
|  26 | `src/renderer/src/components/sidebar/chrome/SidebarNav.tsx`                                             | 提取逻辑（高风险）          | 保留 Manta create button、Bots dialog、Plugins、More menu、compact nav；吸收 typed store subscriptions 和 `WorktreeJumpPalette.preload`，不恢复 upstream Mobile/EyeOff nav 结构。                                                                                                      |
|  27 | `src/renderer/src/components/sidebar/chrome/sidebar-header-actions.tsx`                                 | 保留 Manta                  | 保留 Manta 不在 main header 显示 NewWorkspaceButton、无 hover-reveal 的布局；只可考虑 typed subscription 机械替换，拒绝 upstream hover pin/reveal 结构。                                                                                                                               |
|  28 | `src/renderer/src/components/sidebar/index.tsx`                                                         | 接受 upstream               | 采用 upstream lazy/preload/defer inactive sidebar 工程架构；回贴 Manta `workspaceBoardAvailable = false`、`botsShown = false` 两个分叉。                                                                                                                                               |
|  29 | `src/renderer/src/components/sidebar/worktree-list/controls/workspace-options-menu-items.tsx`           | 提取逻辑                    | 保留 Manta project-session 简化菜单，不恢复 worktree card style/layout/properties 菜单；仅吸收仍适用状态的 typed store subscriptions。                                                                                                                                                 |
|  30 | `src/renderer/src/components/sidebar/worktree-list/listing/WorktreeList.tsx`                            | 接受 upstream（高风险）     | 采用 upstream virtualization/lazy/scroll heading fixes；回贴 Manta `useProjectSessionRows` 行转换。必须验证 project→session rows 不被 upstream worktree-card assumptions 破坏。                                                                                                        |
|  31 | `src/renderer/src/components/star-nag/StarNagToastHost.tsx`                                             | 删除（已批准）              | upstream 在 “Reduce onboarding interruptions” 中删除 toast host/toast；Manta 只是把它适配到 Manta repo。推荐接受删除并同步 upstream service/entry 行为；若保留，需要手工协调 upstream 新 service contract。                                                                            |
|  32 | `src/renderer/src/components/tab-group/panel/TabGroupHeaderStrip.tsx`                                   | 语义合并                    | 保留 Manta remembered/pinned agent session 过滤；吸收 typed store subscriptions、collapsed spacer、`data-window-controls-inset` 和 resize perf fix。                                                                                                                                   |
|  33 | `src/renderer/src/components/tab-group/panel/TabGroupStripActions.tsx`                                  | 语义合并                    | 保留 Manta terminal worktree menu/additional props；吸收 typed store subscriptions。                                                                                                                                                                                                   |
|  34 | `src/renderer/src/components/task-page/gitlab/Filters.tsx`                                              | 接受 upstream               | 吸收 GitLab issue/MR search 业务功能；回贴 Manta shared `Button` 外观。                                                                                                                                                                                                                |
|  35 | `src/renderer/src/components/ui/badge.tsx`                                                              | 语义合并                    | 吸收 upstream 新 variants（projectName/accountIconTag）与 host badge clipping fixes；保留 Manta token color/destructive/field 视觉。                                                                                                                                                   |
|  36 | `src/renderer/src/components/ui/command.tsx`                                                            | 语义合并                    | 接受 upstream Portal/focus-scope ordering、exit animation 和 lazy Settings intent 支撑；保留 Manta `MODAL_SURFACE_CLASS`/text sizing。                                                                                                                                                 |
|  37 | `src/renderer/src/components/worktree-creation/WorktreeCreationPanel.tsx`                               | 接受 upstream               | 吸收 rejected-host Re-pair repair flow 和 `useAppStoreEntry`；回贴 Manta shared `Button` variants。                                                                                                                                                                                    |
|  38 | `src/renderer/src/components/worktree-jump/WorktreeJumpPalette.performance.test.tsx`                    | 接受 upstream（已批准恢复） | Manta 删除看起来是批量 realign 的副作用；这是 upstream perf contract。推荐恢复 upstream 版本并按 Manta 行为适配；只有证明与 Manta 模型根本无关时才删除并记录理由。                                                                                                                     |
|  39 | `src/renderer/src/components/worktree-jump/selection/use-worktree-jump-project-target-action.ts`        | 语义合并                    | 保留 Manta project target 打开 project chat session和 skip exit animation；采用 upstream `dismissForSelection`/`appStoreActions` 重构。                                                                                                                                                |
|  40 | `src/renderer/src/i18n/locales/ko.json`                                                                 | 语义合并                    | 以 upstream catalog 更新为主体；最终 key 集由合并后的 Manta UI 决定，重贴 Manta 品牌文案，随后 prune orphan keys 并 regen runtime-required catalog。                                                                                                                                   |
|  41 | `src/renderer/src/lib/class-names.ts`                                                                   | 语义合并                    | 取并集：Manta control/font tokens + upstream `settings-heading`、shadow/spacing tokens。                                                                                                                                                                                               |
|  42 | `src/shared/agent-launch/picker/agent-launch-picker-rows.ts`                                            | 语义合并                    | 保留 Manta `notInstalled` 排除规则；加入 upstream `includeChatOnlyInstalled` 的 `chatOnly` displayed override。最终语义：未安装 agent 不出现；已安装 chat-only agent 即使在 terminal-default host 也可出现；setup chat 不恢复。                                                        |
|  43 | `src/shared/settings/global-settings-base.ts`                                                           | 语义合并                    | 有序并集：upstream 新增 awake/screen/clipboard/Slack question/background compaction/mobile relay/force-push 等字段 + Manta `starredChatModels`、`markdownAutoSave`、`showBotsButton`。默认值和 cohort 在 persistence 层另行验证。                                                      |

### 5. 分批实施顺序与验收

**Batch 0 — pin 与决策冻结**

- 记录 upstream target SHA。
- 先确认本 spec 的 4 个待决策点。
- 从干净 `main` 重建/更新 `chore/upstream-sync`。
- 验收：PR 描述包含 pin SHA、决策结果、fallback 策略。

**Batch 1 — 机械/品牌/i18n/settings schema**

- 处理 #1–#5、#40、#41、#43，以及明显机械的品牌/locale/schema 差异。
- 验收：`pnpm tc:node`、`pnpm tc:web`；i18n catalog validation/orphan prune；cohort tests targeted run。

**Batch 2 — shared contracts / picker / daemon protocol**

- 处理 #6、#8、#9、#42 和自动合并进来的 RPC/daemon/shared contracts。
- 明确 picker 最终语义并补/改测试：未安装 agent 不出现；chat-only installed 可出现；bot picker 不出现 setup chat。
- 验收：agent picker/bot choices targeted tests、`pnpm tc:node`、`pnpm tc:cli`、daemon protocol crossing checks。

**Batch 3 — runtime/native/packaging**

- 处理 #3、worktree CoW、Bun AOT runtime resolution、dependency/toolchain、electron-builder。
- 按第 3 节实现 CoW universal；更新 upstream-sync runbook 的包装说明。
- 验收：`pnpm build:native`、`pnpm build:release:javascript`；本地或 CI mac universal 检查 `lipo -archs`/`codesign --verify`；Linux glibc floor；CLI launcher smoke。

**Batch 4 — renderer 语义迁移**

- 处理 #7、#10–#30、#32–#39。
- 先做“接受 upstream + 回贴小分叉”的文件，再做高风险手工文件：HarnessSwitcherPopover、settings-page-renderer、SidebarNav、WorktreeList、ComposerPane。
- 验收：`pnpm tc:web`、`pnpm lint:design-system`、相关 fixtures/targeted tests；必要时 CDP hidden renderer 截图验证 settings/sidebar/native-chat。

**Batch 5 — window ownership / mobile / remote / WSL**

- 集中审查自动合并的 backend/window ownership、mobile contracts、remote pairing/update、WSL Stage 2 行为。
- 检查 Manta scoped windows/project-window claims 与 upstream owning-window routing 的交互。
- 验收：mobile typecheck/tests、`pnpm build:mobile-web`、golden multi-window/workspace-session e2e；所有 Electron UI 测试使用 `ORCA_BACKGROUND_LAUNCH=1`。

**Batch 6 — 最终 gates**

- 对齐 upstream tests 与 Manta 行为；必须跳过的 UI specs 加 quarantine issue。
- ratchets/max-lines/i18n/runtime launcher protocol 等按 runbook分批处理。
- 验收：最后运行一次 `pnpm check:changed`；PR checks 全绿；必要时加 protocol compat label。

### 6. 已批准的决策

1. **upstream target**：按实施当天重新 pin，固定为 `6cbfdd41302a1e3479c2e3786bff8ede2d69a4cf`。
2. **StarNagToastHost**：接受 upstream 删除，减少 onboarding interruptions，并同步 upstream service/entry 行为。
3. **WorktreeJumpPalette.performance.test.tsx**：恢复 upstream perf contract 并按 Manta 行为适配。
4. **Bun AOT 设置入口**：跟随 upstream 最终状态——暂停新 opt-in，只在已开启/当前 session active 时可见；本 PR 不建立 Manta AOT 资产发布管线。
5. **WSL Stage 2 rollout**：跟随 upstream 25%，不主动扩大；Manta 小用户量不构成单独 rollout 策略。

### 7. 实施时的停止条件

- HarnessSwitcherPopover、settings-page-renderer、WorktreeList 任一文件无法在不破坏 Manta 行为的情况下合并时，停止并回报，不用纯 ours/theirs 强行过关。
- daemon protocol / backend ownership 出现“编译通过但行为不明”的交叉依赖时，停止并先做最小运行时 probe。
- mac universal packaging 不能同时满足 `lipo` 与签名验证时，停止并回报；不得绕过包装检查。
