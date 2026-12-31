# 第一个扩展标签页

[开发指南](README.md) / 入门

做一个本地字符计数器。输入 `Manta 🐋` 时显示 **7 个码点**，包括中间的空格。输入留在当前页面，关闭页面即丢弃。这个例子无需 Node 依赖、后台进程或工作区读取权限。

## 1. 准备桌面端

启动 Manta，打开一个聊天或终端会话。在终端运行以下命令。

```sh
manta --version
manta extension --help
```

找不到命令时，先检查 Manta CLI 是否在 PATH 中。使用源码时按[开发环境说明](../../README.md#开发者源码运行)安装依赖，在仓库根目录执行 `pnpm run build:cli` 和 `pnpm dev`。另开终端，在仓库根目录用 `node out/cli/index.js` 替换下文的 `manta`，并确保 CLI 和桌面连接同一份开发资料。

## 2. 建立文件夹

在当前目录中新建 `text-count`，用 UTF-8 保存以下两个文件。文件名和大小写要与清单一致。

```text
text-count/
├── manta-extension.json
└── index.html
```

**manta-extension.json**

```json
{
  "manifestVersion": 2,
  "id": "text-count",
  "name": "字符计数",
  "version": "0.1.0",
  "engines": { "manta": ">=0.3.15" },
  "execution": "sandboxed-ui",
  "contributes": {
    "panels": [{ "id": "count", "title": "字符计数", "icon": "code", "entry": "index.html" }]
  }
}
```

`text-count` 标识整个扩展，`count` 标识其中一个标签页。`version` 是这个示例自己的版本。`engines.manta` 沿用脚手架的示例值，发布时应填写你已验证支持的最低宿主版本。

**index.html**

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>字符计数</title>
    <style>
      body {
        margin: 0;
        padding: 12px;
        display: grid;
        gap: 8px;
        font:
          13px/1.5 system-ui,
          sans-serif;
        background: var(--orca-background);
        color: var(--orca-foreground);
      }
      textarea {
        min-width: 0;
        padding: 12px;
        border: 0;
        border-radius: 8px;
        resize: vertical;
        font: inherit;
        color: inherit;
        background: var(--orca-secondary);
      }
      textarea:focus-visible {
        outline: 2px solid var(--orca-ring);
      }
      output {
        color: var(--orca-muted-foreground);
      }
    </style>
  </head>
  <body>
    <label for="source">输入要统计的文本</label>
    <textarea id="source" rows="6"></textarea>
    <output id="total" for="source" aria-live="polite">0 个码点</output>
    <script>
      const source = document.getElementById('source')
      const total = document.getElementById('total')
      source.addEventListener('input', () => {
        total.value = Array.from(source.value).length + ' 个码点'
      })
    </script>
  </body>
</html>
```

页面沿用宿主提供的颜色变量。这里按 Unicode 码点计数，组合表情可能包含多个码点。页面代码只操作自己的 DOM。

## 3. 校验并加载

在 `text-count` 的**上一级目录**执行。下面的路径都相对于这个目录。

```sh
manta extension validate ./text-count
manta extension inspect ./text-count
manta extension dev load ./text-count
```

前两条命令检查文件和所需访问。若桌面端尚未启用扩展系统，在扩展管理页启用，或执行 `manta extension system on` 后重新加载。HTML 会执行代码，首次加载通常返回 `approval_required`。确认路径和执行级别后，复制 CLI 返回的完整命令重试。审批指纹与当前内容绑定，请勿复制别人的指纹。

加载成功后用 `manta extension list` 核对标识，通常是 `local.text-count`。

## 4. 在会话中试用

在支持扩展标签页的 Manta 桌面端，点击停靠区的 **＋**，选择「字符计数」。也可以执行以下命令。

```sh
manta extension open local.text-count --tab count
```

输入 `Manta 🐋`，检查数量从 0 变成 7。再打开一次同一标签页，应回到已有实例。在另一个会话打开，输入区应为空。若帮助中没有 `--tab`，请先读[版本兼容说明](tabs.md#版本兼容)。

[查看示例运行截图](text-count.png)

## 5. 修改并卸载

把页面里的「输入要统计的文本」改成自己喜欢的提示，保存后观察重载。必要时执行第一条命令。结束开发时执行第二条，移除开发目录登记，保留源码文件。

```sh
manta extension dev reload ./text-count
manta extension dev unload ./text-count
```

接下来可以为它加上[按会话保存草稿和命令入口](tabs.md)，或按[分发指南](distribution.md)交给别人安装。
