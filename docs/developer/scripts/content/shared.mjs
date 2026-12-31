import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const root = existsSync(path.resolve('docs/extensions/README.md'))
  ? process.cwd()
  : path.resolve('../..')
export const read = (name) => readFileSync(path.join(root, name), 'utf8').replaceAll('\r\n', '\n')
export const entries = (folder) => readdirSync(path.join(root, folder)).sort()
export const exactlyOne = (folder, suffix) => {
  const names = entries(folder).filter((f) => f.endsWith(suffix))
  if (names.length !== 1) {
    throw new Error(`Expected one ${suffix} in ${folder}`)
  }
  return `${folder}/${names[0]}`
}
export function checkNames(label, actual, expected) {
  const found = new Set(actual)
  const missing = expected.filter((item) => !found.has(item))
  const extra = actual.filter((item) => !expected.includes(item))
  if (
    missing.length ||
    extra.length ||
    found.size !== actual.length ||
    actual.length !== expected.length
  ) {
    throw new Error(
      `${label} 名称不匹配。缺少 ${missing.join(', ')}，多出 ${extra.join(', ')}，共 ${actual.length} 项`
    )
  }
}
export const schemaSource = 'docs/schemas/extensions/manta-extension.v2.schema.json'
export const guideSource = 'docs/extensions/capabilities.md'
export const schema = JSON.parse(read(schemaSource))
export const hostSource = exactlyOne('docs/reference', '-host-api.md')
export const hostDoc = read(hostSource)
export const shared = `src/shared/${path.basename(hostSource).split('-')[0]}s`
export const permissions = schema.$defs.Capability.properties.kind.enum
export const guide = read(guideSource)
export const permissionRows = [...guide.matchAll(/^\| `([\w:]+)` +\| ([^|]+) \| ([^|]+) \|/gm)].map(
  ([, name, where, details]) => ({ name, where: where.trim(), details: details.trim() })
)
checkNames(
  '权限',
  permissionRows.map((item) => item.name),
  permissions
)

export function block(language, text) {
  return [`\`\`\`${language}`, text, '```'].join('\n')
}

export function table(columns, rows) {
  const line = (cells) => `| ${cells.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |`
  return [line(columns), line(columns.map(() => '---')), ...rows.map(line)].join('\n')
}

export const code = (value) => `\`${value}\``
export const page = (slug, title, description, markdown, source, aliases = []) => ({
  slug,
  title,
  description,
  markdown: markdown.trim(),
  source,
  aliases,
  section: slug.startsWith('api') ? 'API 参考' : slug === 'publish' ? '发布指南' : '开发指南'
})

export function declaredNames(file, suffix) {
  const list = read(file).match(new RegExp(`_${suffix}\\s*=\\s*\\[([^\\]]+)\\]`))?.[1]
  if (!list) {
    throw new Error(`未找到公开声明 ${file}`)
  }
  return [...list.matchAll(/'([\w:.]+)'/g)].map(([, value]) => value)
}

checkNames(
  '权限 Schema',
  permissions,
  declaredNames(exactlyOne(`${shared}/capabilities`, '-capabilities.ts'), 'CAPABILITY_KINDS')
)
