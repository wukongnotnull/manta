# 对话级停靠区实施计划

目标：按 spec `docs/wukong-code-project/specs/2026-12-26-1244-chat-dock-zones-design.md`（Confirmed）实现对话级固定五区 dock，阶段 1 交付内存态完整交互。

架构：zone 布局为按会话键控的独立 renderer store slice（`chatDockLayoutBySessionId`），不进工作区布局；backing 终端/浏览器记录维持 `tabsByWorktree` 嵌入式现状；zone 迁移只写 dock 状态，backing 进程不动，仅迁移 React 挂载点。

技术栈：React + zustand store slice（`useAppStoreEntry`/`appStoreActions` 模式）+ vitest 纯函数状态机测试 + CDP 实机验证。

**全局约束（spec 原样摘出）**：

- 不从 upstream 导入 UI/UX；遵循 open-claude-ui 与 Manta tokens，覆盖亮暗主题
- 不得新增绕过布局所有权的写入；嵌入式相关 baseline 5 处计数不得增加
- 跨平台 mac/linux/windows、远程 host、folder workspace 为 first-class；移动端保持现状
- 交付形态为直接替换（无 flag 并存），中间态行为不得劣于 v0.3.0 现状
- 每会话每 kind 至多一个 tab；空 zone 一律消失；显隐总开关按会话键控

## 文件清单

### 新建

| 文件                                                                                | 职责                                                                                                   |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `src/renderer/src/components/native-chat/dock-zones/chat-dock-layout-state.ts`      | dock 状态类型与纯函数状态转移（open/close/move/reorder/active/size/expanded/visibility），FR-DZ-4 规则 |
| `src/renderer/src/components/native-chat/dock-zones/chat-dock-layout-state.test.ts` | 状态机不变量测试                                                                                       |
| `src/renderer/src/components/native-chat/dock-zones/chat-dock-store.ts`             | store slice 接入：`chatDockLayoutBySessionId` record + actions 注册                                    |
| `src/renderer/src/components/native-chat/dock-zones/ChatDockSurface.tsx`            | 五区布局容器（Top/Bottom 横贯，Left/Side/Right 竖排，聊天居中）                                        |
| `src/renderer/src/components/native-chat/dock-zones/DockZone.tsx`                   | 单 zone：tab 条 + 内容 + resizer 组装，空即隐藏                                                        |
| `src/renderer/src/components/native-chat/dock-zones/DockZoneTabStrip.tsx`           | tab 条：激活/关闭/右键菜单（含 Move to）/新建 +/键盘                                                   |
| `src/renderer/src/components/native-chat/dock-zones/DockZoneResizer.tsx`            | 拖拽/键盘/双击复位，比例记忆换算                                                                       |
| `src/renderer/src/components/native-chat/dock-zones/DockZoneContent.tsx`            | 按 kind 分发渲染既有内容组件                                                                           |
| `src/renderer/src/components/native-chat/dock-zones/DockLauncher.tsx`               | side zone 空态 launcher（主动召唤时）                                                                  |

### 修改

| 文件                                                                                        | 职责                                                                                 |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/renderer/src/components/native-chat/side-panel/NativeChatSidePanel.tsx`                | 拆解：8 种 kind 的内容渲染分支提取为可复用组件（供 DockZoneContent 分发），逻辑不变  |
| `src/renderer/src/components/native-chat/activity/NativeChatActivityFrame.tsx`              | 宿主替换：`NativeChatSidePanelDock` → `ChatDockSurface`（直接替换），传入 sessionKey |
| `src/renderer/src/store/slices/`（对应 slice 注册处）与 `src/renderer/src/store/actions.ts` | 注册 dock slice 字段与命令                                                           |
| `src/renderer/src/i18n/locales/*.json`（11 个）                                             | Move to/zone 名/launcher 等新文案全语言                                              |

## 任务拆分

### T1：dock 状态机纯函数（独立交付：测试全绿的状态机）

产出接口：`ChatDockLayout`/`DockZone` 类型 + `openDockTab/closeDockTab/moveDockTab/reorderDockTab/setDockZoneActive/setDockZoneSize/setDockExpandedZone/setDockVisible` 纯函数 + `summonDockLauncher`（显隐开关召唤规则）。

步骤：

1. 写 `chat-dock-layout-state.test.ts`：覆盖不变量——迁移即从所有 zone 去重后入目标 zone（原型 `openIn` 语义）；空 zone 折叠；side 唯一 tab 禁迁 Right（FR-DZ-4）；close active 回落到最后 tab；每 kind 单实例；visible 关闭时状态保留。运行 `pnpm test src/renderer/src/components/native-chat/dock-zones/chat-dock-layout-state.test.ts --maxWorkers=2` 确认失败（文件不存在）。
2. 最小实现 `chat-dock-layout-state.ts`。重跑测试确认全绿。
3. `node_modules/.bin/oxlint` + `oxfmt --check` 两个文件通过后提交。

### T2：store slice 接入（独立交付：actions 可读写、组件可订阅）

产出接口：`useAppStoreEntry('chatDockLayoutBySessionId', sessionKey)` 读取 + `appStoreActions` 的 3.1 命令集；sessionKey 派生 helper（chat tab entityId 经 store 查询）。

步骤：

1. 在测试里验证 slice 命令的状态转移等价于纯函数（薄层，测试可合并进 T1 文件）。
2. 实现 `chat-dock-store.ts` + slice 注册；`pnpm tc:web` 通过。
3. 提交。

### T3：五区容器与 zone 渲染（独立交付：CDP 可见五区布局）

步骤：

1. 拆 `NativeChatSidePanel` 的 kind 内容分支为独立可复用组件（纯移动，不改逻辑）——oxlint/tc:web 验证现有面板仍正常（CDP 截图对比）。
2. 实现 `ChatDockSurface/DockZone/DockZoneContent`：按原型布局结构（Top/Bottom 横贯、渲染顺序 Left→聊天→Side→Right、Bottom 收尾），空 zone 不渲染。
3. `NativeChatActivityFrame` 宿主替换，sessionKey 注入；保留 `NativeChatEmbeddedSideChatContext` 防递归边界（side chat 内不再渲染 dock）。
4. CDP 实机验证：开两个 tab 移入不同 zone，布局结构符合原型；亮暗主题截图。
5. 提交。

### T4：Move to 菜单 + 关闭/重排 + launcher（独立交付：AC-DZ-1/2/8 交互可用）

步骤：

1. `DockZoneTabStrip` 右键菜单：Close/Close others/Close all/Reorder/Move to（FR-DZ-4 禁用规则）+「+」新建菜单（8 种）；Move to new window 不出现在菜单（非目标）。
2. `DockLauncher`：总开关主动打开且无 tab 时 side zone 显示居中类型列表。
3. 11 个 locale 文案补齐；localization coverage/extraction 检查通过。
4. CDP 验证 Move to 四方向、空 zone 消失、launcher 召唤规则。
5. 提交。

### T5：resize/expand/显隐总开关/键盘（独立交付：AC-DZ-3）

步骤：

1. `DockZoneResizer`：pointer 拖拽（4px 起拖阈值）、键盘 16px 步进、Enter/双击复位；按容器比例写入状态。
2. expand/restore；corner zone（Top>Right>Side）承载隐藏按钮；显隐总开关写状态。
3. tab 条键盘（方向键/Delete）；kind 快捷键聚焦所在 zone。
4. CDP 验证全部交互。
5. 提交。

### T6：backing 进程迁移验证（独立交付：AC-DZ-4 实机确认）

步骤：

1. 实机验证：终端跑 `ping`/`tail` 类持续进程，Move to 后进程不中断、输出连续；浏览器移动后页面不重载（`performance.navigation` 或埋点判断）。
2. 若 WebGL/xterm 容器迁移丢上下文：修复为 keep-alive 挂载（复用既有 hidden/reattach 路径），不重建 backing。
3. 验证记录（截图/日志）存档 PR。提交。

### T7（阶段 2）：split view per-pane 验证——AC-DZ-7

split view（工作区 tab-splits 并排）下两 pane 各自 zones 独立操作；无宽度限制。CDP 实机验证修正。提交。

### T8（阶段 3）：持久化与重启恢复——AC-DZ-6

另行细化（依赖 T1-T7 完成后重新评估）：dock 状态入 workspace session 负载（version 字段）；`withoutEmbeddedTerminalSessionRecords` 剥离改保留；浏览器嵌入式记录入 `buildBrowserSessionData`；孤儿清理；PTY 活跃度存活规则；旧版本回滚兼容验证。持久化序列化往返测试先行。

### T9（阶段 4）：退役与收尾——AC-DZ-9/10

`native-chat-side-panel-state.ts` 单例退役（含 localStorage 键清理）；键盘完整化；主题/设计系统走查；`pnpm check:changed` 全绿后发布。

## 风险与应对

- T3 宿主替换是最大集成风险点：NativeChatActivityFrame 的嵌套上下文（side chat 递归防御、activity panel 并存）需逐一对照；每一步 CDP 截图回归。
- T6 容器迁移若需架构性 keep-alive 改造，允许把 AC-DZ-4 降级为「终端重连但 backing 不丢」并记录 tradeoff 请用户决策，不擅自扩大 scope。
- 原型为静态演示，交互细节（菜单层级、空态文案）以 manta 既有面板交互为基线对齐，不机械照搬原型 demo 数据。
