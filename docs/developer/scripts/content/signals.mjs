import {
  hostDoc,
  schema,
  page,
  checkNames,
  declaredNames,
  shared,
  exactlyOne,
  read,
  block
} from './shared.mjs'

const events = {
  'workspace.created':
    '工作树工作区创建完成时触发。workspaceListId 可用于关联 workspace.list 中对应的条目。',
  'workspace.removed': '工作树工作区被移除后触发。清理缓存时按标识匹配，避免依赖旧路径仍存在。',
  'agent.status.changed':
    '终端中的 Agent 状态改变。blocked 与 waiting 都可能需要用户介入。workspaceId 可为空，sessionId 可缺省。',
  'workspace.changed':
    '焦点工作区或终端列表发生变化。订阅后会先收到当前快照，没有工作区时 context 为空。',
  'editor.typography.changed':
    '编辑器字号、字体或排版设置改变。需要初始值时先读取 editor.readTypography。'
}

const hooks = {
  'terminal.send':
    '处理宿主、CLI 或扩展即将提交到终端的输入。真人键入不触发，Agent 提示词走专用钩子。',
  'workspace.create.before': '在创建工作树或文件夹工作区前检查名称、分支和起点。',
  'workspace.create.after': '在工作区创建后观察结果。宿主不等待处理器完成。',
  'agent.launch.before': '在 Agent 命令行启动之前检查启动参数。恢复已保存会话不触发。',
  'agent.prompt.before': '检查宿主准备发送的提示词。用户亲自提交的提示词不受此钩子拦截。',
  'agent.tool.before':
    '在工具调用前检查输入。仅 Claude Code 等待结果，其他 Agent 只通知。SSH 和 WSL 主机上的 Agent 暂无此钩子。',
  'agent.tool.after': '观察工具调用结束后的结果。处理器返回值不会改变工具输出。',
  'editor.save.before': '仅显式保存文本文件时触发。处理期间发生的新编辑将保持未保存。'
}

const solutions = {
  invalid_request: '请求格式错误。检查调用结构与方法名。',
  invalid_params: '参数不符合签名。核对大小写、值类型和新增字段的 Host API 版本，移除多余字段。',
  unknown_method: '检查当前宿主是否提供该方法。若向后台发起请求，检查处理器名称和注册时机。',
  capability_denied: '权限未声明。补齐必要的 capabilities 并重新加载，让用户核实请求。',
  consent_required: '扩展已停用或当前版本未获审批。请用户在宿主中检查授权。',
  not_permitted: '当前位置无权调用。检查支持的界面、用户手势以及文档和会话是否仍然有效。',
  rate_limited: '请求太频繁。合并重复调用，至少等待 retryAfterMs 指定的毫秒数。',
  unavailable: '宿主服务尚不可用。显示重试入口，断线恢复后重新获取上下文。',
  action_failed: '操作未成功。查看错误消息和扩展日志，确认目标资源仍然存在。',
  cancelled: '请求已取消。停止等待，保留当前输入，无需自动重试。',
  timeout: '等待宿主超时。先检查操作是否已经生效，再决定是否重试。',
  conflict: '当前修订号过期。重新读取最新内容，保留用户修改并提示合并。',
  too_large: '消息超出上限。缩小数据量，移除不必要的载荷并检查接口的大小限制。'
}

function signalPage(kind, names, notes) {
  const isEvent = kind === 'events'
  const title = isEvent ? '宿主事件' : '操作钩子'
  const file = exactlyOne(
    `${shared}/contributions`,
    isEvent ? '-event-contribution.ts' : '-hook-contribution.ts'
  )
  checkNames(`${title} 声明`, names, declaredNames(file, isEvent ? 'EVENT_NAMES' : 'HOOK_NAMES'))
  const reference = hostDoc.split(isEvent ? '## Events' : '## Hooks')[1].split('\n## ')[0]
  const rows = reference
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .map((line) => line.slice(2, -2).split(' | '))
  const identifiers = rows.map(([name]) => name.slice(1, -1))
  checkNames(`${title} 载荷`, identifiers, names)
  checkNames(`${title} 中文说明`, Object.keys(notes), names)
  const intro = isEvent
    ? '在后台接收工作区、Agent 状态和编辑器排版变化。'
    : '在允许的位置改写或拒绝请求，也可以观察操作结果。'
  const body = [
    intro,
    isEvent
      ? '后台需要 `trusted-worker`、`main` 和 `contributes.events`。订阅返回的对象提供 `dispose()` 以停止监听。页面可以使用 [events.subscribe](/api/events.subscribe/)；所需的读取权限相同。'
      : '在 `trusted-worker` 后台使用 `main` 和 `contributes.hooks` 登记。按次序调用处理器。允许修改的事件通过 `next(event)` 传递结果，拒绝时返回 `{ deny: reason }`。处理器超时或异常默认放行，必要时设置 `onError` 为 `deny`。不要在决定拒绝前等待其他宿主调用。',
    '## 注册示例',
    block('js', read(`examples/extensions/${kind}/worker.mjs`).trim()),
    `[完整示例](/examples/${kind}/) · [清单声明](/docs/${kind}/) · [本地调试](/docs/development/)`,
    ...rows.flatMap(([, payload, denial, change], index) => {
      const name = identifiers[index]
      const permission = name.startsWith('workspace.')
        ? '`workspace:read`'
        : name.startsWith('agent.')
          ? '`agent:read`'
          : '无需额外权限'
      const condition = isEvent
        ? `读取权限 · ${permission}`
        : denial === 'none'
          ? '仅观察，不能拒绝或改写。'
          : `可以返回 ${denial}，可改写字段为 ${change}。`
      return [
        `## ${name}`,
        notes[name],
        condition,
        block('ts', payload.slice(1, -1).replaceAll('\\|', '|'))
      ]
    })
  ]
  return page(
    `api/${kind}`,
    title,
    intro,
    body.join('\n\n'),
    'docs/developer/scripts/content/signals.mjs',
    identifiers
  )
}

export function buildSignals() {
  const names = [
    ...hostDoc
      .split('## Errors')[1]
      .split('\n## ')[0]
      .matchAll(/^- `(\w+)`:/gm)
  ].map(([, name]) => name)
  checkNames('错误码', names, Object.keys(solutions))
  const text = [
    '调用失败时检查 `code`、`message` 和 `retryable`。未知错误按 `action_failed` 处理。请勿在重试时跳过用户确认。',
    '## 查看调用错误',
    block(
      'js',
      `try {
  await host.call('editor.readTypography')
} catch (error) {
  console.warn(error.code ?? 'action_failed', error.retryable)
}`
    ),
    ...names.flatMap((name) => [`## ${name}`, solutions[name]]),
    '[查看方法](/api/) · [检查权限](/api/permissions/) · [本地排查](/docs/development/)'
  ]
  return [
    signalPage('events', schema.$defs.EventContribution.properties.on.enum, events),
    signalPage('hooks', schema.$defs.HookContribution.properties.event.enum, hooks),
    page(
      'api/errors',
      '错误排查',
      '按宿主返回的错误码查找原因和修复方法。',
      text.join('\n\n'),
      'docs/developer/scripts/content/signals.mjs',
      names
    )
  ]
}
