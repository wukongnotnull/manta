import {
  atom,
  Badge,
  Button,
  Heading,
  host,
  on,
  read,
  Row,
  set,
  Stack,
  Text,
  type PanelContext
} from 'orca'

const expanded =
  host.has('tabs.state.get') && host.has('tabs.state.set')
    ? atom('expanded', true, { persist: 'session' })
    : atom(true)
const status = atom('正在读取工作区…')
const counts = atom({ terminals: 0, working: 0, waiting: 0, done: 0 })
let revision = 0

async function refresh() {
  const current = ++revision
  if (!host.has('workspace.readContext') || !host.has('agents.list')) {
    set(status, '当前版本不支持查看用量。')
    return
  }
  try {
    const context = await host.call('workspace.readContext')
    if (current !== revision) {
      return
    }
    if (!context) {
      set(status, '选择工作区后即可查看用量。')
      return
    }
    const { agents } = await host.call('agents.list')
    if (current !== revision) {
      return
    }
    const next = { terminals: context.terminals.length, working: 0, waiting: 0, done: 0 }
    for (const { state } of agents) {
      next[state === 'blocked' ? 'waiting' : state]++
    }
    set(counts, next)
    set(status, '')
  } catch {
    if (current === revision) {
      set(status, '暂时无法读取用量，请检查工作区连接和扩展权限。')
    }
  }
}

export function setup(ctx: PanelContext) {
  const reload = () => {
    void refresh()
  }
  ctx.subscriptions.push(on('workspace.changed', reload), on('agent.status.changed', reload))
  reload()
}

export default function Dashboard() {
  const { terminals, working, waiting, done } = read(counts)
  const details = read(expanded)
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>当前工作区</Heading>
        <Button variant="ghost" onPress={() => void refresh()}>
          刷新
        </Button>
      </Row>
      {read(status) ? (
        <Text muted>{read(status)}</Text>
      ) : (
        <Stack gap="sm">
          <Row justify="between">
            <Text>终端</Text>
            <Badge>{terminals}</Badge>
          </Row>
          <Row justify="between">
            <Text>Agent</Text>
            <Badge>{working + waiting + done}</Badge>
          </Row>
          <Button variant="ghost" onPress={() => set(expanded, !details)}>
            {details ? '收起状态明细' : '显示状态明细'}
          </Button>
          {details ? (
            <Stack gap="sm">
              <Row justify="between">
                <Text>运行中</Text>
                <Badge tone={working ? 'accent' : 'neutral'}>{working}</Badge>
              </Row>
              <Row justify="between">
                <Text>待处理</Text>
                <Badge tone={waiting ? 'warning' : 'neutral'}>{waiting}</Badge>
              </Row>
              <Row justify="between">
                <Text>已完成</Text>
                <Badge>{done}</Badge>
              </Row>
            </Stack>
          ) : null}
        </Stack>
      )}
    </Stack>
  )
}
