import { buildGuides } from './guides.mjs'
import { buildMethods } from './methods.mjs'
import { buildSignals } from './signals.mjs'
import { buildCommands } from './commands.mjs'

export function buildContent() {
  const { pages: guides, manifest } = buildGuides()
  const [api, permissions, ...methods] = buildMethods()
  const pages = [
    ...guides,
    api,
    manifest,
    permissions,
    ...buildSignals(),
    buildCommands(),
    ...methods
  ]
  const paths = new Set()
  for (const { slug, title, markdown, description } of pages) {
    if (!title || !markdown || !description || paths.has(slug)) {
      throw new Error(`内容缺失或路径重复 ${slug}`)
    }
    paths.add(slug)
  }
  return pages
}
