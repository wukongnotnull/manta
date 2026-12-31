import { fields } from './fields.mjs'
import path from 'node:path'
import {
  read,
  guideSource,
  schema,
  checkNames,
  shared,
  exactlyOne,
  declaredNames,
  code,
  block,
  page
} from './shared.mjs'

const guides = {
  'README.md': ['docs', '开发指南', '完成第一个标签页，找到适合的贡献点，再学习校验、调试和发布。'],
  'quick-start.md': [
    'docs/quick-start',
    '第一个扩展标签页',
    '用两个文件做一个字符计数器，在 Manta 聊天或终端会话中试用。'
  ],
  'capabilities.md': [
    'docs/capabilities',
    '贡献点与权限',
    '按用途挑选扩展入口和最低执行级别，了解页面与后台的访问范围。'
  ],
  'development.md': [
    'docs/development',
    '本地开发与验收',
    '从模板启动，校验清单，在指定会话调试和截图。'
  ],
  'distribution.md': [
    'publish',
    '分发、上架与更新',
    '从本地文件夹到 Git 安装，再为团队目录和官方上架准备发行条目。'
  ],
  'tabs.md': [
    'docs/extension-tabs',
    '扩展标签页',
    '在会话中打开 HTML 或 Components 工具，按标签页管理草稿和未保存状态。'
  ]
}

// Only these known public documents participate in the site.
function link(href) {
  const [file, hash] = href.split('#')
  if (Object.hasOwn(guides, file)) {
    return `/${guides[file][0]}/${hash ? `#${hash}` : ''}`
  }
  if (file === 'text-count.png') {
    return '/text-count.png'
  }
  if (file.startsWith('../schemas/extensions/')) {
    return `/schemas/${path.posix.basename(file)}`
  }
  if (file.endsWith('-host-api.md')) {
    return hash ? `/api/${hash}/` : '/api/'
  }
  if (file.endsWith('-manifest.md')) {
    return '/api/manifest/'
  }
  if (file.startsWith('https://')) {
    return href
  }
  const target = path.posix.normalize(`docs/extensions/${file}`)
  if (!/^(?:docs\/reference\/[\w-]+\.md|examples\/extensions\/[\w./-]+|README\.md)$/.test(target)) {
    throw new Error(`未登记开发文档链接 ${href}`)
  }
  const revision = process.env.PUBLIC_REVISION || 'main'
  return `https://github.com/wukongnotnull/manta/blob/${encodeURIComponent(revision)}/${target}${hash ? `#${hash}` : ''}`
}

function guideBody(file) {
  return read(`docs/extensions/${file}`)
    .replace(/^# [^\n]+\n+/, '')
    .replace(/^\[开发指南\].*\n+/, '')
    .split('## 维护本指南')[0]
    .replace(/^\*\*四个预留字段\*\*.*$/m, '仅使用本表列出的贡献点。未开放字段请从清单中省略。')
    .replace(/\]\(([^)\n]+)\)/g, (_, href) => `](${link(href)})`)
    .trim()
}

const lessons = {
  themes: [
    '应用主题',
    '在外观设置中为编辑区域和界面添加配色。',
    '让主题条目的 path 指向随包 JSON。给主题分配稳定 id，升级时保留它以便恢复选择。',
    '检查选中态、正文对比度和语法着色。使用另一套配色后再切回，确认能恢复。',
    '动态应用颜色需要后台和 appearance:write，静态主题无需此权限。'
  ],
  terminalThemes: [
    '终端主题',
    '独立设置终端底色、前景和 ANSI 调色板。',
    '准备终端颜色文件，清单用 terminalThemes 指定路径。界面主题另用 themes 声明。',
    '在终端中显示常规文本和彩色日志，检查光标、选区、错误及警告是否清晰。',
    '不要把编辑器语法颜色直接当成终端调色板。'
  ],
  iconThemes: [
    '文件图标',
    '按文件名或扩展名在资源管理器中区分文件。',
    '在主题文件列出图标映射，按资源路径把图标一起打包，再从清单引用主题。',
    '打开包含已知类型、未知类型及文件夹的目录，检查映射与默认图标。',
    '大小写敏感的文件系统会暴露图标路径拼写问题。'
  ],
  fonts: [
    '字体家族',
    '把随包字体提供给终端、编辑器或界面字体选择器。',
    '为同一家族声明 family 与 faces，逐个指定字体文件、字重及样式。先确认字体允许再分发。',
    '在字体设置切换家族，检查粗体、中英文和等宽字符对齐。',
    '系统同名字体可能掩盖缺少的字形，换一台未安装该字体的设备复核。'
  ],
  syntaxes: [
    '语法高亮',
    '让编辑器识别一种语言及其文件后缀。',
    '指定语法文件路径和 scopeName，通过 extensions 或 filenames 关联文件。需要括号匹配时再提供配置。',
    '打开包含字符串、注释和嵌套语法的样本，检查自动识别和配色。',
    '语法规则与颜色主题独立。匹配正确但无颜色时，先对照主题的作用域。'
  ],
  languagePacks: [
    '界面语言包',
    '为 Manta 的已有界面文案提供译文。',
    '选择 locale，为语言文件设置路径。翻译文字时保持消息键和插值占位符不变。',
    '切换语言检查插值、较长的翻译及缺失项，再切回原来的语言。',
    '翻译文本不改变命令标识或清单字段名。'
  ],
  newFiles: [
    '新建文件模板',
    '在新建文件菜单或命令面板提供常用文件格式。',
    '设置文件类型的 id 和 extension。需要初始内容时，把 UTF-8 模板文件放在包内并填写 template。',
    '在临时文件夹新建文件，检查文件名后缀、初始内容和换行。',
    '清单引用模板时必须同时分发真实文件，单复制清单无法创建相同内容。'
  ],
  commands: [
    '命令入口',
    '把可搜索操作放入命令面板。',
    '给命令定义 id 和用户可识别的 title。打开自有标签页时使用 tabs.open 并指定 tabId。',
    '搜索命令标题并执行两次，确认目标是预期标签页或内置动作。',
    '省略 action 需要后台处理。旧版清单校验可能拒绝新的内置动作。'
  ],
  keybindings: [
    '快捷键',
    '通过键盘触发扩展已声明的命令。',
    '先在 commands 中提供命令，再用 command 引用它。为快捷键选择适当的 when 条件。',
    '在条件满足时和输入框内分别测试组合键，核对 Windows、Linux 与 macOS 修饰键。',
    '不要覆盖常用的系统或输入法快捷键，保留命令面板入口。'
  ],
  statusBarItems: [
    '状态栏项目',
    '显示简短提示，或为常用命令提供点击入口。',
    '指定稳定的 id、内容和说明。可绑定命令。若需动态更新，在后台调用 statusBar.update。',
    '启用后检查对齐、窄窗口和提示，停用时确认项目消失。',
    '动态更新仅维持到重启。后台首次激活时需要重新同步数据。'
  ],
  vmRecipes: [
    '虚拟机配方',
    '向宿主提供可选环境的创建配置，例如连接已经准备好的 SSH 工作区。',
    '先阅读示例配方，再将 path 指向受版本控制的配方文件。检查镜像、资源用量和外部依赖。',
    '按示例要求配置测试用 SSH 主机和远程目录，检查连接目标及创建步骤，再决定是否执行。',
    '不要把密钥写入配方。执行结果还取决于本机环境变量、命令和远程主机状态。'
  ],
  mcpServers: [
    'MCP 服务',
    '为宿主启动的 Agent 提供工具服务配置。',
    '选择 URL 或本地命令方式之一，分别声明连接地址或可执行文件与参数。',
    '先审核目标地址与命令，授权后在新开的 Agent 会话检查可用工具。禁用后再开会话对照。',
    '确认命令在目标主机上可用。不要提交真实凭据或把用户输入拼进启动命令。'
  ],
  skills: [
    'Agent 技能',
    '将可复用的操作指引分发给支持 Skill 的 Agent。',
    '为技能指定目录及名称，入口文件命名为 SKILL.md。辅助资料也放在此目录内。',
    '在隔离环境启用后新建会话，核对技能名称和内容，检查已有同名用户文件未被覆盖。',
    '审批范围包含目录内配套文件。更新文档时重新检查实际分发内容。'
  ],
  panels: [
    '扩展标签页',
    '让用户在当前聊天或终端会话打开工具。',
    '指定标签页 id、标题和入口。HTML 适合自由布局，Components 适合使用宿主提供的控件。',
    '加载示例，在两个会话中各打开一次，检查草稿隔离和关闭提醒。',
    '隐藏后页面可能回收。需要恢复的非敏感数据要主动保存。'
  ],
  customEditors: [
    '自定义编辑器',
    '为特定文件提供可视化编辑视图。',
    '用 extensions 或 filenames 精确限定文件范围，指定入口和内容类型。在编辑器入口使用宿主的文档 API。',
    '用副本打开目标文件，编辑、保存、重新打开，再模拟外部变更。',
    '遇到版本冲突时保留未保存输入，提示用户重新读取文件后合并。'
  ],
  settings: [
    '扩展设置',
    '让用户控制偏好值，无需手工编辑源码。',
    '声明唯一 key、展示标题、类型及默认值。数值可限定范围，枚举选项可配置展示名称。',
    '在设置页修改值，重新打开并检查是否保留，再测试边界和重置。',
    '用代码读写需要 settings:own。敏感值应交给 secrets 接口。'
  ],
  events: [
    '事件订阅',
    '在后台响应工作区变化、Agent 状态或编辑器外观更新。',
    '声明 main 和 events 中的 on。在后台订阅相同事件，停用时释放监听。',
    '用模拟事件检查处理函数，再触发一次真实变更，确认没有重复监听。',
    '工作区和 Agent 事件分别要求 workspace:read 和 agent:read。编辑器排版事件无需额外权限。'
  ],
  hooks: [
    '操作钩子',
    '在宿主执行操作前修改或拒绝请求，或在完成后观察结果。',
    '指定 event，按事件支持范围选择继续、改写或拒绝。为必须阻止的操作选择合适的 onError。',
    '在隔离工作区用正常值、拒绝值及超时分别验证。保持处理函数短小。',
    '默认处理失败会放行。只有支持拒绝的事件才适合作为拦截点。'
  ]
}

function contribution(key, level) {
  const [name, intro, implementation, verification, caution] = lessons[key]
  const slug = key === 'panels' ? 'extension-tabs' : key
  const folder =
    { panels: 'json-toolkit', commands: 'usage-dashboard' }[key] ??
    key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
  const manifest = JSON.parse(read(`examples/extensions/${folder}/manta-extension.json`))
  const { contributes, execution, capabilities = [] } = manifest
  if (!contributes[key]?.length) {
    throw new Error(`缺少教学示例 ${key}`)
  }
  const item = schema.properties.contributes.properties[key]
  const definition = item.items.$ref.split('/').at(-1)
  const related = [
    '[清单字段](/api/manifest/)',
    '[权限对照](/api/permissions/)',
    '[本地调试](/docs/development/)'
  ]
  if (key === 'events' || key === 'hooks') {
    related.unshift(`[完整载荷](/api/${key}/)`)
  }
  const copy = [
    intro,
    '## 选择入口',
    `在清单中声明 ${code(`contributes.${key}`)}，每个扩展最多 ${item.maxItems} 项。最低执行级别为 ${code(level)}。组合多个贡献点时，选择满足所有要求的执行级别。`,
    '## 实现步骤',
    implementation,
    '## 示例与权限',
    `[${manifest.name} 示例](/examples/${key}/) 使用 ${code(execution)}，${capabilities.length ? `请求 ${capabilities.map((c) => code(c.kind)).join('、')}` : '未声明额外的宿主权限'}。下方摘自示例的 ${code('manta-extension.json')}，仅展示贡献部分。下载完整工程以取得其余字段和资源。`,
    block('json', JSON.stringify({ contributes }, null, 2)),
    '## 字段参考',
    fields(definition),
    ...(key === 'fonts' ? ['### 字体文件 faces', fields('FontFaceContribution')] : []),
    '## 本地验证',
    '解压后进入示例目录。先检查路径和授权范围，确认可信后再加载。执行任意后台入口前，请仔细检查它会在本机执行的命令。',
    block('sh', 'manta extension validate .\nmanta extension inspect .'),
    verification,
    '## 兼容性与限制',
    caution,
    '## 下一步',
    related.join(' · ')
  ]
  if (key === 'panels') {
    copy.splice(1, 0, guideBody('tabs.md'))
  }
  return page(
    `docs/${slug}`,
    name,
    intro,
    copy.join('\n\n'),
    key === 'panels' ? 'docs/extensions/tabs.md' : 'docs/developer/scripts/content/guides.mjs',
    [key, `contributes.${key}`]
  )
}

export function buildGuides() {
  const policyFile = exactlyOne(`${shared}/contributions`, '-contribution-points.ts')
  const policy = read(policyFile)
  const live = declaredNames(policyFile, 'CONTRIBUTION_POINTS')
  const openings = Object.entries(schema.properties.contributes.properties)
    .filter(([, v]) => v.maxItems > 0)
    .map(([name]) => name)
  checkNames('贡献点 Schema', openings, live)
  checkNames('独立教程', Object.keys(lessons), live)
  const source = read(guideSource)
  const rows = [...source.matchAll(/^\| \[`(\w+)`\].+?\|\s*`([a-z-]+)`/gm)]
  checkNames(
    '教程执行级别',
    rows.map((entry) => entry[1]),
    live
  )
  const levels = [...policy.matchAll(/^  (\w+): \{ execution: '([a-z-]+)'/gm)].map(
    ([, key, level]) => `${key}:${level}`
  )
  checkNames(
    '执行级别策略',
    rows.map(([, key, level]) => `${key}:${level}`),
    levels
  )
  const tutorials = rows.map(([, key, level]) => contribution(key, level))
  const index = tutorials
    .map(
      ({ slug, title, aliases, description }) =>
        `- [${title}](/${slug}/) · ${code(aliases[0])} · ${description}`
    )
    .join('\n')
  const pages = Object.entries(guides)
    .filter(([file]) => file !== 'tabs.md')
    .map(([file, [slug, title, description]]) => {
      let text = guideBody(file)
      if (slug === 'docs') {
        text += `\n\n## 全部贡献点教程\n\n${index}`
      }
      if (slug === 'docs/capabilities') {
        for (const tutorial of tutorials) {
          const token = `[${code(tutorial.aliases[0])}]`
          text = text.replace(
            new RegExp(`\\[${code(tutorial.aliases[0])}\\]\\([^)]+\\)`),
            `${token}(/${tutorial.slug}/)`
          )
        }
      }
      return page(slug, title, description, text, `docs/extensions/${file}`)
    })
  const manifest = page(
    'api/manifest',
    '扩展清单',
    '查询清单 v2 字段及贡献类型，区分格式、扩展和宿主版本。',
    [
      '在扩展根目录只放一份 `manta-extension.json`。标记必需的字段始终填写。某些可选字段在特定执行级别下必需，例如后台执行需要 `main`。未识别的字段可能导致加载被拒绝。',
      '[查看扩展 Schema](/schemas/manta-extension.v2.schema.json) · [查看目录 Schema](/schemas/manta-catalog.v2.schema.json) · [从零创建扩展](/docs/quick-start/)',
      '## 顶层字段',
      fields(),
      '## 校验与兼容性',
      '使用 `manta extension validate .` 检查当前目录。Schema 只能检查结构。清单校验、资源路径、宿主兼容性和用户审批分别验证。清单格式、Host API 与 Manta 应用版本各自演进，请以目标应用的实测结果为准。',
      '## 贡献类型',
      index
    ].join('\n\n'),
    'docs/developer/scripts/content/fields.mjs',
    Object.keys(schema.properties)
  )
  return { pages: [...pages, ...tutorials], manifest }
}
