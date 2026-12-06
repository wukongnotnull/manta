# Manta 品牌与视觉规范

## 1. 产品定位

**Manta** 是一款面向大众开发者的现代 IDE 风格多 Agent 并行编排工具（灵感参考 [stablyai/orca](https://github.com/stablyai/orca)），致力于让开发者以更直观、优雅的方式同时编排和管理多个 AI 编程智能体。

## 2. 命名由来

- **名称**：`Manta`（蝠鲼 / 魔鬼鱼）
- **寓意**：高智商的大型海洋生物，姿态轻盈流畅；与虎鲸（Orca）同属海洋生物意象，但对称展翼的俯视轮廓更利于抽象为高辨识度图标，即使缩放到 32px（如 macOS Dock 或任务栏）依然一眼可辨。
- **工程友好**：5 个字母、双音节，全球开发者易读易拼，适合作为 CLI 命令名（`manta`）。

## 3. 色彩体系

色彩方案参考 [`Caho1/open-claude-ui`](https://github.com/Caho1/open-claude-ui) 的 **Editorial Warmth（温润人文）** 设计系统，在一众深蓝/紫色开发工具中形成温暖、克制且高辨识度的品牌视觉：

| 角色     | 名称                     | 色值                              | 用途                                 |
| :------- | :----------------------- | :-------------------------------- | :----------------------------------- |
| 主品牌色 | 陶土橙（Terracotta）     | `#d97757` → `#c6613f`             | 应用图标圆角底渐变、品牌强调色       |
| 浅色前景 | 暖米白（Warm Off-White） | `#fcfcfb` / `#f0efec` / `#e7e6e1` | 图标蝠鲼剪影、深色模式文字与浅色底面 |
| 深色中性 | 暖炭黑（Warm Charcoal）  | `#2c2c2a` / `#151515`             | 浅色模式文字、深色界面背景           |

## 4. 图形与图标规范

- **主体造型**：居中对称的极简几何蝠鲼展翼俯视轮廓，采用大块面双面立体折纸质感，避免细碎线条。
- **主图标方案**：陶土橙底 + 暖米白蝠鲼，采用 Apple 标准超椭圆（`n = 5.0`）4 倍超采样抗锯齿裁剪，透明背景无白边。

## 5. 资源目录清单

### 矢量 SVG Logo（`assets/`）

| 文件                              | 说明                                    | 适用场景                             |
| :-------------------------------- | :-------------------------------------- | :----------------------------------- |
| `assets/manta-mark.svg`           | 陶土橙圆角底 + 暖米白立体蝠鲼           | Favicon、官网导航栏图标              |
| `assets/manta-mark-mono.svg`      | 纯净单色剪影（`currentColor`）          | 文档、按钮、状态栏，随父元素自动变色 |
| `assets/manta-wordmark-light.svg` | 浅色背景横向图文 Logo（`#151515` 文字） | 浅色主题官网、README                 |
| `assets/manta-wordmark-dark.svg`  | 深色背景横向图文 Logo（`#fcfcfb` 文字） | 深色主题官网、README                 |

### 桌面端全套图标（`assets/icons/`）

- `assets/icons/icon.icns`：macOS 原生多分辨率图标包（`16`–`1024` 全套 `@1x/@2x`）
- `assets/icons/icon.ico`：Windows 多分辨率图标包（`16 / 24 / 32 / 48 / 64 / 128 / 256`）
- `assets/icons/icon.png`：macOS HIG 规范透明 PNG（`1024×1024`，含 824px 主体与柔和阴影）
- `assets/icons/icon-fullbleed.png`：满幅透明圆角 PNG（`1024×1024`，适合官网、README、Linux）
- `assets/icons/png/`：Electron / Linux 全尺寸 PNG（`16x16` 至 `1024x1024`）
- `assets/icons/tauri/`：Tauri 开箱即用整套图标（含 `icon.icns`、`icon.ico`、`icon.png`、`32x32.png`、`128x128.png`、`128x128@2x.png` 及全套 Windows Store Logo）

## 6. 桌面端集成方式

- **Electron（`electron-builder`）**：将 `assets/icons/icon.icns`、`assets/icons/icon.ico` 和 `assets/icons/icon-fullbleed.png`（重命名为 `icon.png`）复制到 `build/` 目录。
- **Tauri**：将 `assets/icons/tauri/` 下的全部文件直接复制到 `src-tauri/icons/` 目录。
