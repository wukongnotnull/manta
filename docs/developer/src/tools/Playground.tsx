import { useState, useEffect } from 'react'
import { RotateCcw, Copy, Search, Sun, Moon } from 'lucide-react'
import { scenes, choices, limits, type Values } from './gallery'
import { snippet } from './snippet'
import { Preview } from './Preview'

const groups = [...new Set(Object.values(scenes).map((scene) => scene.group))]
const imageSizes = [...choices.size, 'lg', 'full']

function Inspector({ name, image }: { name: string; image: string }) {
  const scene = scenes[name]
  const [values, change] = useState<Values>(scene.initial)
  const [feedback, notify] = useState('')
  const [copied, report] = useState('')
  const [reset, clear] = useState(0)
  const [width, resize] = useState(360)
  const [mode, theme] = useState('')
  const code = snippet(name, values)
  const valid = Object.entries(values).every(
    ([key, val]) => !['label', 'title'].includes(key) || String(val).trim()
  )
  function adjust(key: string, value: string | boolean | number) {
    change({ ...values, [key]: value })
    notify('')
    report('')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      report('已复制')
    } catch {
      report('请手动选择代码')
    }
  }
  return (
    <div className="mt-editor">
      <div className="mt-frame">
        <div className="mt-bar">
          <strong>{name}</strong>
          <span>{scene.label}</span>
          <div className="mt-row">
            <select
              aria-label="模拟标签页宽度"
              value={width}
              onChange={(e) => resize(Number(e.target.value))}
            >
              {[240, 320, 360, 480].map((n) => (
                <option key={n} value={n}>
                  {n} px
                </option>
              ))}
            </select>
            <button
              aria-label="切换模拟主题"
              title="切换模拟主题"
              onClick={() =>
                theme((mode || document.documentElement.dataset.mode) === 'dark' ? 'light' : 'dark')
              }
            >
              {mode === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
        <div className="mt-stage">
          <div className="mt-canvas" data-mode={mode} style={{ width }}>
            <div data-tone={values.tone} className="mt-scenario">
              <Preview
                name={name}
                image={image}
                key={JSON.stringify([reset, values])}
                value={values}
                onEvent={notify}
              />
            </div>
          </div>
        </div>
        <div className="mt-log" role="status">
          {feedback || '本地模拟 · 预览宽度受屏幕限制'}
        </div>
      </div>
      <div className="mt-stack mt-controls">
        <div className="mt-row mt-between">
          <strong>组件属性</strong>
          <button
            className="mt-row"
            onClick={() => {
              change(scene.initial)
              clear(reset + 1)
              notify('')
              report('')
              theme('')
              resize(360)
            }}
          >
            <RotateCcw size={14} />
            重置
          </button>
        </div>
        {Object.entries(values).map(([key, val]) => {
          const list = name === 'Image' && key === 'size' ? imageSizes : choices[key]
          const [min, max] = limits[key] || [0, 100]
          return (
            <label className="mt-attribute" key={key}>
              <code>{key}</code>
              {typeof val === 'boolean' ? (
                <input
                  type="checkbox"
                  className="mt-switch"
                  role="switch"
                  checked={val}
                  onChange={(e) => adjust(key, e.target.checked)}
                />
              ) : typeof val === 'number' ? (
                <span className="mt-row">
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={val}
                    onChange={(e) => adjust(key, Number(e.target.value))}
                  />
                  {val}
                </span>
              ) : list ? (
                <select
                  className="mt-control"
                  value={val}
                  onChange={(e) => adjust(key, e.target.value)}
                >
                  {list.map((choice) => (
                    <option key={choice}>{choice}</option>
                  ))}
                </select>
              ) : ['content', 'code'].includes(key) ? (
                <textarea
                  className="mt-control"
                  rows={4}
                  maxLength={2048}
                  value={val}
                  onChange={(e) => adjust(key, e.target.value)}
                />
              ) : (
                <input
                  className="mt-control"
                  maxLength={100}
                  type="text"
                  value={val}
                  onChange={(e) => adjust(key, e.target.value)}
                />
              )}
            </label>
          )
        })}
        {!valid && (
          <p className="mt-note" role="alert">
            请补充标题或标签。
          </p>
        )}
        {name === 'Markdown' && (
          <p className="mt-note">此处演示一级标题与粗体。完整格式请在 Manta 中查看。</p>
        )}
        {name === 'Image' && (
          <a className="mt-link" download="text-count.png" href={image}>
            将示例图片下载至扩展根目录
          </a>
        )}
      </div>
      <div className="mt-frame mt-code">
        <div className="mt-bar">
          <code>src/panel.tsx</code>
          <button className="mt-row" onClick={copy} disabled={!valid}>
            <Copy size={14} />
            {copied || '复制 TSX'}
          </button>
        </div>
        <pre className="mt-source" tabIndex={0}>
          <code>{code}</code>
        </pre>
      </div>
    </div>
  )
}
export default function Playground({ image }: { image: string }) {
  const [name, choose] = useState('Button')
  const [query, search] = useState('')
  useEffect(() => {
    const sync = () => {
      const hash = location.hash.slice(1)
      choose(Object.hasOwn(scenes, hash) ? hash : 'Button')
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const filtered = Object.entries(scenes).filter(([name, scene]) =>
    `${name}${scene.group}${scene.label}`.toLowerCase().includes(query.trim().toLowerCase())
  )
  return (
    <div className="mt-gallery">
      <nav className="mt-browser" aria-label="公开组件">
        <div className="mt-search">
          <Search size={15} />
          <input
            type="search"
            placeholder="查找组件"
            aria-label="查找组件"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <div className="mt-options">
          {groups.map((group) => {
            const entries = filtered.filter(([, scene]) => scene.group === group)
            return entries.length ? (
              <section key={group}>
                <h2>{group}</h2>
                {entries.map(([key, scene]) => (
                  <a
                    id={key}
                    key={key}
                    href={`#${key}`}
                    aria-current={key === name ? 'page' : undefined}
                  >
                    {key}
                    <small>{scene.label}</small>
                  </a>
                ))}
              </section>
            ) : null
          })}
          {filtered.length === 0 && (
            <button className="btn" onClick={() => search('')}>
              无匹配，清除搜索
            </button>
          )}
        </div>
      </nav>
      <Inspector key={name} image={image} name={name} />
    </div>
  )
}
