# Bots master-detail 页面设计

Status: Dissolved before merge（第四轮评审后视图解散，见文末）

对应需求：`docs/wukong-code-project/prd.md`（已批准），GitHub issue [#12](https://github.com/wukongnotnull/manta/issues/12)。

本 spec 是三轮 grilling 已确认决策的落地版本，不引入新的开放选项；所有架构断言均已对照当前代码核实。

## 1. 问题与目标

**问题**：当前点击左侧导航【Bots】只打开一个 `max-w-md` 紧凑对话框（`SidebarBotsDialog`），无法支持真正的聊天工作流；启用实验性 App Rail 时该按钮完全消失，Bots 不可达。

**目标**

- 【Bots】成为一等顶级视图 `bots`：左侧完整 Bot 列表 + 新建入口，右侧完整可用的聊天区域（读历史、输入发送、审批/提问、工具执行、agent 状态）。
- 聊天不伪造 tab、不另起生命周期：页面只是 master-detail 外观，背后使用真实 workspace/tab，右侧投影真实聊天。
- 传统 SidebarNav 与 App Rail 两套导航系统都集成；旧弹窗废弃。
- 窄屏/移动端使用列表 → 详情两级导航。

**已确认的关键语义**（三轮 grilling 结论，此处固定不再开放）

- 点击 Bot 行打开其 **Home chat**；点击具体聊天行打开对应聊天；点击 group 行打开主 room。
- 点击 **worker workspace 行**离开 Bots 页面、打开普通 workspace；不嵌入整个 workbench。
- 选择 Bot/chat 背后激活真实 workspace/tab；离开页面后 terminal 视图停留在同一个 Bot/chat。
- 打开页面本身不自动唤醒睡眠/未激活 Bot；仅当当前 active workspace 已是 Bot/group 时直接显示，否则右侧显示选择空态。不做跨页面打开记忆。
- 每次明确选择成为页面内导航位置；标题栏 Back/Forward 先在页面内选择间移动，退到最早位置后才离开页面。
- 第一版不改其它现有入口（通知、Needs You、automations、分享接受、弹出/bot-scoped windows）；它们继续打开普通 workspace。

## 2. 架构与组件边界

### 2.1 总体结构

```
SidebarNav / AppRail / More menu
        │  openBotsPage()
        ▼
AppWorkspaceShell (lazy BotsPage)
        │
        ├─ BotsPageMaster（左栏）
        │    └─ SidebarBotsSectionContent（现有实现整体复用，不重写）
        │         └─ 行组件（BotSidebarEntry/BotGroupRow/搜索结果/键盘循环）
        │              └─ 点击经由 BotsRowOpenBehavior context（新增）
        │
        └─ BotsPageDetail（右栏）
             ├─ 紧凑 header：名称/状态/操作 + Open workspace
             └─ BotsPageChatProjection
                  ├─ structured chat → NativeChatView(mode='structured') 全套 owner 包装
                  └─ group room     → BotGroupChat
```

### 2.2 视图枚举与 plumbing（`bots` 作为 TopLevelView）

以 `artifacts` 为模板，以下枚举点全部加入 `'bots'`：

- `shared/ui-chrome/ui-chrome-types.ts` 的 `TopLevelView` 类型；
- `shared/rpc-contract/client-ui/client-ui-params.ts` 的 `TopLevelViewSchema` zod 枚举；
- `shared/window-ownership/window-claims.ts` 的 `MAIN_WINDOW_APP_VIEWS`——Bots 页面是 app-wide 页面，非主窗口打开时路由到主窗口（`routeAppViewToMainWindow`）；bot-scoped / popped-out windows 保持现有行为，不承载该页面；
- `src/renderer/src/store/slices/ui/ui-slice-contract-core.ts`：`UiViewHistory`、`previousViewBeforeBots` 字段；
- persisted-ui-state-types、crash-reporting activeView、mobile/sync 白名单中的视图枚举（按 grep `artifacts` 的全部命中点逐项核对）。

视图 action 按 skills/artifacts 模式新增 `openBotsPage` / `closeBotsPage`（`ui-slice-view-actions.ts`）：

- `openBotsPage`：`!isMainWindow()` 时路由主窗口；设置 `activeView='bots'`、记录 `previousViewBeforeBots`、调用 `recordViewVisit('bots')` 写入导航历史 sentinel；
- `closeBotsPage`：恢复 `previousViewBeforeBots` 并 `rewindHistoryIndexPastView`。

`AppWorkspaceShell.tsx` 的 `ActivePage` 增加 lazy `BotsPage`；`useAppChromeLayout` 按现有非 workspace 视图规则处理 `stackedSidebarOpen`/`listHiddenByRailPage`——rail 模式下 `selectRailPageHidesWorkspaceList` 由 destination ids 自动派生，无需特判。

### 2.3 导航集成

**传统 SidebarNav**（`SidebarNav.tsx`）：

- 【Bots】按钮改为调用 `openBotsPage`，`activeView==='bots'` 时 `aria-current` + active 样式；继续受 `shouldShowBotsButton`（`showBotsButton` setting）与 `useBotsEnabled` 控制；
- `SidebarMoreNavButton` 的 Bots 项 `active: activeView==='bots'`，`onSelect` 改为 `openBotsPage`；
- `SidebarBotsDialog`、`SidebarBotsNavButton` 的弹窗形态废弃删除（含 lazy `SidebarBotsSection` 对话框挂载）；`SidebarBotsNavButton` 可改造为纯导航按钮或直接内联。

**App Rail**：

- `app-rail-layout.ts`：`APP_RAIL_DESTINATION_IDS` 末尾追加 `'bots'`（`selectRailPageHidesWorkspaceList` 自动生效）；
- `app-rail-destinations.ts`：三个 map 全部扩展——`DESTINATION_VISIBLE` 用 `useBotsEnabled` + `settings.botsEnabled !== false` 等价逻辑，`DESTINATION_SETTING` union 加入 `'showBotsButton'`，`DESTINATION_OPEN` 调 `openBotsPage`；`activateRailDestination` 现有“已在此页则跳过、先关 Settings”逻辑自动适用；
- `AppRailButton.tsx` 的 `APP_RAIL_ITEM_IDS` 加 `'bots'`；`AppRail.tsx` 的 `destinationLabel` 复用 `bots.section.title` 翻译键，`destinationIcon` 使用 `Bot`（lucide，与 SidebarNav 一致）。

### 2.4 左栏：整体复用 `SidebarBotsSectionContent`

master 列不重写列表，直接挂载现有 `SidebarBotsSectionContent`（`Entry=BotSidebarEntry`，非 `windowScoped`/`tabScoped`，`reorderable` 与 sidebar 一致），从而保留：本地/远程/shared bots、groups、嵌套聊天、worker 行、unread/working/offline/Needs-you 状态、搜索、排序、手动 reorder、折叠、上下文菜单、hover 详情、多选、shared requests、`LazyBotCreationDialog`/`LazyBotGroupMembersDialog` 挂载。

需要一个适配层解决**行点击行为**，因为现有行组件硬编码了打开函数：

- `BotRow` 点击 → `openBotFromSidebar`（last active tab，且 marker 行直接 `focusWindowByKey`）；
- `BotSidebarChat.pressRow` → `openBotHomeTab` / `openBotSession`；
- `BotGroupRow` 点击 → `openBotGroup`；
- 搜索结果（`use-bot-sidebar-search`）与键盘循环（`bots-keyboard-cycle-publication`）同样硬编码。

**新增 `BotsRowOpenBehavior` React context**（default = 现有行为，逐字节保持 sidebar 不变）：

```ts
type BotsRowOpenBehavior = {
  openBotRow(bot: Bot, windowMarkerKey: string | null): void
  openBotChatRow(bot: Bot, chatId: string): void
  openBotGroupRow(group: BotGroup, windowMarkerKey: string | null): void
}
```

行组件改为经 context 分派（无 provider 时用 default，行为与今天完全一致）；Bots 页面提供 override：

- 正常行 → 调用 **view-preserving 打开变体**（见 §2.5）；
- marker 行（workspace 被其它窗口拥有）→ 不 focus 窗口，而是在右侧 detail 显示 ownership inline 状态 + “前往该窗口”按钮（`focusWindowByKey`）；这是第二轮 Q5 确认的页面语义，与 sidebar 的“点击直接跳转”不同；
- worker workspace 行走 `AttachedWorktreeCards` 现有激活路径，不经此 context——自然离开页面进 terminal 视图。

键盘循环（`useBotsKeyboardCyclePublication`/`openBotFromSidebar`）与搜索结果选择同样改经 context，使页面内 Enter/Space/快捷键循环选择遵循“Bot 行开 Home”的页面语义（注意：现有 sidebar 行点击开的是 last active tab，**页面语义按第一轮 Q3 确认是 Home chat**，二者由 context 的两个实现分别保证）。

### 2.5 view-preserving 打开管线（核心架构改动）

**关键事实**：整条打开链路中，唯一强制 `setActiveView('terminal')` 的点是 workspace 激活——`activateAndRevealWorktreeWithOutcome` 与 `activateAndRevealFolderWorkspaceWithOutcome`（folder 变体在 `folder-workspace-activation.ts`）。tab 激活（`activateStructuredAgentSessionTab`/`activateStructuredAgentSessionById`）本身视图无关；`openBotHomeTab`、`openBotChatTab`、`openBotGroupRoom` 的视图切换全部来自它们内部调用的 workspace 激活。

**设计**：`WorktreeActivationOptions` 增加 `preserveActiveView?: boolean`：

- 为 true 时跳过激活内两处 `setActiveView('terminal')`（含 pendingCreation 分支）；
- `isPlainAlreadyActiveTerminal`/`isPlainAlreadyActiveFolder` 的判定在 `preserveActiveView` 下不再要求 `activeView==='terminal'`——只要 workspace+host 相同即为 plain reselect，避免重复 restamp 访问记录；
- 其余激活副作用全部保留：ownership 拒绝、path-status 阻断、睡眠 session resume、initial surface seeding（bot home 有 `providesInitialSurface`，不受影响）、Cmd+J 访问 recency、host runtime 通知。

向上 threading：

- `BotHomeOpenOptions`（`shared-bot-pending-open.ts`）增加 `preserveActiveView?: boolean`；`openBotHome`/`openBotHomeTab`/`openBotWorkspace` 透传；
- `openBotChatTab`/`admitServerBotHome`/`admitHome`（`bot-session-open.ts`）增加同名 option；`openBotSession` 增加可选 options 参数透传；
- `openBotGroupRoom`/`openBotGroup`（`bot-group-catalog.ts`）增加同名 option；
- 所有现有调用方不传该 option，行为逐字节不变（满足第二轮 Q8“其它入口不变”）。

**导航历史抑制**：激活管线内 `markVisited`/`recordWorktreeVisit` 会把 worktree 条目写入 `worktreeNavHistory`；页面内选择若照录会产生与语义条目并存的重复/错乱历史（且 worktree 条目 replay 会强制回 terminal 视图）。因此 `preserveActiveView` 激活同时**跳过 `recordWorktreeVisit`**（`noteUserWorkspaceOpen`/Cmd+J recency 等其余访问记录保留），页面改由语义条目自行记录（见 §2.7）。

### 2.6 右侧聊天投影（`BotsPageChatProjection`）

**事实基础**（`StructuredAgentSessionPaneOverlayLayer`）：chat surface 只为“active worktree + visible”挂载；terminal workbench 在非 terminal 视图下 `isWorktreeActive=false` → `visibleStructuredTabs`/`visibleRoomTabs` 为空 → surface 卸载；主窗口 window 级 `NativeChatSurfaceHost` 同样只在 `activeView==='terminal'` 时取 active worktree。因此**页面自行挂载投影不会与 terminal workbench 产生双挂载**；视图切换导致的重挂载与切到 Settings 等现有行为一致，session 本身运行在 host 上不受影响。

投影输入解析：

1. 取 `activeWorkspaceKey ?? activeWorktreeId`（normalize 后）+ `selectActiveTabForWorktree`（视图无关，**不能用** terminal-only 的 `selectFrontTab`）得到 front tab；
2. front tab 是 `contentType:'agent-session'` 且带 `agentSessionAgent` → structured 投影；是 `contentType:'room'` → room 投影；否则（terminal/editor 等）→ “该 workspace 前方不是聊天”空态 + Open workspace 操作（bot home 正常全为 chat tab，此为边缘态）；
3. 渲染前做 ownership 预检（见 §2.8）。

structured 投影复制 `StructuredAgentSessionOverlaySlot` 的包装（去掉 split/pane chrome）：

```
NativeChatViewTabContext({tabId, worktreeId, conversation:`${owner}:${entityId}`})
└─ NativeChatPaneLifetime(key=`${owner}:${entityId}`, isVisible=true)
   └─ NativeChatHostOutageOwner(target)
      └─ NativeChatComposerEditorOwner
         └─ NativeChatView(mode='structured', tabId, sessionId, agent, target,
                           isVisible: true, isFocusedGroup: true, groupId: undefined)
```

- `owner`/`target` 用 `structuredAgentSessionOwnerForTab`/`structuredAgentSessionTargetForHost` 解析，与 overlay 一致；
- `groupId` 传 `undefined`：页面无 split group 概念，pane header 的分裂/hand-off 命令不适用；`NativeChatView` 的 structured props 中 `groupId` 本就可选。实现时验证 pane header 在 `groupId` undefined 下的表现，若出现不适用操作则通过 minor props 收口（不改通用逻辑）；
- 不使用 `RetainedPaneHost`/`PaneCard`/`Activity`（无 split 保留需求），直接普通容器 + 页面级边框样式；
- room 投影复制 `RoomOverlaySlot`：`NativeChatViewTabContext` + `BotGroupChat(roomId, tabId, isVisible: true, isFocusedGroup: true)`。

`NativeChatView` structured 模式已自带 transcript、composer、审批/提问、工具执行、host outage、草稿/滚动记忆（`NativeChatViewTabContext` 的 conversation key 保证 terminal ↔ bots 切换后记忆连续）。

### 2.7 页面内导航历史（automations 模式的精确复刻）

**条目模型**（`workspace-navigation-history.ts` 扩展）：

- `WorktreeNavHistorySimpleViewEntry`/`SIMPLE_VIEW_ENTRIES` 加入 `'bots'` sentinel（`openBotsPage` 时由 `recordViewVisit` 写入）；
- 新增 object 条目 `WorktreeNavHistoryBotsPageEntry = { kind: 'bots-page'; location: BotsPageLocation }`：
  ```ts
  type BotsPageLocation =
    | { kind: 'bot-home'; hostId: ExecutionHostId; botId: string }
    | { kind: 'bot-chat'; hostId: ExecutionHostId; botId: string; sessionId: string }
    | { kind: 'group-room'; hostId: ExecutionHostId; groupId: string; roomId: string }
  ```
  （`hostId+id` 组合对齐 `botSidebarEntryKey` 的跨主机唯一性；Home chat 也用语义 home 条目而非 sessionId，因为 shared bot 的 Home session 由 host 决定）
- `botsPageLocationKey` 生成去重 key；`getHistoryEntryKey` 增加 `view:bots-page:<key>` 分支；
- `appendBotsPageEntry` 复刻 `appendAutomationsPageEntry`：用 semantic 条目**原位替换**当前 `'bots'` sentinel 或前一个 bots-page 条目（Back 永不落在重复上）；相同 location key 不重复追加；
- 访问模式 `'push' | 'return'`：行点击 = push；Escape/页面内返回 = return（目标已是上一条时index 回退，保留 Forward）。

**记录时机**：view-preserving 打开成功（打开 promise resolve true）后，由页面层 append 语义条目；打开失败/被 routing 走时不写条目，当前位置不变。

**Replay**（`worktree-nav-view-history-replay.ts` 扩展）：

- 命中 `'bots'` sentinel → `setActiveView('bots')`（不走 `openBotsPage`，避免副作用/重复记录）；
- 命中 `{kind:'bots-page'}` → `setActiveView('bots')` + 把 location 写入 store 的 `botsPageLocationRequest`；页面 effect 消费并清除该 request，执行 view-preserving 打开（复用行点击同一实现，`preserveActiveView` 下 activeView 保持 `'bots'`）；
- 激活的 `isNavigatingHistory` 保护使 replay 期间不重录。

**其它联动**：

- `titlebar-worktree-history-controls.ts`：`shouldShowWorktreeHistoryControls` 加入 `'bots'`；
- 关闭页面（`closeBotsPage`）按现有模式 `rewindHistoryIndexPastView`；
- worker 行跳 terminal、Open workspace、或其它入口离开页面后产生的普通 worktree 条目自然压在 bots 条目之后，Back 可精确回到页面内最后一个选择——此行为免费获得，不需要特判。

### 2.8 ownership 与跨窗口

两级预检，均在页面层（行点击 override 与投影渲染前）：

1. **workspace 级**：`isWorkspaceOwnedByThisWindow`/`getSidebarWorkspaceMarkerWindowKey`——workspace 被其它窗口拥有时，激活本就会被 `setActiveFolderWorkspace` 拒绝（'owned-by-other-window'）；页面提前短路：右侧显示“已在其他窗口打开”inline 状态 + “前往该窗口”（`focusWindowByKey`）；
2. **tab 级**：`ownerWindowKeyOfAgentSession(workspaceKey, sessionId, hostId, snapshot)`/`isTabOwnedByThisWindow`——chat tab 被弹出窗口拥有时同上 inline 状态；不调用 `routeBotOpen`/`routeBotHomeTabToOwner`（页面语义是展示状态而非自动跳窗）。

页面不实现抢夺/移动 ownership，不双窗口复制聊天。group room tab 不做独立 tab 级 ownership 预检（room 无弹出形态），仅做 workspace 级。

### 2.9 创建完成落点

- `openCreatedBot(bot, reveal)` 已有 reveal 注入点；`NewBotDialog` 内部组合为 `openCreatedBot(bot, offer.reveal(bot))`，普通创建时 `offer.reveal` 为 undefined → 走默认 `openBotHomeTab`。
- 在 creation dialog props（`new-bot-dialog-types`、`ImportBotDialog`、`lazy-bot-dialogs` 的 host）增加可选 `revealCreated?: (bot: Bot) => Promise<boolean> | boolean`，组合顺序：**`revealCreated ?? offer.reveal(bot)`**——页面场景统一由页面 reveal 处理（remote offer 的 `openRemoteOfferBot` 内部也只是 `openBotHomeTab(bot, {rpc})`，页面 reveal 以 view-preserving 变体覆盖同一语义）；`SidebarBotsSectionContent` 增加可选透传 prop，页面挂载时传入 “view-preserving 打开 + append 语义条目”的 reveal。sidebar 使用处不传，行为不变。
- group 创建：`openCreatedBotGroup` 增加可选 options（或内部读取同一 context），页面场景以 `preserveActiveView` 打开 group room。
- 失败路径沿用现有 toast + Retry（`bots.new.openFailed`/`bots.groups.createdNotOpened`）。

### 2.10 选中态与 active 行高亮的视图解耦（小型前置重构）

以下 selector/hook 目前经 `selectFrontTab`（要求 `activeView==='terminal'`）读“当前 chat”，在 bots 视图下恒为 null，会导致行高亮/room 激活态失效：

- `selectActiveBotGroupRoomId`（`bot-group-catalog.ts`）；
- `useBotHomeFrontTab`（`use-bot-sidebar-older-chats.ts`）；
- `useBotChatPress` 的 highlight（`BotChatRowControls.tsx`）、`shownChatTab`（`bot-session-open.ts`）。

这些语义本来就是“workspace 内前方/活动的 chat”，与视图无关；改为基于 `selectActiveTabForWorktree`（视图无关）实现。`selectWorkspaceShown` 保持 terminal-only 语义不变（它服务的是 terminal 工作区场景），页面不依赖它。

### 2.11 页面布局与窄屏

- 复用 rail-page 框架原语（`RailPage`/`RailPageBody` 的 gutter 与容器查询体系），但 header 为自定义单条 52px band，在左右分栏边界处分两个上下文：
  - 左：Bots 标题、数量、搜索入口、新建 bot 主按钮（次级入口——模板/从链接添加/导入/新建 group——收进现有菜单体系）；
  - 右：当前 Bot/chat/group 名称、状态、操作与 **Open workspace**；
- body 左右分栏；左栏固定响应式宽度（宽屏 280px 档、内容区较窄时 260px 档，实现以 design token 微调），**不做拖拽调宽**；
- 窄屏判定用 `useIsNarrowerThan(pageRootRef, 720)`（容器宽度而非窗口宽度，阈值实现时可微调）：`<720px` 时切换为两级导航——list 全宽 ↔ detail 全宽，detail 头部带返回按钮；选择行即进入 detail，返回不清除选择（detail 状态保留，backing workspace 不变）；
- Mobile 一等公民：窄屏路径即移动端路径；不引入平台分叉。

### 2.12 键盘与 Escape

按 automations 页面模式实现 page-level keydown（`addAppKeyListener`）：

- 列表行保持现有键盘可达（Enter/Space 选择，行内已有实现）；
- composer 内部自己的 Escape 行为（停止运行 turn、折叠问题等）优先——它们 consume 事件，页面handler 只在事件未被 consume 时生效；
- 焦点在 input/textarea/contenteditable 时，第一次 Escape `preventDefault` + blur（对齐 automations/tasks 契约）；
- 之后的 Escape：窄屏 detail → 先回 list；再按页面内导航历史 return 一步；无可退时 `closeBotsPage`；
- `hasVisibleOverlay()`/modal 打开时页面 handler 不抢占（dialog 自己消费 Escape）。

### 2.13 状态设计（空态/加载态/失败态，全部 inline）

- 无 Bot：复用 `SidebarBotsEmptyState`（first-bot 空态 + New bot）；右侧此时不渲染或显示同一引导；
- 有 Bot 未选择：右侧“选择一个 Bot 或聊天”简明空态；
- 选择后加载中：右侧局部加载态（`DelayedLoadingStatus` 风格，避免闪烁）；
- host offline / home 加载失败 / 聊天不可用：右侧 inline 状态 + Retry（重试同一打开）或 Open workspace；
- ownership 占用：inline 状态 + 前往该窗口；
- front tab 非聊天：inline 提示 + Open workspace。

## 3. 接口、数据与行为

### 3.1 新增/变更的 store 与共享类型

| 位置                                                                                               | 变更                                                                                        |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `shared/ui-chrome/ui-chrome-types.ts`                                                              | `TopLevelView` 加 `'bots'`                                                                  |
| `shared/rpc-contract/client-ui/client-ui-params.ts`                                                | zod 枚举加 `'bots'`                                                                         |
| `shared/window-ownership/window-claims.ts`                                                         | `MAIN_WINDOW_APP_VIEWS` 加 `'bots'`                                                         |
| `ui-slice-contract-core.ts` / `ui-slice-view-actions.ts`                                           | `previousViewBeforeBots`、`openBotsPage`、`closeBotsPage`                                   |
| `workspace-navigation-history.ts`                                                                  | `'bots'` sentinel、`WorktreeNavHistoryBotsPageEntry`、`appendBotsPageEntry`、entry key 分支 |
| 新增 `bots-page-location.ts`                                                                       | `BotsPageLocation` union、`botsPageLocationKey`、visit mode                                 |
| `worktree-nav-view-history-replay.ts`                                                              | sentinel/object replay、`botsPageLocationRequest` store 字段                                |
| `worktree-activation.ts`/`folder-workspace-activation.ts`                                          | `preserveActiveView` option + `recordWorktreeVisit` 抑制                                    |
| `shared-bot-pending-open.ts` / `bot-home-open.ts` / `bot-session-open.ts` / `bot-group-catalog.ts` | options 透传                                                                                |
| 新增 `bots-row-open-behavior.tsx`                                                                  | context + default 实现                                                                      |
| `app-rail-layout.ts`/`app-rail-destinations.ts`/`AppRailButton.tsx`/`AppRail.tsx`                  | rail destination 集成                                                                       |
| `right-sidebar-visibility.ts`                                                                      | `RIGHT_SIDEBAR_SUPPRESSED_VIEWS` 加 `'bots'`（页面是纯聊天详情，不显示右侧 sidebar）        |
| `titlebar-worktree-history-controls.ts`                                                            | controls 可见性加 `'bots'`                                                                  |
| `new-bot-dialog-types.ts`/`ImportBotDialog`/`lazy-bot-dialogs`/`SidebarBotsSectionContent`         | `revealCreated` 可选透传                                                                    |

### 3.2 行点击行为矩阵（页面 override）

| 行                    | 行为                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Bot 行（正常）        | `openBotHomeTab(bot, { preserveActiveView: true })`；成功后 append `{kind:'bot-home'}` 条目                            |
| Bot 行（marker）      | 右侧 ownership inline 状态；不写历史条目                                                                               |
| 聊天行（home origin） | 同 Bot 行                                                                                                              |
| 聊天行（side chat）   | `openBotSession` 变体 + `preserveActiveView`；成功后 append `{kind:'bot-chat', sessionId}`；tab 级 owned → inline 状态 |
| group 行              | `openBotGroup` + `preserveActiveView`；成功后 append `{kind:'group-room', roomId: group.id}`                           |
| worker workspace 行   | 现有激活路径不变 → 离开页面进 terminal                                                                                 |
| shared request 行     | 现有接受/拒绝行为不变                                                                                                  |
| 搜索结果行            | 与对应行类型一致（经同一 context）                                                                                     |

### 3.3 打开页面时的初始派生

`openBotsPage` 不做任何 workspace 激活。页面挂载时：

1. `activeWorkspaceKey` 对应 bot home 或 group home（用 `findBotByWorkspace`/`useBotGroupForWorkspace` 解析）且 front tab 可投影 → 直接显示（不写历史条目；这是派生不是选择）；
2. 否则右侧选择空态。

### 3.4 Open workspace 出口

detail header 的 Open workspace：对当前 backing workspace 执行标准 `activateAndRevealFolderWorkspaceWithOutcome`（**不带** preserveActiveView）+ 激活当前 chat/room tab，即现有 `activateStructuredAgentSessionTab`/`showRoomTab` 路径，自然进入 terminal 视图同一位置。

## 4. 约束、兼容性与非目标

**约束**

- 视觉遵循 open-claude-ui 与 Manta design tokens（`main.css` token + shadcn 原语），不引入上游 UI；
- 远程主机一等公民：paired host 的 bot 打开、刷新、offline 状态复用现有 RPC/intent/fencing 机制（`watchChatOpenIntent`/`watchChatOpenPickFence`/generation fencing）原样保留；
- folder workspaces 一等公民：bot/group home 全部是 folder workspace，不假设 git worktree；
- 跨平台：无平台分叉代码；
- store 规则：响应式读用 `useAppStoreKey`/`useAppStoreEntry`/`useAppStoreFields` 最小订阅，数组用 `useShallow`，命令用 `appStoreActions`。

**兼容性**

- 所有现有打开入口（通知、Needs You、automations、分享接受、`bot-open-routing-listener`、插件动作、弹出/bot-scoped windows）不传 `preserveActiveView`，行为逐字节不变；
- sidebar Bots section（非页面场景，如 bot window 内的 windowScoped 列表）不传 context override，行行为不变；
- `showBotsButton` 设置语义不变；团队策略 blocked 时整条入口不可见。

**非目标**（第一版明确不做）

- 不迁移其它入口到页面；不重新设计创建流程；不新增 side-chat 创建入口；
- 不嵌入 worker workspace 完整 workbench；不复制/抢夺他窗口聊天；
- 不做左栏拖拽调宽；不做跨页面打开记忆；
- 不改变 popped-out/bot-scoped windows；
- group thread 列表不进左栏（group 行只开主 room；thread 经现有 UI）。

## 5. 错误处理与运维

- 打开失败（home 加载失败/host offline/聊天不可用）：沿用 `showChatOpenUnavailable` 的 toast+Retry 机制之外，**页面右侧同时呈现 inline 状态**；Retry 重放同一打开（`openBotChatTab` 的 retry 语义已支持重复完整步骤）；
- `owned-by-other-window` 拒绝不产生 toast——页面预检已短路；万一竞态发生（点击后所有权转移），按 inline 状态收尾而非报错；
- path-blocked 激活拒绝沿用现有 `notifyBlockedFolderWorkspacePath` 通知；
- 无新增持久化状态、无 migration；`preserveActiveView` 不进 persisted state；
- 无新增 main-process 表面；全部为 renderer + 共享类型变更；
- 崩溃/日志：不新增遥测；`activeView='bots'` 进入 crash-reporting 枚举。

## 6. 验收标准与测试

按 PRD 口径：seeded/dev data + fixtures + 后台 CDP 渲染验证（`ORCA_BACKGROUND_LAUNCH=1`，不抢焦点）；不要求真实 provider 产出回复。

**验收矩阵**

1. 传统 SidebarNav 点击【Bots】进入页面且 active；旧弹窗不再出现；More 菜单进入同一页面；
2. App Rail 模式 Bots destination 可见/可进入/可隐藏（`showBotsButton`），rail page 隐藏外层 workspace list；
3. 桌面左右分栏：左列表右聊天；52px 双上下文 band；
4. 窄屏（容器 <720px）列表/详情两级导航 + 返回；
5. Home chat、side chat、group room 三类投影正确挂载（transcript+composer 完整）；
6. 行点击不自动展开；chevron 控制折叠；
7. worker 行离开页面打开普通 workspace；
8. ownership inline 状态（workspace 级与 tab 级）+ 前往该窗口；
9. 新建 bot / 导入 / 新建 group 完成后留在页面并选中；失败 toast+Retry；
10. Back/Forward 在页面内选择间移动、退到最早后离开；Escape 契约（blur → 页面内后退/窄屏回列表 → 关闭）；
11. 打开页面不唤醒睡眠 bot；active workspace 已是 bot/group 时直接显示；
12. 空态/加载态/失败态全部 inline 无空白；
13. 亮暗主题截图；
14. 非主窗口打开 bots 视图路由到主窗口。

**测试策略**（按仓库测试规则，少而精）

- 逻辑单测仅覆盖高价值纯逻辑：`botsPageLocationKey` 去重/`appendBotsPageEntry` 原位替换与 return 模式（state-machine invariant）；`preserveActiveView` 激活的 view/visit-recording 行为（状态机不变量）；
- 组件 fixture：`BotsPage` 布局 fixture（空态/选择态/窄屏/ownership 态），`pnpm fixtures:shot` 亮暗截图；
- 渲染验证：dev build + seeded data，CDP 后台截图走验收矩阵关键路径；
- 行行为/投影接线不写 UI 单元测试（仓库规则：critical flow 属 golden journey，此处以 CDP 渲染验证代替）；
- 运行 `pnpm tc:web` + touched-file `oxlint`/`oxfmt` + 相关 targeted tests；push 前一次 `pnpm check:changed`。

---

# 修订 1（2026-12-19，用户已确认）：Bot 列表移入侧边栏

初版实现完成后，用户在真实渲染验收中提出方向修正并经三轮 grilling 确认：**页面内 master 列与外层 sidebar 并排构成"双重侧边栏"冗余,bot 列表应回归外层 sidebar**。本修订替代初版 §2.11 之前的布局假设，投影/历史/ownership/创建落点等核心语义全部不变。

## R1. 三形态布局（替代初版桌面/窄屏两分）

| 形态      | 条件                      | 布局                                                                                                                                                                                             |
| --------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 传统宽屏  | 非 rail 且容器 ≥720px     | **外层 sidebar 半替换**:nav 区（新建会话/搜索/各 nav 行）原样保留，下方项目列表区域整个替换为完整 bot 列表（`SidebarBotsSectionContent` 全套能力）；主区纯 detail,52px band 单上下文。页面无左栏 |
| Rail 宽屏 | rail 且容器 ≥720px        | 初版页面内 master-detail 布局保留，专供 rail(rail 无外层 sidebar 可承载列表）                                                                                                                    |
| 窄屏      | 容器 <720px，任意导航模式 | 初版全宽两级导航（列表整页→详情整页→返回）原样保留；不为 sidebar 发明抽屉化行为                                                                                                                  |

分叉点唯一：导航模式 × 容器宽度。

## R2. sidebar 可见性强制

- 进入 bots 视图时若 `sidebarOpen` 为 false：自动展开并记住原状态，退出视图时恢复。
- 视图激活期间隐藏 sidebar 的入口（标题栏 toggle/快捷键）被抑制。
- rail 模式无需强制（列表在页内）。

## R3. 退出路径（补充初版 Escape/Back 契约）

1. 再点一次 active 的 Bots nav 行 → 回 `previousViewBeforeBots`（仅 Bots 行实现，不动 Tasks/Automations 行）。
2. bot 列表 section 顶部显式关闭/返回按钮。
3. 既有：Escape 到底、Open workspace、标题栏 Back 退尽。

## R4. 不变的语义（重申）

- tab-backed 真实投影、ownership inline、页面内导航历史与 Escape 契约、创建落点、worker 行跳出、不自动唤醒、inline 状态族——全部不变，仅列表容器搬家。
- sidebar 承载的列表行点击使用与页面相同的 view-preserving 打开行为（`BotsRowOpenBehavior` override 随列表容器迁移）。
- 其他视图下 sidebar 不显示任何 bot 内容；入口只有 Bots nav 行。

## R5. 验收增补

- 三形态各自渲染验证：传统宽屏（sidebar 列表+纯 detail)、rail 宽屏（页内 master-detail)、窄屏（两级）。
- sidebar 隐藏→进入 bots 视图自动展开→退出恢复。
- 点 active Bots 行退出；section 关闭按钮退出。
- group room 投影在 agent 可用环境复验（初版遗留项）。

---

## 解散修订（最终状态，取代全文设计)

第四轮活体评审后用户确认：detail 区的诚实终点是真实 workspace 表面本身，bots 独立视图解散。本 spec 描述的 master-detail 页面**未合并、已全部拆除**(revert-to-merge-base + 少量偏差，详见 plan 解散记录）。

**最终落地的形态**(branch vs merge-base 的全部差异）:

- sidebar 常驻 bots section 在项目列表之上（merge-base 架构，仅恢复 `botsShown` selector 接线——上游当时硬编码 `false` 是因为用 nav 按钮+弹窗呈现）;
- 无 Bots nav 行、无弹窗、无独立视图；点行 = 默认 sidebar 行为，terminal 视图激活 bot workspace,tab strip/文件/终端/右侧栏全部为真实生产实现；
- rail 模式 bots 不可达性回归 merge-base 原状（留待未来 rail 自身演进处理）。
