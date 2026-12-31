<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/manta-wordmark-dark.svg" />
  <img src="assets/manta-wordmark-light.svg" width="184" alt="Manta" />
</picture>

<br>
<br>

> **一个 IDE，指挥一群 Coding Agent** <br>

[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-Desktop-blueviolet)](https://www.electronjs.org)
[![Platform](https://img.shields.io/badge/macOS%20%7C%20Windows%20%7C%20Linux-4493F8)](https://github.com/wukongnotnull/manta/releases)
[![Based on Orca](https://img.shields.io/badge/Based%20on-Orca-green)](https://github.com/stablyai/orca)

<br>

**蝠鲼（Manta），海洋里智商最高的大型鱼类，** <br>
**翼展可达七米，姿态轻盈、左右对称，** <br>
**结果：一群 Agent，听它统一指挥。**

<br>

基于 [Orca](https://github.com/stablyai/orca) 深度打磨，视觉遵循 [manta-ui](https://github.com/wukongnotnull/manta-ui) 设计系统的温润人文色系。<br>
**Manta** 把 Codex、Claude Code、OpenCode、Pi 并排开进各自的 git worktree，在一个窗口里统一跟踪。

---

**快捷导航**

[使用演示](#使用演示) | [快速开始](#快速开始) | [特性总览](#特性总览) | [扩展开发](docs/extensions/README.md) | [技术架构](#技术架构) | [仓库结构](#仓库结构) | [感谢与合规](#感谢与合规) | [关于我](#关于我)

<br>

</div>

---

## 使用演示

同一个提示分发给 5 个智能体，各自在隔离的 worktree 里跑：

```
你       ❯ 把「给登录页加上记住我」分发给 5 个 Agent

Manta    ❯ 【并行编排中】
           ✓ 自动创建 5 个隔离的 git worktree，互不干扰
           ✓ Codex / Claude Code / OpenCode / Pi 并排开跑
           ✓ 终端分屏实时查看输出（WebGL 渲染，滚动历史持久化）
           ✓ 完成时桌面 + 手机双端推送通知

           结果：并排对比 5 份产出
           ① 直接合并最佳方案
           ② 或在 AI diff 上圈注，让 Agent 继续改
```

---

## 快速开始

### 普通用户（下载安装）

前往 [Releases](https://github.com/wukongnotnull/manta/releases) 下载 macOS / Windows / Linux 安装包，装好即用。

### 扩展开发者

从[中文开发指南](docs/extensions/README.md)开始，用[两个文件创建第一个扩展标签页](docs/extensions/quick-start.md)。已有扩展可直接查阅[能力与权限](docs/extensions/capabilities.md)和[分发与上架](docs/extensions/distribution.md)。

[本地运行 Manta 开发者中心](docs/developer/README.md)，浏览可下载的示例、组件预览、清单校验工具和 AI 开发资料。

### 开发者（源码运行）

需要 Node 24、`package.json` 中指定的 pnpm，以及 `config/.bun-version` 中指定的 Bun。`pnpm install` 会编译 node-pty 等原生模块：macOS 需 Xcode Command Line Tools，Windows 需 Visual Studio Build Tools（C++ 工作负载），Linux 需 C++ 工具链与 Electron 依赖。详见 [docs/development.md](docs/development.md)。

```bash
pnpm install
pnpm dev          # 启动开发模式；worktree 自动分配独立 profile 与端口
```

常用命令：

```bash
pnpm check:changed   # 提交前一键跑 format + lint + typecheck + 受影响测试
pnpm build:mac       # macOS 打包（另有 build:win / build:linux）
```

## 特性总览

### 🐙 并行编排

| 特性              | 说明                                                                               |
| ----------------- | ---------------------------------------------------------------------------------- |
| **并行 Worktree** | 一个提示同时分发给多个智能体，各自在隔离的 git worktree 中运行，横向对比、择优合并 |
| **多 Agent 支持** | Codex、Claude Code、OpenCode、Pi 并排运行，状态统一跟踪                            |

### 💻 终端与界面

| 特性             | 说明                                                              |
| ---------------- | ----------------------------------------------------------------- |
| **终端分屏**     | WebGL 渲染、无限分屏、重启后滚动历史依然保留                      |
| **设计模式**     | 在内置 Chromium 里点选 UI 元素，HTML / CSS / 裁剪截图直接进提示词 |
| **标注 AI Diff** | 在 diff 上直接圈注，反馈给 Agent 继续修改                         |

### 🔌 集成与远端

| 特性                | 说明                                                                          |
| ------------------- | ----------------------------------------------------------------------------- |
| **GitHub & Linear** | 应用内浏览 PR、Issue 与项目看板，从任意任务一键开 worktree 评审               |
| **SSH Worktree**    | 智能体跑在远程高性能机器上，文件编辑 / git / 终端完整支持，自动重连与端口转发 |
| **插件 & Skills**   | 插件清单与 Skill 体系见 `docs/reference/` 与 `skills/`                        |

### 📱 移动 Companion

| 特性            | 说明                                                                |
| --------------- | ------------------------------------------------------------------- |
| **手机监控**    | React Native 伴侣 App：查看终端输出、发送指令，Agent 完成即推送通知 |
| **Cloud Relay** | 手机与桌面不直连，`cloud/` 内 relay 撮合两侧会话并转发帧            |

---

## 技术架构

### 核心组成

| 层       | Manta                                                                                        |
| -------- | -------------------------------------------------------------------------------------------- |
| 桌面端   | Electron + electron-vite + React + TypeScript（`src/main` / `src/renderer` / `src/preload`） |
| CLI      | `src/cli`，`pnpm build:cli` 产出 `orca` 命令                                                 |
| 终端     | node-pty + WebGL 渲染                                                                        |
| 原生模块 | `native/` 下 Rust / C++：Wayland 剪贴板、键盘布局、菜单栏等                                  |
| 移动端   | `mobile/`：React Native + Expo，经 WebSocket RPC 与桌面端通信                                |
| Relay    | `cloud/`：撮合手机 ↔ 桌面会话的独立 pnpm workspace                                           |
| Web 端   | `pnpm dev:web` 启动渲染器 Web 客户端                                                         |

### 质量门槛

`pnpm check:changed` 一次跑完 format、lint、typecheck 与受影响测试；ast-grep 结构门、ratchet 预算、`*.performance.test.*` 性能合约各司其职。细节见 [AGENTS.md](AGENTS.md) 与 [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md)。

---

## 仓库结构

```
manta/
├── assets/                     # 品牌图标与 wordmark（深浅两套）
│   └── icons/                  # macOS / Windows / Linux / Tauri 全套图标
├── src/
│   ├── main/                   # Electron 主进程
│   ├── renderer/               # React 渲染层
│   ├── preload/                # 预加载桥
│   ├── cli/                    # CLI 入口
│   ├── packages/               # 工作区共享包
│   └── shared/ · types/ · wsl-guest/
├── mobile/                     # React Native 伴侣 App（Expo）
├── cloud/                      # Relay：手机 ↔ 桌面撮合（独立 workspace）
├── native/                     # Rust / C++ 原生模块
├── skills/                     # 内置 Skills（orca-* 系列、orchestration 等）
├── config/                     # 构建、lint、typecheck、CI 脚本
├── docs/                       # BRAND / STYLEGUIDE / development / reference
└── tests/                      # 单测与 E2E（tests/e2e/golden-journeys）
```

---

## 感谢与合规

Manta 站在开源社区的肩膀上。本项目合规引用、基于或依赖以下第三方资料与源码，在此一并致谢：

### 上游源码

| 项目                                              | 许可                        | 说明                                                                                         |
| ------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------- |
| [stablyai/orca](https://github.com/stablyai/orca) | MIT License © Lovecast Inc. | Manta 的上游基座，核心业务逻辑同步自 Orca，遵循其 MIT 许可并在发布包与源码中保留原始版权声明 |

### 设计系统与 UI

| 项目                                                  | 许可 | 说明                                               |
| ----------------------------------------------------- | ---- | -------------------------------------------------- |
| [manta-ui](https://github.com/wukongnotnull/manta-ui) | MIT  | 视觉设计系统：温润人文色系、排版与交互规范         |
| [shadcn/ui](https://ui.shadcn.com)                    | MIT  | `src/renderer/src/components/ui/` 中的基础组件原语 |
| [Radix UI](https://www.radix-ui.com)                  | MIT  | 无头组件原语                                       |
| [Tailwind CSS](https://tailwindcss.com)               | MIT  | 原子化样式                                         |
| [Phosphor Icons](https://phosphoricons.com)           | MIT  | 图标                                               |

### 核心运行时与编辑器

| 项目                                                                                           | 许可       | 说明                     |
| ---------------------------------------------------------------------------------------------- | ---------- | ------------------------ |
| [Electron](https://www.electronjs.org)                                                         | MIT        | 桌面端运行时             |
| [React](https://react.dev)                                                                     | MIT        | 渲染层框架               |
| [electron-vite](https://electron-vite.org) / [Vite](https://vite.dev)                          | MIT        | 构建工具链               |
| [xterm.js](https://xtermjs.org)                                                                | MIT        | 终端仿真与 WebGL 渲染    |
| [node-pty](https://github.com/microsoft/node-pty)                                              | MIT        | 伪终端                   |
| [Monaco Editor](https://microsoft.github.io/monaco-editor/)                                    | MIT        | 代码编辑器               |
| [Tiptap](https://tiptap.dev)                                                                   | MIT        | 富文本 / Markdown 编辑器 |
| [Shiki](https://shiki.dev) / [vscode-oniguruma](https://github.com/microsoft/vscode-oniguruma) | MIT        | 语法高亮                 |
| [KaTeX](https://katex.org)                                                                     | MIT        | 数学公式渲染             |
| [pdf.js](https://github.com/mozilla/pdf.js)                                                    | Apache-2.0 | PDF 渲染                 |

### 基础设施与其他依赖

| 项目                                                               | 许可       | 说明               |
| ------------------------------------------------------------------ | ---------- | ------------------ |
| [Model Context Protocol SDK](https://modelcontextprotocol.io)      | MIT        | MCP 集成           |
| [ssh2](https://github.com/mscdex/ssh2)                             | MIT        | SSH 远端能力       |
| [Playwright](https://playwright.dev)                               | Apache-2.0 | E2E 测试           |
| [Vitest](https://vitest.dev)                                       | MIT        | 单元测试           |
| [oxlint](https://oxc.rs) / [ast-grep](https://ast-grep.github.io)  | MIT        | 静态检查与结构门   |
| [React Native](https://reactnative.dev) / [Expo](https://expo.dev) | MIT        | 移动 Companion App |
| [Zustand](https://zustand.docs.pmnd.rs)                            | MIT        | 状态管理           |

完整依赖清单及各依赖的许可证见 [package.json](package.json)、`mobile/package.json` 与 `cloud/package.json`；`native/` 下 Rust / C++ 模块的第三方 crate 许可见各子目录清单。本项目自身以 [MIT License](LICENSE) 发布，遵循所有上游许可证条款，保留并传递相应的版权与许可声明。若发现任何遗漏或合规问题，欢迎提 Issue 指正。

---

## 关于我

**悟空非空也** — AI之道创始人，独立开发者，Up主。

| 平台       | 链接                                                                            |
| ---------- | ------------------------------------------------------------------------------- |
| 🌐 官网    | [AI之道官网](https://waytoai.cn)                                                |
| 𝕏 Twitter  | [悟空非空也](https://x.com/wukongnotnull)                                       |
| 📺 B站     | [悟空非空也](https://space.bilibili.com/456634391)                              |
| ▶️ YouTube | [悟空非空也](https://www.youtube.com/@wukongnotnull)                            |
| 📕 小红书  | [悟空非空也](https://www.xiaohongshu.com/user/profile/5ca89c2f000000001100952b) |
| 💬 公众号  | 微信搜「悟空非空也」或扫码关注 ↓                                                |

<img src="./docs/assets/wechat-qr.png" alt="公众号二维码" width="360">

---

<div align="center">

MIT license © [悟空非空也](https://github.com/wukongnotnull)<br>
基于 [stablyai/orca](https://github.com/stablyai/orca)，MIT License © Lovecast Inc.

</div>
