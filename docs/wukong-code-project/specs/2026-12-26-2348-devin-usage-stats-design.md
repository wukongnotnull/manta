# Devin 本地会话用量统计（方案 C 第二期）设计 Spec

Status: Draft（待用户批准）
Last updated: 2026-12-26
Issue：<https://github.com/wukongnotnull/manta/issues/55>
前置：[2026-12-26-2318-devin-rate-limits-design.md](./2026-12-26-2318-devin-rate-limits-design.md)（第一期，已批准并已在 `c` 分支完成）

## 1. 问题与目标

### 问题

第一期已把 Devin 接入 `rate-limits` 配额链路，「Agent 用量」面板能展示套餐配额进度条；但弹窗底部的「查看详细统计」（`detailedStats`）打开的 Stats 页面仍没有 Devin 数据源——Manta 的 `usage` 统计子系统（`UsageProviderId` 虽已预留 `'devin'`）尚无任何 Devin 扫描器、存储与面板。

已核实的事实（基于本机 Devin CLI `3000.18.13` 生成的 `devin/cli/sessions.db` 实测）：

- Devin CLI 把每次会话持久化到 `<数据根目录>/devin/cli/sessions.db`（WAL 模式），托管账户的数据根目录为 `ManagedDataAccountService.environmentForAccount('devin', id).XDG_DATA_HOME`，系统默认槽位为 `<XDG_DATA_HOME|%APPDATA%>`（与第一期 `devin-auth.ts`/`devinAcpAccountBinding` 同一约定）。
- `sessions` 表含 `id`、`working_directory`、`model`、`created_at`/`last_activity_at`（Unix 秒）、`hidden` 等列；`message_nodes` 表含 `session_id`、`chat_message`（JSON）、`created_at`（Unix 秒）。
- 每条 assistant 消息的 `chat_message` JSON 内含：
  - `$.metadata.metrics`：`input_tokens`、`output_tokens`、`cache_read_tokens`、`cache_creation_tokens`、`context_input_tokens`、`ttft_ms`、`total_time_ms`；
  - `$.metadata.generation_model`（如 `swe-2-medium`）、`$.metadata.created_at`（ISO 字符串）；
  - `$.metadata.response_dimensions`：服务器上报的维度列表 `[{uid, group_title, kind}]`，`kind.CumulativeMetric` 为可累计数值（实测含 `input_tokens`/`output_tokens`/`cached_input_tokens`/`agent_messages`）；`kind.Metric` 为展示型标签（如 `model`）。
- **本机版本未在 `sessions.db` 持久化 `acu_cost`/`credit_cost`**：这两个字段存在于流式 `GetChatMessageResponse` proto（`committed_acu_cost`、`committed_credit_cost`、`committed_quota_cost_basis_points`、`committed_overage_cost_cents`），但当前安装的 CLI 不落盘；官方 changelog 说明 `/session-stats` "renders every usage dimension the server reports — credits, ACUs, …, and totals persist across resume"，即成本维度以 `response_dimensions` 形式按服务器上报落盘，未上报则没有。
- Devin CLI 的 `transcripts/*.json` 仅是会话导出产物（`final_metrics` 含 token 汇总），不是规范数据源；规范数据源为 `sessions.db`。

### 目标（方案 C 第二期）

在 Manta 的 `usage` 统计子系统中新增 `devin` Provider：

1. 只读发现并按账户归属扫描所有 Devin `sessions.db`（全部托管账户槽位 + 系统默认槽位，不只扫当前激活槽位），零写入、零锁竞争。
2. 把每条 assistant 消息解析为用量事件：token 指标（输入/输出/缓存读/缓存写）、模型、工作目录归属（worktree attribution），以及服务器上报的全部 `response_dimensions` 可累计维度（credits/ACU 成本随服务器上报自动出现，无需 Manta 自行定价）。
3. 通过既有扫描缓存（mtime + WAL 追踪）与扫描 worker 产出 `sessions` 与 `dailyAggregates` 投影，接入 `usage-service` 查询。
4. 在 Stats 页面新增 `Devin` 标签页（复用既有 pane 结构）展示会话明细与日聚合；「Agent 用量」弹窗的「查看详细统计」入口及 Overview「今日消耗」卡片随之获得 Devin 数据。

## 2. 架构与组件边界

### 2.1 数据流与模块划分

```
ManagedDataAccountService ('devin') 全量账户目录列表 ──┐
系统默认 <XDG_DATA_HOME|%APPDATA%>/devin/cli/          ──┤
                                                       ▼
src/main/devin-usage/
  ├── devin-database-discovery.ts   发现所有 sessions.db（含 WAL 状态追踪）
  ├── devin-usage-row-queries.ts    SELECT sessions ⨝ message_nodes(role='assistant')
  ├── devin-usage-row-parsing.ts    chat_message JSON → DevinUsageParsedEvent（纯函数）
  ├── devin-usage-worktree-attribution.ts  working_directory → worktree/repo
  ├── scanner.ts                    扫描编排：缓存复用、会话去重、聚合
  ├── snapshot-rollups.ts / store.ts / types.ts / persisted-*-normalization.ts
                                                       │
                          usage/scan-worker（独立进程执行 scan）
                                                       ▼
usage-store-host → usage-service RPC（devinUsage.* 查询）
                                                       ▼
Renderer: devinUsage* store keys → StatsPane 'devin' tab → DevinUsagePane
          + UsageOverviewPane 今日消耗 / sidebar.usage.detailedStats 入口
```

### 2.2 组件职责边界

- **发现层（`devin-database-discovery.ts`）**：枚举 `ManagedDataAccountService.list('devin').accounts` 每个账户的 `environmentForAccount(...).XDG_DATA_HOME/devin/cli/sessions.db`，加上系统默认数据根目录的同路径；复用 `wslGatedStat`/`wslGatedReaddir` 防 WSL 卡死；记录 `mtimeMs`、`size`、`walMtimeMs`、`walSize`（同 `getProcessedDatabaseInfo`）用于缓存命中判定。
- **扫描层（`scanner.ts` + row queries/parsing）**：经 `../sqlite/sync-database` 以 `{readonly: true, fileMustExist: true}` + `query_only = ON` 打开；对每个库统计 mtime/WAL 未变时直接复用上次的 `processedDatabases` 投影；多个库出现同一 `session_id` 时按「激活账户库 > 其他托管库 > 系统默认库」的唯一 owner 规则认领，避免重复计数。
- **worktree 归属层**：复用 `createUsageWorktreeResolver` 与 `UsageScanWorktreeRef`，以 `sessions.working_directory` 归属事件；`workspace_dirs` 存在时仅作次级线索。不属于任何已知 worktree 的事件归 `projectLabel = working_directory` 的未归属桶（与 OpenCode 一致）。
- **展示层（`shared/agent-usage/analytics/devin-usage-types.ts`、store keys、`components/stats/`）**：新增 `DevinUsagePane`（参照 `OpenCodeUsagePane`/`MuseUsagePane` 结构：概要卡 + 日聚合图 + 会话明细表）；StatsPane 增加 `devin` tab；`UsageOverviewPane` 与「今日消耗」自动纳入；不改 `rate-limits` 第一期的配额链路。

## 3. 接口、数据与行为

### 3.1 数据库发现与认领规则

1. **发现路径**：
   - 对每个 `ManagedDataAccountService.list('devin').accounts[].id`：`environmentForAccount('devin', id).XDG_DATA_HOME + '/devin/cli/sessions.db'`；
   - 系统默认：POSIX `XDG_DATA_HOME || ~/.local/share`、Windows `APPDATA || ~/AppData/Roaming` 下的 `devin/cli/sessions.db`。
   - 文件不存在/不可读/目录枚举失败 → 跳过并走 `onFsError`/`onRefusal` 回调，不视为扫描失败。
2. **schema 兼容**：打开后先探测 `sessions` 与 `message_nodes` 表是否存在（缺表 → 该库记为空投影，不报错）；查询仅用实测存在的列，不依赖 `refinery_schema_history` 版本号。
3. **跨库去重**：`claimedBySessionId` 机制与 OpenCode 相同；认领优先级 = 激活托管账户库 > 其余托管账户库（按 `accountId` 字典序）> 系统默认库。`ownedSessionIds`/`hasDeferredClaims` 持久化语义不变。
4. **缓存复用**：`path` + `mtimeMs` + `size` + `walMtimeMs` + `walSize` 全部相等时复用上次投影；`schemaVersion` 变更时丢弃全部持久化投影。

### 3.2 行解析与事件模型

- **查询**：`SELECT n.session_id, n.chat_message, n.created_at, s.working_directory, s.model AS session_model, s.hidden FROM message_nodes n JOIN sessions s ON s.id = n.session_id WHERE json_extract(n.chat_message,'$.role') = 'assistant' AND s.hidden = 0`（`hidden=1` 的会话跳过；`tool`/`system`/`user` 行不产生计费事件）。
- **`DevinUsageParsedEvent`**：
  - `sessionId`、`timestamp`（取 `metadata.created_at` ISO，缺失回退行 `created_at` Unix 秒 → ISO；无法解析的行丢弃并计数）、`model`（`metadata.generation_model` → 回退 `session_model`）、`cwd`（`working_directory`）；
  - `inputTokens`、`outputTokens`、`cachedInputTokens`（`cache_read_tokens`）、`cacheWriteInputTokens`（`cache_creation_tokens`）、`totalTokens` = 输入+输出（缓存不计入，与既有 provider 口径一致）；
  - `dimensions`: `Map<uid, {groupTitle, label, value, prefix, tail}>` —— 仅收集 `kind.CumulativeMetric`；token 三维度（`input_tokens`/`output_tokens`/`cached_input_tokens`）已在专用字段中统计，不重复进 `dimensions`；其余维度（如 `agent_messages`，以及未来/付费账户上报的 credits、ACU、turn-continuation 维度）原样累计，label/group_title 用服务器原文，不做本地化改写；
  - `estimatedCostUsd`：恒 `null`（Manta 不对 Devin 计费做自定价，见 §4 非目标）。
- **聚合**：复用 `createUsageEventAggregation`，`DevinUsageSession`/`DevinUsageDailyAggregate` 形状对齐 OpenCode（`locationBreakdown`/`modelBreakdown`/`locationModelBreakdown` 之外另加 `dimensionTotals` 按 `groupTitle` 分组的 `uid → total`）。
- **今日消耗**：`getTodayTotals()` 由既有 rollups 按本地时区日界聚合（与 Claude/Codex 一致），供 Overview 卡片与 Stats 页使用。

### 3.3 类型、扫描 worker 与前端接入点

1. **共享类型**：`src/shared/agent-usage/analytics/devin-usage-types.ts` 定义 `DevinUsageSummary`/`DevinUsageDailyPoint`/序列化契约；`usage-scan-worker-entry.ts` 增加 `case 'devin'`；`usage-service.ts` 注册 `devinUsage` store 与查询（含 `getTodayTotals` 概要钩子，与 openCodeUsage 同级）。
2. **store**：新增 `devinUsageSummary`/`devinUsageDaily`/`devinUsageFailure`/`devinUsageScanState` keys（命名与 `openCodeUsage*` 对齐），经既有持久化与远程 Host 快照通道下发；远程 Host 缺 `devin` 字段时安全降级为 `null`。
3. **Stats 页面**：`StatsPane` 的 `UsageTab` 加 `'devin'`；仅当 `devinUsageScanState.enabled`（即发现过任一 `sessions.db` 或存在 Devin 托管账户）时显示 tab，否则不打扰未使用 Devin 的用户；`DevinUsagePane` 复用 `UsageOverviewPane` 的卡片/图表/明细原语与 `unpriced-cost-label` 处理无成本态（显示服务器维度值或 `—`，不伪造 `$0`）。
4. **「Agent 用量」弹窗**：`detailedStats` 按钮维持现状（打开 Stats 页）；选中 tab 记忆遵循 StatsPane 既有逻辑，不在弹窗内新增 Devin 专属入口。展开行今日消耗迷你指标（如「今日 N tokens」）列为**待定**——若确认需要，只读复用 `devinUsage:getTodayTotals`，不改行布局之外的结构。
5. **自动化归属**：Devin ACP 会话通过 `working_directory` 归属到 worktree 即可；`getAutomationRunUsage` 类自动化运行归因**不在本期**（Devin 会话不经 Manta automations 启动时无 runId 可关联）。

## 4. 约束、兼容性与非目标

### 约束与一等公民支持

- **只读与并发安全**：全程 `readonly + query_only`；不得对 `sessions.db`、`-wal`、`-shm` 做任何写入；打开失败（被其他进程独占、`SQLITE_CANTOPEN`）记为该库扫描错误而非整体失败；关闭连接后不留 `>0` 的 `-wal` 副作用（与 OpenCode 注释一致的 WAL 语义）。
- **跨平台**：路径解析与第一期 `devin-auth.ts` 完全同源（POSIX `XDG_DATA_HOME` / Windows `APPDATA`）；UNC/WSL 路径走 `wslGated*` 门禁。
- **CLI 版本兼容**：不假设 `acu_cost`/`credit_cost`/`response_dimensions` 字段存在——实测 `3000.18.13` 无成本列；`metrics` 各字段允许 `null`；维度完全由服务器上报驱动，新版本自动兼容。
- **远程 Host**：扫描在远端 scan-worker 内执行，投影经既有快照通道回流；Folder Workspaces（非 git）同样归属到 `working_directory` 桶。
- **隐私**：`chat_message.content`（对话正文）绝不进入投影、日志或跨进程消息；只提取 `metadata` 子树与 counter 字段。
- **性能**：单库解析在 worker 内进行，每 2 库 `yieldToEventLoop`；`json_extract` 过滤下推到 SQL，避免把全量消息体读进内存。

### 非目标（第二期不做）

- **不对 Devin 用量自行定价**：不使用模型价目表估算 `estimatedCostUsd`；成本以服务器上报的 `response_dimensions` 为准（无上报则无成本列，UI 显示 `—`）。
- **不改第一期配额链路**：`rate-limits`/`RateLimitService`/弹窗进度条行为不变。
- **不写 `sessions.db`、不读 `transcripts/`**：transcripts 是导出产物，非权威来源。
- **不做自动化 run 归因与 Share Card**：`ShareUsageCard` 对 Devin 的支持留待后续（如需）。

## 5. 错误处理与运维

| 场景                                         | 行为                                                                              |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| 无任何 Devin 账户且系统 `sessions.db` 不存在 | `scanState.enabled = false`，Stats 页不显示 Devin tab，静默                       |
| 某库损坏/加密/`SQLITE_NOTADB`                | 该库记 `lastScanError`，其余库正常；投影中不含该库数据                            |
| `chat_message` JSON 损坏或 `metadata` 缺字段 | 该行跳过并计入丢弃计数；不中断扫描                                                |
| 时间戳无法解析                               | 该行丢弃（不归属到错误日期）；事件不凭空造 `0`                                    |
| 版本升级后 schema 变化（列/表缺失）          | 探测失败 → 空投影；`schemaVersion` 提升使旧缓存失效重扫                           |
| 用户删除托管账户                             | 其库路径消失 → 投影移除对应 `ownedSessionIds`，`hasDeferredClaims` 库触发回收重扫 |

## 6. 验收标准与测试

### 验收标准

- **AC-1（真实数据展示）**：本机存在 Devin 托管账户且 `sessions.db` 有 assistant 消息时，Stats 页 `Devin` tab 显示会话列表、模型、每日 token 聚合（输入/输出/缓存），数值与对同一 `sessions.db` 的独立 SQL 核对一致（token 总量误差为 0）。
- **AC-2（今日消耗）**：Overview 今日卡片与 Devin tab 的当日聚合按本地日界统计，当天新产生的会话消息在一次扫描后可见（worker 触发后 ≤ 下一次轮询周期）。
- **AC-3（多槽位与去重）**：多个托管账户各有 `sessions.db` 时全部纳入；同一 `session_id` 出现在多库时只计一次。
- **AC-4（无成本字段不伪造）**：本机版本无 credits/ACU 维度时，成本相关 UI 显示 `—`/隐藏；维度分组里仅出现服务器实际上报的 `CumulativeMetric`。
- **AC-5（只读无副作用）**：扫描前后 `sessions.db`/`sessions.db-wal` 的 mtime 与内容不变；Devin CLI 正在运行时扫描不阻塞、不报错。
- **AC-6（未使用者静默）**：无 Devin 账户且无系统 db 时 Stats 不出现 Devin tab，弹窗无异常。
- **AC-7（质量门禁）**：定向测试、`pnpm tc:node`、`pnpm tc:web`、`oxlint`/`oxfmt` 通过；后台 CDP 亮/暗主题截图验证 Devin tab 渲染。

### 测试计划（仅高回归成本逻辑）

1. **`devin-usage-row-parsing.test.ts`**（SQLite fixture 同 `opencode-usage-sqlite-fixture`）：metrics 字段提取与 null 容忍、`created_at` 秒/ISO 双源回退、`hidden`/`role` 过滤、`response_dimensions` 只累计 `CumulativeMetric` 且 token 三维度不重复计数、损坏 JSON 丢弃。
2. **`scanner.test.ts`**：mtime/WAL 缓存命中复用、session 跨库认领优先级与 `hasDeferredClaims` 回收、缺表库降级为空投影。
3. **聚合不变量**：日聚合/会话聚合/hand-rolled 期望硬编码断言（token 合计、dimensionTotals 分组合计）。
4. **实机验证**：`ORCA_BACKGROUND_LAUNCH=1` 启动，对真实 `sessions.db` 截图核对 Devin tab 数字与 `sqlite3` 直查结果。

### 待定项

- 弹窗展开行是否展示「今日消耗」迷你指标（§3.3-4）。
- `ShareUsageCard` 是否纳入 Devin（默认不做）。
