# Manta 产品需求文档

Status: Confirmed  
Last updated: 2026-12-26

---

# 特性一：Bots master-detail 页面（已发布 v0.3.0）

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
- 2026-12-26：追加特性二「对话级停靠区」；特性一内容原样保留、标记已发布 v0.3.0。关联 issue 见特性二章节。

---

# 特性二：对话级停靠区（Dock Zones）

## 1. 背景与问题

Manta v0.3.0 的对话级侧边面板把 8 种工具 tab（变更/浏览器/移动端模拟器/文件/Markdown/终端/侧边聊天/后台任务）限制在聊天右侧的单一面板栏内，同一时刻只能看到一个工具。实际工作流需要并排使用多个工具：写代码时同时看终端输出和浏览器预览、对照 changes 和参考文件等。

已核实的事实：

- 真实 manta 侧边面板已接入全部 8 种 tab 类型（用户实机截图确认，launcher 在无 tab 时居中展示）。
- 当前面板 tab 只能在栏内左右重排，无法移出面板形成并排区域（已查 `NativeChatSidePanelTabButton.tsx` 确认）。
- 用户对目标布局的设计就是仓库内原型源码的实现：`prototype/manta-app/src/components/SidePanel.tsx` 为**固定五区 dock 模型**（Left/Right/Top/Bottom/Side panel），用户原话「我把对应用布局结构设计就是源码那样」。
- 工作区层已存在对话并排（tab-splits）和 tab 四方向移动能力；原型中 split view 下每个对话 pane 各自拥有一套完整的五区 dock。
- 嵌入式面板 tab 目前为 ephemeral 设计（持久化前剥离），与本需求的持久化要求存在架构冲突，关联 issue <https://github.com/wukongnotnull/manta/issues/52>。

## 2. 目标与非目标

### 目标

- 每个对话窗口内实现固定五区 dock：Left/Right/Top/Bottom 四个停靠区 + 现有侧边面板（Side panel 为默认区）。
- 面板 tab 可在五个 zone 之间移动，每个 zone 是独立的 tab 组。
- zone 布局按会话记忆、跨重启恢复；终端/浏览器等 tab 内容跨重启恢复。
- split view（对话并排）下每个对话 pane 各自拥有独立的一套 zones，行为以原型为准。

### 非目标

- 不做自由递归 tiling：zone 数量恒定为 5，位置固定，不可嵌套拆分、不可新增任意窗口。
- 第一版不做「Move to new window」（弹出独立 OS 窗口）。
- 第一版不做拖拽移动 tab，仅右键菜单「Move to」。
- 移动端保持现状，本特性为桌面能力。
- 不改变工作区层 tab-splits 的既有语义；不从 upstream 导入 UI/UX。

## 3. 用户与场景

- 作为 Manta 用户，我想把终端移到聊天底部、浏览器放在右侧，以便边聊边同时看命令输出和页面预览。
- 作为 Manta 用户，我想把同一个工具 tab 在不同位置之间搬动，以便按当前任务阶段调整布局，而不是关掉重开。
- 作为 Manta 用户，我想切到其他会话再切回来时布局原样恢复，以便每个会话保持自己的工作现场。
- 作为 Manta 用户，我想重启应用后布局和工具现场还在，以便中断后继续工作。
- 作为并排使用多个会话的用户，我想每个对话窗口有各自独立的工具布局，以便并行任务互不干扰。

## 4. 功能需求

### Must

- FR-DZ-1：对话窗口内必须提供固定五个 dock zone：Left、Right、Top、Bottom、Side panel；Side panel 是新建 tab 的默认归属区，位置与结构以 `prototype/manta-app` 为准（Top/Bottom 横向贯通，Left 在聊天区左侧，Side panel 与 Right 在聊天区右侧、Right 在最右）。
- FR-DZ-2：每个 zone 必须是独立 tab 组：有自己的 tab 条、active tab、关闭/关闭其他/关闭全部、重排，空 zone 必须收起不可见。
- FR-DZ-3：tab 右键菜单必须提供「Move to」子菜单，列出其余四个 zone，点击后该 tab 迁入目标 zone 并激活；移出后原 zone 若变空则收起。
- FR-DZ-4：沿用原型规则：侧边面板只剩唯一一个 tab 时，「Move to」不提供 Right 选项（避免视觉冗余）。
- FR-DZ-5：Left/Right/Side panel 区可横向拖拽调宽，Top/Bottom 区可纵向拖拽调高；支持键盘方向键微调、双击复位默认尺寸。
- FR-DZ-6：每个 zone 必须支持 expand（最大化填满聊天旁全部区域）与 restore。
- FR-DZ-7：zone 布局（哪些 tab 在哪个 zone、active tab、尺寸、expanded）必须**按会话记忆**：切换到其他会话再切回时，该会话的布局原样恢复。
- FR-DZ-8：重启应用后必须恢复 zone 布局与 tab：终端 tab 在原工作目录重新拉起 shell（不要求恢复已死进程），浏览器 tab 重开原 URL，其余类型按各自既有持久化语义恢复。
- FR-DZ-9：tab 在 zone 间移动时，其存活会话必须保持：终端进程不断、浏览器页面不重载、后台任务/侧边聊天状态不丢。
- FR-DZ-10：split view 下每个对话 pane 必须拥有各自独立的一套 zones，互不可见、互不干扰，行为以原型 `CodeSplitSessionPane` 为准。
- FR-DZ-11：8 种既有 tab 类型全部可在任意 zone 中使用，不限制类型与 zone 的组合。
- FR-DZ-12：无 tab 的 Side panel 必须保持现有 launcher 形态（居中列出可用类型）。

### Should

- FR-DZ-13：zone tab 条键盘可达，方向键切换 tab、Delete 关闭，对齐原型交互。
- FR-DZ-14：角落 zone（Top 优先、其次 Right、否则 Side panel）承载面板隐藏按钮，对齐原型 corner zone 规则。

### Could

- FR-DZ-15：后续可追加拖拽移动 tab（拖出面板、拖到 zone 边缘方向指示）。
- FR-DZ-16：后续可追加「Move to new window」。
- FR-DZ-17：后续可探索移动端折叠形态。

## 5. 非功能要求

- NFR-DZ-1：必须支持 macOS、Linux、Windows、远程 host 与 folder workspace；移动端保持现状不受影响。
- NFR-DZ-2：UI 必须遵循 open-claude-ui 与 Manta design tokens，覆盖亮暗主题；不从 upstream 导入 UI/UX。
- NFR-DZ-3：zone 布局记忆与持久化不得泄漏到其他会话/窗口；多窗口下同一会话的布局所有权规则沿用现有会话 ownership 语义。
- NFR-DZ-4：布局记忆的读写不得阻塞聊天渲染路径；恢复失败时降级为默认空布局，不得让会话打不开。
- NFR-DZ-5：本特性落地应顺势消解 issue #52 的嵌入式 tab 布局写入债务，或明确与其迁移方向兼容，不得新增绕过布局所有权的写入。

## 6. 验收标准

- AC-DZ-1：在对话中新建两个以上工具 tab，右键「Move to Right」后，目标 tab 出现在聊天右侧独立区域，源 zone 剩余 tab 不受影响。
- AC-DZ-2：分别把 tab 移入 Left/Right/Top/Bottom，布局结构与原型一致；空 zone 不可见。
- AC-DZ-3：拖拽调整各 zone 尺寸、双击复位、键盘微调均生效；expand 后 restore 回到原尺寸。
- AC-DZ-4：移动终端 tab 到另一 zone 后，终端内正在运行的进程不中断、输出连续；移动浏览器 tab 后页面不重载。
- AC-DZ-5：在会话 A 摆好布局，切到会话 B 再切回，A 的布局原样恢复；B 的布局与 A 互不影响。
- AC-DZ-6：重启应用后，zone 布局、终端 tab（重新拉起的 shell 与原工作目录）、浏览器 tab（原 URL）恢复。
- AC-DZ-7：对话并排（split view）时，两个 pane 各自独立移动/调整 zones，互不干扰。
- AC-DZ-8：侧边面板仅剩一个 tab 时其「Move to」无 Right 选项；有两个以上时可移到 Right。
- AC-DZ-9：亮暗主题截图符合设计系统，无明显溢出、错位或对比度问题。
- AC-DZ-10：通过针对性 lint、typecheck、相关逻辑测试与后台 CDP 渲染验证。

## 7. 成功指标

待定。第一版以验收标准全部通过作为成功条件。

## 8. 范围外与风险

- 风险：持久化要求与现有 ephemeral 嵌入式 tab 语义冲突，牵涉 issue #52 的布局所有权架构迁移；对策是把本特性与该迁移一并规划，spec 中明确归属模型后再动工。
- 风险：终端/浏览器 tab 的跨 zone 移动涉及渲染容器迁移，可能出现 PTY 重连、WebGL 上下文丢失；对策是移动时保持宿主进程不重启，仅迁移视图挂载点。
- 风险：与工作区 tab-splits 的嵌套（对话并排 + 每 pane 内 zones）布局复杂度高；对策是严格以原型的行为边界为准，不做超原型能力。
- 假设：用户确认的四个决策——按会话记忆、重启恢复、8 种 tab 已接入、split view 按原型——为最终方向。

## 9. 待定事项

无阻塞 spec 的待定事项。成功指标暂未定义，但不阻塞第一版实现。

## 10. 修订记录

- 2026-12-26：根据用户「应用布局结构设计就是原型源码那样」的确认及四个语义决策（按会话记忆/重启恢复/8 种 tab 已接入/split view 按原型）创建初稿；证据来源 `prototype/manta-app/src/components/SidePanel.tsx`、`App.tsx`、`CodeSplitSessionPane.tsx` 与真实 manta 面板实机截图。同日经用户确认批准。
- 2026-12-30：`prototype/manta-app` 已从仓库删除，原型改由 manta-ui 的 `examples/manta-desktop-prototype` 维护；本文引用的原版源码见提交 `da4aafd1795`。
