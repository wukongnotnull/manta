import { entries, exactlyOne, read, checkNames, code, block, page, shared } from './shared.mjs'

const commands = {
  create: '从模板生成工程。选择空目录，创建后检查清单文件名与所需权限。',
  types: '更新编辑器使用的类型定义。升级 CLI 后重新生成并检查类型差异。',
  validate: '离线检查清单与文件引用。适合在加载陌生扩展前使用，不执行扩展代码。',
  inspect: '列出扩展声明的能力和授权范围，对照预期检查新增访问。',
  check: '在本机挂载 Components，静态检查编辑器。会运行未隔离的代码，仅用于可信工程。',
  test: '执行扩展自带的测试。使用当前用户权限，仅在审查源码后运行。',
  'release-entry': '从 Git 提交生成带内容哈希的发行条目。先提交所有需要分发的资源。',
  'dev load': '将目录注册到开发环境。检查审批提示，加载前核实路径与身份。',
  'dev watch': '监听变更和日志，保存时重载。用 Ctrl+C 结束监听并卸载开发目录。',
  'dev reload': '重载已登记的目录。请求权限增长时重新核对审批信息。',
  'dev inspect': '为已打开的开发页面启动调试工具。先打开对应标签页。',
  'dev emit': '向开发中的扩展发出模拟事件。载荷格式见事件参考。',
  'dev hook': '向开发钩子传入合成数据，检查放行、改写和拒绝结果。',
  'dev request': '向当前扩展的后台处理器发送请求。检查处理器名称及超时设置。',
  'dev unload': '移除开发目录登记并保留源码。结束调试后用 list 核实。',
  list: '查看宿主中的扩展标识及运行状态，后续命令使用实际返回的完整标识。',
  'system on': '在目标宿主开启扩展系统。确认该宿主上已有扩展的启用状态。',
  'system off': '停用整个扩展系统。若只需关闭一个扩展，请使用 disable。',
  enable: '启用已安装扩展。若要求审批，请先阅读当前版本的访问范围。',
  disable: '停用指定扩展，保留安装记录。用于排查扩展之间的冲突。',
  restart: '重新启动指定扩展。先保存页面中的未提交操作。',
  open: '在桌面会话打开扩展标签页，或为目标文件启动自定义编辑器。',
  shot: '将扩展界面保存为 PNG。用模拟数据，避免截入真实聊天、凭据和路径。',
  logs: '读取扩展的运行日志。分享前检查本地路径、用户输入和机密数据。',
  install: '从本地目录、Git 或已配置的目录安装。先确认提交和权限。',
  update: '更新指定扩展或全部扩展。核实新增能力，按需重新审批。',
  uninstall: '移除指定扩展。操作前备份需要保留的本地内容。',
  'catalog list': '列出可用扩展目录，核对目录来源和标识。',
  'catalog add': '添加 Git 来源的扩展目录。先确认仓库所有者、分支和审批指纹。',
  'catalog rm': '移除目录来源。是否卸载已安装的扩展请单独决定。'
}

export function buildCommands() {
  const prefix = shared.split('/').at(-1).slice(0, -1)
  const templates = [
    ...read(exactlyOne(`src/cli/${prefix}s/authoring`, '-template-names.ts')).matchAll(
      /^  '([\w-]+)'/gm
    )
  ].map(([, name]) => name)
  const usage = new Map()
  for (const name of entries('src/cli/specs').filter(
    (f) => f === `${prefix}.ts` || (f.startsWith(`${prefix}-`) && f.endsWith('.ts'))
  )) {
    const source = read(`src/cli/specs/${name}`)
    const declared = [...source.matchAll(/^\s*path: \[([^\]]+)\]/gm)]
    for (const [i, match] of declared.entries()) {
      const [domain, ...parts] = [...match[1].matchAll(/'([^']+)'/g)].map(([, part]) => part)
      if (domain !== prefix) {
        continue
      }
      const body = source.slice(match.index, declared[i + 1]?.index)
      const value = body.match(/usage:\s*(['"`])(.+?)\1,/s)?.[2]
      const key = parts.join(' ')
      if (!value || usage.has(key)) {
        throw new Error(`命令定义错误 ${key}`)
      }
      const flags = value
        .replace(/^\S+ \S+ /, '')
        .replace('${TEMPLATES}', templates.join('|'))
        .replace(/\w+-catalog\.json/g, 'manta-catalog.json')
        .replace(new RegExp(`\\w+-${prefix}\\.json`, 'g'), 'manta-extension.json')
        .replaceAll(`${prefix}-key`, 'extension-key')
      if (!(flags === key || flags.startsWith(`${key} `))) {
        throw new Error(`命令用法不匹配 ${key}`)
      }
      usage.set(key, flags)
    }
  }
  checkNames('CLI', [...usage.keys()], Object.keys(commands))
  const source = 'docs/developer/scripts/content/commands.mjs'
  const body = [
    '先用 `manta --version` 和 `manta extension --help` 确认当前环境。下面尖括号表示待替换的值，方括号表示可选参数，竖线分隔不同取值。',
    '遇到 `approval_required` 或 `approval_stale` 时，阅读请求的能力和来源，待使用者同意后按最新提示继续。请勿自动确认或在脚本中固化指纹。',
    '[本地开发](/docs/development/) · [分发与上架](/publish/) · [事件](/api/events/) · [钩子](/api/hooks/)',
    '## 脚手架模板',
    `${templates.map(code).join('、')}。`,
    ...Object.entries(commands).flatMap(([name, description]) => [
      `## ${name}`,
      description,
      block('text', `manta extension ${usage.get(name)}`)
    ])
  ]
  return page(
    'api/cli',
    'CLI 命令',
    `从创建、验证和调试到安装和管理目录，查阅 ${usage.size} 条扩展命令。`,
    body.join('\n\n'),
    source,
    [...usage.keys()].map((k) => `manta extension ${k}`)
  )
}
