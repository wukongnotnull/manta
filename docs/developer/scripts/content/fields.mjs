import { schema, table, code } from './shared.mjs'

const fileMatch = {
  extensions: '带点的文件后缀，忽略大小写。优先匹配较长的后缀。',
  filenames: '只含文件名，忽略大小写。比后缀匹配优先。'
}
const command = '本扩展 commands 中的命令标识。'
const descriptions = {
  PanelContribution: {
    icon: '使用内置图标名或 SVG 路径对象。默认 puzzle。',
    entry: '相对扩展根目录的入口。HTML 可直接使用页面，Components 可使用 TSX。',
    ui: '默认 html。选择 components 时由 Manta 绘制组件树。',
    whenHidden: '默认 close。HTML 可用 keep 请求保留页面，仍需主动保存数据。'
  },
  CommandContribution: {
    when: '默认 global。workspace 仅在有工作区时可用。',
    action: '要执行的内置动作。没有此字段时需要后台处理命令。',
    tabId: '当 action 为 tabs.open 时必填，必须匹配同一扩展的标签页。',
    replaces: '由该后台命令接管的内置动作。'
  },
  EventContribution: { on: '订阅的宿主事件，后台处理器使用相同的名称。' },
  HookContribution: {
    event: '后台处理的钩子名称。',
    onError: '异常或超时时默认 pass 放行。需要拒绝时选择 deny。'
  },
  LanguagePackContribution: {
    locale: 'BCP 47 语言标识，忽略大小写后不可重复。',
    path: '翻译 JSON 文件。',
    displayName: '在设置中显示的本地语言名称。'
  },
  KeybindingContribution: {
    command,
    key: '例如 Mod+Shift+K。Mod 在 macOS 对应 Cmd，在其他平台对应 Ctrl。',
    when: '快捷键的可用场景，必须与命令一致。'
  },
  VmRecipeContribution: { path: '环境配方 JSON 文件。每个文件只登记一次。' },
  ThemeContribution: { path: '主题配置 JSON，相对于扩展根目录。' },
  FontContribution: {
    family: '字体选择器中的家族名。宿主附加扩展标识以区分来源。',
    faces: '字体文件、字重及样式。扩展内字体文件合计最多 8 MB。'
  },
  FontFaceContribution: {
    path: 'WOFF 或 WOFF2 字体文件，单个最多 2 MB。',
    weight: 'CSS 字重或可变字体范围，默认 400。',
    style: '字形样式，默认 normal。'
  },
  SyntaxContribution: {
    ...fileMatch,
    scopeName: '唯一的 TextMate 根作用域。',
    path: 'TextMate 语法 JSON 文件。',
    configuration: '定义注释、括号和自动闭合对的语言配置文件。'
  },
  CustomEditorContribution: {
    ...fileMatch,
    icon: '显示在文件标签页上的图标，默认使用扩展图标。',
    entry: '编辑器 HTML 或由 Manta 编译的 TS、TSX 入口。',
    priority: 'default 自动打开匹配文件。option 只在视图切换菜单中提供选项。',
    contentKind: '默认 text 使用文本内容。bytes 用于二进制文件。',
    frame: '默认 any。isolated 要求桌面端提供隔离环境。'
  },
  NewFileContribution: {
    extension: '含点的后缀，决定新文件的编辑器选择。',
    template: '可选的 UTF-8 模板文件，最大 256 KB。省略时建立空文件。',
    icon: '新建菜单中的图标，默认使用扩展图标。'
  },
  SettingContribution: {
    key: '扩展内唯一，代码使用此键读写。',
    description: '设置标题下方的说明。',
    type: '值的类型。',
    default: '用户尚未修改时的初始值。',
    enum: '可选值列表，显示为选择器。',
    enumLabels: '与可选值一一对应的显示名称。',
    minimum: '允许的最小值。',
    maximum: '允许的最大值。',
    maxLength: '字符串的最大字符数。',
    multiline: '字符串是否使用多行输入框。',
    placeholder: '文本或数字为空时显示的提示。'
  },
  StatusBarItemContribution: {
    text: '简短的状态说明。',
    icon: '文字前的内置图标。',
    tone: '状态颜色，默认 neutral。',
    tooltip: '鼠标悬停提示，默认显示扩展名。',
    alignment: '状态栏中的位置，默认为右侧。',
    command
  },
  McpServerContribution: {
    name: 'Agent 使用的服务名，在扩展内唯一。',
    url: '远程 Streamable HTTP 地址，与 command 二选一。',
    command: '启动本地标准输入输出服务的可执行文件。',
    args: '传给本地命令的参数。',
    env: '本地命令的环境变量。请勿写入敏感信息。'
  },
  SkillContribution: {
    name: '安装时使用的技能文件夹名。',
    path: '含有 SKILL.md 和相关资料的包内目录。',
    description: '详情及审批界面的简介，省略时读取 SKILL.md。'
  }
}

const manifestNotes = {
  $schema: '编辑器自动补全用的 Schema 地址。',
  manifestVersion: '新扩展使用清单格式 2。',
  execution: '整个扩展使用的最高执行级别。',
  id: '使用小写英文、数字及连字符。发布后保持不变。',
  publisher: '新项目省略此字段。发布者取自安装来源。',
  name: '用户看到的扩展名称。',
  version: '扩展自身的语义化版本。',
  description: '简述用途和用户可以完成的任务。',
  author: '维护者名称和联系方式。',
  repository: '扩展源码的仓库。',
  license: '扩展的授权许可。',
  homepage: '扩展主页。',
  icon: '随包图标。',
  engines: '在 manta 字段填写经验证的最低兼容版本，例如 `>=0.3.15`。',
  main: '后台入口文件，仅用于 trusted-worker。',
  contributes: '按贡献类型分组的数组。',
  capabilities: '以 kind 声明的权限列表。',
  cover: '展示封面。',
  screenshots: '展示用截图。'
}

function fieldInfo(field) {
  const details = [field.type ?? 'JSON']
  if (field.const !== undefined) {
    details.push(String(field.const))
  }
  if (field.enum) {
    details.push(field.enum.length <= 12 ? field.enum.join(' / ') : `${field.enum.length} 种可选值`)
  }
  if (field.maxLength) {
    details.push(`最多 ${field.maxLength} 字符`)
  }
  if (field.maxItems) {
    details.push(`最多 ${field.maxItems} 项`)
  }
  if (field.deprecated) {
    details.push('已弃用')
  }
  return details.join(' · ')
}

export function fields(key) {
  const definition = key ? schema.$defs[key] : schema
  const notes = key
    ? { id: '此类贡献中的唯一标识。', title: '界面中的显示名称。', ...descriptions[key] }
    : manifestNotes
  return table(
    ['字段', '是否必需', '类型和限制', '用途'],
    Object.entries(definition.properties).map(([name, field]) => {
      const summary =
        notes[name] ??
        (name.endsWith('Api') ? 'Host API 主版本。仅用于 sandboxed-ui 或 trusted-worker。' : null)
      if (!summary) {
        throw new Error(`未补充中文说明 ${name}`)
      }
      return [
        code(name),
        definition.required?.includes(name) ? '必需' : '可选',
        fieldInfo(field),
        summary
      ]
    })
  )
}
