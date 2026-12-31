import { buildContent } from '../../scripts/content/index.mjs'
import { examples } from '../examples/data'
import { edition, revision, repo, url } from './url'
export type Article = {
  slug: string
  title: string
  description: string
  section: string
  markdown: string
  source: string
  aliases?: string[]
}
export const articles: Article[] = buildContent()
export const index = [
  ...articles.map(({ slug, title, section, aliases, description }) => ({
    slug,
    title,
    section,
    description,
    aliases: aliases || []
  })),
  ...examples.map(({ slug, title, description }) => ({
    slug: `examples/${slug}`,
    title,
    description,
    section: '官方示例',
    aliases: [slug]
  })),
  ...[
    ['playground', '组件预览', '调整组件属性，复制 TSX'],
    ['tools', '开发工具', 'Manifest 校验、Schema 和项目模板'],
    ['ai', 'AI 开发', '提示词、上下文和 Skill'],
    ['downloads', '下载中心', '离线包和 Schema'],
    ['changelog', '更新日志', '兼容性与迁移'],
    ['versions', '版本', '稳定版和开发预览']
  ].map(([slug, title, description]) => ({
    slug,
    title,
    section: '资源',
    aliases: [],
    description
  }))
]
export const raw = (doc: Article) =>
  [`# ${doc.title}`, `${edition} · ${revision}`, doc.markdown].join('\n\n')
export const docsLink = (slug: string) => url(`raw/${slug}.md`)
export const sourceLink = (doc: Article) => `${repo}/blob/${revision}/${doc.source}`
