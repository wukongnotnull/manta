# Manta 开发者中心

站点位于主仓库，GitHub Pages 的项目路径为 `/manta/developers/`。官方扩展目录仍由 [manta-extensions](https://github.com/wukongnotnull/manta-extensions) 维护。这个工程不参与桌面端打包。

## 本地运行

在仓库根目录使用 Node 24 和 pnpm 12.18，保留相邻的源码、示例和文档。网站有独立锁文件，无需安装桌面端依赖。

```sh
cd docs/developer
pnpm install --frozen-lockfile
pnpm run build
pnpm run verify
pnpm run preview --port 4391
```

打开 [本地预览](http://127.0.0.1:4391/manta/developers/)。`pnpm run dev` 用于编辑页面。完整搜索索引、下载包与校验值在构建后生成。更换路径时设置以斜杠开头和结尾的 `DEV_BASE` 与只含协议和主机的 `DEV_SITE`，重新构建并检查深链接。自动检查时设置 `ORCA_BACKGROUND_LAUNCH=1`。

## 维护内容

- 在 [中文指南](../extensions/README.md) 修改教程。在 `scripts/content/` 维护中文注释和贡献点说明。修改公开接口后同步维护生成源、参考文档、Schema、CLI 和教程。实际宿主模块、兼容字段及代码中的对象名必须可直接运行。
- `src/examples/data.ts` 明确列出可公开下载的工程和文件。先在隔离目录执行 `manta extension validate` 和 `manta extension inspect`，再对可信工程做运行检查。新增示例同步校验清单、源码、ZIP、权限和场景。不要嵌入真实工作区数据。模拟场景不能证明桌面端兼容。
- `src/tools/` 只从受信的模板源码提取字面量。改动模板后解压并核查生成结果，组件需用目标 CLI 重新检查。不要对陌生用户代码求值。
- `content/manta-extension-development.md` 维护 Skill 入口。`scripts/package.mjs` 统一生成 Markdown、AI 索引、Skill、离线包、校验值与 `snapshot.json`。禁止直接改 dist。`pnpm run verify` 检查站内链接、锚点、元数据、内容同步、示例 ZIP、清单 Schema 和文件摘要。

## 版本和发布

主分支进入开发预览。`releases.json` 为空时根入口也明确展示开发预览，预览禁止索引。稳定版本按新到旧排列，每项使用真实发行的 `tag`、完整 `commit` 和逐项实测的 `platforms` 数组（macOS、Windows、Linux）。录入前核对正式发行、各平台安装包所用的提交和真实运行结果。程序另行核对标签提交、公开发行状态与更新清单。可选的 `docs` 是仅补充文档的完整修订提交，不能借此更改宿主合约。缺少可构建网站源码的早期版本暂不收录。

在干净的 Linux CI 中运行 `node scripts/assemble.mjs`，从固定提交重新构建每个版本。目录 `.generated-pages/developers/` 包含默认入口、`preview/` 与 `v/<版本>/`。若输出已存在，先另存旧批次。完整快照包括来源、版本及各文件 SHA-256。变更报告比较 API 与指南页面，语义变更和迁移步骤必须人工写入更新日志。长期归档请保留发行提交、文档修订及对应完整构建包，核准后将离线资料、Skill 和校验值附到对应 GitHub Release。当前工作流不会改动桌面发行。

1. [构建工作流](../../.github/workflows/developer-pages.yml) 仅在相关改动时运行，PR 使用只读权限，在运行摘要中提供独立下载包，14 天后过期。下载后把内容放进临时目录的 `manta/developers/`，从临时目录用独立本地 HTTP 服务审阅。不要将未审查内容部署到正式域名。在线 PR 预览需要配置隔离托管。
2. 公开发布前检查 Pages 整站占用。当前工作流上传整个 Pages 站点，包含 `developers/` 和项目 404 页。若新增产品官网，必须先将官网文件一起合并进部署产物，避免覆盖。首次上线获准后选择 GitHub Actions 作为 Pages 来源，为 `github-pages` 设置部署保护，手动从 main 运行 Manta Developers 并勾选 publish。仅在验收通过后设置仓库变量 `DEVELOPER_PAGES_ENABLED=true` 启用后续自动发布。
3. 发布后核对项目子路径、页面刷新、中文搜索、ZIP 校验和、版本、下载和国内外实际访问。统计默认关闭。部署失败时保留之前的站点，不撤回桌面版本。
4. 回滚时暂停自动发布。用 [恢复工作流](../../.github/workflows/developer-rollback.yml) 输入仍在保留期内的成功主分支运行 ID。恢复整批 Pages 工件并核对来源摘要。若已过期，按已归档的源码和锁文件重建后重新审批。恢复完毕后再开启自动发布。
