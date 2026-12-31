# 本地开发与验收

[开发指南](README.md) / 调试

以下命令以 Manta 源码仓库根目录为工作目录。使用独立扩展仓库时，把示例目录替换成你的目录。当前源码 CLI 可用 `node out/cli/index.js` 代替 `manta`，准备方法见[入门教程](quick-start.md)。

## 从模板或示例开始

```sh
manta extension create ./my-tool --template panel --name "我的工具"
```

目标目录应为空或尚未创建。可用模板包括 `panel`、`components`、`worker-panel`、`editor`、`hook`、`theme`、`terminal-theme`、`icon-theme`、`syntax`、`language-pack`。先用 `manta extension create --help` 核对当前 CLI。

部分脚手架会生成旧名清单。将根目录中含 `manifestVersion`、`id` 和 `contributes` 的清单重命名为 `manta-extension.json`，只保留一份。检查模板默认权限，移除不用的能力和相应调用。新项目通常省略 `publisher`。也可以直接复制[字符计数](quick-start.md)的两个文件。

## 离线检查

```sh
manta extension validate examples/extensions/json-toolkit
manta extension inspect examples/extensions/json-toolkit
manta extension types examples/extensions/usage-dashboard
manta extension check examples/extensions/usage-dashboard
```

| 命令       | 适用场景                         | 预期结果                                                                    |
| ---------- | -------------------------------- | --------------------------------------------------------------------------- |
| `validate` | 首次接收代码、修改清单或准备发布 | 校验字段、级别和文件引用。不会执行扩展代码                                  |
| `inspect`  | 审查安装内容                     | 显示贡献、请求的权限及内容摘要                                              |
| `types`    | 编写 TypeScript 或更新 SDK       | 在扩展目录生成 `.orca/types`。按 CLI 返回路径配置编辑器，宿主升级后重新生成 |
| `check`    | 可信的 Components 和自定义编辑器 | 在模拟宿主中挂载 Components，静态检查自定义编辑器。HTML 交互仍要在桌面验证  |
| `test`     | 运行作者提供的测试               | 只在包含相应测试的可信目录运行 `manta extension test .`                     |

**执行代码前先确认来源。** `check`、`test`、`dev watch --check` 及场景截图可能以当前用户权限运行代码，不能依赖桌面沙箱保护。拿到陌生目录时先用 `validate` 和 `inspect`。

## 连接桌面调试

先打开 Manta 桌面会话并启用扩展系统。运行以下命令，首次加载按提示核对并批准。保持终端运行，在另一个终端执行后续操作。

```sh
manta extension dev watch examples/extensions/json-toolkit
```

```sh
manta extension list
manta extension open local.json-toolkit --tab json --json
manta extension logs local.json-toolkit
manta extension dev inspect local.json-toolkit
```

`list` 返回实际扩展标识。`open` 成功时记录 `result.sessionKey`。`json` 是清单中的标签页 ID。`dev inspect` 为已经打开的开发页面启动调试工具。修改示例副本并保存，确认重载日志与页面变化一致。新增权限时，在另一个终端按提示重新审批。

## 指定会话截图

以下尖括号内容需连同括号一起替换。截图只使用模拟输入，避免记录真实工程、聊天或凭证。

```sh
manta extension shot local.json-toolkit --tab json --session "<session-key>" --theme light --width 320 --out draft.png
```

如果希望每次保存后自动截图，启动监听时直接使用下面这条命令，避免对同一目录启动两个监听。截图输出放在扩展目录之外。

```sh
manta extension dev watch examples/extensions/json-toolkit --shot ./shots --shot-tab json --session "<session-key>" --json
```

切到其他标签或会话时，监听可报告 `shot_skipped`。恢复可见后再保存。显式指定的会话失效时，重新获取会话键。按 Ctrl+C 结束监听，随后用 `list` 核对状态。单独通过 `dev load` 加载的目录可以用 `dev unload <dir>` 移除。

## 常见问题

| 现象                                    | 先做什么                                                                              |
| --------------------------------------- | ------------------------------------------------------------------------------------- |
| 无法识别 `tabId` 或 `tabs.open`         | 对照[版本兼容](tabs.md#版本兼容)。核对系统 PATH 中的 CLI 是否与开发桌面匹配           |
| `approval_required` 或 `approval_stale` | 查看本次请求，核对来源、文件与权限。使用最新返回的审批命令                            |
| `not_permitted`                         | 同时检查执行位置、已批准能力、可见性和用户手势。后台权限不会转交给页面                |
| 工作区返回 `null`                       | 确认当前会话绑定了工作区，检查远程主机连接，再尝试刷新                                |
| 页面空白或超时                          | 检查入口路径与大小写、相对资源、运行时异常和隔离环境。先看 `logs`，再用 `dev inspect` |
| 页面连续崩溃                            | 60 秒内最多自动恢复 3 次。修复原因后手动重试。若提示后台进程停止，从扩展详情重启      |
| 运行 `check` 通过但桌面表现不同         | 模拟宿主不包含真实会话和完整桌面环境。检查桌面审批、窄栏、主题、焦点及隐藏后重建      |

## 交付前自查

- [ ] 从干净副本校验和安装，记录 Manta、CLI 版本及实际测过的平台。
- [ ] 用无项目会话、普通文件夹和 Git 工作区验证空态。涉及远程数据时验证断线与恢复。
- [ ] 在两个会话分别输入数据，验证移动、隐藏、重开和重启。保存失败时保留未保存提示。
- [ ] 检查深浅主题、窄栏、键盘焦点、中英文长标题。验证拒绝权限、禁用和卸载后的行为。
- [ ] 用计划交付的文件重新验证，进入[分发与上架](distribution.md)。
