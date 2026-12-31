import { globSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import ts from 'typescript'
import { isTemplate, labels, type Template } from './project'

// Only literal template data crosses into the website. Never run CLI modules in a visitor's browser.

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isPlainObject(value) && Object.values(value).every((entry) => typeof entry === 'string')
}

function isTemplateSources(
  value: Record<string, Record<string, string>>
): value is Record<Template, Record<string, string>> {
  return (
    Object.keys(labels).every((key) => Object.hasOwn(value, key)) &&
    Object.keys(value).every((key) => isTemplate(key))
  )
}

function readTemplates(root: string) {
  const files = globSync('src/cli/*/authoring/*template*.ts', { cwd: root })
  const templates = new Map<string, Record<string, string>>()
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      readFileSync(resolve(root, file), 'utf8'),
      ts.ScriptTarget.Latest,
      true
    )
    const variables = new Map<string, string>()
    for (const statement of source.statements) {
      if (!ts.isVariableStatement(statement)) {
        continue
      }
      for (const declaration of statement.declarationList.declarations) {
        if (declaration.initializer && ts.isStringLiteralLike(declaration.initializer)) {
          variables.set(declaration.name.getText(), declaration.initializer.text)
        }
      }
    }

    for (const statement of source.statements) {
      if (!ts.isFunctionDeclaration(statement) || !statement.body || !statement.name) {
        continue
      }
      const template = statement.name.text.replace(/[A-Z]/g, (s) => `-${s.toLowerCase()}`)
      if (!isTemplate(template)) {
        continue
      }
      const values = new Map(variables)
      values.set('input.id', '@@ID@@')
      values.set('input.name', '@@NAME@@')
      values.set('scopeName', 'source.@@SCOPE@@')
      values.set('extension', template === 'syntax' ? '.@@SUFFIX@@' : '.@@ID@@')
      function literalString(expr: ts.Expression): string {
        const value = literal(expr)
        if (typeof value !== 'string') {
          throw new Error(`模板 ${template} 的插值不是字符串`)
        }
        return value
      }
      function literal(expr: ts.Expression): unknown {
        if (ts.isStringLiteralLike(expr)) {
          return expr.text
        }
        if (ts.isNumericLiteral(expr)) {
          return Number(expr.text)
        }
        if (ts.isArrayLiteralExpression(expr)) {
          return expr.elements.map(literal)
        }
        if (ts.isObjectLiteralExpression(expr)) {
          const object: Record<string, unknown> = {}
          for (const member of expr.properties) {
            if (ts.isPropertyAssignment(member)) {
              const name = member.name
              if (!ts.isIdentifier(name) && !ts.isStringLiteral(name)) {
                throw new Error(file)
              }
              object[name.text] = literal(member.initializer)
            } else if (ts.isShorthandPropertyAssignment(member)) {
              object[member.name.text] = literal(member.name)
            } else if (
              !ts.isSpreadAssignment(member) ||
              member.expression.getText() !== 'COMMON_FILES'
            ) {
              throw new Error(`无法静态提取 ${file} 的模板字段`)
            }
          }
          return object
        }
        if (ts.isTemplateExpression(expr)) {
          return (
            expr.head.text +
            expr.templateSpans
              .map(
                ({ expression, literal: fragment }) =>
                  (expression.getText().startsWith('input.name.replace(')
                    ? '@@HTML@@'
                    : expression.getText().endsWith('_TYPES_DIR')
                      ? '.orca/types'
                      : literalString(expression)) + fragment.text
              )
              .join('')
          )
        }
        if (ts.isCallExpression(expr)) {
          switch (expr.expression.getText()) {
            case 'json':
              return `${JSON.stringify(literal(expr.arguments[0]), null, 2)}\n`
            case 'readme':
              return ''
            case 'manifest': {
              const manifestFields = literal(expr.arguments[2])
              if (!isPlainObject(manifestFields)) {
                throw new Error(`模板 ${template} 的 manifest 字段不是对象`)
              }
              const { execution, main, contributes, capabilities } = manifestFields
              return `${JSON.stringify(
                {
                  manifestVersion: 2,
                  id: '@@ID@@',
                  name: '@@NAME@@',
                  version: '0.1.0',
                  description: labels[template],
                  engines: { manta: '>=0.3.15' },
                  execution,
                  main,
                  contributes,
                  capabilities
                },
                null,
                2
              )}\n`
            }
          }
        }
        if (values.has(expr.getText())) {
          return values.get(expr.getText())
        }
        throw new Error(`请适配扩展模板 ${file} 中的 ${expr.getText().slice(0, 64)}`)
      }
      const returned = statement.body.statements.find(ts.isReturnStatement)?.expression
      if (!returned || !ts.isObjectLiteralExpression(returned)) {
        throw new Error(file)
      }
      for (const property of returned.properties) {
        if (!ts.isPropertyAssignment(property) || property.name.getText() !== 'files') {
          continue
        }
        const extractedFiles = literal(property.initializer)
        if (!isStringRecord(extractedFiles)) {
          throw new Error(`模板 ${template} 的 files 字段不是字符串表`)
        }
        const files = extractedFiles
        const manifest = Object.keys(files).find(
          (key) => key.endsWith('.json') && files[key].includes('"manifestVersion"')
        )
        if (!manifest) {
          throw new Error(`模板 ${template} 缺少扩展清单`)
        }
        const raw = files[manifest]
        delete files[manifest]
        templates.set(template, { 'manta-extension.json': raw, ...files })
      }
    }
  }
  return templates
}

export function templateSources(root = resolve(process.cwd(), '../..')) {
  const templates = readTemplates(root)
  const [names] = globSync('src/cli/*/authoring/*-template-names.ts', { cwd: root })
  const cli = readFileSync(resolve(root, names), 'utf8').split('] as const')[0]
  const ids = [...cli.matchAll(/'([a-z-]+)'/g)].map((match) => match[1])
  if (ids.length !== templates.size || ids.some((id) => !templates.has(id))) {
    throw new Error('网站项目模板与 CLI 模板名称不一致')
  }
  const extracted = Object.fromEntries(templates)
  if (!isTemplateSources(extracted)) {
    throw new Error('网站项目模板与扩展模板类型不一致')
  }
  return extracted
}
