# 会话 Split view（跨 worktree 并排）设计 Spec

Status: Confirmed（用户于 2026-12-27 批准）
Last updated: 2026-12-27
Issue：<https://github.com/wukongnotnull/manta/issues/58>

## 1. 问题与目标

侧栏会话菜单的「Open in → Split view」目前是禁用的占位项（`project-session-row-menu-items.tsx`）。目标是按 manta-ui 原型实现它：把侧栏里任意会话加到当前会话旁边并排显示，**会话可以来自不同 worktree**（用户于 2026-12-27 确认）。

行为来源：原型 `.agents/skills/manta-ui/examples/manta-desktop-prototype/src/App.tsx`（`openSessionInSplit`、`openCodeSession`、`closeSplitPane`、`exitSplitView`、列宽调整）和 `src/components/CodeSplitSessionPane.tsx`。

已核实的现状：

- Manta 的标签分组（`groupsByWorktree` / `layoutByWorktree`）已支持并排、调宽、持久化和远程同步，但只在单个 workspace 内有效；`dropUnifiedTab` 拒绝跨 worktree 移动。
- 主区域只显示一个 workspace：`TerminalSplitWorkspaceSurfaces` 以 `workspace.id === renderedActiveWorktreeId` 判断可见，结构化聊天由 `NativeChatSurfaceHost` 按单个 `activeWorktreeId` 渲染。
- 停驻（parking）、挂载淘汰、watcher、冷启动挂载都以单个 active workspace 作为「可见」依据。
- `focusGroup` 对非 active workspace 只改分组焦点，不会激活该 workspace。
- 外层顶边的分组不渲染标签条（`isShellTopStrip` 返回空），所以终端窗格没有标题，两类窗格都没有关闭入口。
- 聊天窗格已有自己的标题栏 `NativeChatPaneHeader`（标题、活动面板和侧边面板按钮）。侧边面板布局按会话存储（`chatDockLayoutBySessionId`），由各聊天窗格自己的 `ChatDockSurface` 渲染；终端会话没有侧边面板。
- 活动面板的开关已按标签单独保存（`useNativeChatViewState`），各聊天窗格互不影响。

## 2. 架构与组件边界

### 2.1 两层组合

- **同一 workspace 的会话**：复用现有标签分组，`moveTabToNewPaneColumn(direction: 'right')`，沿用其布局所有权、持久化和远程同步。
- **不同 workspace 的会话**：新增窗口级「workspace 列」，每列显示一个 workspace 的完整标签分组布局。
- 对用户而言两者一致：每个可见分组就是一个窗格，窗格头部和操作相同。

因此同一 workspace 的窗格总是相邻：A1｜B1 时再加 A2，结果是 A1｜A2｜B1。这与原型「总是追加到最右」有差异，换来的是不改动布局所有权。

### 2.2 窗口级状态

新增 renderer slice，只存在内存里：

```
workspaceSplit: {
  columns: { workspaceId: string; hostId: ExecutionHostId | null; fraction: number }[]
  expandedGroupId: string | null
}
```

- `columns` 少于 2 项时等同于没有跨 workspace 分屏，存为空。
- 聚焦列不单独存储，就是 `activeWorktreeId`；聚焦窗格是该 workspace 的 `activeGroupIdByWorktree`。
- 状态转移写成纯函数：添加、替换、移除、调宽、清理失效项。
- 可见集合由一个选择器 `visibleWorkspaceIds(state)` 给出：无分屏时是 `[activeWorktreeId]`，否则是所有列。

### 2.3 渲染

- `TerminalSplitWorkspaceSurfaces` 用可见集合判断可见，每个可见 workspace 占一列；workspace 的 DOM 不因分屏重新挂载，只改定位，保证终端和浏览器不重载。
- `WorktreeSplitSurface` 把「可见」和「聚焦」分开：全局终端快捷键、聊天切换快捷键、自动聚焦只归聚焦列。
- `NativeChatSurfaceHost` 接受多个可见 workspace，按列产出条目；仅聚焦列的条目 `isFocusedGroup` 为真。
- 停驻、挂载淘汰、watcher、冷启动挂载改用可见集合，非聚焦列不会被停驻或淘汰。
- 右侧栏、源代码管理、文件树继续跟随 `activeWorktreeId`，即聚焦列。

### 2.4 窗格头部

分屏时每个窗格顶部提供更多菜单（复用 `SessionRowMenuItems`）、关闭、展开/还原：

- 聊天窗格：加进现有的 `NativeChatPaneHeader`，不叠加第二条标题栏。
- 终端窗格：新增 `SessionSplitPaneHeader`，显示会话标题和上述操作。

### 2.5 会话级面板

- 每个聊天窗格各自打开、关闭和调整自己的侧边面板，互不影响；布局跟随会话，移出分屏后仍保留。
- 侧边面板快捷键作用于聚焦窗格的会话。
- 活动面板沿用现有的按标签开关，已与原型一致，无需改动。
- 终端会话没有侧边面板，本次不新增；聚焦终端窗格时沿用窗口右侧栏。

## 3. 行为

| 操作                                              | 结果                                                                               |
| ------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 点 Split view，目标在其他 workspace               | 在当前列右侧加一列并聚焦                                                           |
| 点 Split view，目标在已显示的 workspace，且不可见 | 在该 workspace 的聚焦分组右侧拆出窗格并聚焦                                        |
| 点 Split view，目标已可见且已有分屏               | 只聚焦，不重复添加                                                                 |
| 点 Split view，目标就是当前唯一会话               | 提示「请选择另一个会话进行分屏」                                                   |
| 当前没有打开任何会话                              | 直接打开目标会话                                                                   |
| 分屏时普通点击侧栏会话，其 workspace 已显示       | 聚焦该列并激活该会话                                                               |
| 分屏时普通点击侧栏会话，其 workspace 未显示       | 替换聚焦列，其他列不变                                                             |
| 通知、搜索等其他入口切换 workspace                | 与普通点击相同                                                                     |
| 点击或键盘进入某窗格                              | 该 workspace 变为 active，窗格聚焦                                                 |
| 关闭窗格                                          | 只移出分屏：独占一列时移除该列，否则把标签并回相邻分组；**不关闭会话，不结束进程** |
| 只剩一个窗格                                      | 自动退出分屏                                                                       |
| 展开                                              | 该窗格占满，其余隐藏但保持运行；按钮显示「显示其余 N 个」                          |
| 退出分屏                                          | 保留聚焦窗格                                                                       |

- 列宽：按窗格数均分，每个并排窗格最小 320px，放不下时横向滚动；拖拽有 4px 死区；左右方向键每次 16px；双击或 Enter 恢复均分；窗口缩放时保持比例。
- 快捷键：新增可自定义的「退出分屏」，macOS 默认 `Cmd+Ctrl+W`；Windows/Linux 默认不绑定，因为 `Ctrl+Alt+W` 已被 `Mod+Alt+W` 占用。仅在有分屏时生效。
- 侧栏：所有已分屏的会话行保持悬停填充色；聚焦行用选中色加左侧 1px clay 标线。
- 非聚焦窗格：内容不透明度 0.58，头部底色按原型混合；终端沿用现有的非聚焦样式。
- 切到设置等页面再返回时保留分屏。这与原型不同（原型会清空），避免误失布局。
- 文案走 i18n，覆盖仓库现有语言。

## 4. 约束与非目标

- 样式只用现有 token 和 shadcn 组件，覆盖亮色和暗色。
- 支持本地与远程 host、git worktree 与 folder workspace、macOS/Linux/Windows。
- 会话归另一窗口所有时沿用现有路由：转到该窗口，不加入本窗口分屏。
- 非目标：
  - 重启后恢复跨 workspace 的列（同 workspace 的分组照旧恢复）。
  - 跨 workspace 拖拽标签、上下方向的跨 workspace 分屏。
  - 同一会话显示两份。
  - 移动端和独立标签窗口。

## 5. 错误处理

- workspace 被删除、休眠或移到其他窗口：移除对应列；若是聚焦列，聚焦相邻列。
- 目标会话在点击时已不存在，或激活被拒绝：分屏状态不变，沿用现有提示。
- 同 workspace 拆分由布局所有者拒绝：标签留在原处。

## 6. 验收标准与测试

- AC-1：两个不同 worktree 的会话（聊天＋终端、聊天＋聊天）可并排，且都能实时输出和输入。
- AC-2：同 worktree 的两个会话可并排，重启后仍在。
- AC-3：第 3 节表格逐条成立；关闭窗格后进程仍在运行。
- AC-4：终端在加列、调宽、展开、还原后尺寸正确，且不重新挂载。
- AC-5：输入和快捷键只作用于聚焦窗格。
- AC-6：两个聊天窗格的侧边面板和活动面板可分别开关，互不影响。
- AC-7：非聚焦列超过停驻时限后仍实时更新。
- AC-8：无分屏时现有行为不变，既有相关测试通过。
- AC-9：亮色、暗色，以及 1440px 和 900px 视口下截图与原型一致。

按仓库规则，只为列状态转移（去重、替换、移除、清理、比例之和为 1）和可见集合参与停驻判断提交测试；界面行为用后台启动加 CDP 截图验证，不提交界面单测。

## 7. 实施顺序

1. 列状态机、可见集合选择器及测试。
2. 可见性接入：渲染、聊天宿主、停驻、淘汰、watcher、冷启动。
3. 菜单命令、点击替换、聚焦激活、失效清理。
4. 窗格头部、调宽、展开、侧栏标记、快捷键、i18n。
5. CDP 验证 AC-1 至 AC-9。
