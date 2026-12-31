import {
  hostDoc,
  read,
  entries,
  shared,
  code,
  page,
  table,
  block,
  permissionRows,
  checkNames
} from './shared.mjs'

const source = 'docs/developer/scripts/content/methods.mjs'
const bridge = hostDoc.match(/^\| \[`([\w.]+\.request)`\]/m)[1]
const annotations = {
  'workspace.readContext': ['读取当前工作区、分支和终端。没有关联工作区时返回 null。'],
  'terminal.sendText': [
    '向指定终端写入文字。enter 会提交输入，须先让用户核实目标和内容。',
    "{ terminalId, text: 'hello', enter: false }"
  ],
  'notifications.show': [
    '发出桌面通知。读取 delivered 判断是否送达。',
    "{ title: '检查完成', body: '未发现问题' }"
  ],
  'storage.get': ['读取当前扩展的 JSON 数据。找不到键时 value 为 null。', "{ key: 'view' }"],
  'storage.set': [
    '写入扩展私有数据。同一扩展的不同页面可以共享这份值。',
    "{ key: 'view', value: 'compact' }"
  ],
  'storage.delete': ['移除扩展的指定数据。删除前确认用户不再需要它。', "{ key: 'view' }"],
  'storage.keys': ['列出扩展存储中已有的键，不包含各键对应的值。'],
  'secrets.get': ['读取本扩展的密钥。缺失时返回空值，避免将返回值写入日志。', "{ key: 'service' }"],
  'secrets.set': [
    '使用系统密钥存储保存凭据。写入前先检查 secrets.protection。',
    "{ key: 'service', value: secret }"
  ],
  'secrets.delete': ['在用户断开服务后移除指定密钥。', "{ key: 'service' }"],
  'secrets.protection': ['判断系统是否能安全保存凭据。返回 unavailable 时停用保存入口。'],
  'settings.get': ['一次读取扩展拥有的全部设置，键来自 contributes.settings。'],
  'settings.set': [
    '写入扩展已声明的设置项。值需要符合清单规定的类型和范围。',
    "{ key: 'compact', value: true }"
  ],
  'shell.openExternal': [
    '用默认浏览器打开 http、https 或邮件地址。用户取消时 opened 为 false。',
    "{ url: 'https://github.com/wukongnotnull/manta' }"
  ],
  'files.saveAs': [
    '在桌面保存对话框中提供字符串或最多 64 MiB 的 ArrayBuffer。用户可以取消，扩展无法获取保存路径。',
    "{ suggestedName: 'notes.txt', data: 'Manta' }"
  ],
  'tabs.open': [
    '在发起操作的会话中打开或聚焦本扩展声明的标签页。id 要匹配清单。',
    "{ id: 'count' }"
  ],
  'tabs.getContext': ['获取当前扩展标签页的标识和可见状态。不会返回会话或工作区的原始标识。'],
  'tabs.setDirty': ['标记存在未保存编辑。该标记只控制关闭提醒，草稿需要另存。', '{ dirty: true }'],
  'tabs.state.get': [
    '恢复当前会话标签页的草稿。没有保存记录时 value 为 null。',
    "{ key: 'draft' }"
  ],
  'tabs.state.set': [
    '给当前会话的标签页保存非敏感 JSON。单值最多 32 KiB，超限时保留旧值。',
    "{ key: 'draft', value: '工作记录' }"
  ],
  'tabs.state.delete': ['清除当前会话标签页的一个键，不影响其他会话。', "{ key: 'draft' }"],
  'tabs.state.keys': ['列出当前会话标签页的状态键，便于恢复多个草稿。'],
  [bridge]: [
    '从页面请求本扩展的后台处理器。找不到指定名称会返回 unknown_method。',
    "{ name: 'notes.list', input: {} }"
  ],
  'agents.list': ['列出关联工作区的 Agent。使用 workspaceId 指定目标时须确认宿主支持此参数。'],
  'events.subscribe': [
    '为页面订阅事件，需具备事件对应的读取权限。使用高层监听接口时宿主会代为订阅。',
    "{ event: 'editor.typography.changed' }"
  ],
  'statusBar.update': [
    '替换本扩展一个状态栏项目的指定属性。设置 visible 为 false 可以隐藏项目。重启后重新同步。',
    "{ id: 'progress', text: '已完成' }"
  ],
  'appearance.read': ['读取当前外观修订号。修改配色前取最新的 revision。'],
  'appearance.apply': [
    '按修订号发布扩展拥有的界面与终端主题。返回 published 只表示已发布。',
    '{ expectedRevision: revision, app: appThemeJson, terminal: terminalThemeJson }'
  ],
  'workspace.list': [
    '列出本地及远程工作区，区分 Git 工作树和普通文件夹。Host API 1.7 起可传入 includeStatus 获取状态。'
  ],
  'project.list': ['列出项目、所属主机与隐藏状态，使用 id 关联工作区的 projectId。'],
  'workspace.open': [
    '在 Manta 中显示目标工作区。打开文件夹工作区需要桌面客户端。',
    '{ workspaceId }'
  ],
  'workspace.rename': [
    '更新工作区在侧边栏中的显示名称，后续会保留新名称。',
    "{ workspaceId, name: '文档校对' }"
  ],
  'terminal.create': [
    '在指定工作区后台创建终端。省略 command 时不追加命令。',
    "{ workspaceId, title: '调试' }"
  ],
  'terminal.read': [
    '读取最近的终端输出，最多 2000 行。检查 truncated 以判断是否截断。',
    '{ terminalId, maxLines: 20 }'
  ],
  'agent.launch': [
    '在新终端启动 Agent，启动后即返回。完成启动不代表任务已经完成。',
    "{ workspaceId, agent: 'codex' }"
  ],
  'editor.open': ['在桌面编辑器打开指定工作区中的文件。', "{ workspaceId, path: 'README.md' }"],
  'commands.run': [
    '在桌面执行允许的内置动作。只接受签名列出的 action 值。',
    "{ action: 'sidebar.search.toggle' }"
  ],
  'project.setHidden': [
    '改变项目在侧边栏中的可见性。已有任务继续运行，远程共享主机上的更改可能影响其他人。',
    '{ projectId, hidden: true }'
  ],
  'terminal.list': [
    '列出指定工作区的终端，最多 50 个。列表被截断时检查 truncated。',
    '{ workspaceId }'
  ],
  'terminal.focus': [
    '显示终端所在工作区并聚焦。并发切换时以 focused 的实际结果为准。',
    '{ terminalId }'
  ],
  'terminal.close': [
    '关闭当前工作区或本扩展创建的终端，会停止其中运行的进程。操作前确认目标。',
    '{ terminalId }'
  ],
  'workspace.create': [
    '在 Git 项目中创建分支与工作树。若同时启动 Agent，还须声明 agent:launch。失败时先确认工作区是否已创建。',
    "{ projectId, name: 'review' }"
  ],
  'agent.resume': [
    '按会话标识在工作区恢复 Agent。已有终端正在运行该会话时 started 为 false。',
    "{ workspaceId, sessionId, agent: 'codex' }"
  ],
  'automation.list': ['列出宿主调度的自动化任务，最多 200 项。返回的提示词可能被截断。'],
  'automation.create': [
    '创建定时启动 Agent 的任务，扩展退出后任务仍可运行。请先确认提示词、时区与频率。',
    "{ name: '每周摘要', agent: 'codex', prompt: '总结本周变更', schedule: '0 9 * * 1', timezone: 'Asia/Shanghai', enabled: false }"
  ],
  'automation.update': [
    '修改自动化任务。未获同意或内容已被其他操作修改时，检查 reason 并重新读取状态。',
    '{ automationId, enabled: false }'
  ],
  'automation.delete': [
    '删除指定自动化任务。取消或未能完成审批时任务保留，检查 deleted。',
    '{ automationId }'
  ],
  'agent.listSessions': [
    '查询本机 Agent 历史会话摘要。结果不含对话正文，标题仍可能带有用户输入。',
    '{ limit: 10 }'
  ],
  'editor.readTypography': [
    '读取编辑器字体、字号、行高、连字和折行设置，便于自定义编辑器保持一致。'
  ]
}

const callers = { worker: '后台', panel: '扩展标签页', editor: '自定义编辑器' }
const surfacesByGroup = {
  ALL_SURFACES: 'worker, panel, editor',
  FRAMES_ONLY: 'panel, editor',
  WORKER_ONLY: 'worker'
}

function metadata() {
  const folder = `${shared}/workers`
  const result = new Map()
  for (const file of entries(folder).filter(
    (name) => /-host-api.*\.ts$|-tabs-api\.ts$/.test(name) && !name.endsWith('.test.ts')
  )) {
    const ts = read(`${folder}/${file}`)
    for (const [, name, body] of ts.matchAll(/^  '([\w.]+)': spec\(\{([\s\S]*?)^  \}\)/gm)) {
      if (/proposed:\s*true/.test(body)) {
        continue
      }
      const properties = body.includes('...base')
        ? `${body}${ts.match(/^const base = (.*)$/m)[1]}`
        : body
      const group = properties.match(/surfaces:\s*([A-Z_]+|\[[^\]]+\])/)[1]
      const capability = properties.match(/capability:\s*(?:'([\w:]+)'|null)/)[1]
      result.set(name, {
        since: properties.match(/\bsince:\s*(\d+)/)[1],
        mutation: properties.match(/mutation:\s*(true|false)/)[1] === 'true',
        surfaces: surfacesByGroup[group] ?? group.slice(1, -1).replaceAll("'", ''),
        permission: capability ? code(capability) : 'none',
        frames: body.match(/framesSince:\s*(\d+)/)?.[1],
        gesture: /userActivation:\s*true/.test(body)
      })
    }
  }
  return result
}

function parseMethods() {
  const meta = metadata()
  const signatures = new Map(
    [...hostDoc.matchAll(/^### `([\w.]+)`\n[\s\S]*?```ts\n([^\n]+)\n```/gm)].map(
      ([, name, signature]) => [name, signature]
    )
  )
  const rows = [
    ...hostDoc.matchAll(
      /^\| \[`([\w.]+)`\]\(#[^)]+\) \| ([^|]+) \| ([^|]+) \| (yes|no) \| ([^|]+) \| /gm
    )
  ]
  const names = rows.map(([, name]) => name)
  checkNames('Host API 声明', names, [...meta.keys()])
  checkNames('Host API 签名', names, [...signatures.keys()])
  checkNames('Host API 中文说明', names, Object.keys(annotations))
  return rows.map(([, name, cap, surfaces, mutation, since]) => {
    const [intro, args] = annotations[name]
    const signature = signatures.get(name)
    const entry = meta.get(name)
    if (
      since.split(' ')[0] !== `1.${entry.since}` ||
      entry.mutation !== (mutation === 'yes') ||
      entry.surfaces !== surfaces ||
      cap.split(' ')[0] !== entry.permission
    ) {
      throw new Error(`Host API 参考已过期 ${name}`)
    }
    if (!args && !signature.startsWith('(params?')) {
      throw new Error(`缺少参数示例 ${name}`)
    }
    return {
      name,
      intro,
      args,
      signature,
      since,
      frames: entry.frames,
      gesture: entry.gesture,
      mutation: entry.mutation,
      link: `[${code(name)}](/api/${name}/)`,
      capabilities: permissionRows
        .filter(({ name }) => cap.includes(code(name)))
        .map((c) => c.name),
      permission: cap === 'none' ? '无需额外权限' : cap.replace(/for `(\w+)`/, '传入 `$1` 时'),
      surfaces: surfaces
        .split(', ')
        .map((s) => callers[s])
        .join('、')
    }
  })
}

function detail(method, list) {
  const { name, intro, signature, since, frames, gesture, permission, surfaces, mutation, args } =
    method
  const related = list.filter(
    (other) => other.name !== name && other.name.split('.')[0] === name.split('.')[0]
  )
  const [input, output] = signature.slice(1).split(') => ')
  const sample = [
    `if (!host.has('${name}')) {`,
    "  throw new Error('当前界面或宿主版本未提供此方法')",
    '}',
    `const result = await host.call('${name}'${args ? `, ${args}` : ''})`
  ].join('\n')
  const guide = [
    intro,
    '## 调用条件',
    table(
      ['条件', '说明'],
      [
        ['调用位置', surfaces],
        ['权限', permission],
        ['Host API', frames ? `${since}，页面自 1.${frames} 起` : since],
        ['变更审计', mutation ? '记录为变更操作' : '未标记为变更操作']
      ]
    ),
    ...(gesture
      ? ['请在用户点击或按键回调中直接调用。需要有交互能力的桌面宿主，定时任务无法提供用户激活。']
      : []),
    '## 参数',
    block('ts', input),
    '## 返回值',
    block('ts', output),
    '## 调用示例',
    '在异步函数中使用当前调用位置提供的 `host` 对象。按实际场景替换示例标识和变量。只使用签名列出的字段，问号表示可选。',
    block('js', sample),
    '## 兼容与排错',
    'Host API 的版本号与 Manta 桌面版本相互独立。请在目标版本验证。`host.has` 仅检查当前界面是否提供方法，实际调用仍需启用扩展、完成审批并处理拒绝或取消。',
    [
      ...related.map((r) => r.link),
      '[权限参考](/api/permissions/)',
      '[错误排查](/api/errors/)',
      '[全部方法](/api/)'
    ].join(' · ')
  ]
  return page(`api/${name}`, name, intro, guide.join('\n\n'), source, [
    ...method.capabilities,
    surfaces
  ])
}

export function buildMethods() {
  const methods = parseMethods()
  const version = hostDoc.match(/^Host API ([\d.]+)/m)[1]
  const links =
    '[清单](/api/manifest/) · [权限](/api/permissions/) · [事件](/api/events/) · [钩子](/api/hooks/) · [错误码](/api/errors/) · [CLI 命令](/api/cli/)'
  const landing = [
    `Host API ${version} 收录 ${methods.length} 个公开方法。按调用位置选择方法，用 ${code('host.has')} 检查目标宿主是否提供该方法。方法版本不代表最低桌面版本。`,
    links,
    '## 取得宿主接口',
    `HTML 标签页和自定义编辑器使用 ${code(hostDoc.match(/window\.\w+\.host/)[0])}。Components 可直接导入 ${code('host')}，后台使用激活函数收到的宿主对象的 ${code('host')} 属性。完整调用见[扩展标签页](/docs/extension-tabs/)。`,
    '## 全部方法',
    table(
      ['方法', '权限', '调用位置', 'Host API'],
      methods.map((m) => [m.link, m.permission, m.surfaces, m.since])
    ),
    '## 版本与弃用',
    '同一主版本的公开契约以兼容方式增加新方法和可选字段。若目标版本拒绝新参数，请省略该参数或提示升级。使用实际目标版本的 CLI 执行校验，并为暂时不可用的调用提供回退。'
  ]
  const matrix = [
    '每项权限单独在 `capabilities` 中声明。声明和授权是两个步骤，新增权限需要重新审核。按工作流选择最小集合。',
    block('json', JSON.stringify({ capabilities: [{ kind: 'workspace:read' }] }, null, 2)),
    '工作区事件还需 `workspace:read`，Agent 事件还需 `agent:read`。下面按方法列出直接或有条件要求的权限，详细条件见各方法页面。',
    ...permissionRows.flatMap(({ name, where, details }) => [
      `## ${name}`,
      `${where}。${details}`,
      methods
        .filter((m) => m.capabilities.includes(name))
        .map((m) => m.link)
        .join(' · ')
    ]),
    '## 无固定权限要求的方法',
    '调用位置、用户操作和扩展启用状态仍受限制。订阅事件还须检查对应事件的读取权限。',
    methods
      .filter((m) => !m.capabilities.length)
      .map((m) => m.link)
      .join(' · ')
  ]
  return [
    page(
      'api',
      'Host API',
      '查询宿主方法的参数、返回值、调用位置、权限和版本要求。',
      landing.join('\n\n'),
      source,
      ['宿主方法', `Host API ${version}`]
    ),
    page(
      'api/permissions',
      '宿主权限',
      '从每一项权限反查可以调用的方法。',
      matrix.join('\n\n'),
      source,
      permissionRows.map((p) => p.name)
    ),
    ...methods.map((m) => detail(m, methods))
  ]
}
