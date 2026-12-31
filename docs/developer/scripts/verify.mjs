import { readFileSync, statSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, posix } from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { load } from 'cheerio'
import { unzipSync } from 'fflate'
import { buildContent } from './content/index.mjs'

const read = (name) => readFileSync(join('dist', name))
const { base, files, edition } = JSON.parse(read('snapshot.json'))
const paths = new Set(Object.keys(files))
const ids = new Map()
const refs = []
const issues = []
const validate = new Ajv2020({ strict: false, ownProperties: true }).compile(
  JSON.parse(read('schemas/manta-extension.v2.schema.json'))
)
const offline = unzipSync(read('downloads/manta-developer.zip'))
const skill = unzipSync(read('downloads/manta-extension-development.zip'))
if (!skill['manta-extension-development/SKILL.md']) {
  issues.push('缺少技能入口')
}
let size = 0
for (const [file, hash] of Object.entries(files)) {
  const bytes = read(file)
  size += bytes.length
  if (createHash('sha256').update(bytes).digest('hex') !== hash) {
    issues.push(`校验值不符 ${file}`)
  }
  if (file.endsWith('.zip')) {
    const zip = unzipSync(bytes)
    const names = Object.keys(zip)
    if (names.some((name) => name.startsWith('/') || name.split(/[\\/]/).includes('..'))) {
      issues.push(`压缩包路径异常 ${file}`)
    }
    if (file.startsWith('examples/')) {
      const name = names.find((entry) => entry.endsWith('/manta-extension.json'))
      if (!name || !validate(JSON.parse(Buffer.from(zip[name]).toString()))) {
        issues.push(`示例清单校验失败 ${file}`)
      }
      if (!bytes.equals(offline[file.replace('/source.zip', '.zip')])) {
        issues.push(`示例包不一致 ${file}`)
      }
    }
  }
  if (!file.endsWith('.html')) {
    continue
  }
  const $ = load(bytes.toString())
  if (!$('title').text() || !$('meta[name=description]').attr('content') || $('h1').length !== 1) {
    issues.push(`页面元数据或标题异常 ${file}`)
  }
  ids.set(
    file,
    new Set(
      $('[id]')
        .map((_, n) => $(n).attr('id'))
        .get()
    )
  )
  for (const el of $('[href],[src]').toArray()) {
    const value = $(el).attr('href') ?? $(el).attr('src')
    if (!value || /^(https?:|mailto:|data:)/.test(value)) {
      continue
    }
    const target = new URL(value, `https://example.invalid${base}${file}`)
    if (!target.pathname.startsWith(base)) {
      issues.push(`${file} 路径越界 ${value}`)
      continue
    }
    const path = decodeURIComponent(target.pathname.slice(base.length))
    refs.push([
      file,
      path.endsWith('/') || !path ? `${path}index.html` : path,
      decodeURIComponent(target.hash.slice(1))
    ])
  }
}
for (const [file, dest, id] of refs) {
  if (!paths.has(dest) && !existsSync(join('dist', dest))) {
    issues.push(`${file} 文件缺失 ${dest}`)
  } else if (id && ids.has(dest) && !ids.get(dest).has(id)) {
    issues.push(`${file} 锚点缺失 ${dest}#${id}`)
  }
}
const articles = buildContent()
const full = read('llms-full.txt').toString()
const index = JSON.parse(read('search.json'))
const examples = index.filter((row) => row.section === '官方示例')
if (examples.length !== 18) {
  issues.push(`示例数 ${examples.length}`)
}
for (const p of articles) {
  if (
    !offline[`references/${p.slug}.md`] ||
    !skill[`manta-extension-development/references/${p.slug}.md`] ||
    !paths.has(`${p.slug}/index.html`) ||
    !index.some((row) => row.slug === p.slug) ||
    !full.includes(read(`raw/${p.slug}.md`).toString())
  ) {
    issues.push(`导出不一致 ${p.slug}`)
  }
  if (!statSync(posix.join('../..', p.source)).isFile()) {
    issues.push(`源文件不存在 ${p.source}`)
  }
}
for (const asset of [
  'pagefind/pagefind.js',
  'llms.txt',
  'downloads/manta-developer.zip',
  'downloads/manta-extension-development.zip'
]) {
  if (!paths.has(asset)) {
    issues.push(`缺少 ${asset}`)
  }
}
if (size >= 1e9) {
  issues.push('产物超出 Pages 预算')
}
console.log({
  edition,
  html: ids.size,
  articles: articles.length,
  examples: examples.length,
  links: refs.length,
  bytes: size,
  issues: issues.length
})
if (issues.length) {
  throw new Error([...new Set(issues)].slice(0, 30).join('\n'))
}
