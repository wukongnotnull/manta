# Manta 扩展开发指南

从一个文件夹开始，为 Manta 增加工具、编辑器、主题或 Agent 能力。**第一次开发，先做[第一个扩展标签页](quick-start.md)**。只需两个文件和 Manta 桌面端。

| 你想做什么                          | 从这里开始                                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 看哪些位置和能力已经开放            | [贡献点与权限对照表](capabilities.md)                                                                                                                        |
| 在会话里放一个自定义工具            | [用 HTML 或 Components 开发扩展标签页](tabs.md)                                                                                                              |
| 读取工作区、展示终端数与 Agent 状态 | [用量仪表盘源码](../../examples/extensions/usage-dashboard/src/dashboard.tsx) · [场景数据](../../examples/extensions/usage-dashboard/src/dashboard.check.ts) |
| 保存草稿、提示未保存、处理多会话    | [JSON 工具箱源码](../../examples/extensions/json-toolkit/index.html) · [清单](../../examples/extensions/json-toolkit/manta-extension.json)                   |
| 验证、调试、截图、排查错误          | [本地开发与验收](development.md)                                                                                                                             |
| 打包交付、通过 Git 安装、上架和更新 | [分发与上架](distribution.md)                                                                                                                                |

## 按需查阅

- **清单** · [字段与限制](../reference/plugin-manifest.md) · [清单 JSON Schema](../schemas/extensions/manta-extension.v2.schema.json) · [目录 JSON Schema](../schemas/extensions/manta-catalog.v2.schema.json)
- **代码** · [Host API 参数、返回值与事件](../reference/plugin-host-api.md) · [声明式组件](../reference/plugin-declarative-ui.md) · [后台进程与自定义编辑器](../reference/plugin-authoring.md)
- **外观** · [主题](../reference/plugin-themes.md) · [颜色变量](../reference/plugin-theme-tokens.md) · [语法高亮](../reference/plugin-syntax.md)
- **发布** · [目录字段](../reference/plugin-catalog.md) · [上架检查](../reference/plugin-listing-policy.md)

本指南对应当前仓库。已安装的 Manta 可能早于源码。清单参考的 `Since` 列记录上游字段历史，`Host API 1.11` 描述接口版本，两者都不能直接填进 `engines.manta`。发布前用目标版本的 CLI 和桌面端一起验证。

## 维护本指南

新增或修改扩展能力时，在同一批变更中完成以下检查。

- [ ] 同步本页入口、贡献点、最低执行级别、权限、适用界面和预留状态。
- [ ] 更新相关教程、能运行的示例及旧版兼容说明，写明失败时用户会看到什么。
- [ ] 合约变化时从源码重新生成受影响的 Schema、SDK 与 API 参考，复核差异，避免直接修改生成文件。
- [ ] 用干净目录复跑受影响的命令。界面变更验证真实桌面，发布变更验证发行条目和目录。记录平台范围、模拟条件及未验证部分。
- [ ] 检查仓库相对链接和锚点。仅在实际发布后标注可用的发行版本。
