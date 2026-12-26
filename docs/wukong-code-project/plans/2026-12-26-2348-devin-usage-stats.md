# Devin 本地会话用量统计（方案 C 第二期）实施计划

目标：按已获批规范 `docs/wukong-code-project/specs/2026-12-26-2348-devin-usage-stats-design.md`，在 Manta `usage` 统计子系统中新增 `devin` Provider——只读扫描全部 Devin `sessions.db`（各托管账户槽位 + 系统默认槽位），把 assistant 消息的 token 指标与服务器上报 `response_dimensions` 聚合为会话/日投影，接入 Stats 页 `Devin` tab 与「今日消耗」。

架构：新建 `src/main/devin-usage/` 模块，整体对齐 `src/main/opencode-usage/`（同为 SQLite 扫描 sibling）：发现层枚举 `ManagedDataAccountService.transcriptEnvironments('devin')` 与系统默认数据根目录下的 `devin/cli/sessions.db`，扫描层经 `../sqlite/sync-database` readonly + `query_only` 解析 `sessions ⨝ message_nodes` 为用量事件，复用 `createUsageEventAggregation`、`createUsageWorktreeResolver`、`UsageProviderStoreLifecycle` 与 scan-worker 通道；前端经既有 usage slice 工厂与 StatsPane tab 机制展示。

技术栈：TypeScript + Node.js（`sync-database`、`zod`）+ usage scan-worker + Runtime RPC + React / Zustand + Vitest + `ORCA_BACKGROUND_LAUNCH=1` CDP 后台渲染验证。

**全局约束（spec 原样摘出）**：

- 只读与并发安全：全程 `readonly + query_only`；不得对 `sessions.db`、`-wal`、`-shm` 做任何写入；单库打开失败记为该库错误而非整体失败。
- 跨平台：路径解析与第一期 `devin-auth.ts` 完全同源（POSIX `XDG_DATA_HOME` / Windows `APPDATA`）；UNC/WSL 路径走 `wslGated*` 门禁。
- CLI 版本兼容：不假设 `acu_cost`/`credit_cost`/`response_dimensions` 字段存在；`metrics` 各字段允许 `null`；维度完全由服务器上报驱动。
- 远程 Host：扫描在远端 scan-worker 内执行，投影经既有快照通道回流；Folder Workspaces 归属到 `working_directory` 桶。
- 隐私：`chat_message.content` 绝不进入投影、日志或跨进程消息；只提取 `metadata` 子树与 counter 字段。
- 性能：解析在 worker 内进行，`json_extract` 过滤下推到 SQL，不把全量消息体读进内存。
- 非目标：不自行定价（`estimatedCostUsd` 恒 `null`）、不改第一期配额链路、不写 `sessions.db`、不读 `transcripts/`、不做自动化 run 归因与 Share Card。

## 文件清单

### 新建

| 文件                                                                                            | 职责                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main/devin-usage/types.ts`                                                                 | `DevinUsageProcessedDatabase` / `DevinUsagePersistedDatabase` / `DevinUsagePersistedState` / `DevinUsageParsedEvent` / `DevinUsageAttributedEvent` / `DevinUsageSession` / `DevinUsageDailyAggregate`（形状对齐 OpenCode，另含 `dimensionTotals`）                          |
| `src/main/devin-usage/devin-database-discovery.ts`                                              | `listDevinDatabases(accountDataDirs)`：枚举系统默认 `<数据根>/devin/cli/sessions.db` + 传入的各托管账户 `cli/sessions.db`；`getProcessedDatabaseInfo`（mtime/size/WAL 追踪，对齐 opencode）；`compareDevinClaimPriority`（激活账户库 > 托管库按 accountId 序 > 系统默认库） |
| `src/main/devin-usage/devin-account-data-dirs.ts`                                               | `managedDevinAccountDataDirs()`：`transcriptEnvironments('devin')` → `join(env.XDG_DATA_HOME, 'devin', 'cli')`（结构同 `managedOpenCodeAccountDataDirs`）                                                                                                                   |
| `src/main/devin-usage/devin-usage-row-queries.ts`                                               | `selectUsageRows(db)`：探测 `sessions`/`message_nodes` 表存在性；`SELECT n.session_id, n.chat_message, n.created_at, s.working_directory, s.model, s.hidden … WHERE json_extract(chat_message,'$.role')='assistant' AND s.hidden = 0`                                       |
| `src/main/devin-usage/devin-usage-row-parsing.ts`                                               | 纯函数 `parseDevinUsageRow`：`metadata.metrics` → token 字段（null 容忍）；`metadata.created_at` ISO → 行 `created_at` Unix 秒回退；`metadata.generation_model` → session model 回退；`response_dimensions` 收集非 token 的 `CumulativeMetric` 维度                         |
| `src/main/devin-usage/devin-usage-worktree-attribution.ts`                                      | `working_directory` → `UsageWorktreeResolver` 归属（对齐 `opencode-usage-worktree-attribution`）                                                                                                                                                                            |
| `src/main/devin-usage/scanner.ts`                                                               | `scanDevinUsageDatabases(worktrees, previousProcessedDatabases, onFilesScanned, accountDataDirs, activeAccountDataDir)`：缓存复用、session 认领去重、聚合（`createUsageEventAggregation` 复用，`metric` 扩展 `dimensionTotals` fold）                                       |
| `src/main/devin-usage/scanner.test.ts`                                                          | SQLite fixture 下的缓存命中复用、跨库 session 认领优先级与 `hasDeferredClaims` 回收、缺表库空投影降级                                                                                                                                                                       |
| `src/main/devin-usage/devin-usage-row-parsing.test.ts`                                          | metrics 提取与 null 容忍、时间戳双源回退、`hidden`/`role` 过滤、维度只累计 `CumulativeMetric` 且 token 维度不重复、损坏 JSON 丢弃                                                                                                                                           |
| `src/main/devin-usage/devin-usage-sqlite-fixture.ts`                                            | 测试用临时 `sessions.db` 建表/插行 fixture（对齐 `opencode-usage-sqlite-fixture`）                                                                                                                                                                                          |
| `src/main/devin-usage/persisted-database-normalization.ts` / `persisted-state-normalization.ts` | 持久化投影 normalize + `getDefaultState`（`schemaVersion` 升版失效）                                                                                                                                                                                                        |
| `src/main/devin-usage/scope-range-filter.ts`                                                    | scope/range 过滤（对齐 opencode 同名文件）                                                                                                                                                                                                                                  |
| `src/main/devin-usage/snapshot-rollups.ts`                                                      | `buildDevinUsageSummary` / `DailyPoints` / `BreakdownRows` / `RecentSessions` / `hasAnyData` 判定                                                                                                                                                                           |
| `src/main/devin-usage/store.ts`                                                                 | `DevinUsageStore extends UsageProviderStoreLifecycle<'processedDatabases', …, 'hasAnyDevinData'>`，含 `getTodayTotals`（`estimatedCostUsd` 恒 null）                                                                                                                        |
| `src/shared/agent-usage/analytics/devin-usage-types.ts`                                         | `DevinUsageSummary` / `DevinUsageDailyPoint` / `DevinUsageSessionRow` / `DevinUsageSnapshot` / `DevinUsageScope` / `DevinUsageRange` / `DevinUsageBreakdownKind`（含 `dimensionTotals` 序列化契约）                                                                         |
| `src/renderer/src/components/stats/DevinUsagePane.tsx`                                          | Devin tab 面板：概要卡、日聚合图、模型/项目 breakdown、会话明细表、维度分组合计区；复用 OpenCode/Muse pane 原语与 `unpriced-cost-label`（无成本维度显示 `—`）                                                                                                               |

### 修改

| 文件                                                                                             | 职责                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main/usage/scan-worker/usage-scan-worker-entry.ts`                                          | `case 'devin'`：`scanDevinUsageDatabases` + `normalizeDevinUsagePersistedDatabases` + `persistSourceCache`                                              |
| `src/main/usage/scan-worker/usage-scan-worker-protocol.ts`                                       | `providerId`/`UsageScanWorkerValue` 纳入 `'devin'`（若联合类型未覆盖）                                                                                  |
| `src/main/usage/scan-worker/usage-scan-worker-spawn.ts`                                          | `scanDevinUsageDatabasesViaWorker` 包装（对齐 opencode 包装）                                                                                           |
| `src/main/usage/usage-store-host.ts`                                                             | host 接口加 `devinAccountDataDirs(): Promise<string[]>` 与 `devinActiveAccountDataDir()`（认领优先级用）；`usage-store-host-test-fixture.ts` 补默认实现 |
| `src/main/orcad/host-runtime/orcad-usage-service.ts`                                             | `devinAccountDataDirs: async () => managedDevinAccountDataDirs()` 等                                                                                    |
| `src/main/backend/backend-entry.ts` + `src/main/backend-desktop/backend-desktop-capabilities.ts` | `usage.devinAccountDataDirs`（及 active dir）RPC 声明与转发                                                                                             |
| `src/main/backend/usage-service.ts`                                                              | `devinUsage: new DevinUsageStore(host)` + `registerUsageQueries`（`getApiSpend` 返回 `costUsd: null, pricesKnown: false` 的今日 token 汇总）            |
| `src/shared/backend/backend-service-constants.ts`                                                | `UsageProviderSchema` / `UsageProviderKey` 加入 `'devinUsage'`                                                                                          |
| `src/renderer/src/store/slices/usage/usage-host.ts`                                              | `UsageProviderKey` 联合加入 `'devinUsage'`                                                                                                              |
| `src/renderer/src/store/slices/usage/usage-provider-slice-contract.ts`                           | `DevinUsageTypes` 映射                                                                                                                                  |
| `src/renderer/src/store/slices/usage/usage-provider-slices.ts`                                   | `createDevinUsageSlice`（prefix `'devin'`，`hasCachedData: state.hasAnyDevinData`）+ `clearUsageProviderData` 数组加 `'devin'`                          |
| `src/renderer/src/store/types.ts`（及组合处）                                                    | AppState 挂 `devinUsage*` keys 与 `hasAnyDevinData` 持久化位                                                                                            |
| `src/preload/...` 与 `web/preload-api/...` usage 桥（按 opencodeUsage 现有路径）                 | 暴露 `devinUsage:*` 查询 API                                                                                                                            |
| `src/renderer/src/components/stats/StatsPane.tsx`                                                | `UsageTab` 加 `'devin'`，注册 tab（`devinUsageScanState.enabled` 或存在数据时可见）与 pane 路由                                                         |
| `src/renderer/src/components/stats/UsageOverviewPane.tsx`                                        | provider 列表与 failure 汇总纳入 devin；「今日消耗」卡片经 `devinUsage:getApiSpend` token 数据接入                                                      |
| `src/renderer/src/components/stats/usage-provider-normalization.ts`                              | devin provider 归一化条目                                                                                                                               |
| `src/renderer/src/i18n/locales/*.json`                                                           | Devin tab/面板文案（沿用 `auto.lib.agent.catalog.devin_label` 若已有）                                                                                  |

## 任务拆分

### T1 行解析纯逻辑（TDD）

- 步骤：写 `devin-usage-sqlite-fixture.ts` + `devin-usage-row-parsing.test.ts`（期望硬编码：token 提取、null 容忍、ISO/Unix 秒时间戳回退、`CumulativeMetric` 维度收集、token 三维度剔除、损坏 JSON/无法解析时间戳丢弃）→ `pnpm test src/main/devin-usage/devin-usage-row-parsing.test.ts --maxWorkers=2` 确认失败 → 实现 `devin-usage-row-queries.ts` + `devin-usage-row-parsing.ts` → 测试通过 → `pnpm tc:node` + `oxlint`/`oxfmt` 涉及文件 → 提交。
- 产出接口：`parseDevinUsageRow(row): DevinUsageParsedEvent | null`；`selectUsageRows(db)`（缺 `sessions`/`message_nodes` 表返回空迭代）。

### T2 发现层与账户目录（TDD）

- 步骤：写 discovery/accountDataDirs 测试（托管目录枚举、系统默认 POSIX/Windows 路径、缺文件跳过、认领优先级排序）→ 实现 `devin-database-discovery.ts` + `devin-account-data-dirs.ts`；`usage-store-host.ts`/`orcad-usage-service.ts`/`backend-entry.ts`/`backend-desktop-capabilities.ts` 接 `devinAccountDataDirs`（+ active dir）通道 → 定向测试通过 → 类型/lint → 提交。

### T3 扫描器与持久化（TDD）

- 步骤：`scanner.test.ts`（fixture 多库：缓存复用、认领去重、`hasDeferredClaims` 回收、聚合期望值硬编码）→ 失败 → 实现 `scanner.ts` + `persisted-*-normalization.ts` + `scope-range-filter.ts` + `snapshot-rollups.ts` + `types.ts` → 通过 → 类型/lint → 提交。
- 产出接口：`scanDevinUsageDatabases(...) → { processedDatabases, sessions, dailyAggregates }`。

### T4 worker + usage-service + 共享契约接线

- 步骤：`usage-scan-worker-entry.ts` `case 'devin'`、`spawn` 包装、`usage-service.ts` 注册、`backend-service-constants.ts` 加 `'devinUsage'`、`shared/agent-usage/analytics/devin-usage-types.ts` → `pnpm tc:node` → 对真实 `sessions.db` 跑一次 `scanDevinUsageDatabases` 脚本核对 token 总量与 `sqlite3` 直查一致（AC-1）→ 提交。

### T5 渲染层：store slice + StatsPane tab + DevinUsagePane + Overview

- 步骤：`usage-host.ts`/`usage-provider-slice-contract.ts`/`usage-provider-slices.ts`/`types.ts` 接线 → preload/web 桥 → `StatsPane.tsx` tab + `DevinUsagePane.tsx` + `usage-provider-normalization.ts` + `UsageOverviewPane.tsx` + i18n → `pnpm tc:web` + `oxlint`/`oxfmt` → `ORCA_BACKGROUND_LAUNCH=1` CDP 亮/暗主题截图核对 Devin tab 数字（AC-4/AC-5/AC-7）→ 提交。

### T6 收尾验证

- `pnpm test` 仅跑本次涉及的测试文件；`pnpm tc:node` + `pnpm tc:web`；逐条核对 spec §6 AC-1…AC-7；更新 #55 issue 进展；`pnpm check:changed`（仅在准备 push 前）。
