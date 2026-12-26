# Devin 实时套餐配额展示（方案 C 第一期）实施计划

目标：按已获批规范 `docs/wukong-code-project/specs/2026-12-26-2318-devin-rate-limits-design.md`（Confirmed），在 Manta `rate-limits` 子系统与侧边栏「Agent 用量」面板中接入 Devin 实时套餐配额进度条、单行刷新、设置跳转与托管账户切换联动。

架构：新增主进程 `src/main/rate-limits/providers/devin/` 模块，对齐 `devinAcpAccountBinding` 解析当前激活槽位（托管账户优先、系统默认回退）的 `devin/credentials.toml`，经主进程 HTTP 客户端发起 Connect-RPC `SeatManagementService/GetUserStatus` JSON 请求并映射配额窗口；通过类 Copilot 的独立任务单元 `service-devin-usage-fetch.ts` 接入 `RateLimitService` 全量轮询、单行刷新与 `ManagedDataAccountService.onChanged` 联动；前端与状态栏完全复用现有 `ProviderRateLimits` / `SidebarUsageProviderRow` 展示基础设施。

技术栈：TypeScript + Node.js (`smol-toml`, `zod`) + Electron IPC / Runtime RPC + React / Zustand + Vitest + Playwright CDP 后台渲染验证。

**全局约束（spec 原样摘出）**：

- 跨平台（macOS / Linux / Windows）：严格区分 POSIX `XDG_DATA_HOME`（`~/.local/share`）与 Windows `APPDATA`（`~/AppData/Roaming`），与 `devinAcpAccountBinding` 共用同一路径约定。
- 远程 Host 与多窗口：远程 Host 通过既有 `accounts` RPC 流同步 `rateLimits.devin` 与 `devinAuthConfigured`；旧版远程 Host 缺省 `devin` 字段时，`adoptRemoteRateLimits` 安全降级为 `null` / `false`。
- 移动端：`usage-provider-windows.ts` 等 `shared` 展示逻辑保持结构化兼容，移动端解码旧/新快照不报错。
- Folder Workspaces：用量采集属于宿主级账户状态，不依赖 Git worktree。
- 设计系统与品牌规范：完全复用现有 `SidebarUsageProviderRow` 与状态栏组件，遵守 `open-claude-ui` 与 Manta tokens；不从 upstream 导入任何 UI，用户可见文案使用 `Manta` / `orca account add --agent devin` 既有约定。
- 隐私与安全：`windsurf_api_key` 仅在主进程内存中用于发起 HTTPS `GetUserStatus` 请求，不写入日志、不进入 `RateLimitState` 或错误消息、不发往非 HTTPS 远端。

## 文件清单

### 新建

| 文件                                                               | 职责                                                                                                                                                                               |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main/rate-limits/providers/devin/devin-auth.ts`               | 解析当前激活槽位（托管账户或系统默认跨平台目录）下的 `devin/credentials.toml`，校验常规文件与 HTTPS `api_server_url`，产出 `authProvenance`、`readingAccount` 与 `configured` 标记 |
| `src/main/rate-limits/providers/devin/devin-auth.test.ts`          | 托管/系统默认路径优先级、POSIX/Windows 路径、软链接与非 HTTPS 地址拒绝边界测试                                                                                                     |
| `src/main/rate-limits/providers/devin/devin-usage-mapping.ts`      | 解析 `GetUserStatusResponse`：提取 `planType`，映射日（1440m）/周（10080m）配额窗口（遵守 `hideDailyQuota` / `hideWeeklyQuota`），以及 ACU / 金额周期上限回退                      |
| `src/main/rate-limits/providers/devin/devin-usage-mapping.test.ts` | 配额百分比转换、隐藏窗口过滤、Unix 重置时间、ACU 回退与空响应降级测试                                                                                                              |
| `src/main/rate-limits/providers/devin/devin-fetcher.ts`            | 组合凭据读取与 Connect-RPC `GetUserStatus` 请求，处理 401/403 `stale-token`、429 `Retry-After`、网络与解析错误分类                                                                 |
| `src/main/rate-limits/providers/devin/devin-fetcher.test.ts`       | HTTP 鉴权失效、限流 `Retry-After`、未配置与已保存托管账户下缺凭据状态测试                                                                                                          |
| `src/main/rate-limits/service/service-devin-usage-fetch.ts`        | `startDevinUsageFetch`（全量轮询并发子任务）与 `runDevinOnlyUsageCycle`（单 Provider 显式刷新与账户切换刷新）                                                                      |

### 修改

| 文件                                                                                                                                                                               | 职责                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/shared/agent-usage/rate-limits/rate-limit-types.ts`                                                                                                                           | `ProviderRateLimits['provider']` 加入 `'devin'`；`RateLimitState` 加入 `devin` 与 `devinAuthConfigured?: boolean`                                      |
| `src/shared/agent-usage/rate-limits/rate-limit-state-factory.ts`                                                                                                                   | 默认空状态初始化 `devin: null`、`devinAuthConfigured: false`                                                                                           |
| `src/shared/agent-usage/display/usage-provider-windows.ts`                                                                                                                         | `PROVIDER_DISPLAY_NAMES` 加入 `devin: 'Devin'`                                                                                                         |
| `src/shared/agent-usage/status-copy/usage-error-copy.ts`                                                                                                                           | 支持 `devin` 的 `stale-token` 登录过期状态文案与提示信息                                                                                               |
| `src/shared/ui-chrome/ui-chrome-types.ts`                                                                                                                                          | `StatusBarItem` 联合类型加入 `'devin'`                                                                                                                 |
| `src/shared/orca-profiles/persisted-ui-state-types.ts`                                                                                                                             | 增加 `_devinStatusBarDefaultAdded?: boolean` 持久化迁移标记类型                                                                                        |
| `src/shared/status-bar/status-bar-defaults.ts`                                                                                                                                     | `DEFAULT_STATUS_BAR_ITEMS` 与 `DEFAULT_ON_STATUS_BAR_ITEMS` 加入 `'devin'`（及单测补充）                                                               |
| `src/shared/status-bar/status-bar-usage-format.ts`                                                                                                                                 | 状态栏芯片格式化白名单加入 `'devin'`                                                                                                                   |
| `src/shared/rpc-contract/accounts/accounts-params.ts`                                                                                                                              | `ExplicitUsageRefreshProvider` 加入 `'devin'`                                                                                                          |
| `src/shared/rpc-contract/client-ui/client-ui-status-bar-params.ts`                                                                                                                 | 状态栏 RPC schema 加入 `'devin'`                                                                                                                       |
| `src/main/providers/accounts/provider-usage-policy.ts`                                                                                                                             | `resolveProviderUsagePolicy` 加入 `'devin'`（遵守 `isTuiAgentEnabled('devin', disabled)` 与可见面开关）                                                |
| `src/main/providers/accounts/provider-account-services.ts`                                                                                                                         | 订阅 `ManagedDataAccountService.onChanged`，在 Devin 激活账户或托管账户列表变更时自动触发 `rateLimits.refreshDevin()`                                  |
| `src/main/rate-limits/service/provider-usage-gate.ts`                                                                                                                              | `GATED_PROVIDER_STATE_SLOTS` 与信号捕获加入 `['devin', 'devin']`                                                                                       |
| `src/main/rate-limits/service/service-types.ts`                                                                                                                                    | `InternalRateLimitState` 加入 `devin`                                                                                                                  |
| `src/main/rate-limits/service/service-state.ts`                                                                                                                                    | 初始化 `state.devin`、`devinAuthConfigured`、失败计数与 `devinOnlyFetchQueued`                                                                         |
| `src/main/rate-limits/service/service-full-cycle-application.ts`                                                                                                                   | `runFetchAllCycle` 并入 `startDevinUsageFetch`                                                                                                         |
| `src/main/rate-limits/service/service-explicit-provider-cycles.ts`                                                                                                                 | 新增 `runFetchDevinOnlyCycle`                                                                                                                          |
| `src/main/rate-limits/service/service-fetch-queue.ts`                                                                                                                              | 新增 `fetchDevinOnly` 与队列调度                                                                                                                       |
| `src/main/rate-limits/service/service-polling.ts` / `rate-limit-service.ts`                                                                                                        | 暴露 `refreshDevin()` 并随 `getStateForAccountStream` 输出 `devinAuthConfigured`                                                                       |
| `src/main/ipc/lazy-rate-limits-handlers.ts` & `src/main/ipc/rate-limits.ts`                                                                                                        | 注册 `rateLimits:refreshDevin` IPC handler                                                                                                             |
| `src/main/runtime/rpc/methods/accounts/accounts.ts`                                                                                                                                | `refreshExplicitProviderUsage` 路由 `'devin'` 到 `rateLimits.refreshDevin()`                                                                           |
| `src/preload/api/agent-usage/agent-usage-api.ts` & `rate-limits-bridge.ts`                                                                                                         | 暴露 `window.api.rateLimits.refreshDevin`                                                                                                              |
| `src/renderer/src/web/preload-api/agents/web-rate-limits-api.ts`                                                                                                                   | Web preload 适配 `refreshDevin`                                                                                                                        |
| `src/renderer/src/store/slices/usage/rate-limits.ts`                                                                                                                               | 新增 `refreshDevinRateLimits` 并接入 `refreshProviderUsage`                                                                                            |
| `src/renderer/src/components/status-bar/composition/status-bar-provider-visibility.ts`                                                                                             | `UsageProviderSettings`、`hasUsageProviderSettingsForProvider`、`isUsageEmptyState`、`isAnyUsageProviderFetching` 加入 `devin` / `devinAuthConfigured` |
| `src/renderer/src/components/status-bar/usage/owner-usage-rate-limits.ts`                                                                                                          | `USAGE_PROVIDER_IDS`、`adoptRemoteRateLimits`、`NOT_SET_UP_NEEDS_REASON` 加入 `devin`                                                                  |
| `src/renderer/src/components/status-bar/usage/provider-usage-labels.tsx`                                                                                                           | `AGENT_ICON_PROVIDERS` 加入 `'devin'`                                                                                                                  |
| `src/renderer/src/components/status-bar/usage/usage-provider-settings-target.ts`                                                                                                   | `getUsageProviderAccountsSectionId('devin')` 返回 `'accounts-devin'`                                                                                   |
| `src/renderer/src/components/status-bar/usage/usage-row-actions.ts`                                                                                                                | `REFRESHABLE_PROVIDERS` 与 `stale-token` 非自动重试规则加入 `'devin'`                                                                                  |
| `src/renderer/src/components/status-bar/composition/use-status-bar-controller.ts`、`StatusBarVisibilityMenu.tsx`、`StatusBarProviderSegment.tsx`、`AppearanceStatusBarToggles.tsx` | 状态栏可见性与开关对齐 `'devin'`                                                                                                                       |
| `src/renderer/src/components/sidebar/usage/use-sidebar-agent-usage.ts`                                                                                                             | 侧边栏「Agent 用量」聚合列表纳入 `visibleDevin`                                                                                                        |

## 任务拆分

### T1：共享基础类型 + Devin 凭据解析、配额映射与拉取模块（独立交付：纯逻辑与安全边界测试全绿）

依赖：无。
产出接口：`readDevinAuthSession`、`mapDevinUserStatus`、`fetchDevinRateLimits`。

步骤：

1. 先在 `rate-limit-types.ts` 声明 `'devin'` 联合分支（供模块类型引用），编写失败测试：
   - `src/main/rate-limits/providers/devin/devin-auth.test.ts`
   - `src/main/rate-limits/providers/devin/devin-usage-mapping.test.ts`
   - `src/main/rate-limits/providers/devin/devin-fetcher.test.ts`
2. 运行 `pnpm test src/main/rate-limits/providers/devin/devin-auth.test.ts src/main/rate-limits/providers/devin/devin-usage-mapping.test.ts src/main/rate-limits/providers/devin/devin-fetcher.test.ts --maxWorkers=2`，确认因模块未实现而失败。
3. 最小实现 `devin-auth.ts`、`devin-usage-mapping.ts`、`devin-fetcher.ts`。
4. 重跑上述测试确认全部通过，执行 `oxlint` / `oxfmt` 检查。

### T2：主进程 `RateLimitService`、IPC/RPC 与托管账户变更联动（独立交付：主进程服务测试与 `tc:node` 通过）

依赖：T1。
产出接口：`RateLimitService.refreshDevin()`、`rateLimits:refreshDevin` IPC、`accounts.list(refreshProvider: 'devin')` RPC、托管账户切换自动刷新。

步骤：

1. 在既有 `src/main/runtime/rpc/methods/accounts/accounts-list-refresh-provider.test.ts`（或专项服务测试）补充 `refreshProvider: 'devin'` 显式刷新与托管账户切换刷新断言，运行 `pnpm test src/main/runtime/rpc/methods/accounts/accounts-list-refresh-provider.test.ts --maxWorkers=2` 确认失败。
2. 实现 `service-devin-usage-fetch.ts`，并完成 `RateLimitService` 各层、IPC、RPC、`provider-usage-policy.ts`、`provider-account-services.ts`（监听 `ManagedDataAccountService.onChanged` 仅在 Devin 激活账户或账户集变化时触发 `refreshDevin`）接入。
3. 重跑测试与 `pnpm tc:node` 确认通过，提交 T1+T2 主进程与核心模块（或在类型闭环后与 T3 一并保证零编译破坏提交）。

### T3：状态栏默认迁移与前端「Agent 用量」面板接入（独立交付：前端类型检查与可见性/迁移测试全绿）

依赖：T1、T2。
产出接口：`_devinStatusBarDefaultAdded` 自动迁移、`useSidebarAgentUsage` 展示 Devin 行、单行刷新与跳转 `accounts-devin`。

步骤：

1. 在 `status-bar-defaults.test.ts`（若存在）和 `status-bar-provider-visibility.test.ts` 补充 `_devinStatusBarDefaultAdded` 迁移断言与 `devinAuthConfigured` 可见性断言，运行测试确认失败。
2. 完成 `shared`、`preload`、`renderer`（`rate-limits` slice、`status-bar-provider-visibility`、`owner-usage-rate-limits`、`provider-usage-labels`、`usage-provider-settings-target`、`usage-row-actions`、`use-sidebar-agent-usage` 等）最小改动。
3. 运行定向测试、`pnpm tc:node`、`pnpm tc:web`、`pnpm tc:cli` 以及改动文件的 `oxlint` / `oxfmt`，确认全部通过后提交代码。

### T4：后台渲染实机验证与收尾（独立交付：真实配额 CDP 亮暗主题截图验证 + Issue 更新）

依赖：T3。

步骤：

1. 构建并以 `ORCA_BACKGROUND_LAUNCH=1` 后台启动应用（遵守不抢焦点、不弹窗规则），通过 Playwright CDP 连接隐藏渲染器。
2. 打开侧边栏底部「Agent 用量」弹窗，验证本机已绑定的 `Devin Max` 账户配额进度条、套餐标签 `Max`、无虚假 `1d` 进度条、展开详情与亮/暗双主题视觉表现，保存截图验证。
3. 在 GitHub Issue `#55` 记录验证结论与提交信息。
