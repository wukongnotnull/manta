export type Values = Record<string, string | boolean | number>
export type Scene = {
  group: string
  label: string
  initial: Values
  body?: string
  event?: string
  data?: Record<string, unknown>
}
export const options = [
  { value: 'dev', label: '开发环境' },
  { value: 'prod', label: '生产环境' }
]
const columns = [
  { key: 'title', label: '扩展' },
  { key: 'status', label: '状态' }
]
export const rows = [
  { key: 'json', cells: { title: 'JSON 工具箱', status: '已启用' } },
  { key: 'meter', cells: { title: '用量仪表盘', status: '已停用' } }
]
const items = [
  {
    key: 'src',
    label: 'src',
    children: [
      { key: 'panel', label: 'panel.tsx' },
      { key: 'state', label: 'state.ts' }
    ]
  }
]
export const display = [
  { label: '名称', value: '用量仪表盘' },
  { label: '工作区', value: '本地项目' }
]
const badges = '<Badge tone="success">已校验</Badge><Badge>预览</Badge>'
const tabs =
  '<Tab value="info" label="概览"><Text>项目已连接</Text></Tab><Tab value="logs" label="日志"><Text>刚刚完成构建</Text></Tab>'
const details = '只读取当前工作区的数据。'

export const scenes: Record<string, Scene> = {
  Button: {
    group: '操作',
    label: '按钮',
    initial: { text: '运行检查', variant: 'solid', tone: 'accent', size: 'md', disabled: false },
    event: 'onPress'
  },
  IconButton: {
    group: '操作',
    label: '图标按钮',
    initial: { icon: 'play', label: '运行', variant: 'outline', disabled: false },
    event: 'onPress'
  },
  Link: { group: '操作', label: '文字链接', initial: { text: '打开指南' }, event: 'onPress' },
  Input: {
    group: '表单',
    label: '单行输入',
    initial: { label: '项目名称', placeholder: '输入名称', disabled: false, invalid: false },
    event: 'onChange'
  },
  Textarea: {
    group: '表单',
    label: '多行输入',
    initial: { label: '备注', placeholder: '记录此次变更…', rows: 3, disabled: false },
    event: 'onChange'
  },
  Switch: {
    group: '表单',
    label: '开关',
    initial: { label: '完成后发送通知', defaultChecked: true, disabled: false },
    event: 'onChange'
  },
  Checkbox: {
    group: '表单',
    label: '复选框',
    initial: { label: '同时检查示例', defaultChecked: false, disabled: false },
    event: 'onChange'
  },
  RadioGroup: {
    group: '表单',
    label: '单选组',
    initial: { label: '运行环境', orientation: 'vertical', disabled: false },
    data: { options, defaultValue: 'dev' },
    event: 'onChange'
  },
  Select: {
    group: '表单',
    label: '下拉选择',
    initial: { label: '运行环境', disabled: false },
    data: { options, defaultValue: 'dev' },
    event: 'onChange'
  },
  Slider: {
    group: '表单',
    label: '滑块',
    initial: { label: '缩放比例', defaultValue: 60, showValue: true, disabled: false },
    event: 'onChange'
  },
  Field: {
    group: '表单',
    label: '表单项',
    initial: { label: '工作区名称', description: '可在设置中更改。', required: true },
    body: '<Input label="工作区名称" labelHidden placeholder="输入名称" />'
  },
  Text: {
    group: '内容',
    label: '正文',
    initial: {
      text: '已与当前工作区同步',
      tone: 'neutral',
      size: 'md',
      weight: 'regular',
      muted: false
    }
  },
  Heading: { group: '内容', label: '标题', initial: { text: '运行记录', level: 2 } },
  Badge: { group: '内容', label: '徽标', initial: { text: '已完成', tone: 'success' } },
  Code: {
    group: '内容',
    label: '代码',
    initial: { text: 'manta extension validate .', block: false }
  },
  CodeView: {
    group: '内容',
    label: '代码查看器',
    initial: { code: 'const ready = true\nexport { ready }', lineNumbers: true, wrap: true },
    data: { language: 'ts' }
  },
  Markdown: {
    group: '内容',
    label: '格式化文本',
    initial: { content: '# 工作区日报\n已完成 **12 项** 检查。' }
  },
  Image: {
    group: '内容',
    label: '图片',
    initial: { alt: '字符计数扩展示意', size: 'lg', rounded: true },
    data: { src: 'text-count.png' }
  },
  RelativeTime: {
    group: '内容',
    label: '相对时间',
    initial: { minutes: 5, format: 'long', muted: false }
  },
  Callout: {
    group: '反馈',
    label: '提示块',
    initial: { title: '权限提示', tone: 'warning', text: details }
  },
  EmptyState: {
    group: '反馈',
    label: '空状态',
    initial: { title: '还没有运行记录', description: '完成首次检查后，结果将显示在这里。' }
  },
  Spinner: {
    group: '反馈',
    label: '加载指示器',
    initial: { label: '正在校验清单…', labelHidden: false }
  },
  Progress: {
    group: '反馈',
    label: '进度条',
    initial: { label: '正在打包', value: 70, labelHidden: false }
  },
  Skeleton: { group: '反馈', label: '加载骨架', initial: { shape: 'text', lines: 3 } },
  List: {
    group: '数据',
    label: '列表',
    initial: { label: '扩展列表' },
    body: '<ListItem title="JSON 工具箱" /><ListItem title="用量仪表盘" />'
  },
  ListItem: {
    group: '数据',
    label: '列表项',
    initial: { title: 'JSON 工具箱', description: '格式化与校验', current: true, disabled: false },
    event: 'onPress'
  },
  Table: {
    group: '数据',
    label: '表格',
    initial: { label: '扩展列表', selectionMode: 'single' },
    data: { columns, rows },
    event: 'onRowAction'
  },
  Tree: {
    group: '数据',
    label: '树状目录',
    initial: { label: '项目结构' },
    data: { items, defaultExpanded: ['src'] },
    event: 'onSelect'
  },
  KeyValue: {
    group: '数据',
    label: '键值对',
    initial: { label: '项目详情' },
    data: { items: display }
  },
  Stack: { group: '布局', label: '纵向堆叠', initial: { gap: 'sm', align: 'start' }, body: badges },
  Row: {
    group: '布局',
    label: '横向排列',
    initial: { gap: 'sm', justify: 'between', wrap: true },
    body: badges
  },
  Box: {
    group: '布局',
    label: '容器',
    initial: { direction: 'row', gap: 'sm', padding: 'md', border: true },
    body: badges
  },
  Card: {
    group: '布局',
    label: '卡片',
    initial: { title: '工作区', description: '当前项目的扩展状态' },
    body: '<Badge tone="success">已校验</Badge>'
  },
  Separator: { group: '布局', label: '分隔线', initial: { orientation: 'horizontal' } },
  Tabs: {
    group: '布局',
    label: '选项卡组',
    initial: { label: '构建详情', defaultValue: 'info' },
    body: tabs,
    event: 'onChange'
  },
  Tab: {
    group: '布局',
    label: '选项卡',
    initial: { label: '概览', disabled: false },
    data: { value: 'info' },
    body: '<Text>项目已连接</Text>'
  },
  Collapsible: {
    group: '布局',
    label: '折叠区域',
    initial: { title: '执行详情', text: details, defaultOpen: true, disabled: false },
    event: 'onChange'
  },
  Toolbar: {
    group: '布局',
    label: '工具栏',
    initial: { label: '项目操作', gap: 'sm' },
    body: '<Button>运行</Button><Button variant="outline">清空</Button>'
  },
  Grid: {
    group: '布局',
    label: '网格',
    initial: { columns: 2, gap: 'sm' },
    body: ['构建', '测试', '打包', '分发'].map((step) => `<Card title="${step}" />`).join('')
  }
}
export const choices: Record<string, string[]> = {
  tone: ['neutral', 'accent', 'success', 'warning', 'danger'],
  variant: ['solid', 'outline', 'ghost'],
  icon: ['play', 'check', 'settings', 'download'],
  weight: ['regular', 'medium', 'semibold'],
  size: ['xs', 'sm', 'md'],
  shape: ['text', 'block', 'circle'],
  format: ['short', 'long', 'duration'],
  direction: ['row', 'column'],
  gap: ['none', 'xs', 'sm', 'md', 'lg'],
  padding: ['none', 'xs', 'sm', 'md', 'lg'],
  justify: ['start', 'center', 'end', 'between'],
  align: ['start', 'center', 'end', 'stretch'],
  orientation: ['horizontal', 'vertical'],
  selectionMode: ['none', 'single', 'multiple'],
  defaultValue: ['info', 'logs']
}
export const limits: Record<string, [number, number]> = {
  rows: [2, 20],
  columns: [1, 6],
  level: [1, 3],
  lines: [1, 10],
  minutes: [1, 59]
}
