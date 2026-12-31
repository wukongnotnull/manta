import { Marked } from 'marked'
import { gfmHeadingId, getHeadingList } from 'marked-gfm-heading-id'
import sanitize from 'sanitize-html'
import { createHighlighter } from 'shiki'
import { url } from './url'
const highlighter = createHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: [
    'bash',
    'json',
    'jsonc',
    'yaml',
    'html',
    'css',
    'javascript',
    'typescript',
    'tsx',
    'markdown'
  ]
})
export async function render(markdown: string) {
  const shiki = await highlighter
  const md = new Marked({ async: false }).use(gfmHeadingId()).use({
    renderer: {
      code({ text, lang }) {
        const name = lang?.split(/\s/)[0] || 'text'
        const html = shiki.codeToHtml(text, {
          lang: shiki.getLoadedLanguages().includes(name) ? name : 'text',
          themes: { light: 'github-light', dark: 'github-dark' }
        })
        return `<div class="snippet"><button type="button" data-code>复制</button>${html}</div>`
      }
    }
  })
  const html = md.parse(markdown, { async: false })
  const headings = getHeadingList().filter((h) => h.level === 2 || h.level === 3)
  const safe = sanitize(html, {
    allowedTags: [...sanitize.defaults.allowedTags, 'img', 'details', 'summary', 'button'],
    allowedAttributes: {
      ...sanitize.defaults.allowedAttributes,
      button: ['data-code', 'type'],
      div: ['class'],
      pre: ['class', 'style', 'tabindex'],
      span: ['class', 'style'],
      '*': ['id']
    },
    transformTags: {
      '*': (tagName, attribs) => {
        for (const key of ['href', 'src']) {
          const path = attribs[key]
          if (path?.startsWith('/')) {
            attribs[key] = url(path)
          }
        }
        return { tagName, attribs }
      }
    }
  })
  return { html: safe, headings }
}
