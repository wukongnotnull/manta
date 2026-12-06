<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/manta-wordmark-dark.svg" />
    <img src="assets/manta-wordmark-light.svg" width="184" alt="Manta" />
  </picture>
</p>

<p align="center">
  面向大众开发者的现代 IDE 风格多 Agent 并行编排工具。
</p>

---

## 简介

**Manta**（蝠鲼）是一款定位为现代 IDE 风格的多 AI 编程智能体并行编排工具，致力于让开发者能够以清晰、流畅的方式同时指挥多个 Coding Agent 协同完成开发任务。

- **视觉风格**：参考 [`open-claude-ui`](https://github.com/Caho1/open-claude-ui) 的温润人文色系（陶土橙 `#d97757` / `#c6613f`、暖米白 `#fcfcfb`、暖炭黑 `#151515`）。
- **品牌规范**：命名由来、色板与桌面端图标集成说明见 [docs/BRAND.md](docs/BRAND.md)。

## 项目资源

```text
.
├── assets/
│   ├── manta-mark.svg             # 品牌图标 SVG
│   ├── manta-mark-mono.svg        # 单色剪影 SVG (currentColor)
│   ├── manta-wordmark-light.svg   # 浅色背景图文 Logo
│   ├── manta-wordmark-dark.svg    # 深色背景图文 Logo
│   └── icons/
│       ├── icon.icns              # macOS 多分辨率图标
│       ├── icon.ico               # Windows 多分辨率图标
│       ├── icon.png               # macOS HIG 规范 1024×1024 透明 PNG
│       ├── icon-fullbleed.png     # 满幅圆角 1024×1024 透明 PNG
│       ├── png/                   # Electron / Linux 全尺寸 PNG (16–1024)
│       └── tauri/                 # Tauri 开箱即用整套图标
├── docs/
│   └── BRAND.md                   # 品牌命名、配色与图标规范
├── LICENSE
└── README.md
```

## License

[MIT](LICENSE) © 2026 悟空非空也（基于 [stablyai/orca](https://github.com/stablyai/orca)，MIT License © 2026 Lovecast Inc.）
