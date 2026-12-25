import type {
  AppSettingsState,
  ArtifactRecord,
  BotItem,
  ChatSession,
  CodeFolderGroup,
  MessageNode,
  PluginItem,
  ProjectItem,
  ScheduledTaskItem,
} from "../types";

export const APP_VERSION_LABEL = "0.48.0";

export const DEFAULT_USER = {
  name: "Wukong",
  initials: "W",
  email: "wukong@manta.local",
  plan: "Pro",
};

export const INITIAL_SETTINGS: AppSettingsState = {
  theme: "light",
  interfaceFont: "Default · System",
  responseFont: "default",
  transcriptWidth: "narrow",
  zoom: "100%",
  motion: "System",
  contrast: "System",
  popups: "Auto-dismiss",
  virtualization: true,
  scrollToBottomOnSend: true,
  singleKeyShortcuts: true,
  lightCodeTheme: "Manta Light",
  darkCodeTheme: "Manta Dark",
  codeFontFamily: "JetBrains Mono",
  codeFontSize: "Default · 13 px",
  switchModelsOnFlag: false,
  soundEnabled: false,
  windowActiveOverride: true,
  autoMemory: true,
  outputStyle: "Default",
  branchPrefix: "user",
  defaultTranscriptView: "normal",
  dynamicWorkflows: true,
  promptSuggestions: true,
  summaryAndNextSteps: true,
  unrelatedTaskBehavior: "Ask me",
  switchModelsInCode: false,
  autoFixPRs: false,
  autoArchiveAfterPR: false,
  builtInBrowser: true,
  autoOpenWrittenFiles: false,
  keepCookies: "Until quit",
  allowBypassPermissions: false,
  archiveInactive: "Never",
  worktreeLocation: "Inside project",
  strictSandbox: false,
  keepAwakeForCode: "While working",
  runOnStartup: false,
  messageAnywhereShortcut: "Tap Option twice",
  showInMenuBar: true,
  keepComputerAwake: false,
  pauseDownloadsLowData: true,
  askWhereToSaveDownloads: false,
  storageFolder: "~/Manta",
};

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: "proj-release-docs",
    name: "Manta 发布与文档",
    folderPath: "~/orca/manta-docs",
    updatedLabel: "12 月 20 日",
    pinned: true,
    description:
      "发布说明写作规范、上游同步流程与 golden journeys 覆盖清单。",
    customInstructions:
      "发布说明必须是具体的、面向用户的条目，永远不能只留一个 Full Changelog 对比链接。引用 manta-release.yml 的回退行为。",
    files: [
      {
        id: "pf-1",
        name: "release-notes-template.md",
        kind: "md",
        sizeLabel: "6 KB",
      },
      {
        id: "pf-2",
        name: "upstream-sync.md",
        kind: "md",
        sizeLabel: "14 KB",
      },
    ],
  },
  {
    id: "proj-ui-redesign",
    name: "桌面端界面重设计",
    folderPath: "~/orca/workspaces/manta/manta-desktop",
    updatedLabel: "12 月 18 日",
    pinned: false,
    description: "open-claude-ui 令牌约束下的 shell、会话与审批流重设计笔记。",
    customInstructions:
      "所有视觉取值必须引用 main.css 中的语义令牌，不发明新色值。UI 变更先出原型再实施。",
    files: [
      {
        id: "pf-3",
        name: "styleguide-notes.md",
        kind: "md",
        sizeLabel: "11 KB",
      },
    ],
  },
];

export const INITIAL_CODE_FOLDERS: CodeFolderGroup[] = [
  {
    id: "folder-manta-desktop",
    name: "manta-desktop",
    path: "~/orca/workspaces/manta/manta-desktop",
    branch: "main",
    collapsed: false,
  },
  {
    id: "folder-orca-mobile",
    name: "orca-mobile",
    path: "~/orca/orca-mobile",
    branch: "main",
    collapsed: false,
  },
  {
    id: "folder-manta-docs",
    name: "manta-docs",
    path: "~/orca/manta-docs",
    branch: "main",
    collapsed: true,
  },
  {
    id: "folder-devbox-eu",
    name: "manta-desktop · devbox-eu",
    path: "devbox-eu:~/work/manta-desktop",
    branch: "main",
    collapsed: false,
  },
];

export const INITIAL_BOTS: BotItem[] = [
  { id: "bot-bot1", name: "bot1", agent: "antigravity" },
  { id: "bot-bot2", name: "bot2", agent: "devin" },
];

export const INITIAL_SESSIONS: ChatSession[] = [
  // ---- Chat mode sessions ----
  {
    id: "chat-release-notes",
    mode: "claude",
    title: "v0.48 发布说明润色",
    summary: "把功能性条目改写成用户能感知的收益，并补全修复清单。",
    projectId: "proj-release-docs",
    updatedAt: "12 月 22 日 21:14",
    nodes: {
      "rn-1": {
        id: "rn-1",
        parentId: null,
        role: "user",
        content: "这是 v0.48 的发布说明草稿，帮我润色。要求：具体、面向用户，不能只列 commit。",
        timestamp: "12 月 22 日 21:10",
      },
      "rn-2": {
        id: "rn-2",
        parentId: "rn-1",
        role: "assistant",
        content: `整体结构已经很接近发布标准了，我按「用户能感知到什么」重写了三条亮点：

- **并行 agent 仪表盘**——原来写的是「新增 dashboard 页面」。改成：一眼看清哪些 agent 在等你批准、哪些还在跑、哪些可以审查，不必再逐个 workspace 点开。
- **移动端配对**——原来写的是「支持 mobile pairing」。改成：离开工位时 agent 不再停摆，手机上可以直接批准权限和回答问题。
- **自动化提升为一级页面**——定时和事件触发的 agent 从设置深处挪到导航栏，每条自动化直接显示上次运行结果。

\`\`\`markdown
## 修复
- 侧栏在高密度下的文本截断
- 分屏分隔线在缩放后的抓取区域偏移
\`\`\`

修复清单建议保留技术原文——这部分的读者是想确认「我遇到的问题修没修」的人，精确比通俗更重要。`,
        timestamp: "12 月 22 日 21:14",
      },
    },
    childrenByParent: { __root__: ["rn-1"], "rn-1": ["rn-2"] },
    activeChildByParent: { __root__: "rn-1", "rn-1": "rn-2" },
  },
  {
    id: "chat-upstream-sync",
    mode: "claude",
    title: "上游同步的冲突策略",
    summary: "讨论 stablyai/orca 合并时业务逻辑与 UI 变更的拆分原则。",
    projectId: "proj-ui-redesign",
    updatedAt: "12 月 20 日 16:40",
    nodes: {
      "us-1": {
        id: "us-1",
        parentId: null,
        role: "user",
        content: "上游这周改了 terminal 的重连逻辑，但混在一起重写了整个 tab 条的样式。这种 commit 怎么同步？",
        timestamp: "12 月 20 日 16:37",
      },
      "us-2": {
        id: "us-2",
        parentId: "us-1",
        role: "assistant",
        content: `按 AGENTS.md 的上游同步规则，这种情况要**只抽业务逻辑**：

1. **重连逻辑**（terminal-rendering、重试退避、SSH 重连）属于业务逻辑，照单全收；
2. **tab 条样式重写**属于 presentation，整个丢弃，保留 manta 现有的 pill 标签与 strip 布局；
3. 如果逻辑和样式在同一个文件里纠缠（比如重连状态的指示灯 UI），抽逻辑后按 manta 的设计系统重写指示器，不要直接搬上游的 JSX。

另外记得品牌替换：\`orca\` → \`manta\`、\`Orca\` → \`Manta\`、\`ORCA\` → \`MANTA\`，这类字符串经常藏在上游的错误提示里。

要我现在扫一遍上游这周的分叉提交，按「逻辑 / 样式 / 混合」三类列个清单吗？`,
        timestamp: "12 月 20 日 16:40",
      },
    },
    childrenByParent: { __root__: ["us-1"], "us-1": ["us-2"] },
    activeChildByParent: { __root__: "us-1", "us-1": "us-2" },
  },
  {
    id: "chat-mobile-pairing",
    mode: "claude",
    title: "移动配对的审批卡片设计",
    summary: "确认手机端审批卡与桌面端保持同一视觉语言的方案。",
    updatedAt: "12 月 18 日 11:02",
    nodes: {
      "mp-1": {
        id: "mp-1",
        parentId: null,
        role: "user",
        content: "手机端的批准/拒绝按钮要不要和桌面端审批卡长得一样？",
        timestamp: "12 月 18 日 10:58",
      },
      "mp-2": {
        id: "mp-2",
        parentId: "mp-1",
        role: "assistant",
        content: "要。审批是跨端一致性收益最高的组件：用户在桌面端学会的形状，在手机上应该零成本迁移。保持同一个 Clay 描边卡片 + 一个主按钮的结构，手机端只是把按钮行改成全宽堆叠。",
        timestamp: "12 月 18 日 11:02",
      },
    },
    childrenByParent: { __root__: ["mp-1"], "mp-1": ["mp-2"] },
    activeChildByParent: { __root__: "mp-1", "mp-1": "mp-2" },
  },

  // ---- Code mode sessions, grouped by folder ----
  {
    id: "code-dependency-audit",
    mode: "code",
    title: "dependency-audit",
    summary: "等待批准：pnpm update semver@7.5.4 并重新安装依赖",
    folderId: "folder-manta-desktop",
    branch: "user/dependency-audit",
    environment: "Local",
    unread: true,
    keepAwake: true,
    updatedAt: "1 分钟前",
    nodes: {
      "da-1": {
        id: "da-1",
        parentId: null,
        role: "user",
        content: "分析一下 pnpm audit 的结果，告诉我哪些必须马上修、哪些可以等，然后给我一个修复计划。",
        timestamp: "13:58",
      },
      "da-2": {
        id: "da-2",
        parentId: "da-1",
        role: "assistant",
        content: `三个 high 里有**两个需要马上处理**，一个可以等：

- \`lodash.template\` — 原型链污染，只在打包工具链里触达，运行时不受影响，**可以等**下一个 electron-updater 大版本。
- \`semver\` ReDoS — \`simple-git\` 解析用户输入时会经过，**必须修**，升级到 7.5.4 即可。
- \`tar\` — node-gyp 只在编译原生模块时使用，但它可以任意写文件，**建议修**。

\`\`\`bash
pnpm update semver@7.5.4 && pnpm install
\`\`\`

修复计划分两步：先升级 \`semver\` 并验证 git 相关测试，再处理 \`tar\`。两步都需要安装依赖，第二步会重建原生模块。`,
        timestamp: "14:02",
      },
      "da-3": {
        id: "da-3",
        parentId: "da-2",
        role: "system-notice",
        content: "等待批准：运行 pnpm update semver@7.5.4 并重新安装依赖（步骤 1/2）",
        timestamp: "14:02",
      },
    },
    childrenByParent: { __root__: ["da-1"], "da-1": ["da-2"], "da-2": ["da-3"] },
    activeChildByParent: { __root__: "da-1", "da-1": "da-2", "da-2": "da-3" },
  },
  {
    id: "code-update-lockfile",
    mode: "code",
    title: "update-lockfile",
    summary: "正在运行 pnpm install 并验证类型检查…",
    folderId: "folder-manta-desktop",
    branch: "user/update-lockfile",
    environment: "Local",
    updatedAt: "1 分钟前",
    nodes: {
      "ul-1": {
        id: "ul-1",
        parentId: null,
        role: "user",
        content: "把 lockfile 更新到最新，然后跑一遍 tc:node 确认没有类型回归。",
        timestamp: "13:41",
      },
      "ul-2": {
        id: "ul-2",
        parentId: "ul-1",
        role: "assistant",
        content: `正在执行，目前进展：

\`\`\`bash
pnpm update --latest   # ✓ 完成，47 个包升级
pnpm install           # 运行中…
\`\`\`

装完后我会跑 \`pnpm tc:node\`（不会用裸 tsc），如果有类型错误会先判断是升级导致还是已有问题。`,
        timestamp: "13:47",
        isStreaming: true,
      },
    },
    childrenByParent: { __root__: ["ul-1"], "ul-1": ["ul-2"] },
    activeChildByParent: { __root__: "ul-1", "ul-1": "ul-2" },
  },
  {
    id: "code-release-notes",
    mode: "code",
    title: "release-notes",
    summary: "v0.48 发布说明草稿完成，+128 −43，等待审查",
    folderId: "folder-manta-desktop",
    branch: "user/release-notes",
    environment: "Local",
    prBadge: { label: "PR #483", merged: false },
    updatedAt: "30 分钟前",
    nodes: {
      "rl-1": {
        id: "rl-1",
        parentId: null,
        role: "user",
        content: "起草 v0.48 的发布说明，覆盖仪表盘、移动配对和自动化页面三个亮点。",
        timestamp: "13:20",
      },
      "rl-2": {
        id: "rl-2",
        parentId: "rl-1",
        role: "assistant",
        content: `草稿完成，已提交到 \`user/release-notes\` 并开了 PR #483：

- **docs/release-notes.md** +86 −12：三个亮点按用户收益重写，修复清单保留技术原文
- **CHANGELOG.md** +30 −4：同步条目
- **manta-release.yml** +10 −25：去掉了 bare compare link 的回退路径

等你审查 diff，有两处措辞我标了注释想听你的意见。`,
        timestamp: "13:32",
      },
    },
    childrenByParent: { __root__: ["rl-1"], "rl-1": ["rl-2"] },
    activeChildByParent: { __root__: "rl-1", "rl-1": "rl-2" },
  },
  {
    id: "code-fix-flaky-e2e",
    mode: "code",
    title: "fix-flaky-e2e",
    summary: "第 3 次重跑 golden-journeys/auth，对比 trace 差异…",
    folderId: "folder-manta-desktop",
    branch: "user/fix-flaky-e2e",
    environment: "Local",
    updatedAt: "8 分钟前",
    nodes: {
      "ff-1": {
        id: "ff-1",
        parentId: null,
        role: "user",
        content: "golden-journeys/auth 在 CI 上大概 20% 概率失败，本地跑不出来。查一下根本原因。",
        timestamp: "12:50",
      },
      "ff-2": {
        id: "ff-2",
        parentId: "ff-1",
        role: "assistant",
        content: `对比了 3 次失败 trace 和 5 次成功 trace，差异锁定在登录后的第一次 rail 渲染：

失败的 trace 里 \`app-rail-list-state\` 在 worktree 列表还没 resolve 时就渲染了空态，测试此时点击了「第一个 workspace」— 点到了空态占位。这解释了为什么本地复现不了：本地缓存让列表 resolve 足够快。

修复方向是让测试等 rail 的稳定选择器，而不是给应用加延时。我再跑两次确认后给你 patch。`,
        timestamp: "13:05",
        isStreaming: true,
      },
    },
    childrenByParent: { __root__: ["ff-1"], "ff-1": ["ff-2"] },
    activeChildByParent: { __root__: "ff-1", "ff-1": "ff-2" },
  },
  {
    id: "code-bump-electron",
    mode: "code",
    title: "bump-electron-33",
    summary: "PR #482 已合并 · CI 全部通过",
    folderId: "folder-manta-desktop",
    branch: "user/bump-electron-33",
    environment: "Local",
    prBadge: { label: "Merged", merged: true },
    archived: true,
    updatedAt: "2 小时前",
    nodes: {
      "be-1": {
        id: "be-1",
        parentId: null,
        role: "user",
        content: "升级 Electron 到 33，注意 breaking changes 里的 spellcheck API 变动。",
        timestamp: "09:12",
      },
      "be-2": {
        id: "be-2",
        parentId: "be-1",
        role: "assistant",
        content: "升级完成。spellcheck 的 `ses.setSpellCheckerEnabled` 迁移已处理，另外两个 deprecated API 在 manta 里没有使用。CI 全绿，PR #482 已合并。",
        timestamp: "10:48",
      },
    },
    childrenByParent: { __root__: ["be-1"], "be-1": ["be-2"] },
    activeChildByParent: { __root__: "be-1", "be-1": "be-2" },
  },
  {
    id: "code-migrate-auth",
    mode: "code",
    title: "migrate-auth-flow",
    summary: "提问：OAuth 回调应该用系统浏览器还是内嵌 webview？",
    folderId: "folder-orca-mobile",
    branch: "user/migrate-auth-flow",
    environment: "Local",
    unread: true,
    updatedAt: "14 分钟前",
    nodes: {
      "ma-1": {
        id: "ma-1",
        parentId: null,
        role: "user",
        content: "把登录迁移到新的 OAuth flow，参考桌面端的实现。",
        timestamp: "13:30",
      },
      "ma-2": {
        id: "ma-2",
        parentId: "ma-1",
        role: "assistant",
        content: `迁移到一半有个分叉需要你决定：

桌面端用的是系统浏览器回调（自定义 scheme 唤起）。移动端有两个选择：

1. **系统浏览器（ASWebAuthenticationSession）**——和桌面端行为一致，session cookie 共享，但要跳出 app；
2. **内嵌 webview**——不打断上下文，但 cookie 隔离，且 Google 的 OAuth 政策禁止内嵌 webview 登录。

考虑到 Google 登录是必需支持的 provider，我倾向方案 1。你确认一下？`,
        timestamp: "13:46",
      },
    },
    childrenByParent: { __root__: ["ma-1"], "ma-1": ["ma-2"] },
    activeChildByParent: { __root__: "ma-1", "ma-1": "ma-2" },
  },
  {
    id: "code-docs-translation",
    mode: "code",
    title: "docs-translation",
    summary: "翻译 STYLEGUIDE.md 第 3 节 · 82%",
    folderId: "folder-manta-docs",
    branch: "user/docs-translation",
    environment: "Local",
    updatedAt: "31 分钟前",
    nodes: {
      "dt-1": {
        id: "dt-1",
        parentId: null,
        role: "user",
        content: "把 STYLEGUIDE.md 翻译成中文，令牌名和类名保留英文原文。",
        timestamp: "12:30",
      },
      "dt-2": {
        id: "dt-2",
        parentId: "dt-1",
        role: "assistant",
        content: "已完成第 1、2 节，正在翻第 3 节「Groups, pill tabs, and pane cards」。`--split-divider` 这类令牌名和 `PaneCard` 类名都保留原文，只翻叙述部分。",
        timestamp: "13:15",
        isStreaming: true,
      },
    },
    childrenByParent: { __root__: ["dt-1"], "dt-1": ["dt-2"] },
    activeChildByParent: { __root__: "dt-1", "dt-1": "dt-2" },
  },
  {
    id: "code-nightly-review",
    mode: "code",
    title: "nightly-review",
    summary: "Bot · 过去 24h 的 14 个提交中发现 2 个潜在问题",
    folderId: "folder-devbox-eu",
    branch: "bots/nightly-review",
    environment: "Cloud",
    updatedAt: "2 小时前",
    nodes: {
      "nr-1": {
        id: "nr-1",
        parentId: null,
        role: "system-notice",
        content: "由自动化「每晚代码审查」于 02:00 触发",
        timestamp: "02:00",
      },
      "nr-2": {
        id: "nr-2",
        parentId: "nr-1",
        role: "assistant",
        content: `审查了 main 过去 24 小时的 14 个提交，2 个潜在问题：

1. **\`a3f8912\`** — sidebar 虚拟滚动的 key 用了 index 而不是 worktree id，列表重排时可能复用错误的 DOM；
2. **\`c77d204\`** — 新增的 SSH 重连没有在失败路径里释放锁，极端情况下会卡住后续重连。

两个问题都不紧急但值得修。要我为每个问题开独立的修复工作区吗？`,
        timestamp: "02:11",
      },
    },
    childrenByParent: { __root__: ["nr-1"], "nr-1": ["nr-2"] },
    activeChildByParent: { __root__: "nr-1", "nr-1": "nr-2" },
  },
  {
    id: "code-upstream-scan",
    mode: "code",
    title: "upstream-sync-scan",
    summary: "扫描上游分叉提交，按逻辑/样式/混合分类",
    folderId: "folder-devbox-eu",
    branch: "user/upstream-sync-scan",
    environment: "Cloud",
    updatedAt: "昨天",
    nodes: {
      "us1-1": {
        id: "us1-1",
        parentId: null,
        role: "user",
        content: "扫一遍 stablyai/orca 这周领先于我们的提交，按业务逻辑/样式/混合分类。",
        timestamp: "昨天 15:02",
      },
      "us1-2": {
        id: "us1-2",
        parentId: "us1-1",
        role: "assistant",
        content: `23 个提交分类完毕：**纯逻辑 12 个**（可直接同步）、**纯样式 7 个**（跳过）、**混合 4 个**（需要拆分）。混合的 4 个里 terminal 重连那个最大，估计拆出来约 400 行逻辑。清单已写到 \`upstream-sync-plan.md\`。`,
        timestamp: "昨天 15:20",
      },
    },
    childrenByParent: { __root__: ["us1-1"], "us1-1": ["us1-2"] },
    activeChildByParent: { __root__: "us1-1", "us1-1": "us1-2" },
  },
  {
    id: "bot-chat-bot1-home",
    mode: "code",
    title: "Home",
    summary: "你好！你想让我先帮你处理什么事？",
    botId: "bot-bot1",
    updatedAt: "今天 09:20",
    nodes: {
      "b1-1": {
        id: "b1-1",
        parentId: null,
        role: "user",
        content: "你好",
        timestamp: "今天 09:20",
      },
      "b1-2": {
        id: "b1-2",
        parentId: "b1-1",
        role: "assistant",
        content: "你好！你想让我先帮你处理什么事？",
        timestamp: "今天 09:20",
      },
    },
    childrenByParent: { __root__: ["b1-1"], "b1-1": ["b1-2"] },
    activeChildByParent: { __root__: "b1-1", "b1-1": "b1-2" },
  },
  {
    id: "bot-chat-bot1-team",
    mode: "code",
    title: "bot team1",
    summary: "协调多个 bot 的分工与回复节奏。",
    botId: "bot-bot1",
    updatedAt: "昨天 18:42",
    nodes: {
      "bt1-1": {
        id: "bt1-1",
        parentId: null,
        role: "assistant",
        content: "我会把任务拆给合适的 bot，并在需要你做决定时汇总到这里。",
        timestamp: "昨天 18:42",
      },
    },
    childrenByParent: { __root__: ["bt1-1"] },
    activeChildByParent: { __root__: "bt1-1" },
  },
  {
    id: "bot-chat-bot2-home",
    mode: "code",
    title: "Home",
    summary: "Hi! What should I start on?",
    botId: "bot-bot2",
    updatedAt: "今天 10:05",
    nodes: {
      "b2-1": {
        id: "b2-1",
        parentId: null,
        role: "user",
        content: "Getting set up",
        timestamp: "今天 10:05",
      },
      "b2-2": {
        id: "b2-2",
        parentId: "b2-1",
        role: "assistant",
        content: "Hi! What should I start on?",
        timestamp: "今天 10:05",
      },
    },
    childrenByParent: { __root__: ["b2-1"], "b2-1": ["b2-2"] },
    activeChildByParent: { __root__: "b2-1", "b2-1": "b2-2" },
  },
];


export const INITIAL_ARTIFACTS: ArtifactRecord[] = [
  {
    id: "art-audit-report",
    title: "audit-report.md",
    kind: "document",
    updatedAt: "今天 14:02",
    sessionTitle: "dependency-audit",
    previewText: "3 个 high 漏洞的分级处置建议：semver 必须修、tar 建议修、lodash.template 可等…",
  },
  {
    id: "art-release-draft",
    title: "release-notes-v0.48.md",
    kind: "document",
    updatedAt: "今天 13:32",
    sessionTitle: "release-notes",
    previewText: "## 亮点 — 并行 agent 仪表盘 / 移动端配对 / 自动化一级页面 …",
  },
  {
    id: "art-upstream-plan",
    title: "upstream-sync-plan.md",
    kind: "document",
    updatedAt: "昨天 15:20",
    sessionTitle: "upstream-sync-scan",
    previewText: "23 个上游提交的分类清单：纯逻辑 12 / 纯样式 7 / 混合 4 …",
  },
];

export const SCHEDULED_TEMPLATES: ScheduledTaskItem[] = [
  {
    id: "tpl-nightly-review",
    title: "每晚代码审查",
    description: "审查 main 过去 24 小时的提交，在 nightly-review 工作区运行并出报告。",
    schedule: "每天 02:00",
    icon: "binoculars",
    isTemplate: true,
  },
  {
    id: "tpl-weekly-deps",
    title: "依赖每周更新",
    description: "pnpm update --latest 后跑 check:changed，失败则自动开修复工作区。",
    schedule: "每周一 09:00",
    icon: "list-checks",
    isTemplate: true,
  },
  {
    id: "tpl-issue-triage",
    title: "Issue 自动分类",
    description: "GitHub webhook 触发：新 issue 打标签、估工作量、指派给合适的 bot。",
    schedule: "事件触发",
    icon: "envelope-open",
    isTemplate: true,
  },
  {
    id: "tpl-pr-cleanup",
    title: "PR 合并后清理工作区",
    description: "PR 合并后归档关联 worktree、删除远程分支并释放磁盘。",
    schedule: "事件触发",
    icon: "calendar-blank",
    isTemplate: true,
  },
  {
    id: "tpl-morning-briefing",
    title: "晨间简报",
    description: "汇总隔夜 agent 的进展、待批准事项与 CI 状态，8:30 推到活动收件箱。",
    schedule: "工作日 08:30",
    icon: "sun-horizon",
    isTemplate: true,
  },
  {
    id: "tpl-upstream-watch",
    title: "上游动向监控",
    description: "每周扫描 stablyai/orca 的新提交，按逻辑/样式/混合分类出简报。",
    schedule: "每周五 16:00",
    icon: "lightbulb",
    isTemplate: true,
  },
];


export const INITIAL_SCHEDULED: ScheduledTaskItem[] = [
  {
    id: "sched-nightly-review",
    title: "每晚代码审查",
    description: "审查 main 过去 24 小时的提交，在 nightly-review 工作区运行并出报告。",
    schedule: "每天 02:00",
    icon: "binoculars",
    enabled: true,
  },
  {
    id: "sched-weekly-deps",
    title: "依赖每周更新",
    description: "pnpm update --latest 后跑 check:changed，上次运行失败 · 查看日志。",
    schedule: "每周一 09:00",
    icon: "list-checks",
    enabled: true,
  },
  {
    id: "sched-pr-cleanup",
    title: "PR 合并后清理工作区",
    description: "PR 合并后归档关联 worktree、删除远程分支并释放磁盘。",
    schedule: "事件触发",
    icon: "calendar-blank",
    enabled: false,
  },
];

export const INITIAL_PLUGINS: PluginItem[] = [
  {
    id: "plg-github-themes",
    pluginKey: "stablyai.orca-github-vscode-theme",
    name: "GitHub Themes for Orca",
    publisher: "stablyai",
    version: "1.0.0",
    description:
      "GitHub's own VS Code themes: Light Default, Dark Default, Dark Dimmed and the high-contrast variants.",
    installState: "installed",
    source: "official",
    categories: ["themes"],
    execution: "data",
    installCount: 234,
    bundled: true,
    themePreview: [
      {
        label: "GitHub Dark Default",
        base: "dark",
        background: "#0d1117",
        foreground: "#e6edf3",
        accent: "#238636",
        surface: "#010409",
      },
      {
        label: "GitHub Light Default",
        base: "light",
        background: "#ffffff",
        foreground: "#1f2328",
        accent: "#1f883d",
        surface: "#f6f8fa",
      },
      {
        label: "GitHub Dark Dimmed",
        base: "dark",
        background: "#22272e",
        foreground: "#adbac7",
        accent: "#347d39",
        surface: "#1c2128",
      },
    ],
  },
  {
    id: "plg-git-log",
    pluginKey: "emamalet.git-log",
    name: "Git Log",
    publisher: "emamalet",
    version: "0.3.1",
    description:
      "Git log: commit graph, branches, filters, details and file diffs, with multi-select squash, fixup, drop, reword, interactive rebase, cherry-pick, revert and reset from a right-click menu.",
    installState: "installed",
    source: "community",
    categories: ["panels", "commands"],
    execution: "trusted-worker",
    capabilities: ["workspace:read", "workspace:write", "settings:own"],
    installCount: 692,
    updatedAt: "2026-11-16T15:48:16+01:00",
    repository: "https://github.com/emamalet/orca-git-log-panel",
  },
  {
    id: "plg-ayu",
    pluginKey: "stablyai.orca-ayu-theme",
    name: "Ayu for Orca",
    publisher: "stablyai",
    version: "1.0.0",
    description:
      "Simple, bright and elegant: Ayu Light, Mirage and Dark app themes with matching code and terminal colors.",
    installState: "available",
    source: "official",
    categories: ["themes"],
    execution: "data",
    installCount: 28903,
    themePreview: [
      {
        label: "Ayu Mirage",
        base: "dark",
        background: "#242936",
        foreground: "#cccac2",
        accent: "#ffcc66",
        surface: "#1f2430",
      },
      {
        label: "Ayu Light",
        base: "light",
        background: "#fcfcfc",
        foreground: "#5c6166",
        accent: "#f29718",
        surface: "#f8f9fa",
      },
      {
        label: "Ayu Dark",
        base: "dark",
        background: "#10141c",
        foreground: "#bfbdb6",
        accent: "#e6b450",
        surface: "#0d1017",
      },
    ],
  },
  {
    id: "plg-excalidraw",
    pluginKey: "stablyai.orca-excalidraw",
    name: "Excalidraw",
    publisher: "stablyai",
    version: "2.6.0",
    description:
      "Draw and edit Excalidraw diagrams, Obsidian .excalidraw.md notes, and .excalidraw.svg and .excalidraw.png images in Orca.",
    installState: "available",
    source: "official",
    categories: ["editors"],
    execution: "sandboxed-ui",
    installCount: 19898,
  },
  {
    id: "plg-docx",
    pluginKey: "stablyai.orca-docx",
    name: "Word Document Viewer",
    publisher: "stablyai",
    version: "2.0.1",
    description:
      "Read Word (.docx) documents in Orca: page layout, find, tracked changes, comments, links and zoom.",
    installState: "available",
    source: "official",
    categories: ["editors"],
    execution: "sandboxed-ui",
    installCount: 14250,
  },
  {
    id: "plg-material-icons",
    pluginKey: "stablyai.orca-material-icons",
    name: "Material Icon Theme for Orca",
    publisher: "stablyai",
    version: "1.2.0",
    description:
      "Colorful Material file icons for about 450 file types and names, with a variant for light themes.",
    installState: "available",
    source: "official",
    categories: ["icons"],
    execution: "data",
    installCount: 12557,
  },
  {
    id: "plg-spreadsheet",
    pluginKey: "stablyai.orca-spreadsheet",
    name: "Spreadsheet",
    publisher: "stablyai",
    version: "2.0.2",
    description:
      "Open and edit Excel and OpenDocument spreadsheets in Orca's editor: cells, formulas, rows and columns, with undo. Saves .xlsx, .xlsm and .ods in place, keeping their formatting.",
    installState: "available",
    source: "official",
    categories: ["editors"],
    execution: "sandboxed-ui",
    installCount: 12182,
  },
  {
    id: "plg-fleet-monitor",
    pluginKey: "mswdev.fleet-monitor",
    name: "Fleet Monitor",
    publisher: "mswdev",
    version: "1.6.1",
    description:
      "System monitor for Orca: live CPU usage, per-core load and memory usage (RAM, swap, memory pressure) for this computer and all your paired remote servers.",
    installState: "available",
    source: "community",
    categories: ["panels", "commands"],
    execution: "trusted-worker",
    capabilities: ["settings:own", "notifications:show"],
    installCount: 8143,
    updatedAt: "2026-12-09T17:46:20-07:00",
    repository: "https://github.com/mswdev/orca-fleet-monitor",
  },
  {
    id: "plg-activity-monitor",
    pluginKey: "aamonnaig4.activity-monitor",
    name: "Activity Monitor",
    publisher: "aamonnaig4",
    version: "1.0.0",
    description:
      "Live CPU cores, memory, network, disk, GPU and processes in Orca's sidebar, with a health strip that warns before your computer locks up.",
    installState: "available",
    source: "community",
    categories: ["panels"],
    execution: "trusted-worker",
    capabilities: ["notifications:show", "agent:read", "terminal:send"],
    installCount: 5786,
    updatedAt: "2026-11-06T17:04:05-06:00",
    repository: "https://github.com/aamonnaig4/orca-plugins",
  },
  {
    id: "plg-skill-usage",
    pluginKey: "brodesigns.skill-usage",
    name: "Skill Usage",
    publisher: "brodesigns",
    version: "1.1.0",
    description:
      "See which skills, MCP servers, agents and plugins of Claude Code, Codex and Gemini you really use, per project, and what the unused ones cost in context tokens.",
    installState: "available",
    source: "community",
    categories: ["panels", "integrations"],
    execution: "trusted-worker",
    capabilities: ["storage:own", "agent:read", "workspace:read"],
    installCount: 4171,
    updatedAt: "2026-11-18T16:06:43+02:00",
    repository: "https://github.com/brodesigns/orca-skill-usage",
  },
  {
    id: "plg-zh-cn",
    pluginKey: "jiaonang.zh-cn",
    name: "简体中文",
    publisher: "jiaonang",
    version: "1.0.0",
    description:
      "完整的简体中文界面语言包：补全 Orca 内置中文缺失的条目，并统一 agent、tab 等术语的译法。",
    installState: "available",
    source: "community",
    categories: ["language-packs"],
    execution: "data",
    installCount: 3533,
    updatedAt: "2026-11-25T15:04:17+08:00",
    repository: "https://github.com/jiaonang/orca-chinese",
  },
  {
    id: "plg-gleam",
    pluginKey: "stablyai.orca-gleam",
    name: "Gleam Language",
    publisher: "stablyai",
    version: "1.0.0",
    description: "Syntax highlighting, comment toggling and bracket matching for Gleam files.",
    installState: "available",
    source: "official",
    categories: ["syntax"],
    execution: "data",
    installCount: 361,
  },
];

export function getActiveThread(session: ChatSession): MessageNode[] {
  const result: MessageNode[] = [];
  let parentKey = "__root__";
  const visited = new Set<string>();

  while (true) {
    const children = session.childrenByParent[parentKey];
    if (!children || children.length === 0) break;
    const chosenId =
      session.activeChildByParent[parentKey] &&
      children.includes(session.activeChildByParent[parentKey])
        ? session.activeChildByParent[parentKey]
        : children[children.length - 1];
    if (visited.has(chosenId)) break;
    visited.add(chosenId);
    const node = session.nodes[chosenId];
    if (!node) break;
    result.push(node);
    parentKey = chosenId;
  }

  return result;
}

export function buildSimulatedReply(prompt: string, mode: "claude" | "code"): string {
  const cleaned = prompt.trim();
  if (mode === "code") {
    return `已在当前工作区看过你的请求：

> ${cleaned.slice(0, 140)}${cleaned.length > 140 ? "…" : ""}

\`\`\`bash
git status --short && pnpm check:changed
\`\`\`

这是交互原型环境——没有真实改动写入磁盘，所有命令与输出仅用于演示会话形态。`;
  }

  return `这是针对 **${cleaned.slice(0, 80)}${cleaned.length > 80 ? "…" : ""}** 的简要回应：

- 演示数据取自 manta-desktop 的真实工作区模型（依赖审计、发布说明、上游同步、bot 自动化）；
- 审批、提问与审查等 agent 协作动作在各端保持同一视觉语言。`;
}
