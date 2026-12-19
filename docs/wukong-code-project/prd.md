# Manta 产品需求文档

Status: Confirmed  
Last updated: 2026-12-19

## 1. 背景与问题

Manta 当前左侧导航中的【Bots】按钮只打开一个紧凑对话框，而不是稳定的主内容页面。用户需要在更大的左右结构中管理 Bot 并直接聊天：左侧显示完整 Bot 列表和新建入口，右侧显示聊天区域。

已核实的现状：

- 当前【Bots】入口打开 `max-w-md` 对话框，不提供稳定的大面积聊天空间。
- 现有 Bots 列表已经支持本地/远程 bots、shared bots、groups、嵌套聊天、worker workspace 行、状态标识、搜索和创建流程。
- Bot 聊天依赖真实 workspace/tab 基础设施，包括草稿、滚动记忆、已读、审批、提问、工具执行、远程 host、睡眠/恢复和跨窗口 ownership。
- 启用实验性 App Rail 时，当前传统 SidebarNav 的 Bots 按钮不可达。

关联 issue：<https://github.com/wukongnotnull/manta/issues/12>

## 2. 目标与非目标

### 目标

- 将【Bots】升级为一等顶级主内容页面。
- 在桌面提供 master-detail 布局：左侧完整 Bot 列表，右侧完整聊天。
- 在窄屏和移动端提供列表→详情两级导航。
- 复用现有 Bots 数据语义、聊天基础设施、创建流程和窗口 ownership 规则。
- 让页面内导航、返回、Escape、空态、加载态和失败态可预期。

### 非目标

- 不重新设计 Bot 创建流程。
- 不迁移通知、Needs You、automations、分享接受、`openBotHomeTab` 等现有 Bot 打开入口。
- 不改变 popped-out / bot-scoped windows 的现有行为。
- 不把 worker workspace 的完整 workbench 嵌入右侧。
- 不复制、抢夺或移动其他窗口已经拥有的聊天。
- 第一版不新增 side-chat 创建入口。
- 第一版不做左栏用户拖拽调宽。
- 第一版不做跨页面打开记忆。
- 不从 upstream 导入 UI、UX 或设计系统。

## 3. 用户与场景

- 作为 Manta 用户，我想从左侧导航打开一个稳定的 Bots 页面，以便集中查看所有本地、远程和共享 Bot。
- 作为 Manta 用户，我想在左侧选择 Bot 或聊天后直接在右侧完整聊天，以便不离开 Bots 管理上下文。
- 作为 Manta 用户，我想在窄屏或移动端先看到列表、点进聊天后再返回列表，以便小屏幕也能使用。
- 作为 Manta 用户，我想从 Bots 页面新建或导入 Bot/group 后继续留在页面并开始聊天，以便创建流程不打断当前任务。
- 作为使用多窗口的用户，我想知道某个聊天已在其他窗口打开并能前往该窗口，以便不会出现重复或冲突的聊天状态。

## 4. 功能需求

### Must

- FR-1：【Bots】必须成为一等顶级视图，传统 SidebarNav 和 App Rail 都能进入，并继续受现有 Bots 按钮显示/隐藏设置控制。
- FR-2：桌面页面必须左右分栏，左侧显示完整 Bot 列表和新建 bot 入口，右侧显示聊天详情。
- FR-3：窄屏和移动端必须使用列表→详情→返回列表的两级导航，而不是硬压缩双栏。
- FR-4：左栏必须保留现有 Bots 语义，包括本地/远程/shared bots、groups、嵌套聊天、worker workspace 行、unread/working/offline/Needs-you 状态、搜索、排序、折叠、上下文菜单、hover 详情和多选。
- FR-5：点击 Bot 行必须打开该 Bot 的 Home chat；点击具体聊天行必须打开对应聊天；点击 group 行必须打开主 room；第一版不额外新增 group thread 列表。
- FR-6：点击 worker workspace 行必须离开 Bots 页面并打开普通 workspace。
- FR-7：右侧必须是完整聊天，支持历史、输入发送、审批、提问、工具执行、agent 状态、文件附件/链接及 group room 既有能力，而不是只读预览或跳转链接。
- FR-8：聊天必须继续使用真实 workspace/tab 状态源，不伪造 tab，不复制聊天生命周期。
- FR-9：离开 Bots 页面后，Workspaces/terminal 视图必须停留在同一个 Bot/chat；“Open workspace”必须打开同一 workspace/tab 的完整工作环境。
- FR-10：如果聊天已被弹出窗口或 bot-scoped window 拥有，当前窗口必须显示 inline 状态和“前往该窗口”操作，不得复制聊天。
- FR-11：打开 Bots 页面不得自动唤醒睡眠或未激活 Bot；若当前 active workspace 已是 Bot/group 则直接显示，否则显示“选择 Bot/chat”空态。
- FR-12：从页面内新建/导入 Bot 或创建 group 成功后，必须留在页面、选中新对象并打开其 Home chat 或 group room；失败沿用现有错误提示和 Retry。
- FR-13：每一次明确选择 Bot/chat/group 必须成为页面内导航位置；标题栏 Back/Forward 先在页面内选择间移动，退到最早位置后才离开页面。
- FR-14：列表行必须键盘可达，Enter/Space 选择；聊天输入框中第一次 Escape 只 blur，之后 Escape 先页面内后退，没有可退位置时才关闭页面。
- FR-15：无 Bot、未选择、加载中、host offline、home 加载失败、聊天不可用和跨窗口占用都必须有明确 inline 状态，不得只留白。

### Should

- FR-16：右侧应显示紧凑上下文 header，包含当前 Bot/chat/group 名称、状态和必要操作，并提供 “Open workspace”。
- FR-17：页面顶部应保持 rail page 的统一垂直节奏，在同一条 52px band 内按左右分栏呈现对应上下文。
- FR-18：shared request 行应保留现有接受/拒绝等行为；接受成为可用 Bot 后才进入聊天语义。
- FR-19：点击 Bot 行不应自动展开或收起；只有 chevron 控制展开。

### Could

- FR-20：后续可以追加左栏拖拽调宽和宽度持久化。
- FR-21：后续可以追加按成本恢复上次选择的 Bot。
- FR-22：后续可以追加页面内 side-chat 创建入口。

## 5. 非功能要求

- NFR-1：必须支持 macOS、Linux、Windows、远程 host、folder workspace 和移动端/窄屏。
- NFR-2：仅打开页面不得导致额外 agent 启动或恢复；资源行为必须保守。
- NFR-3：不得绕过现有跨窗口 ownership、睡眠/恢复、远程 host 和共享 Bot 权限边界。
- NFR-4：UI 必须遵循 open-claude-ui、Manta design tokens、现有 surface/scrollbar/keyboard/focus 规范，并覆盖亮暗主题。
- NFR-5：不得从 upstream 导入 UI、UX 或设计系统；upstream 只可作为业务逻辑参考。

## 6. 验收标准

- AC-1：使用 seeded/dev data 时，传统 SidebarNav 和 App Rail 都能进入 Bots 页面，旧弹窗不再出现。
- AC-2：桌面视口显示左侧完整 Bot 列表和右侧聊天区域；顶部 52px band 在分栏边界处呈现左右上下文。
- AC-3：窄屏视口先显示列表；选择聊天后进入详情；返回操作回到列表。
- AC-4：选择 Bot 行、具体聊天行和 group 行分别显示 Home chat、对应聊天和主 room；composer/transcript 完整挂载。
- AC-5：点击 worker workspace 行离开页面并打开普通 workspace。
- AC-6：当聊天由其他窗口拥有时，右侧显示 inline 占用状态和“前往该窗口”操作。
- AC-7：从页面内新建 Bot/group 成功后留在页面并选中新对象；打开失败显示现有错误和 Retry。
- AC-8：Back/Forward 在页面内选择历史中移动，退到最早位置后才离开页面。
- AC-9：输入框中第一次 Escape 只 blur；后续 Escape 先页面内后退，最后关闭页面。
- AC-10：无 Bot、未选择、加载中、离线、失败和不可用状态均有明确 inline 呈现。
- AC-11：亮暗主题截图符合 open-claude-ui 和 Manta tokens，无明显布局溢出、错位或对比度问题。
- AC-12：通过针对性的 lint、typecheck、相关逻辑测试和后台 CDP/fixtures 渲染验证；不要求真实 provider 产出一次回复作为本功能验收条件。

## 7. 成功指标

待定。当前没有可量化的使用率或性能指标；第一版以验收标准全部通过作为成功条件。

## 8. 范围外与风险

- 风险：真实 workspace/tab-backed projection 与页面内导航可能牵涉 workspace activation、tab ownership、导航历史和 window focus 的边界；对策是复用现有基础设施并保留 “Open workspace” 出口。
- 风险：完整 Bots 列表语义复杂；对策是复用现有列表行为而不是重写简化列表。
- 风险：窄屏两级导航和桌面分栏共享状态时可能出现返回语义歧义；对策是以页面内导航历史作为单一交互模型。
- 假设：shared request、group thread、side-chat 创建和 worker workspace 都沿用当前产品边界，第一版不扩展。

## 9. 待定事项

无阻塞 spec 的待定事项。成功指标暂未定义，但不阻塞第一版实现。

## 10. 修订记录

- 2026-12-19：根据用户对 Bots master-detail 页面的原始需求和三轮 grilling 确认创建初稿，并经用户确认批准；关联 issue <https://github.com/wukongnotnull/manta/issues/12>。
