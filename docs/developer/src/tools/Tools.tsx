import { useEffect, useState } from 'react'
import {
  Braces,
  ChevronRight,
  Download,
  FileJson,
  Folders,
  ListTree,
  RotateCcw
} from 'lucide-react'
import { createProject, inputError, isTemplate, labels, type Files, type Template } from './project'
import { fields, issues } from './schema'
import { url } from '../lib/url'

const tabs = [
  { id: 'create', title: '项目生成', icon: Folders },
  { id: 'validate', title: '清单校验', icon: Braces },
  { id: 'schema', title: '字段参考', icon: ListTree }
]
const filename = 'manta-extension.json'
const sample = JSON.stringify(
  {
    manifestVersion: 2,
    id: 'text-count',
    name: '字符计数',
    version: '0.1.0',
    engines: { manta: '>=0.3.15' },
    execution: 'sandboxed-ui',
    contributes: { panels: [{ id: 'count', title: '字符计数', entry: 'index.html' }] }
  },
  null,
  2
)

function Explorer() {
  const [query, search] = useState('')
  const matches = fields.filter(({ path, field }) =>
    `${path} ${field.description}`.toLowerCase().includes(query.toLowerCase().trim())
  )
  return (
    <section>
      <div className="mt-row mt-between">
        <input
          className="mt-control"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="查找字段，如 panels 或 execution"
          aria-label="查找清单字段"
        />
        <a
          download="manta-extension.v2.schema.json"
          href={url('schemas/manta-extension.v2.schema.json')}
          className="btn"
        >
          <Download size={15} />
          下载 Schema
        </a>
      </div>
      <p className="mt-note" role="status">
        {matches.length} 个匹配字段 · 必填性相对于所在对象，联合类型按具体分支判断。
      </p>
      {matches.map(({ field, path, required }) => (
        <details key={path} className="mt-reference">
          <summary>
            <ChevronRight size={15} />
            <code>{path}</code>
            <small>
              {required ? '必填 · ' : ''}
              {field.type || '联合类型'}
            </small>
          </summary>
          <p>{field.description || '详见完整 Schema。'}</p>
          {field.const !== undefined && (
            <p>
              固定值　<code>{String(field.const)}</code>
            </p>
          )}
          {field.enum && (
            <p>
              选项　<code>{field.enum.join(' · ')}</code>
            </p>
          )}
          {field.pattern && (
            <p>
              格式　<code>{field.pattern}</code>
            </p>
          )}
          {field.maxLength && <p>最多 {field.maxLength} 个字符</p>}
          {field.maxItems && <p>最多 {field.maxItems} 项</p>}
        </details>
      ))}
      {!matches.length && (
        <button className="btn" onClick={() => search('')}>
          清除搜索
        </button>
      )}
    </section>
  )
}

export default function Tools({ templates }: { templates: Record<Template, Files> }) {
  const [tab, select] = useState('create')
  const [template, choose] = useState<Template>('panel')
  const [name, rename] = useState('我的工具')
  const [id, identify] = useState('my-tool')
  const [file, show] = useState(filename)
  const [draft, edit] = useState(sample)
  const [messages, report] = useState<string[] | null>(null)
  const [downloadError, setDownloadError] = useState('')
  useEffect(() => {
    function sync() {
      const hash = location.hash.slice(1)
      select(tabs.some((t) => t.id === hash) ? hash : 'create')
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const error = inputError(id, name)
  const files = error ? {} : createProject(templates[template], id, name.trim())
  const manifest = files[filename]
  const problem = error || issues(manifest)[0]
  async function download() {
    setDownloadError('')
    if (problem) {
      return
    }
    try {
      const { zipSync, strToU8 } = await import('fflate')
      const archive = zipSync(
        Object.fromEntries(Object.entries(files).map(([path, source]) => [path, strToU8(source)]))
      )
      const link = document.createElement('a')
      link.href = URL.createObjectURL(
        new Blob([new Uint8Array(archive)], { type: 'application/zip' })
      )
      link.download = `${id}.zip`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch {
      setDownloadError('打包失败，请重新加载页面后再试。')
    }
  }
  function change(value: string) {
    edit(value)
    report(null)
  }
  return (
    <>
      <nav className="mt-tabs" aria-label="开发工具">
        {tabs.map(({ id, title, icon: Icon }) => (
          <a id={id} key={id} href={`#${id}`} aria-current={id === tab ? 'page' : undefined}>
            <Icon size={16} />
            {title}
          </a>
        ))}
      </nav>
      {tab === 'create' && (
        <div className="mt-columns">
          <section className="mt-stack">
            <label>
              起始模板
              <select
                className="mt-control"
                value={template}
                onChange={(e) => {
                  if (isTemplate(e.target.value)) {
                    choose(e.target.value)
                    show(filename)
                  }
                }}
              >
                {Object.entries(labels).map(([key, title]) => (
                  <option key={key} value={key}>
                    {title} · {key}
                  </option>
                ))}
              </select>
            </label>
            <label>
              扩展标识
              <input
                className="mt-control"
                value={id}
                spellCheck={false}
                onChange={(e) => identify(e.target.value)}
                placeholder="my-tool"
              />
            </label>
            <label>
              显示名称
              <input className="mt-control" value={name} onChange={(e) => rename(e.target.value)} />
            </label>
            <p className="mt-note" role="status">
              {problem || '模板需按实际用途调整权限与最低宿主版本。解压后请先核对文件和权限。'}
            </p>
            <div className="mt-row">
              <button className="btn primary" disabled={!!problem} onClick={download}>
                <Download size={16} />
                下载 ZIP
              </button>
              <button
                className="btn"
                disabled={!!problem}
                onClick={() => {
                  change(manifest)
                  location.hash = 'validate'
                }}
              >
                校验清单
              </button>
            </div>
            {downloadError && <p role="alert">{downloadError}</p>}
            <div className="mt-how">
              <strong>在项目根目录验证</strong>
              <code>manta extension validate .</code>
              <code>manta extension inspect .</code>
              <a href={url('docs/quick-start/')}>如何加载第一个扩展 ↗</a>
            </div>
          </section>
          <section className="mt-frame">
            <div className="mt-bar">
              <FileJson size={16} />
              <select
                aria-label="查看项目文件"
                disabled={!manifest}
                value={file}
                onChange={(e) => show(e.target.value)}
              >
                {Object.keys(files).map((path) => (
                  <option key={path}>{path}</option>
                ))}
              </select>
              <small>{Object.keys(files).length} 个文件</small>
            </div>
            <pre className="mt-source" tabIndex={0}>
              <code>{files[file] || '请先填写有效的标识和名称。'}</code>
            </pre>
          </section>
        </div>
      )}
      {tab === 'validate' && (
        <div className="mt-columns mt-validate">
          <section className="mt-frame">
            <div className="mt-bar">
              <FileJson size={16} />
              <code>{filename}</code>
              <button className="mt-row" onClick={() => change(sample)}>
                <RotateCcw size={14} />
                示例
              </button>
            </div>
            <textarea
              className="mt-source"
              aria-label="清单 JSON"
              value={draft}
              spellCheck={false}
              onChange={(e) => change(e.target.value)}
            />
          </section>
          <section className="mt-stack">
            <h2>检查清单</h2>
            <p>
              对照 v2 Schema 检查结构和部分执行级别约束。完整的文件、权限和宿主兼容性检查需要本地
              CLI。
            </p>
            <div className="mt-row">
              <button className="btn primary" onClick={() => report(issues(draft))}>
                开始校验
              </button>
              <button
                className="btn"
                onClick={() => {
                  try {
                    change(JSON.stringify(JSON.parse(draft), null, 2))
                  } catch {
                    report(issues(draft))
                  }
                }}
              >
                格式化
              </button>
            </div>
            <div role="status">
              {messages &&
                (!messages.length ? (
                  <p>
                    结构校验通过。请在扩展目录运行 <code>manta extension validate .</code>。
                  </p>
                ) : (
                  <>
                    <strong>请修正以下问题（最多展示 10 条）</strong>
                    <ul>
                      {messages.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  </>
                ))}
            </div>
          </section>
        </div>
      )}
      {tab === 'schema' && <Explorer />}
    </>
  )
}
