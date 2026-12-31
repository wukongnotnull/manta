# 分发、上架与更新

[开发指南](README.md) / 发布

| 目标                     | 交付物                              | 接收方                         |
| ------------------------ | ----------------------------------- | ------------------------------ |
| 给同事试用               | 含清单和全部运行资源的文件夹        | 解压后用本地路径安装           |
| 从独立仓库安装           | 根目录含清单的 Git 提交或版本标签   | 按仓库地址安装                 |
| 让团队浏览和更新多款扩展 | 含 `manta-catalog.json` 的 Git 仓库 | 审核并添加目录后按完整标识安装 |
| 申请进入 Manta 官方目录  | 官方仓库中的扩展源码及固定发行条目  | 由官方目录维护者审核合入       |

## 1. 整理可安装文件

以[字符计数](quick-start.md)为例，交付目录的根部直接放 `manta-extension.json` 和 `index.html`。有编译步骤时先构建，再检查入口和所有相对引用。保留运行需要的脚本、样式、字体、图标、模板和许可证。排除密钥、调试输出、真实数据、个人配置和不需要的依赖。

在目录的上一级执行以下命令。测试正式安装前，先卸载同名开发目录登记，避免开发副本覆盖安装版本。

```sh
manta extension validate ./text-count
manta extension inspect ./text-count
manta extension install ./text-count
manta extension open local.text-count --tab count
```

首次安装可执行代码时，核对请求并按提示使用 `--approve`。可以将目录压缩后传输，接收方先解压，再指向包含清单的目录。不要把压缩文件路径交给 `install`。本地安装复制当时的内容，之后修改原目录需执行 `manta extension update local.text-count` 才会更新安装副本。

## 2. 通过 Git 分发

以下 `acme`、仓库、标签及标识均为示例。用真实值替换。扩展仓库根目录应包含清单。将准备交付的文件提交到可访问的仓库，为发布提交设置对应版本标签，例如清单 `0.1.0` 对应 `v0.1.0`。

```sh
manta extension install acme/text-count@v0.1.0
manta extension list
manta extension update acme.text-count
```

也可以用 HTTPS 或 SSH Git URL 以及 `--ref`。私有仓库需由安装所在的宿主获得读取权限。默认使用仓库所有者与清单 ID 组合标识，`local.text-count` 和 `acme.text-count` 可能同时存在。不要假定两者共用数据。多个扩展放在同一仓库时，用下一节的 `source.path` 分别指定子目录。

## 3. 生成固定发行条目

在扩展源码已提交的 Git 仓库中执行。假设仓库结构为 `extensions/text-count/manta-extension.json`。

```sh
manta extension validate ./extensions/text-count
manta extension release-entry ./extensions/text-count --json
```

命令从 Git 的 `HEAD` 读取发行内容，未提交的修改不会进入发行条目。核对 `result.entry.version`、完整 `commit`、`contentHash`、`execution`、`minimumManta` 和贡献摘要。**复制完整的 `result.entry` 对象**。如果有 `result.sourcePath`，将它写到目录条目的 `source.path`。清单位于仓库根目录时省略 `path`。

创建团队目录时，以以下结构为模板。将 `releases` 中的占位对象整体替换为刚生成的对象，修改仓库 URL、分支、发布者和路径后再校验。`owner` 指目录发布者，`extensions[].id` 对应扩展来源及其清单 ID。

```json
{
  "catalogVersion": 2,
  "name": "Acme 扩展目录",
  "owner": "acme",
  "extensions": [
    {
      "id": "acme.text-count",
      "source": {
        "kind": "git",
        "url": "https://github.com/acme/tools.git",
        "ref": "main",
        "path": "extensions/text-count"
      },
      "description": "离线统计文本中的 Unicode 码点。",
      "releases": [{ "replace": "result.entry" }]
    }
  ]
}
```

在目录仓库根部保存 `manta-catalog.json`，运行 `manta extension validate ./manta-catalog.json`。校验通过后，按团队流程提交并发布目录。离线校验不会证明其他机器有权限拉取源码，发布前还要从干净环境试装。

```sh
manta extension catalog add acme/team-catalog --ref main
manta extension catalog list
manta extension install acme.text-count
```

添加目录意味着信任它选择安装和更新的来源。核对 URL 和分支后，用命令返回的指纹批准。多个目录提供相同标识时，用 `--catalog` 指定目录 ID 或 URL。详见[目录参考](../reference/plugin-catalog.md)。

## 4. 申请官方上架

官方目录为 [wukongnotnull/manta-extensions](https://github.com/wukongnotnull/manta-extensions)。按该仓库的 [README](https://github.com/wukongnotnull/manta-extensions#readme) 与维护者约定提交。建议先准备以下材料。

1. 在 `extensions/<extension-id>/` 放入完整扩展、说明和许可证。附上支持版本、权限理由、模拟数据截图和复现命令，核对[上架检查](../reference/plugin-listing-policy.md)。
2. 外部贡献者可通过 Fork 或分支提交源码 PR，说明拟上架的 ID。由维护者决定是否接收及合入方式。
3. 以官方仓库中实际可访问的合入提交生成发行条目。若合并方式改变提交号，应重新生成。由维护者或按其要求提交目录更新，固定最终提交与内容。
4. 校验目录并从目录试装，核对发布者、权限、截图、入口与卸载行为。以正式目录中的可用条目为准。仅发布自己的 Git 标签不会自动上架。

## 5. 更新与回退

- 扩展作者为新版本准备新的清单版本和提交，重新生成发行条目。最新条目放在 `releases` 最前方。提高最低宿主版本时保留旧版条目，供较旧客户端选择兼容版本。
- 目录安装跟随原目录，Git 分支安装跟随分支，版本标签安装查找更新版本标签，固定提交保持不变。新增访问、提高执行级别或改变受审批保护的内容时，用户可能需要再次确认。
- 出现问题时先停止推广受影响版本。目录维护者可恢复已验证的目录条目。对已经安装的用户，提供可验证的修复版本和迁移说明。不要承诺已安装副本会自动降级。卸载可能清除本地数据，操作前提醒用户导出重要内容。
