import { scenes, type Values } from './gallery'

export function snippet(name: string, values: Values) {
  const scene = scenes[name]
  const { text, minutes, ...props } = values
  const attributes = Object.entries({ ...scene.data, ...props }).map(
    ([key, value]) => `${key}={${JSON.stringify(value)}}`
  )
  const imports = new Set([name])
  for (const match of scene.body?.matchAll(/<([A-Z]\w*)/g) ?? []) {
    imports.add(match[1])
  }
  if (minutes) {
    attributes.push(`at={Date.now() - ${minutes} * 60000}`)
  }
  if (scene.event) {
    attributes.push(`${scene.event}={() => set(last, "${scene.event}")}`)
  }
  let body = scene.body
  if (typeof text === 'string') {
    body = `{${JSON.stringify(text)}}`
    if (name === 'Callout' || name === 'Collapsible') {
      imports.add('Text')
      body = `<Text>${body}</Text>`
    }
  }
  const start = `<${name} ${attributes.join(' ')}`
  let element = body ? `${start}>${body}</${name}>` : `${start} />`
  if (name === 'Tab') {
    imports.add('Tabs')
    element = `<Tabs label="详情">${element}<Tab value="logs" label="日志"><Text>刚刚完成构建</Text></Tab></Tabs>`
  }
  if (name === 'ListItem') {
    imports.add('List')
    element = `<List label="工具">${element}</List>`
  }
  if (scene.event) {
    for (const symbol of ['Stack', 'Text', 'atom', 'read', 'set']) {
      imports.add(symbol)
    }
    element = `<Stack gap="sm">\n      ${element}\n      <Text muted>{read(last)}</Text>\n    </Stack>`
  }
  return [
    `import { ${[...imports].join(', ')} } from 'orca'`,
    '',
    ...(scene.event ? ['const last = atom("")', ''] : []),
    'export default function Panel() {',
    '  return (',
    `    ${element}`,
    '  )',
    '}'
  ].join('\n')
}
