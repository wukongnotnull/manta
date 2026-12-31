import { Ajv2020 } from 'ajv/dist/2020.js'
import type { ErrorObject } from 'ajv'
import schema from '../../../schemas/extensions/manta-extension.v2.schema.json'

type Field = {
  type?: string
  description?: string
  required?: string[]
  properties?: Record<string, Field>
  $ref?: string
  items?: Field
  enum?: unknown[]
  const?: unknown
  maxItems?: number
  maxLength?: number
  pattern?: string
  oneOf?: Field[]
  anyOf?: Field[]
}
const definitions: Record<string, Field> = schema.$defs
export const fields: { path: string; field: Field; required: boolean }[] = []
function visit(value: Field, path = '', depth = 0): void {
  if (depth > 8) {
    return
  }
  if (value.$ref) {
    return visit(definitions[value.$ref.slice('#/$defs/'.length)], path, depth + 1)
  }
  for (const [key, field] of Object.entries(value.properties ?? {})) {
    if (field.maxItems === 0) {
      continue
    }
    const id = path ? `${path}.${key}` : key
    if (!fields.some((row) => row.path === id)) {
      fields.push({ path: id, field, required: value.required?.includes(key) ?? false })
    }
    visit(field, id, depth + 1)
  }
  if (value.items) {
    visit(value.items, `${path}[]`, depth + 1)
  }
  for (const variant of value.oneOf ?? value.anyOf ?? []) {
    visit(variant, path, depth + 1)
  }
}
visit(schema)

function explain({ keyword, params, instancePath, message }: ErrorObject): string {
  const key = instancePath || '根对象'
  switch (keyword) {
    case 'required':
      return `${key} 缺少必填字段 ${params.missingProperty}`
    case 'additionalProperties':
      return `${key} 含有未知字段 ${params.additionalProperty}`
    case 'type':
      return `${key} 类型应为 ${params.type}`
    case 'const':
      return `${key} 必须等于 ${params.allowedValue}`
    case 'enum':
      return `${key} 可选值为 ${params.allowedValues.join('、')}`
    case 'pattern':
      return `${key} 格式有误，请在「字段参考」中核对约束`
    case 'maxLength':
      return `${key} 最多允许 ${params.limit} 个字符`
    case 'maxItems':
      return `${key} 最多允许 ${params.limit} 个条目`
    default:
      return `${key} ${message}`
  }
}

const validate = new Ajv2020({ strict: false, allErrors: true, ownProperties: true }).compile<{
  id: string
  execution: string
  contributes?: Record<string, unknown[]>
  main?: string
}>(schema)
export function issues(source: string): string[] {
  if (source.length > 128 * 1024) {
    return ['本地工具限 128 K 字符以内，请使用 CLI 验证更大的清单。']
  }
  let data
  try {
    data = JSON.parse(source.replace(/^\uFEFF/, ''))
  } catch (error) {
    return [`JSON 语法有误，请检查引号、逗号或括号。${error instanceof Error ? error.message : ''}`]
  }
  if (!validate(data)) {
    return [...new Set(validate.errors?.map(explain))].slice(0, 10)
  }
  const errors = []
  const levels = ['data', 'declarative', 'sandboxed-ui', 'trusted-worker']
  const minimum: Record<string, number> = {
    commands: 1,
    keybindings: 1,
    statusBarItems: 1,
    vmRecipes: 1,
    mcpServers: 1,
    skills: 1,
    panels: 2,
    customEditors: 2,
    settings: 2,
    events: 3,
    hooks: 3
  }
  for (const [point, items] of Object.entries(data.contributes ?? {})) {
    if (Array.isArray(items) && items.length && minimum[point] > levels.indexOf(data.execution)) {
      errors.push(`contributes.${point} 至少需要 ${levels[minimum[point]]} 执行级别。`)
    }
  }
  if (data.main && data.execution !== 'trusted-worker') {
    errors.push('声明 main 时需要 trusted-worker。')
  }
  if (['constructor', 'prototype'].includes(data.id)) {
    errors.push('id 属于保留名称，请更换。')
  }
  return errors
}
