import { base, url, stable } from './url'
import type { index } from './content'

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private browsing */
  }
}
const search = find<HTMLButtonElement>('#search')
const input = find<HTMLInputElement>('#finder input')
const dialog = find<HTMLDialogElement>('#finder')
const hits = find('#hits')
const menu = find('#menu')
const nav = find('#nav')
const root = document.documentElement
const historyKey = `manta-search-${base}`
let toastTimer = 0
function notice(text: string) {
  const node = find('#toast')
  node.textContent = text
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    node.textContent = ''
  }, 2200)
}
async function copy(el: HTMLElement) {
  try {
    let text = el.nextElementSibling?.textContent
    if (el.dataset.src) {
      const res = await fetch(el.dataset.src)
      if (!res.ok) {
        throw new Error('文档加载失败')
      }
      text = await res.text()
    }
    if (!text) {
      throw new Error('文档加载失败')
    }
    await navigator.clipboard.writeText(text)
    notice('已复制')
  } catch {
    notice('无法复制，请手动选择原文')
  }
}
document
  .querySelectorAll<HTMLElement>('[data-code],#copy-md')
  .forEach((el) => (el.onclick = () => copy(el)))
find('#theme').onclick = () => {
  const mode = root.dataset.mode === 'dark' ? 'light' : 'dark'
  root.dataset.mode = mode
  save('manta-mode', mode)
}
function toggleMenu(open: boolean) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'))
document.addEventListener('click', (e) => {
  if (e.target instanceof Element && !e.target.closest('.mast')) {
    toggleMenu(false)
  }
})
const apple = /Mac|iPhone|iPad/.test(navigator.platform)
const shortcut = apple ? '⌘ K' : 'Ctrl K'
find('#search kbd').textContent = shortcut
search.setAttribute('aria-label', `搜索文档 ${shortcut}`)
let items: typeof index | undefined
let selected = -1
let generation = 0
function node<K extends keyof HTMLElementTagNameMap>(tag: K, text: string) {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
function recent(): string[] {
  try {
    const values = JSON.parse(read(historyKey) || '[]')
    return values.filter((s: unknown) => typeof s === 'string').slice(0, 6)
  } catch {
    return []
  }
}
function link(label: string, description: string, href: string) {
  const a = node('a', label)
  a.href = href
  a.append(node('span', description))
  a.onclick = () => {
    const q = input.value.trim()
    if (q) {
      save(historyKey, JSON.stringify([q, ...recent().filter((x) => x !== q)].slice(0, 6)))
    }
  }
  hits.append(a)
}
function reset() {
  const past = recent()
  if (past.length) {
    hits.append(node('p', '最近搜索'))
    for (const q of past) {
      const btn = node('button', q)
      btn.onclick = () => {
        input.value = q
        input.focus()
        void runSearch()
      }
      hits.append(btn)
    }
    const clear = node('button', '清除历史')
    clear.onclick = () => {
      save(historyKey, '[]')
      void runSearch()
      input.focus()
    }
    hits.append(clear)
  } else {
    link('第一个扩展标签页', '快速入门', url('docs/quick-start/'))
    link('查阅 API', '方法、权限和事件', url('api/'))
    link('创建扩展', '从模板生成项目', url('tools/'))
  }
}
function score(row: (typeof index)[number], q: string) {
  const keys = [row.title, row.slug.split('/').at(-1)!, ...row.aliases].map((s) => s.toLowerCase())
  if (keys.includes(q)) {
    return 4
  }
  if (keys.some((k) => k.startsWith(q))) {
    return 3
  }
  if (keys.some((k) => k.includes(q))) {
    return 2
  }
  return Number(row.description.toLowerCase().includes(q))
}
async function runSearch() {
  const id = ++generation
  const q = input.value.trim().toLowerCase()
  selected = -1
  hits.replaceChildren()
  if (!q) {
    reset()
    return
  }
  hits.append(node('p', '正在检索…'))
  const shown = new Set<string>()
  try {
    if (!items) {
      const res = await fetch(url('search.json'))
      if (!res.ok) {
        throw new Error('文档加载失败')
      }
      items = await res.json()
    }
    if (id !== generation) {
      return
    }
    hits.replaceChildren()
    const sorted = items!
      .map((row) => ({ row, rank: score(row, q) }))
      .filter((r) => r.rank)
      .sort((a, b) => b.rank - a.rank)
    for (const { row } of sorted.slice(0, 10)) {
      const path = url(`${row.slug}/`)
      shown.add(path)
      link(row.title, `${row.section} · ${row.description}`, path)
    }
    if (shown.size >= 10) {
      return
    }
    const engine = await import(/* @vite-ignore */ url('pagefind/pagefind.js'))
    const results = await engine.search(q)
    const rows = await Promise.all(
      results.results.slice(0, 10).map((r: { data: () => Promise<unknown> }) => r.data())
    )
    if (id !== generation) {
      return
    }
    for (const result of rows) {
      const path = new URL(result.url, location.origin).pathname
      const href = path.startsWith(base) ? path : url(path)
      if (shown.has(href)) {
        continue
      }
      shown.add(href)
      link(result.meta.title || href, result.excerpt.replace(/<[^>]+>/g, ''), href)
    }
    if (shown.size < 5) {
      const response = await fetch(url('editions.json'))
      const editions = await response.json()
      const other = editions.find((item: { title: string }) =>
        item.title.startsWith(stable ? '开发预览' : '稳定版')
      )
      if (other && new URL(other.href, location.origin).origin === location.origin) {
        const archive = await fetch(`${other.href}search.json`)
        if (archive.ok) {
          const rows: typeof index = await archive.json()
          if (id !== generation) {
            return
          }
          for (const row of rows.filter((r) => score(r, q) > 1).slice(0, 3)) {
            const path = `${other.href + row.slug}/`
            link(row.title, `${other.title} · ${row.description}`, path)
            shown.add(path)
          }
        }
      }
    }
    if (!shown.size && id === generation) {
      hits.append(node('p', '没有找到结果，请试试贡献点名称或命令。'))
    }
  } catch {
    if (id !== generation) {
      return
    }
    if (!shown.size) {
      hits.replaceChildren()
    }
    const btn = node('button', '全文索引暂时不可用，点此重试')
    btn.onclick = () => void runSearch()
    hits.append(btn)
    link('查看开发指南', '按主题浏览', url('docs/'))
  }
}
input.oninput = (e) => {
  if (!(e instanceof InputEvent) || !e.isComposing) {
    void runSearch()
  }
}
input.oncompositionend = () => void runSearch()
search.onclick = () => {
  toggleMenu(false)
  dialog.showModal()
  input.select()
  void runSearch()
}
find('#close-find').onclick = () => dialog.close()
dialog.onclose = () => {
  generation++
  search.focus()
}
document.addEventListener('keydown', (e) => {
  if (e.isComposing) {
    return
  }
  if (e.key === 'Escape' && dialog.open) {
    e.preventDefault()
    dialog.close()
    return
  }
  if ((apple ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (dialog.open) {
      dialog.close()
    } else {
      search.click()
    }
  }
  if (!dialog.open) {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false)
      menu.focus()
    }
    return
  }
  if (e.target !== input) {
    return
  }
  const links = hits.querySelectorAll<HTMLElement>('a,button')
  if (!links.length) {
    return
  }
  if (e.key === 'Enter') {
    e.preventDefault()
    links[Math.max(0, selected)].click()
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    selected =
      (selected + (e.key === 'ArrowDown' ? 1 : selected < 0 ? 0 : -1) + links.length) % links.length
    links.forEach((l, i) => l.classList.toggle('chosen', i === selected))
    links[selected].scrollIntoView({ block: 'nearest' })
  }
})
