import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

type Manifest = {
  id: string
  name: string
  version: string
  description: string
  execution: string
  contributes: Record<string, unknown[]>
  capabilities?: { kind: string }[]
}

const catalog = [
  [
    'panels',
    'json-toolkit',
    '交互界面',
    'index.html',
    '在会话停靠区用＋打开 JSON 工具箱。输入 JSON，格式化并保存后，关闭再打开同一会话的标签页。'
  ],
  [
    'commands',
    'usage-dashboard',
    '交互界面',
    'src/dashboard.tsx src/dashboard.check.ts',
    '打开一个工作区并启动终端。在命令面板执行「打开用量仪表盘」，核对终端数和 Agent 状态。'
  ],
  [
    'customEditors',
    'custom-editors',
    '交互界面',
    'editor.html sample.memo',
    '在测试工作区里打开 sample.memo，切换到「便签」视图。输入文字，保存并回到源码视图核对内容。外部写入冲突时示例会并列保留两份文本。'
  ],
  [
    'settings',
    'settings',
    '交互界面',
    '',
    '在扩展的设置中切换「阅读字号」，重新打开设置检查保存结果。此示例仅演示设置表单，不修改宿主编辑器。'
  ],
  [
    'themes',
    'themes',
    '外观与语言',
    'dark.json',
    '在外观设置中选中「陶土夜色」。对比背景、文字和主按钮的颜色，试用后切回原主题。'
  ],
  [
    'terminalThemes',
    'terminal-themes',
    '外观与语言',
    'palette.json',
    '在终端设置中选择「微光终端」。使用支持 ANSI 输出的程序查看红色、绿色与黄色消息。'
  ],
  [
    'iconThemes',
    'icon-themes',
    '外观与语言',
    'icons.json folder.svg note.svg',
    '选中「纸页图标」后在文件树中查看文件夹和 README.md。图标路径从扩展根目录起算。'
  ],
  [
    'fonts',
    'fonts',
    '外观与语言',
    'GeistMono-Latin.woff2 GeistMono-OFL.txt',
    '在编辑器中选择 Geist Mono Latin，对比 i 和 W 的宽度。此字体只含拉丁字形，重新分发时请保留 SIL OFL 许可。'
  ],
  [
    'syntaxes',
    'syntaxes',
    '外观与语言',
    'grammar.json demo.tasks',
    '在测试工作区打开 demo.tasks。把 TODO 改为 DONE，再加入以 # 开头的注释。具体配色取决于编辑器主题。'
  ],
  [
    'languagePacks',
    'language-packs',
    '外观与语言',
    'pt-BR.json',
    '在语言设置中选择 Português (Brasil) · Demo，核对常规重试按钮。受保护的安全文案不接受扩展翻译。'
  ],
  [
    'newFiles',
    'new-files',
    '工作流程',
    'meeting.md',
    '从新建菜单选择「新建会议纪要」，检查草稿包含议程和行动项。保存前不会写入工作区。'
  ],
  [
    'keybindings',
    'keybindings',
    '工作流程',
    '',
    '先检查快捷键冲突。macOS 使用 ⌘ Shift J，其他平台使用 Ctrl Shift J，重复按键恢复左侧栏。'
  ],
  [
    'statusBarItems',
    'status-bar-items',
    '工作流程',
    '',
    '进入工作区后点击状态栏右侧的搜索按钮，确认可打开和收起搜索面板。'
  ],
  [
    'vmRecipes',
    'vm-recipes',
    '工作流程',
    'lab.json',
    '仅供已配置 SSH 的测试机。确保启动 Manta 的环境包含 Node、LAB_HOST、LAB_USER、LAB_ROOT，后者指向已准备好的远程项目根目录。检查连接目标再选择「SSH 测试机」，销毁步骤不会删除远程项目。'
  ],
  [
    'mcpServers',
    'mcp-servers',
    'Agent 与自动化',
    '',
    '目标主机需安装 Node。复核清单中的启动命令，在 MCP 设置中为测试工作区启用 demo-clock。让 Agent 调用 utc_now，核对返回的 UTC 时间。'
  ],
  [
    'skills',
    'skills',
    'Agent 与自动化',
    'skills/manta-meeting-notes/SKILL.md',
    '检查 SKILL.md 后在隔离的测试资料中启用。请 Agent 整理一段虚构会议纪要，核对未提供的责任人是否标为待确认。技能会同步到宿主的技能目录，可能跨项目生效。'
  ],
  [
    'events',
    'events',
    'Agent 与自动化',
    'worker.mjs',
    '改变编辑器字号后查看扩展日志。记录仅包含新字号，代码不读取文档内容。'
  ],
  [
    'hooks',
    'hooks',
    'Agent 与自动化',
    'worker.mjs',
    '在测试工作区显式保存空白的 .memo 文件。收到提醒后填写内容再保存。不会拦截其他扩展名或自动保存。'
  ]
] as const

export type ExampleSlug = (typeof catalog)[number][0]

export const examples = catalog.map(([slug, folder, category, files, instructions]) => {
  const directory = resolve(process.cwd(), '../../examples/extensions', folder)
  const manifest: Manifest = JSON.parse(
    readFileSync(resolve(directory, 'manta-extension.json'), 'utf8')
  )
  if (!manifest.contributes[slug]?.length) {
    throw new Error(`Missing contributes.${slug} in ${folder}`)
  }
  return {
    slug,
    folder,
    category,
    instructions,
    manifest,
    directory,
    title: manifest.name,
    description: manifest.description,
    paths: ['manta-extension.json', ...files.split(' ').filter(Boolean)]
  }
})
export type Example = (typeof examples)[number]
