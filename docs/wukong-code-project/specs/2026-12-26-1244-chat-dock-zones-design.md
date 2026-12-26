# 对话级停靠区（Dock Zones）设计 Spec

Status: Confirmed
Last updated: 2026-12-26（两轮 grilling 决策并入，用户批准）
PRD：`docs/wukong-code-project/prd.md` 特性二（已 Confirmed）
Issue：<https://github.com/wukongnotnull/manta/issues/54>

## 1. 问题与目标

当前对话级侧边面板把 8 种工具 tab 限制在聊天右侧单一栏内，且其状态是**模块级单例**（`native-chat-side-panel-state.ts` 的 `let state`）：全部会话共享一份、仅 `open`/`width` 存入 localStorage、tab 列表完全不持久化。本特性按 PRD 特性二实现固定五区 dock 模型，使面板 tab 可在 Left/Right/Top/Bottom/Side panel 五个 zone 间移动，布局按会话记忆并跨重启恢复。

目标行为、交互细节与验收标准以 PRD 特性二和原型源码 `prototype/manta-app/src/components/SidePanel.tsx`、`App.tsx`、`CodeSplitSessionPane.tsx` 为准，本 spec 只定义架构、数据与实现边界，不重复产品文案。

## 2. 架构与组件边界

### 2.1 核心架构决策：zone 布局不进工作区布局

zone 布局状态（哪些 tab 在哪个 zone、active、尺寸、expanded）**不是工作区布局的一部分**，不写入 `tabsByWorktree`/`groupsByWorktree` 等任何布局字段，不产生新的 layout-writer 绕过（满足 NFR-DZ-5）。它是一个独立的、按会话键控的领域状态：

```
chatDockLayoutBySessionId: Record<sessionKey, ChatDockLayout>
```

**统一规则（经两轮 grilling 确认）：dock 相关的一切状态——zone 布局、active tab、尺寸、expanded、五区总显隐——都按会话键控、都跨重启持久化，无例外。**

- `sessionKey`：聊天会话的稳定身份，形如 `<ownerHostId>:<entityId>`；`entityId` 在 tab 关闭/重开后保持稳定，host 前缀避免同名远程会话冲突。zone 布局按它键控，而非按 tab id（tab id 在重开时会变）。
- 存储位置：renderer store 新 slice，跟随既有 renderer-store → workspace session 持久化管线写入磁盘（见 2.4）。
- 多窗口：布局**跨窗口跟随会话**——布局数据归会话而非窗口，哪个窗口打开该会话就恢复到哪里；沿用现有会话 ownership 单窗口独占语义，不存在双窗同时写的冲突，非拥有窗口不渲染该会话的 dock。
- 尺寸记忆：按容器**比例**而非绝对像素，适配不同窗口尺寸。

### 2.2 支撑性 tab 记录：维持 `tabsByWorktree` 嵌入式现状，改为持久化

终端/浏览器 tab 的后端记录（PTY spawn 配置、cwd、host、URL 等）**继续**以 `embeddedIn: 'native-chat-side-panel'` 记录存放在 `tabsByWorktree`，理由：

- 终端连接生命周期、渲染管线、滚动回滚等基础设施全部 keyed 在 `tabsByWorktree` 的 tab 记录上；抽离是 #52 评估的数天级重构，不应阻塞本特性。
- 不新增任何绕过布局所有权的写入：创建/认领/销毁仍是现有 5 处 baseline 写入，zone 迁移（Move to）只写 dock 状态，完全不触碰工作区布局。
- 与 #52 迁移方向兼容：若未来抽离嵌入式记录到独立 store，持久化数据原样迁移存储键即可，zone 布局状态不受影响（它本来就独立）。

关键语义变更（本特性必需）：

1. **持久化**：`withoutEmbeddedTerminalSessionRecords` 的剥离逻辑改为保留，但嵌入式 backing 不直接写回 `tabsByWorktree`/`browserTabsByWorktree`/`terminalLayoutsByTabId`；它们写入独立的 workspace-keyed carrier 字段 `embeddedBackingByWorktree`（terminal rows、hidden terminal layouts、local-only scrollback、browser workspaces）。renderer 水合时把 carrier 合并回现有内存 homes，因此终端/浏览器基础设施仍 keyed 在既有记录 id 上；浏览器 pages 继续走 `browserPagesByWorkspace`。重启后按既有远程/本地终端重连机制恢复（`activeWorktreeIdsOnShutdown`/`hasReconnectableSession` 机制已存在，嵌入式记录纳入同一恢复路径）。独立 carrier 同时满足两点：旧版本 zod 剥离未知顶层字段时不会把嵌入式行误当普通 tab 恢复；main-owned layout 路径把它作为 carried session field 透传，不需要绕过布局所有权。主进程同样遵守这条边界：嵌入式终端的 spawn 请求带 `embeddedBacking` 标记，主进程在 spawn 应答前的 PTY 绑定持久化对它不写任何布局行（`tabsByWorktree`/`terminalLayoutsByTabId`/incarnation），也不把这类活终端当作“没有 pane 的终端”收编成可见 tab（运行期按标记判断，重启后按 carrier 里已保存的绑定判断）；恢复出来的嵌入式终端由窗口启动或重连，不走主进程启动。已知边界：spawn 应答到 renderer 下一次会话写盘之间崩溃，该绑定不落盘；草稿会话（owner 未认领）的终端不进 carrier。
2. **生命周期重键**：嵌入式记录的归属从 `embeddedOwnerTabId`（chat tab id，重开即变）升级为归属会话身份（owner session key）。会话删除时其嵌入式记录与进程一并销毁；会话 tab 关闭但会话未删除时按进程活跃度区分：**有活跃子进程（非 shell 子孙）的终端 PTY 存活**、输出持续累积，重开会话原样接上；**空闲 shell 则终止 PTY 只留记录**，重开时按持久化记录重新拉起——避免闲置 shell 在后台无限累积。
3. **认领**：恢复时按 owner session key 把嵌入式记录重新关联到 dock 状态；孤儿记录只能在 owner host 权威证明会话不存在时清理（`agentSession.sessionPresence` 的确定缺席或 `agentSession.subscribeStatus` 的删除 tombstone）。布局缺失/损坏、host 离线/睡眠、旧 host 不支持查询、网络失败都**不是删除证据**，一律保留 backing。

### 2.3 组件边界

```
原生聊天窗口（NativeChatView / structured session 宿主）
└── ChatDockSurface（新）：按会话键控的 dock 容器
    ├── DockZone × 5（Left/Right/Top/Bottom/Side panel）
    │   ├── ZoneTabStrip（tab 条：激活/关闭/重排/右键菜单/新建 +）
    │   ├── ZoneResizer（拖拽 + 键盘 + 双击复位）
    │   └── ZoneContent（按 tab kind 渲染既有内容组件，复用不做重写）
    └── 聊天区（既有，不改动）
```

- **ZoneContent 复用现有渲染**：8 种 tab kind 的内容组件（`NativeChatSidePanel` 内现有的 terminal/browser/emulator/files/markdown/side-chat/changes/background-tasks 渲染分支）原样复用，仅宿主容器从单一 panel 变为 zone。**移动 zone 时 React 组件树迁移挂载点，backing 进程/连接不动**（终端 PTY、浏览器 WebContents、side-chat 会话均 keyed 在稳定 id 上，与渲染位置无关）。
- **split view**：每个对话 pane 渲染各自的 `ChatDockSurface`，状态按各自 sessionKey 隔离，与原型 `CodeSplitSessionPane` 一致。
- 现有 `NativeChatSidePanel` 单例状态机（`native-chat-side-panel-state.ts`）整体退役，由按会话键控的 dock 状态取代；localStorage 的 `open`/`width` 不迁移（仅存两项窗口级偏好，丢弃成本低于迁移成本），首次使用按默认值。

### 2.4 持久化设计

新增持久化数据（随 workspace session 负载写入）：

```
chatDockLayoutBySessionId: Record<sessionKey, {
  zones: { [zone in 'left'|'right'|'top'|'bottom'|'side']?: {
    tabs: { kind, id }[]      // 有序 tab 列表；kind 为 8 种之一，id 对终端/浏览器为 backing tab 记录 id
    activeTabId: string | null
  } },
  sizes: { [zone]?: number },  // 用户拖拽尺寸；缺省走默认比例
  expandedZone: zone | null,
  visible: boolean,            // 五区总显隐；隐藏时 zones 完整保留
  launcherSummoned: boolean,   // 空 dock 是否由用户显式召唤 launcher
  version: 1
}>
```

- 写路径：dock 状态变更经 renderer store slice 进入既有 session 持久化队列（与 `tabsByWorktree` 同一负载通道），失败降级见第 5 节。
- 读路径：加载时 hydrate store slice；`sessionKey` 对应的会话被 owner host 权威证明不存在时该条目随会话删除而清除，证明不足时保留。
- 嵌入式 backing 记录的持久化按 2.2-1 改造现有负载构建器。
- 版本字段 `version` 用于未来结构演进；无法解析的条目整体丢弃并降级为空布局。

### 2.5 键控与身份细则

| 概念                | 键                                 | 说明                                      |
| ------------------- | ---------------------------------- | ----------------------------------------- |
| dock 布局           | sessionKey（ownerHostId:entityId） | 跨 tab 关闭/重开稳定，host 前缀防冲突     |
| 终端 backing 记录   | tab id（tabsByWorktree 内）        | 创建时生成，dock tab 条目引用它           |
| 浏览器 backing 记录 | browser workspace id               | 同上                                      |
| 其余 6 种 kind      | kind 本身                          | 无独立 backing 记录，内容按会话上下文派生 |

每会话每 kind 至多一个 tab（与原型及现状一致）；终端/浏览器若未来需要多实例，属范围外演进。

## 3. 接口、数据与行为

### 3.1 store slice 接口（renderer）

```
// 读
useChatDockLayout(sessionKey): ChatDockLayout（useAppStoreEntry 模式）
// 命令（appStoreActions 模式）
openDockTab(sessionKey, kind, zone?)      // 默认进 side zone；已在其他 zone 则迁移
closeDockTab(sessionKey, zone, tabId)
moveDockTab(sessionKey, tabId, targetZone)  // FR-DZ-3/FR-DZ-9：仅写 dock 状态
reorderDockTab(sessionKey, zone, tabId, delta)
setDockZoneActive(sessionKey, zone, tabId)
setDockZoneSize(sessionKey, zone, px | null)
setDockExpandedZone(sessionKey, zone | null)
setDockOpen(sessionKey, open)              // 面板整体显隐
```

`moveDockTab` 实现 FR-DZ-4 规则：side zone 仅剩一个 tab 时不提供到 right 的迁移（菜单层禁用，命令层校验）。

### 3.2 行为要点（对齐原型并经 grilling 确认，PRD 已列的不再重复）

- **空 zone 一律消失（含 side，无特例）**：tab 被移走或关闭导致的空置 zone 整体隐藏（含 resizer）。
- **显隐总开关**：panel 显隐按钮是全部五个 zone 的总开关，按会话键控并持久化；隐藏时 zones 状态完整保留，重新打开原样恢复。用户主动打开总开关且所有 zone 均无 tab 时，Side zone 以 launcher 形态出现（保证主动召唤必有响应）；此后新建 tab 取代 launcher，再被动空置则按上条消失。
- expand：目标 zone 占据聊天旁全部区域，其余 zone 与聊天隐藏；restore 复原。
- corner zone 规则（Top > Right > Side panel）承载隐藏按钮（FR-DZ-14），其语义即显隐总开关。
- resize 默认比例：side `0 1 66%`、Left/Right `0 1 34%`、Top/Bottom `0 1 45%`；横向最小 280px、纵向最小 160px，上限为视口减去聊天保留区；持久化按容器比例。聊天保留区按聊天所在的容器计算，而不是按整个窗口（原型的 640px / 220px 是按窗口算的，包含左侧栏）：宽度为 `min(360px, 行宽的 50%)`，高度为 `min(360px, dock 高度的 50%)`（360px 高是聊天标题栏加上上下文行折成两行的输入框实测所需，原型的 220px 放不下）。聊天以它为最小尺寸，zone 先于聊天让出空间；zone 的渲染下限是 `min(200px, (行宽 − 聊天保留宽度) / 列 zone 数)` 和 `min(120px, (高度 − 聊天保留高度) / 上下 zone 数)`，所以放不下时 zone 变窄而不是溢出。拖拽和键盘调整时，zone 不小于 280px（横向）/ 160px（纵向），不大于容器减去聊天保留区和同方向其余 zone 的当前尺寸；两者冲突时以上限为准。zone 对自身内容做裁剪（留 4px 给跨边的分隔条），窄 zone 里不收缩的内容不会盖到聊天或相邻 zone 上。
- 键盘：tab 条方向键切换、Delete 关闭；resizer 方向键 16px 步进、Enter/双击复位。既有 kind 快捷键（如终端）聚焦该 kind 所在 zone 的 tab，zones 隐藏时先恢复显示再聚焦。
- 会话 tab 关闭但会话存活：dock 状态保留，backing 进程按 2.2-2 的活跃度规则存活或转记录；会话重新打开时原样恢复。
- 会话删除：dock 状态与嵌入式 backing 记录一并销毁，终端进程按现有终端关闭路径终止。
- split view 不做宽度阈值限制：并排 pane 挤压是用户的主动组合，可随时撤销。

### 3.3 迁移兼容

- v0.3.0 用户的 localStorage 面板偏好（open/width）不迁移，按默认值重新开始；无数据损失（tab 列表本就从未持久化）。
- 持久化负载中无 `chatDockLayoutBySessionId` 字段时视为空布局。
- 嵌入式记录持久化结构变更对旧版本回滚兼容：`embeddedBackingByWorktree` 是新增顶层字段，旧版本 zod 按未知键剥离，嵌入式 backing 因此整体缺席而不会以普通终端/浏览器 tab 复活；不崩溃（验证点）。

## 4. 约束、兼容性与非目标

- 不从 upstream 导入 UI/UX；交互与视觉以仓库内原型为准，遵循 open-claude-ui 与设计 tokens，覆盖亮暗主题。
- 跨平台 mac/linux/windows、远程 host、folder workspace 均为 first-class：终端 backing 记录的 host 语义不变；远程会话重连沿用既有 SSH 重连机制。
- 移动端保持现状：dock zones 为桌面能力，移动端渲染路径不引入 zone 容器。
- 非目标（同 PRD）：自由递归 tiling、拖拽移动 tab、Move to new window、多实例同 kind tab。
- **已知降级（用户已批准，2026-12-26）**：浏览器 tab 跨 zone 移动时 guest webcontents 重载——URL 与导航历史保留在 backing 记录中，但页面内状态（表单、滚动、JS 运行态）丢失。根因是 `NativeChatSidePanelBrowser` 的 remount-reload 架构（其注释明示 "Remounting reloads a guest"）。终端 backing 在主进程，无此问题。后续版本可复用 hidden/reattach 路径做 keep-alive 宿主迁移修复。
- 不得新增绕过布局所有权的写入。`renderer-layout-writer` baseline 的实际结果（用户于 2026-12-26 签字，#54）：zone 代码没有工作区布局写入，但 `chat-dock-layout-state.ts` 因 dock zone 自己的 `activeTabId` 与布局字段重名被计 7 处；`workspace-session-embedded-backing.ts` 因 carrier 的键名被计 1 处；嵌入式相关新增 3 处真实写入（`embedded-terminal-sleep.ts`，空闲嵌入式终端回收时清除窗口本地行上的 PTY 绑定，见 2.2-2）；原有 1 处随代码从 `browser-tab-actions.ts` 移到 `embedded-browser-tab-actions.ts`，净增为零。

## 5. 错误处理与运维

- dock 状态持久化读写失败：降级为该会话空布局（panel 关闭态），会话本身不受影响；错误进现有日志通道，不弹窗。
- backing 记录恢复失败（如远程 host 离线）：tab 条目保留并显示离线/重连态，沿用终端现有重连 UX；浏览器 URL 恢复失败显示错误页。
- 孤儿嵌入式记录（owner host 权威证明会话已不存在）：加载/重连时静默清理，终止残留 PTY；无法证明时保留，不提示用户。
- 渲染容器迁移异常（如 WebGL 上下文丢失）：终端组件已有 hidden/reattach 路径，zone 迁移复用之；浏览器 WebContents 不销毁，仅迁移挂载。

## 6. 验收标准与测试

验收标准即 PRD 的 AC-DZ-1 ~ AC-DZ-10，测试策略按仓库规则：

- **逻辑测试**（值得提交的）：dock 状态机的 zone 迁移/重排/关闭/expanded 不变量（纯函数状态转移）；持久化负载的序列化往返（含嵌入式记录保留、版本字段、损坏降级）；孤儿清理。
- **golden e2e**：关键用户流（Move to、跨会话恢复、重启恢复）入 golden journeys 或后台 CDP 验证，不写 UI 行为单测。
- **实机验证**：AC-DZ-4（进程不断）与 AC-DZ-6（重启恢复）必须通过 dev 预览实机验证，截图/录屏存档于 PR。
- 不提交的：UI wiring、mock 调用、文案、常量测试。

## 7. 分阶段边界（供实施计划引用）

- 阶段 1：dock 状态机（**按会话键控的内存记忆，一步到位**）+ 五区容器 + Move to + resize/expand + 显隐总开关——可独立验证 AC-DZ-1/2/3/4/5/8；重启丢失是本阶段已知边界。
- 阶段 2：split view per-pane 验证与修正——AC-DZ-7。
- 阶段 3：磁盘持久化（dock 状态 + 嵌入式 backing 记录纳入）+ 重启恢复 + 孤儿清理 + PTY 活跃度存活规则——AC-DZ-6。
- 阶段 4：单例状态机退役与迁移收尾、键盘完整化、主题/设计系统走查——AC-DZ-9/10。

交付形态：**直接替换**（无 flag 并存）——阶段 1 上线即替换现有面板，中间态行为不劣于 v0.3.0 现状；各阶段可独立发布。
