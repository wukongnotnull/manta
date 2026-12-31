# 贡献点与权限对照表

[开发指南](README.md) / 能力选型

先选界面或功能，再决定是否需要代码，最后只申请实际调用所需的权限。清单中的 `contributes` 描述扩展提供什么，`execution` 确定允许的执行方式，`capabilities` 列出需要用户授权的宿主能力。

例如，字符计数器只需要 `panels` 和 `sandboxed-ui`。用量仪表盘还要读取终端数量和 Agent 状态，因此增加 `workspace:read` 和 `agent:read`。向终端发送文字则要使用后台进程，单给页面增加权限无法获得这个方法。

## 18 个已开放贡献点

表中第一列是 `contributes` 下的数组名。执行级别从低到高为 `data`、`declarative`、`sandboxed-ui`、`trusted-worker`。同一扩展选能覆盖所有贡献及代码的最低级别。点击字段查看[清单参考](../reference/plugin-manifest.md)里的参数和数量限制。

| 贡献点                                                                        | 最低执行级别     | 用户在哪里使用或如何触发                                                    |
| ----------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------- |
| [`themes`](../reference/plugin-manifest.md#themecontribution)                 | `data`           | Manta 外观主题                                                              |
| [`terminalThemes`](../reference/plugin-manifest.md#themecontribution)         | `data`           | 终端配色                                                                    |
| [`iconThemes`](../reference/plugin-manifest.md#themecontribution)             | `data`           | 文件图标主题                                                                |
| [`fonts`](../reference/plugin-manifest.md#fontcontribution)                   | `data`           | 终端、编辑器、界面字体选择器                                                |
| [`syntaxes`](../reference/plugin-manifest.md#syntaxcontribution)              | `data`           | 编辑器语言识别和语法高亮                                                    |
| [`languagePacks`](../reference/plugin-manifest.md#languagepackcontribution)   | `data`           | 界面翻译                                                                    |
| [`newFiles`](../reference/plugin-manifest.md#newfilecontribution)             | `data`           | 新建文件菜单和命令面板里的模板                                              |
| [`commands`](../reference/plugin-manifest.md#commandcontribution)             | `declarative`    | 触发内置动作。打开自己的标签页还需声明 `panels`。无 `action` 的命令需要后台 |
| [`keybindings`](../reference/plugin-manifest.md#keybindingcontribution)       | `declarative`    | 通过快捷键触发本扩展的命令                                                  |
| [`statusBarItems`](../reference/plugin-manifest.md#statusbaritemcontribution) | `declarative`    | 状态栏文字或图标，点击执行命令。动态更新需要后台                            |
| [`vmRecipes`](../reference/plugin-manifest.md#vmrecipecontribution)           | `declarative`    | 虚拟机环境配方，受宿主环境支持范围限制                                      |
| [`mcpServers`](../reference/plugin-manifest.md#mcpservercontribution)         | `declarative`    | 向宿主启动的 Agent 提供 MCP 服务配置                                        |
| [`skills`](../reference/plugin-manifest.md#agent-skills)                      | `declarative`    | 随扩展分发含 `SKILL.md` 的目录，审批范围包含配套文件                        |
| [`panels`](tabs.md)                                                           | `sandboxed-ui`   | 桌面会话停靠区的扩展标签页，可用 HTML 或 Components                         |
| [`customEditors`](../reference/plugin-manifest.md#customeditorcontribution)   | `sandboxed-ui`   | 在编辑器中打开匹配类型的文件，使用文档读写接口                              |
| [`settings`](../reference/plugin-manifest.md#settingcontribution)             | `sandboxed-ui`   | 在扩展设置中提供配置项，代码读写需 `settings:own`                           |
| [`events`](../reference/plugin-manifest.md#eventcontribution)                 | `trusted-worker` | 后台订阅事件，工作区和 Agent 事件分别需要对应的读取权限                     |
| [`hooks`](../reference/plugin-manifest.md#hookcontribution)                   | `trusted-worker` | 在指定操作前后执行处理器，按事件约定修改、拒绝或观察操作                    |

**四个预留字段** `taskSources`、`connections`、`agentHarnesses`、`sidebarCards` 目前只能省略或填空数组。想在会话里展示工具请用 `panels`。左侧栏卡片尚未开放。

## 15 项宿主权限

使用 `capabilities` 数组声明请求。以下片段来自[用量仪表盘](../../examples/extensions/usage-dashboard/manta-extension.json)，合并到清单顶层。

```json
{
  "capabilities": [{ "kind": "workspace:read" }, { "kind": "agent:read" }]
}
```

“页面”包含扩展标签页和自定义编辑器。“后台”指 `trusted-worker` 的 `main` 入口。后台是独立 Node 进程，具有当前用户权限。下表限制 Manta 提供的接口，无法限制该进程自行使用 Node 访问本机资源。仅为信任的代码批准后台执行。

| 权限                 | 可调用位置 | 典型方法及边界                                                                                |
| -------------------- | ---------- | --------------------------------------------------------------------------------------------- |
| `workspace:read`     | 页面和后台 | `workspace.readContext`。只有后台可用 `workspace.list`、`project.list` 和 `terminal.list`     |
| `agent:read`         | 页面和后台 | `agents.list`，查看当前工作区的 Agent 状态                                                    |
| `notifications:show` | 页面和后台 | `notifications.show`，显示通知                                                                |
| `storage:own`        | 页面和后台 | `storage.get/set/delete/keys`，共享本扩展的普通 JSON 数据                                     |
| `secrets:own`        | 页面和后台 | `secrets.get/set/delete/protection`，先确认系统密钥存储可用                                   |
| `settings:own`       | 页面和后台 | `settings.get/set`，读取或写入本扩展的设置                                                    |
| `workspace:write`    | 后台       | `workspace.open/rename`、`editor.open`、`commands.run`、`terminal.focus`、`project.setHidden` |
| `workspace:create`   | 后台       | `workspace.create`，同时启动 Agent 还需 `agent:launch`                                        |
| `agent:launch`       | 后台       | `agent.launch`、`agent.resume`                                                                |
| `terminal:read`      | 后台       | `terminal.read`，读取终端输出                                                                 |
| `terminal:send`      | 后台       | `terminal.create`、`terminal.sendText`、`terminal.close`                                      |
| `appearance:write`   | 后台       | `appearance.read`、`appearance.apply`                                                         |
| `automation:read`    | 后台       | `automation.list`                                                                             |
| `automation:write`   | 后台       | `automation.create/update/delete`                                                             |
| `history:read`       | 后台       | `agent.listSessions`，查询历史会话                                                            |

表中的斜线简写共用方法前缀。例如 `storage.get/set` 对应 `storage.get` 和 `storage.set`。完整参数、错误码和事件载荷见 [Host API](../reference/plugin-host-api.md)。

## 还要检查哪些条件

- `data` 只包含静态内容。声明权限至少需要 `declarative`。`data` 和 `declarative` 省略 `pluginApi`。使用宿主方法的页面或后台可以声明 `"pluginApi": 1`。
- `trusted-worker` 必须有 `main`。入口默认导出激活函数。声明式命令无需自行启动后台。事件和钩子的权限、可修改字段以[事件](../reference/plugin-host-api.md#events)及[钩子](../reference/plugin-host-api.md#hooks)约定为准。
- `tabs.state.*` 无需 `storage:own`，仅供当前标签页使用。`tabs.open` 需要用户操作。部分无额外权限的方法仍受调用位置、实例有效性和用户手势限制。
- 先用 `host.has` 检测方法，再处理调用被拒绝、连接中断和数据为空的情况。`host.has` 不能替代对实际调用结果的检查。
