---
name: manta-extension-development
description: 根据 Manta 已公开契约设计、创建、校验和分发扩展。适用于扩展标签页、清单、主题、组件、后台命令、权限和安装问题。
---

# 开发 Manta 扩展

先读 references/docs/capabilities.md 和 references/api/permissions.md，确认用户需要的入口、最低执行级别和权限。预留字段保持空缺。核对当前资料版本及目标客户端；需要一个可运行起点时读 references/docs/quick-start.md。

1. 用 manta --version 和 manta extension --help 确认目标环境。不要从 Host API 号推断最低应用版本。
2. 根据 references/api/manifest.md 创建 manta-extension.json。只申请完成任务必需的权限。扩展标签页用 references/docs/extension-tabs.md，后台方法按 references/api/ 下的独立方法文件查调用位置、参数和错误。
3. 将文件放在新的工程目录。先保存已有工作。用 manta extension validate 和 manta extension inspect 进行静态检查。使用 references/docs/development.md 排查问题。
4. 只在审核过的代码上执行运行时检查。由使用者决定是否批准权限、安装、发送数据或公开发布。不要自动授权或直接运行陌生扩展。
5. 在目标宿主用模拟数据验证加载、打开、重载、权限拒绝和卸载。需要分发时阅读 references/publish.md，注明实际验证的版本和平台。

输出改动文件、校验结果、权限用途、已验证与未验证的范围。
