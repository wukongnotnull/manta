# Devin 实时套餐配额展示（方案 C 第一期）设计 Spec

Status: Confirmed（用户已批准）
Last updated: 2026-12-26
Issue：<https://github.com/wukongnotnull/manta/issues/55>

## 1. 问题与目标

### 问题

用户通过 `orca account add --agent devin` 完成 Devin CLI 登录并绑定托管账户后，「设置 → 账号 → Devin」能够正常显示与切换托管账户，新建 Devin ACP 会话也能正常启动，但侧边栏底部「Agent 用量」面板始终不展示 Devin。

已核实的根因：

- Devin 目前仅接入了托管数据目录（`ManagedDataAccountService` + `ManagedDataAccountsSection`）与 ACP 启动绑定（`devinAcpAccountBinding`）。
- 用量配额链路（`ProviderRateLimits['provider']`、`RateLimitState`、`RateLimitService`、`status-bar-provider-visibility`、`useSidebarAgentUsage`、`DEFAULT_STATUS_BAR_ITEMS`）均未接入 `'devin'`。

### 目标（方案 C 第一期）

在 Manta 的 `rate-limits` 子系统与侧边栏「Agent 用量」（及共享同一数据源的状态栏用量模型）中接入 `devin` Provider：

1. 按当前激活的 Devin 账户槽位（托管账户目录优先，未选中托管账户时回退系统默认数据目录）只读解析 `devin/credentials.toml`。
2. 调用与 Devin CLI 同源的 Connect-RPC 接口 `SeatManagementService/GetUserStatus` 获取实时套餐配额状态。
3. 在「Agent 用量」面板展示 Devin 图标、名称、套餐标签（如 `Max`）、配额进度条（百分比与重置倒计时）、单行刷新按钮，以及跳转「设置 → 账号 → Devin」的管理/登录入口。
4. 在托管账户切换、新增或移除时自动触发 Devin 配额刷新，确保面板展示与当前激活账户一致。

（注：方案 C 第二期——扫描本地 `devin/cli/sessions.db` 接入历史/今日详细统计——属于独立的 `usage` 统计子系统，将在第一期完成后单独编写 spec 推进，不混入本规范。）

## 2. 架构与组件边界

### 2.1 数据流与模块划分

```
ManagedDataAccountService ('devin')  ──(activeAccountId / onChanged)──┐
系统默认数据目录 (<XDG_DATA_HOME|%APPDATA%>/devin/credentials.toml) ──┤
                                                                      ▼
src/main/rate-limits/providers/devin/
  ├── devin-auth.ts            解析当前激活槽位的 credentials.toml（校验文件与 HTTPS endpoint）
  ├── devin-usage-mapping.ts   校验并映射 GetUserStatus 响应为 RateLimitWindow 与 planType
  └── devin-fetcher.ts         经 getMainHttpClient() 发起 Connect-RPC JSON 请求并分类错误
                                                                      │
                                                                      ▼
RateLimitService (全量轮询 / 单 Provider 显式刷新 / 托管账户变更联动)
                                                                      │
                                          IPC (rateLimits.*) & Runtime RPC (accounts.*)
                                                                      ▼
Renderer: RateLimitSlice → owner-usage-rate-limits → status-bar-provider-visibility → useSidebarAgentUsage
                                                                      │
                                                                      ▼
SidebarUsagePopoverContent / SidebarUsageProviderRow（复用既有进度条、折叠详情与单行操作组件）
```

### 2.2 组件职责边界

- **凭据读取层（`devin-auth.ts`）**：只读访问文件系统，复用 `devinAcpAccountBinding` 与 `ManagedDataAccountService` 的目录规则确定当前生效的数据根目录；绝不修改 `credentials.toml`，也不把 `windsurf_api_key` 暴露出 `main` 进程。
- **远端拉取与映射层（`devin-fetcher.ts` / `devin-usage-mapping.ts`）**：纯 Connect-RPC JSON POST 请求与纯函数响应映射，遵守主进程代理配置（`NetworkProxySettings`）与超时/取消信号（`AbortSignal`）。
- **状态编排层（`RateLimitService`）**：管理 `state.devin` 与 `devinAuthConfigured` 标志，支持全量轮询、单行显式刷新（`refreshDevin`）以及 `ManagedDataAccountService.onChanged` 触发的账户切换刷新；按 `authProvenance` 区分账户，切换账户时不沿用旧账户的陈旧配额读数。
- **展示层（`shared/agent-usage`、`status-bar`、`sidebar/usage`）**：全部复用现有 `SidebarUsageProviderRow`、`ProviderPanel`、`UsageBar` 和 `AgentIcon(agent="devin")`，不新增自定义卡片样式或偏离 `open-claude-ui` 设计系统的视觉元素。

## 3. 接口、数据与行为

### 3.1 激活账户与凭据解析规则

1. **目录解析优先级**（与 `devinAcpAccountBinding` 严格一致）：
   - 查询 `ManagedDataAccountService.list('devin')`：
     - 若 `activeAccountId !== null`：读取 `environmentForAccount('devin', activeAccountId).XDG_DATA_HOME` 下的 `devin/credentials.toml`，`authProvenance` 记为 `managed:<activeAccountId>`，`readingAccount` 记为 `{ accountId: activeAccountId, runtime: 'host', wslDistro: null }`。
     - 若 `activeAccountId === null`（系统默认）：
       - Windows（`win32`）：取 `process.env.APPDATA`（缺省回退 `join(homedir(), 'AppData', 'Roaming')`）下的 `devin/credentials.toml`。
       - macOS / Linux：取 `process.env.XDG_DATA_HOME`（非空时，否则回退 `join(homedir(), '.local', 'share')`）下的 `devin/credentials.toml`。
       - `authProvenance` 记为 `'system'`，`readingAccount` 记为 `{ accountId: null, runtime: 'host', wslDistro: null }`。
2. **`credentials.toml` 解析与安全校验**：
   - 仅接受常规文件（拒绝软链接与 `> 1 MiB` 异常文件），使用项目已有的 `smol-toml` 解析。
   - 必填字段：`windsurf_api_key`（非空字符串）。
   - 服务地址字段：`api_server_url`（缺省回退 `https://server.codeium.com`）。安全边界：仅允许 `https:` 协议（或测试环境显式注入的 loopback `http://127.0.0.1` / `http://localhost`），拒绝向非 HTTPS 远端或非法协议发送 `windsurf_api_key`。
3. **`devinAuthConfigured` 持久可见性标志**：
   - `RateLimitState` 新增 `devinAuthConfigured?: boolean`（本地初始值与每次轮询更新）。
   - 当当前激活槽位存在合法凭据文件，**或** `ManagedDataAccountService.list('devin').accounts.length > 0`（已保存托管账户）时为 `true`。这样即使当前选中槽位凭据缺失或失效，Devin 行仍保留在「Agent 用量」面板中以提示错误或引导前往设置切换/登录，不会静默消失。

### 3.2 Connect-RPC 请求与响应映射

- **请求端点**：`POST <api_server_url>/exa.seat_management_pb.SeatManagementService/GetUserStatus`
- **请求头**：
  - `Content-Type: application/json`
  - `Connect-Protocol-Version: 1`
- **请求体**：
  ```json
  {
    "metadata": {
      "apiKey": "<windsurf_api_key>",
      "ideName": "devin-cli",
      "ideVersion": "0.1.0",
      "extensionVersion": "0.1.0",
      "locale": "en"
    }
  }
  ```
- **超时控制**：单次请求超时 `10_000 ms`，与传入 `AbortSignal` 组合。
- **响应映射规则（基于本机实测 `GetUserStatusResponse` 结构核实）**：
  读取 `userStatus.planStatus` 及 `userStatus.planStatus.planInfo`：
  1. **套餐标签 `planType`**：
     - 优先取 `planInfo.planName`（非空字符串，如 `"Max"` → 面板标签渲染为 `Max`）。
     - 若 `planName` 缺失，回退解析 `planInfo.teamsTier`（剥离 `TEAMS_TIER_DEVIN_` 或 `TEAMS_TIER_` 前缀后交由既有 `formatPlanLabel` 格式化）。
  2. **日配额窗口 → `session`（`windowMinutes: 1440`）**：
     - 当 `planStatus.dailyQuotaRemainingPercent` 为有限数值且 `planInfo.hideDailyQuota !== true` 时映射：
     - `usedPercent = clamp(100 - dailyQuotaRemainingPercent, 0, 100)`。
     - `resetsAt`：由 `planStatus.dailyQuotaResetAtUnix`（Unix 秒字符串或数字）转换为毫秒时间戳；既有 `formatWindowLabel(1440)` 自动渲染窗口短标签为 `1d`（本地化对应 `1天` / `1d`）。
     - 当 `planInfo.hideDailyQuota === true`（如 `Devin Max` 实测返回 `dailyQuotaRemainingPercent: 100, hideDailyQuota: true`）时，`session` 置为 `null`，避免展示无意义的固定 0% 日配额条。
  3. **周配额窗口 → `weekly`（`windowMinutes: 10080`）**：
     - 当 `planStatus.weeklyQuotaRemainingPercent` 为有限数值且 `planInfo.hideWeeklyQuota !== true` 时映射：
     - `usedPercent = clamp(100 - weeklyQuotaRemainingPercent, 0, 100)`。
     - `resetsAt`：由 `planStatus.weeklyQuotaResetAtUnix` 转换为毫秒时间戳；窗口标签走既有 `Weekly` / `wk`。
  4. **ACU / 周期额度回退 → `monthly`**：
     - 若上述日/周配额窗口均未提供（非 `BILLING_STRATEGY_QUOTA` 的按量/ACU 套餐），且返回了有效的正数上限（优先 `acuConsumed` / `acuLimit` 且 `acuLimit > 0`；其次 `dollarsConsumed` / `dollarsLimit` 且 `dollarsLimit > 0`），则映射为 `monthly` 窗口：
       - `usedPercent = clamp((consumed / limit) * 100, 0, 100)`。
       - `windowMinutes`：由 `planStart` 与 `planEnd` 计算分钟数（缺省 `43_200`），`resetsAt` 取 `planEnd`。
  5. **无可用配额指标降级**：
     - 若响应成功但上述窗口均无有效数值，返回 `status: 'unavailable'`（附说明文案），不伪造 `0%`。

### 3.3 类型、IPC/RPC 与前端展示接入点

1. **共享类型与默认配置**：
   - `ProviderRateLimits['provider']` 联合类型加入 `'devin'`。
   - `RateLimitState` 与 `InternalRateLimitState` 加入 `devin: ProviderRateLimits | null` 及 `devinAuthConfigured?: boolean`。
   - `PROVIDER_DISPLAY_NAMES` 加入 `devin: 'Devin'`。
   - `StatusBarItem`、`DEFAULT_STATUS_BAR_ITEMS` 与 `DEFAULT_ON_STATUS_BAR_ITEMS`（一次性迁移标记 `_devinStatusBarDefaultAdded`）加入 `'devin'`，确保老用户升级后 `statusBarItems` 默认包含 `'devin'`，同时保留用户后续手动取消勾选的偏好。
2. **单行刷新与远程 Host 兼容**：
   - `ExplicitUsageRefreshProvider`（RPC `accounts.list` 的 `refreshProvider` 参数）、`preload`（`window.api.rateLimits.refreshDevin`）、主进程 IPC handler、`RateLimitSlice.refreshProviderUsage` 全部接入 `'devin'`。
   - `owner-usage-rate-limits.ts` 的 `USAGE_PROVIDER_IDS`、`adoptRemoteRateLimits`、`NOT_SET_UP_NEEDS_REASON` 加入 `'devin'`：当本地已配置 Devin 而所选远程 Host 未配置时，沿用既有 `ownerNotSetUp` 占位规则，绝不把本地 Devin 配额误标为远程 Host 配额。
3. **侧边栏「Agent 用量」与设置联动**：
   - `ProviderIcon` 的 `AGENT_ICON_PROVIDERS` 加入 `'devin'`（复用现有 `<AgentIcon agent="devin" />`）。
   - `getUsageProviderAccountsSectionId('devin')` 返回 `'accounts-devin'`，对齐 `ManagedDataAccountsSection` 已有的 `id="accounts-devin"`，点击「在设置中管理」或未登录态「登录」按钮直接定位到 Devin 账号设置区。
   - `useSidebarAgentUsage`、`use-status-bar-controller`、`StatusBarVisibilityMenu`、`status-bar-usage-policy-sync` 接入 `'devin'`：
     - 当 `isTuiAgentEnabled('devin', settings?.disabledTuiAgents)` 为 `false` 时禁用轮询与展示；
     - 启用时按 `getVisibleUsageProvider('devin', rateLimits.devin, usageSettings)` 决定可见性（有读数或 `devinAuthConfigured === true` 时显示；未安装且未登录配置时隐藏，不干扰未使用 Devin 的用户）。
   - 主进程在绑定账户变更监听时，订阅 `ManagedDataAccountService.onChanged`：当 Devin 托管账户的新增、切换或删除导致当前激活槽位变化时，触发 `refreshDevin()` 更新读数。

## 4. 约束、兼容性与非目标

### 约束与一等公民支持

- **跨平台（macOS / Linux / Windows）**：严格区分 POSIX `XDG_DATA_HOME`（`~/.local/share`）与 Windows `APPDATA`（`~/AppData/Roaming`），与 `devinAcpAccountBinding` 共用同一路径约定。
- **远程 Host 与多窗口**：远程 Host 通过既有 `accounts` RPC 流同步 `rateLimits.devin` 与 `devinAuthConfigured`；旧版远程 Host 缺省 `devin` 字段时，`adoptRemoteRateLimits` 安全降级为 `null` / `false`。
- **移动端**：`usage-provider-windows.ts` 等 `shared` 展示逻辑保持结构化兼容，移动端解码旧/新快照不报错。
- **Folder Workspaces**：用量采集属于宿主级账户状态，不依赖 Git worktree。
- **设计系统与品牌规范**：完全复用现有 `SidebarUsageProviderRow` 与状态栏组件，遵守 `open-claude-ui` 与 Manta tokens；不从 upstream 导入任何 UI，用户可见文案使用 `Manta` / `orca account add --agent devin` 既有约定。
- **隐私与安全**：`windsurf_api_key` 仅在主进程内存中用于发起 HTTPS `GetUserStatus` 请求，不写入日志、不进入 `RateLimitState` 或错误消息、不发往非 HTTPS 远端。

### 非目标（第一期不做）

- **不读取 `devin/cli/sessions.db`**：本地会话级 token / `acu_cost` / `credit_cost` 聚合与「查看详细统计（Stats）」页面接入属于方案 C 第二期，留待独立 spec。
- **不展示 `overageBalanceMicros`**：实测 `Devin Max` 返回负值 `"-2821725"`，在未核实 Devin 官方账单正负号与单位展示口径前，第一期不映射 `extraUsage`，避免展示误导金额。
- **不做多托管账户非激活后台并发预读**：第一期对齐 Grok / Cursor / OpenCode Go，仅采集当前激活槽位（托管激活账户或系统默认）；不在面板内增加类 Claude/Codex 的内联多账号切换子列表（账号切换走既有「在设置中管理 → 设置 → 账号 → Devin」）。

## 5. 错误处理与运维

| 场景                                                                            | 状态与 `failureKind`                                                                        | 用户界面表现                                                                           |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 无托管账户且系统默认 `credentials.toml` 不存在                                  | `status: 'unavailable'`, `failureKind: 'missing-credentials'`, `devinAuthConfigured: false` | 在「Agent 用量」中静默隐藏，不打扰未使用 Devin 的用户                                  |
| 已保存托管账户，但当前选中槽位（如切回未登录的 System default）无凭据文件       | `status: 'error'`, `failureKind: 'missing-credentials'`, `devinAuthConfigured: true`        | 保留 Devin 行，显示未登录提示与「登录 / 在设置中管理」入口                             |
| `credentials.toml` 语法损坏、缺 `windsurf_api_key` 或 `api_server_url` 非 HTTPS | `status: 'error'`, `failureKind: 'parse'`                                                   | 显示凭据格式/配置错误，不发起网络请求                                                  |
| HTTP 401 / 403 或 Connect `unauthenticated`                                     | `status: 'error'`, `failureKind: 'stale-token'`                                             | 提示登录已失效，引导重新运行 `devin` 登录或更新托管账户；切换前不保留跨账户旧快照      |
| HTTP 429                                                                        | `status: 'error'`, `failureKind: 'rate-limited'`（解析 `Retry-After` 写入 `retryAtMs`）     | 遵守 `RateLimitService` 退避与陈旧读数保留策略（`applyStalePolicy`）                   |
| 网络超时 / 断网 / 5xx                                                           | `status: 'error'`, `failureKind: 'network' \| 'server'`                                     | 同账户下在有效期内保留上次成功配额读数并走指数退避；无历史读数时显示错误与单行刷新按钮 |
| 响应 JSON 结构不匹配或无可用配额字段                                            | `parse` 错误或 `status: 'unavailable'`                                                      | 不崩溃、不伪造 `0%`                                                                    |

## 6. 验收标准与测试

### 验收标准

- **AC-1（已绑定托管账户正常展示）**：在已通过 `orca account add --agent devin` 绑定且激活托管账户的环境下，打开侧边栏「Agent 用量」弹窗，能看到 Devin 行、图标、套餐标签（如 `Max`）、配额进度条（如周配额已用百分比）与重置倒计时。
- **AC-2（隐藏的配额窗口不误显）**：当 `GetUserStatus` 返回 `planInfo.hideDailyQuota: true`（如 `Devin Max`）时，仅展示周配额窗口，不渲染虚假的 `1d 0%` 进度条；当 `hideDailyQuota` 不为 `true` 且返回日配额时，正常同时展示 `1d` 与周配额。
- **AC-3（系统默认槽位回退）**：当托管账户切回「系统默认（System default）」且系统目录存在有效 `devin/credentials.toml` 时，面板采集并展示系统默认账户的配额。
- **AC-4（账户切换实时联动）**：在「设置 → 账号 → Devin」切换激活账户后，无需重启应用，「Agent 用量」自动刷新为新槽位的配额或状态，不残留旧槽位读数。
- **AC-5（单行刷新与设置跳转）**：在「Agent 用量」中点击 Devin 行的刷新按钮可单独刷新 Devin 配额；展开行点击「在设置中管理」（或未登录时点击「登录」）准确打开「设置 → 账号」并定位至 `accounts-devin`。
- **AC-6（老用户状态栏可见性迁移与未配置隐藏）**：已有持久化 `statusBarItems` 的老配置升级后默认包含 `'devin'`；本机既无 Devin 凭据也无 Devin 托管账户时，面板不显示空白或报错的 Devin 行。
- **AC-7（质量门禁与实机验证）**：改动文件的定向测试、`pnpm tc:node`、`pnpm tc:web`、`oxlint`/`oxfmt` 全部通过，并通过后台 CDP 在渲染界面完成亮/暗主题截图验证。

### 测试计划（遵守仓库「Tests are the exception」与 TDD 原则）

仅提交高回归成本的纯逻辑与安全边界测试，不写 UI 点击/文案/IPC 胶水测试：

1. **`devin-auth.test.ts`**：
   - 托管账户激活目录 vs 系统默认目录（POSIX `XDG_DATA_HOME` 与 Windows `APPDATA`）跨平台路径解析；
   - `credentials.toml` 解析、缺字段拒绝、软链接拒绝、非 HTTPS `api_server_url` 拒绝（防止密钥明文泄露的安全边界）。
2. **`devin-usage-mapping.test.ts`**：
   - `GetUserStatus` 响应映射：`remainingPercent → usedPercent` 换算与 `[0, 100]` 钳制、`hideDailyQuota` / `hideWeeklyQuota` 过滤、Unix 秒重置时间解析、ACU 上限回退映射、无配额字段返回 `unavailable` 而非伪造 `0%`。
3. **`devin-fetcher.test.ts`（或并入映射/请求测试）**：
   - HTTP 401/403 → `stale-token`、429 `Retry-After` → `retryAtMs`、账户 `authProvenance` 写入。
4. **迁移与可见性纯逻辑断言**：
   - 在既有 `status-bar-defaults` / `status-bar-provider-visibility` 测试中补充 `_devinStatusBarDefaultAdded` 一次性迁移与 `devinAuthConfigured` 可见性不变量。
5. **实机 / 后台 CDP 验证**：
   - 使用 `ORCA_BACKGROUND_LAUNCH=1` 启动应用并通过 CDP 截图验证「Agent 用量」弹窗内真实 Devin 配额展示与亮暗主题渲染。
