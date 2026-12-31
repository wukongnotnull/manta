import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, posix } from 'node:path'
import { zipSync, strToU8 } from 'fflate'
import { buildContent } from './content/index.mjs'

const dist = 'dist'
const read = (file) => readFileSync(join(dist, file))
const output = (file, value) => writeFileSync(join(dist, file), value)
const base = new URL(
  process.env.DEV_BASE || '/manta/developers/',
  process.env.DEV_SITE || 'https://wukongnotnull.github.io'
)
const info = {
  edition: process.env.PUBLIC_EDITION || '开发预览',
  revision: process.env.PUBLIC_REVISION || 'main'
}
const pages = buildContent()
const edition = `${info.edition} · ${info.revision}`
const absolute = (path) => new URL(path.replace(/^\/+/, ''), base).href
const intro = `# Manta Developers\n\n> ${edition}\n\n`
const overview = pages
  .map((p) => `- [${p.title}](${absolute(`raw/${p.slug}.md`)}) · ${p.description}`)
  .join('\n')
const references = {}
const sections = new Map()
for (const p of pages) {
  const path = `raw/${p.slug}.md`
  const text = [`# ${p.title}`, edition, p.markdown].join('\n\n')
  const online = text.replace(/\]\(\/(?!\/)([^)\s]*)\)/g, (_, to) => `](${absolute(to)})`)
  output(path, online)
  const filename = `${p.slug}.md`
  references[filename] = strToU8(
    text.replace(/\]\(\/(?!\/)([^)\s]*)\)/g, (_, to) => {
      const [route, fragment] = to.split('#')
      const name = route.replace(/\/$/, '')
      const dest = pages.some((other) => other.slug === name)
        ? posix.relative(posix.dirname(filename), `${name}.md`) + (fragment ? `#${fragment}` : '')
        : absolute(to)
      return `](${dest})`
    })
  )
  const list = sections.get(p.section) || []
  list.push(online)
  sections.set(p.section, list)
}
output('llms.txt', `${intro + overview}\n`)
output('llms-full.txt', intro + [...sections.values()].flat().join('\n\n---\n\n'))
for (const [section, slug] of [
  ['开发指南', 'docs'],
  ['API 参考', 'api'],
  ['发布指南', 'publish']
]) {
  const group = sections.get(section)
  if (!group?.length) {
    throw new Error(`缺少内容 ${section}`)
  }
  output(`llms-${slug}.txt`, intro + group.join('\n\n'))
}
const sum = (bytes) => createHash('sha256').update(bytes).digest('hex')
const manifest = { ...info, base: base.pathname, files: {} }
const saveZip = (name, files) =>
  output(`downloads/${name}.zip`, zipSync(files, { mtime: new Date(2000, 0, 1) }))
const refFiles = Object.fromEntries(
  Object.entries(references).map(([name, bytes]) => [`references/${name}`, bytes])
)
const prefix = 'manta-extension-development/'
const skill = `${readFileSync('content/manta-extension-development.md', 'utf8')}\n\n资料版本为 ${edition}。\n`
saveZip(
  'manta-extension-development',
  Object.fromEntries(
    Object.entries({ ...refFiles, 'SKILL.md': strToU8(skill) }).map(([name, file]) => [
      prefix + name,
      file
    ])
  )
)
const bundle = {
  ...Object.fromEntries(
    Object.entries(refFiles).map(([path, value]) => {
      const prefix = `${posix.relative(posix.dirname(path), '.')}/`
      const local = Buffer.from(value)
        .toString()
        .replaceAll(`${base.href}schemas/`, `${prefix}schemas/`)
        .replaceAll(`${base.href}text-count.png`, `${prefix}text-count.png`)
        .replace(
          /\]\(https?:\/\/[^)]+\/examples\/(\w+)\/\)/g,
          (_, slug) => `](${prefix}examples/${slug}.zip)`
        )
      return [path, strToU8(local)]
    })
  ),
  'README.md': strToU8(
    intro + pages.map((p) => `- [${p.title}](references/${p.slug}.md)`).join('\n')
  ),
  'text-count.png': read('text-count.png')
}
for (const name of readdirSync(join(dist, 'schemas'))) {
  bundle[`schemas/${name}`] = read(`schemas/${name}`)
}
for (const folder of readdirSync(join(dist, 'examples'), { withFileTypes: true })) {
  if (folder.isDirectory()) {
    bundle[`examples/${folder.name}.zip`] = read(`examples/${folder.name}/source.zip`)
  }
}
saveZip('manta-developer', bundle)
for (const name of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!name.isFile()) {
    continue
  }
  const file = join(name.parentPath, name.name)
    .slice(dist.length + 1)
    .replaceAll('\\', '/')
  if (file !== 'snapshot.json' && file !== 'downloads/SHA256SUMS.txt') {
    manifest.files[file] = sum(read(file))
  }
}
output(
  'downloads/SHA256SUMS.txt',
  `${Object.entries(manifest.files)
    .filter(([name]) => name.endsWith('.zip') || name.startsWith('schemas/'))
    .map(([file, hash]) => `${hash}  ${file}`)
    .join('\n')}\n`
)
output('snapshot.json', JSON.stringify(manifest, null, 2))
console.log(edition, pages.length, '篇文档及下载包已生成')
