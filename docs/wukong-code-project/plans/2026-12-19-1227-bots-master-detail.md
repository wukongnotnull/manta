# Bots master-detail 页面实施计划

Apply the [bots master-detail spec](../specs/2026-12-19-1226-bots-master-detail-design.md)（需用户先明确批准 spec）。
分支 `feat/bots-master-detail`。Electron/pnpm/TypeScript workspace；renderer 改动为主，无 main-process 新表面。

全局约束：open-claude-ui 视觉与 Manta design tokens；现有入口行为逐字节不变（`preserveActiveView` 仅页面调用方传入）；store 用最小订阅 hooks + `appStoreActions`；测试只写高价值逻辑（状态机/去重/激活行为），UI 接线以 fixtures + CDP 渲染验证代替。

## Main file groups

- 视图 plumbing：`shared/ui-chrome/ui-chrome-types.ts`、`shared/rpc-contract/client-ui/client-ui-params.ts`、`shared/window-ownership/window-claims.ts`、`ui-slice-contract-core.ts`、`ui-slice-view-actions.ts`、persisted/crash/mobile 枚举点。
- 激活管线：`worktree-activation.ts`、`folder-workspace-activation.ts`、`bot-home-open.ts`、`bot-session-open.ts`、`bot-group-catalog.ts`、`shared-bot-pending-open.ts`。
- 导航历史：`workspace-navigation-history.ts`、新增 `bots-page-location.ts`、`worktree-nav-view-history-replay.ts`、`titlebar-worktree-history-controls.ts`。
- 行行为适配：新增 `bots-row-open-behavior.tsx`；`BotRow.tsx`、`BotSidebarChats.tsx`、`BotGroupRow.tsx`、`use-bot-sidebar-search.ts`、`bots-keyboard-cycle-publication.ts` 改经 context。
- 视图解耦前置：`bot-group-catalog.ts`(`selectActiveBotGroupRoomId`)、`use-bot-sidebar-older-chats.ts`、`BotChatRowControls.tsx` 改 `selectActiveTabForWorktree` 基底。
- 页面本体：新增 `src/renderer/src/components/bots-page/`（`BotsPage.tsx`、master/detail/projection/header/状态组件）；`AppWorkspaceShell.tsx`、`useAppChromeLayout`、`right-sidebar-visibility.ts`。
- 导航集成：`SidebarNav.tsx`、`SidebarBotsNavButton.tsx`（弹窗拆除）、`SidebarMoreNavButton.tsx`、`app-rail-layout.ts`、`app-rail-destinations.ts`、`AppRailButton.tsx`、`AppRail.tsx`。
- 创建落点：`new-bot-dialog-types.ts`、`NewBotDialog.tsx`、`ImportBotDialog.tsx`、`lazy-bot-dialogs.tsx`、`bot-create-open.ts`、`SidebarBotsSectionContent.tsx`。

## Tasks

1. 视图 plumbing：`bots` 加入全部枚举点 + `openBotsPage`/`closeBotsPage` action + `AppWorkspaceShell` 空壳 lazy 页面（先渲染占位）。
   - 失败验证入口：`pnpm tc:web` 在漏改任一枚举点时直接报类型错误（穷尽性检查即验证）。
   - Checks：`pnpm tc:web`；oxlint/oxfmt touched files。提交。
2. `preserveActiveView` 激活选项（TDD）。
   - 先写失败测试：`preserveActiveView` 下激活不改 `activeView`、跳过 `recordWorktreeVisit`、plain-reselect 判定正确；确认失败。
   - 最小实现：两处 activation + options threading（`BotHomeOpenOptions`、`openBotChatTab`/`admitHome`、`openBotGroupRoom`/`openBotGroup`）；确认通过。
   - Checks：`pnpm test <touched> --maxWorkers=2`、`pnpm tc:web`。提交。
3. 前方 tab 视图解耦前置重构：`selectActiveBotGroupRoomId`/`useBotHomeFrontTab`/`useBotChatPress` highlight/`shownChatTab` 改 `selectActiveTabForWorktree` 基底。
   - 验证：现有 sidebar 行为不变的代码审查 + `pnpm tc:web`；有既有相关测试则跑。提交。
4. 页面内导航历史（TDD）。
   - 先写失败测试：`botsPageLocationKey` 去重、`appendBotsPageEntry` 原位替换 sentinel/前一条目、return 模式 index 回退、`getHistoryEntryKey` 分支；确认失败。
   - 最小实现：`bots-page-location.ts` + history 扩展 + replay（sentinel/object → `setActiveView` + `botsPageLocationRequest`）+ titlebar controls 可见性；确认通过。提交。
5. `BotsRowOpenBehavior` context + 行组件改经 context（default 逐字节保持现行为）。
   - 验证：`pnpm tc:web` + 代码审查逐行比对 default 实现与原硬编码路径一致；sidebar 相关既有测试/ fixtures 不回归。提交。
6. 页面本体：布局（52px 双上下文 band + 分栏 + 窄屏两级）+ master 列挂载 `SidebarBotsSectionContent` + detail 投影（structured/room/ownership/各 inline 态）+ 行 override（含历史 append）。
   - 失败验证入口：`BotsPage` fixture（空态/选择态/窄屏/ownership/loading）先建，`pnpm fixtures:shot` 对比亮暗截图。
   - Checks：`pnpm tc:web`、oxlint。提交。
7. 创建完成落点：`revealCreated` 透传 + 页面 reveal（view-preserving + 条目 append）+ group 创建变体。
   - Checks：`pnpm tc:web` + fixture/渲染验证创建流程留在页面。提交。
8. 导航集成收尾：SidebarNav/More 改 `openBotsPage`、拆弹窗、rail destination 三 map + icon/label、right-sidebar suppress。
   - Checks：`pnpm tc:web` + CDP 渲染验证两种导航进入。提交。
9. 键盘/Escape/窄屏返回：page-level keydown（blur 优先、overlay 让步、return 模式）、窄屏 detail 返回。
   - Checks：CDP 渲染验证按键路径。提交。
10. 渲染验收矩阵：dev build + seeded data，`ORCA_BACKGROUND_LAUNCH=1` CDP 截图逐项过 spec §6 矩阵；修复发现的问题。
    - 最后运行一次 `pnpm check:changed`（不用 `--no-verify`）；失败后修复再跑，两次失败停下报告。

## Stop conditions

- `preserveActiveView` 若与 pending-creation/setup/startup 激活分支产生语义冲突，停下报告而不是扩散特判。
- 投影若发现 `NativeChatView` structured 在 `groupId=undefined` 下有不可收口的 split/hand-off 硬依赖，停下报告并给出最小 props 收口方案。
- 行组件 context 化若与 windowScoped/tabScoped 变体（bot windows）产生行为分叉，停下报告。
- 任何需要改动 main-process 或持久化 schema 才能打通的发现，停下报告。

## 实施偏差记录（验收时确认）

- §2.11 header：左栏不重建自定义 band，保留 `SidebarBotsSectionContent` 内部 section header（搜索/新建/折叠全套）作为列表工具栏，右侧 detail header 承载 bot 名/状态/Open workspace。零重构风险，视觉节奏一致。
- §2.7：`shownChatTab` 采用 terminal-shown 或 (bots 视图+workspace 活跃) 的折中语义，并将 `preserveActiveView` threading 进 `activateAiVaultStructuredSession` 的再激活回退（本地 bot 依赖该回退，不能跳过只能 preserve）——避免 automations 等视图死点击回归。
- Escape 的页面内后退直接复用全局历史 replay（与标题栏 Back 同路径），return 模式保留给未来窄屏返回按钮等需要。

### 设计修正（PR 合并前，grilling 后确认）

- **§2.11 master-in-page 废弃**：宽屏传统布局下 bot 列表移入外层 sidebar（半替换——nav 区保留，项目列表区整体换成完整 bots section）；页面变纯 detail。rail 模式无外层 sidebar，保留页内 master-detail；窄屏保留全宽两级。三形态分叉点 = 导航模式 × 容器宽度。spec 修订见 commit `0a4b5daa855`。
- **detail 状态入 store**：sidebar 行（sidebar 子树）与页面 detail（主区子树）分居两树，controller 的页内状态无法共享——`botsPageDetailState` 提升到 ui slice，打开控制器抽为共享模块 `bots-page-open.ts`，行行为经 context 接入。
- **视图生命周期强制**：进入 bots 视图强制 sidebar 展开（记忆原状态，退出恢复），激活期间抑制隐藏入口；退出路径 = 点 active Bots nav 行回 previousView + section 顶部 Back 按钮 + 既有 Escape/历史路径。

### 设计修正第二轮（用户活体评审后）

- **半替换方案废弃，回归常驻 section**:bots 列表恢复为 sidebar 常驻 split section（`botsShown` 还原），位于项目列表之上（`sidebarProjectsFirst=false` 默认即此序）；不再有视图激活时的替换。拆除：`SidebarBotsViewSwap`、SidebarNav 的 Bots nav 行、More 菜单 bots 入口、进入强制展开/退出恢复、toggleSidebar 抑制、Back 按钮。
- **入口语义**:bots 视图唯一入口 = 点击 sidebar 常驻 section 的行（行打开行为单例内幂等激活视图）；rail 模式保留 rail destination（rail 无 sidebar section）。退出 = Escape/历史/点其他 nav 行或项目行，无专属退出 chrome。
- **保留**:detail 状态入 store、共享打开控制器、行行为 context、三形态页面布局（rail 页内 master-detail、窄屏两级不变）、Escape 契约、创建落点 reveal。

### 设计修正第三轮（右侧面板并入）

- **detail band 的 Open workspace 出口移除**：页面自足，不再需要跳转 workspace。
- **右侧栏在 bots 视图解禁**(`RIGHT_SIDEBAR_SUPPRESSED_VIEWS` 移除 bots):workspace 级右侧面板（主页/连接器/聊天/文件 + bot 事项/自动化面板）直接在页面内可用，跟随投影的 bot workspace——取代 Open workspace 出口的价值。

### 解散（第四轮，最终决策）

用户活体评审 detail band 与 workspace tab strip 的关系后确认：detail 区的终点就是真实 workspace 表面，bots 视图与"terminal 视图激活 bot workspace"在视觉上已无区别——视图解散，回归 terminal。

- **实现 = 大型 revert-to-merge-base(`baa6fc16e4`)+ 少量有意偏差**。23 个 feature-only 文件删除（bots-page 组件树、detail/历史/location store 机制、行打开行为 context、共享打开控制器、creation reveal、group 名称建议等）,55 个文件回退 merge-base 版本。
- **有意偏差**(branch vs merge-base 的全部差异）:
  1. `index.tsx`:`botsShown` 恢复 selector 接线（merge-base 硬编码 `false`，因上游当时用 nav 按钮+弹窗呈现 bots)——常驻 section 在项目列表之上是用户确认的最终形态；
  2. `SidebarNav.tsx`：剥除 merge-base 版弹窗接线（SidebarBotsNavButton 用法/botsDialogOpen/SidebarBotsDialog 渲染/More 菜单 bots 入口/Bot icon/shouldShowBotsButton 导出）——不恢复弹窗，入口只有行点击；
  3. `SidebarMoreNavButton.tsx`:bots 条目剥除（同 2);
  4. `SidebarBotsNavButton.tsx` 删除：回退连带恢复后为无引用死代码。
- **终态语义**：点 sidebar bots 行 = 默认 sidebar 行为（terminal 视图激活对应 workspace)，用户得到完整真实 workspace 表面（tab strip/文件编辑/终端/右侧栏面板）——第四轮用户指令的全部价值由 merge-base 既有架构免费承载，本 feature 的机器一行不留。
- **教训**:master-detail 投影路线在"聊天之外的 tab 类型"（文件/终端）面前必然撞墙；与其逐类补齐投影，不如直接使用真实表面。三轮迭代的真实产品需求其实是"bots 列表的可达性"，而非"bots 的独立页面"。
