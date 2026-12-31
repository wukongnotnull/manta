# 开发扩展标签页

[开发指南](README.md) / [第一个扩展](quick-start.md) / 标签页

用户可以在桌面聊天或终端会话的停靠区打开工具，将它移到其他区域。同一会话再次打开会激活已有实例，另一个会话有独立实例。布局由用户控制。要接管特定文件的编辑，请选 [`customEditors`](../reference/plugin-authoring.md#custom-editors)。

## 选择实现方式

| 方式       | 清单与入口                                                                                                                                            | 适用情形                                                                              |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| HTML       | [清单](../../examples/extensions/json-toolkit/manta-extension.json) · [index.html](../../examples/extensions/json-toolkit/index.html)                 | 表单、文本编辑、图形和自定义交互。通过 `window.orca.host` 调用宿主                    |
| Components | [清单](../../examples/extensions/usage-dashboard/manta-extension.json) · [dashboard.tsx](../../examples/extensions/usage-dashboard/src/dashboard.tsx) | 宿主组件、列表、统计和操作按钮。声明 `"ui": "components"`，从 `'orca'` 导入组件与接口 |

两种方式都使用 `contributes.panels` 和至少 `sandboxed-ui`。以上两个示例可直接加载源码。保留示例里的运行时对象名、模块名和 CSS 变量名，宿主按这些名称提供接口。HTML 用相对路径引用随包资源，避免依赖 CDN 和页面直接联网。需要后台时先评估[权限和信任边界](capabilities.md)。

## 为计数器加一个命令

在[入门清单](quick-start.md)的 `contributes` 中保留 `panels`，增加同级的 `commands` 数组。以下是完整的 `contributes` 内容。

```json
{
  "panels": [{ "id": "count", "title": "字符计数", "icon": "code", "entry": "index.html" }],
  "commands": [{ "id": "show", "title": "打开字符计数", "action": "tabs.open", "tabId": "count" }]
}
```

`tabId` 要和本扩展声明的标签页 `id` 一致。重新校验并加载，在命令面板搜索「打开字符计数」。声明式命令不需要 `main`。从可见页面调用 `host.call('tabs.open', { id: 'count' })` 时，需要直接响应用户点击或按键。定时器无法代替用户操作。

## 让草稿跟随会话

HTML 可在清单顶层增加 `"pluginApi": 1`，在页面脚本中使用下面的函数。示例只展示读写顺序。完整的输入锁定、保存按钮和错误处理见 [JSON 工具箱](../../examples/extensions/json-toolkit/index.html)。

```js
const { host } = window.orca
async function readDraft() {
  if (!host.has('tabs.state.get')) return ''
  const { value } = await host.call('tabs.state.get', { key: 'draft' })
  return typeof value === 'string' ? value : ''
}
async function saveDraft(text) {
  if (!host.has('tabs.state.set')) throw new Error('当前版本无法保存会话草稿')
  await host.call('tabs.state.set', { key: 'draft', value: text })
}
```

1. 恢复时等待 `readDraft()` 完成再允许输入，避免旧值覆盖刚输入的文字。
2. 编辑后调用 `tabs.setDirty({ dirty: true })` 注册未保存提示。它本身不会写入草稿。建议合并连续输入并按顺序保存。
3. 只有保存成功且输入未再次变化时才清除未保存标记。失败时保留输入，告知用户可以重试。使用新方法前先检查 `host.has`。
4. Components 可直接使用 `atom('draft', '', { persist: 'session' })`，与同一标签页的 `tabs.state` 共用键空间。跨会话共享请另选[持久化范围](../reference/plugin-declarative-ui.md#state)。

| 场景                 | 设计时要考虑的行为                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 同窗移动、切换标签   | 移动保留实例。隐藏可能释放页面。HTML 可声明 `whenHidden: "keep"`，仍可能被回收。Components 再次显示时重新挂载      |
| 工作区变化、远程断线 | `workspace.readContext` 使用标签绑定的工作区，可能返回 `null`。空态应允许重试，避免继续显示旧数据                  |
| 私有状态             | 按扩展、执行主机、工作区、会话和标签页隔离，保存在本机。新建页的临时状态只在内存中，转为正式会话时不要依赖自动迁移 |
| 保存上限             | 每个 JSON 值 32 KiB，每扩展每会话 256 KiB，每扩展共 5 MiB、1,024 个键。超限保留上次成功写入的值                    |
| 关闭、删除与卸载     | 关闭标签页保留已保存状态。删除会话或卸载扩展清理对应状态。密钥使用 `secrets` 接口                                  |

## 版本兼容

本仓库的扩展标签页接口属于 Host API 1.11。实测 Manta 0.3.17 的 CLI 能校验入门清单，但会拒绝带 `tabs.open` 和 `tabId` 的新命令。校验清单发生在执行页面代码之前。兼容旧版时，保留基础 `panels` 声明，移除不支持的命令，在代码中用 `host.has` 检测可选能力。运行本仓库两个完整示例时，请使用包含该能力的桌面和 CLI 构建。

继续阅读[本地开发与验收](development.md)或[英文 API 示例](../reference/extension-tabs.md)。
