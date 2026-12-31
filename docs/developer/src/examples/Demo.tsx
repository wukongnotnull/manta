import { useState } from 'react'
import type { ExampleSlug } from './data'
import './demo.css'

const defaults: Partial<Record<ExampleSlug, string>> = {
  panels: '{"name":"Manta","tools":["JSON","API"]}',
  customEditors: '今天完成第一份扩展。',
  fonts: 'Manta 01   WiWi   1234',
  syntaxes: 'TODO 检查示例\nDONE 整理文档\n# 每天更新',
  settings: '16',
  events: '16'
}

function simulation(slug: ExampleSlug, text: string) {
  if (slug === 'panels') {
    try {
      return `格式化结果\n${JSON.stringify(JSON.parse(text), null, 2)}`
    } catch {
      return 'JSON 无法解析，请检查双引号、逗号和括号。'
    }
  }
  if (slug === 'customEditors') {
    return `${Array.from(text).length} 个码点`
  }
  if (slug === 'events') {
    return `编辑器排版变化 → 当前字号 ${text}px`
  }
  if (slug === 'hooks') {
    return text.trim() ? '允许保存' : '拒绝保存 · 请先填写便签内容'
  }
}

export default function Demo({ slug, template }: { slug: ExampleSlug; template?: string }) {
  const initial = template ?? defaults[slug] ?? ''
  const [text, setText] = useState(initial)
  const [active, setActive] = useState(false)
  const [time, setTime] = useState('')
  const toggle = (inactive: string, enabled: string) => (
    <button type="button" className="btn" onClick={() => setActive(!active)}>
      {active ? enabled : inactive}
    </button>
  )
  function preview() {
    switch (slug) {
      case 'panels':
      case 'hooks':
      case 'customEditors':
      case 'newFiles':
        return (
          <>
            <label>
              {slug === 'panels'
                ? '输入 JSON'
                : slug === 'newFiles'
                  ? '会议纪要.md · 草稿'
                  : '随手记.memo'}
              <textarea
                rows={slug === 'newFiles' ? 8 : 3}
                spellCheck={false}
                maxLength={10000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            {slug === 'newFiles' ? (
              <output>{text === initial ? '原始模板' : '有未保存的修改'}</output>
            ) : (
              <output>{simulation(slug, text)}</output>
            )}
          </>
        )
      case 'commands':
        return (
          <>
            {toggle('切换到工作区 Demo', '取消选择工作区')}
            <output>
              {active
                ? 'Demo · main\n终端 1     工作中 1     等待 0     完成 0'
                : '选择工作区后即可查看用量。'}
            </output>
          </>
        )
      case 'settings':
      case 'events':
        return (
          <>
            <label>
              阅读字号
              <select value={text} onChange={(e) => setText(e.target.value)}>
                <option value="13">紧凑 · 13</option>
                <option value="16">标准 · 16</option>
                <option value="20">大号 · 20</option>
              </select>
            </label>
            <p style={{ fontSize: Number(text) }}>Manta 支持扩展交互与工具。</p>
            {slug === 'events' && <output>{simulation(slug, text)}</output>}
          </>
        )
      case 'themes':
        return (
          <>
            {toggle('切回页面配色', '切换到陶土夜色')}
            <div className={active ? 'palette' : 'palette clay'}>
              陶土夜色 <span>主按钮</span>
            </div>
          </>
        )
      case 'terminalThemes':
        return (
          <>
            {toggle('显示 ANSI 颜色编号', '显示示例消息')}
            <div className="ansi">
              {['校验失败', '保存成功', '路径未指定'].map((msg, i) => (
                <code key={i}>{active ? `ANSI ${31 + i}` : msg}</code>
              ))}
            </div>
          </>
        )
      case 'iconThemes':
        return (
          <>
            {toggle('打开文件夹', '收起文件夹')}
            <div className="folder">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M1 3h5l2 2h7v9H1z" />
              </svg>{' '}
              docs
            </div>
            {active && (
              <div className="folder child">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 1h7v4h4v10H3zM11 1l3 3h-3z" />
                </svg>{' '}
                README.md
              </div>
            )}
          </>
        )
      case 'fonts':
        return (
          <>
            <label>
              拉丁字形样本
              <input maxLength={256} value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            {toggle('使用 Geist Mono Latin', '使用系统字体')}
            <output
              style={{ fontFamily: active ? 'DemoGeist, monospace' : 'system-ui', fontSize: 20 }}
            >
              {text}
            </output>
          </>
        )
      case 'syntaxes':
        return (
          <>
            <label>
              demo.tasks
              <textarea
                rows={3}
                maxLength={4000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <output>
              {text
                .split(/(#.*$|\b(?:TODO|DONE)\b)/gm)
                .map((s, i) =>
                  s.startsWith('#') ? <i key={i}>{s}</i> : i % 2 ? <b key={i}>{s}</b> : s
                )}
            </output>
          </>
        )
      case 'languagePacks':
        return (
          <>
            {toggle('切到原文', '应用巴西葡萄牙语')}
            <output>{active ? 'Tentar novamente' : 'Retry'}</output>
          </>
        )
      case 'keybindings':
      case 'statusBarItems':
        return (
          <>
            {slug === 'keybindings'
              ? toggle('Mod + Shift + J · 收起左侧栏', 'Mod + Shift + J · 展开左侧栏')
              : toggle('搜索', '收起搜索')}
            <div className="mock-window">
              {slug === 'keybindings'
                ? !active && <span>工作区</span>
                : active && <span>搜索面板</span>}
              <code>README.md</code>
            </div>
          </>
        )
      case 'vmRecipes':
        return (
          <>
            <p>预设测试机 · lab.example · 22</p>
            {toggle('检查连接参数', '隐藏连接参数')}
            {active && (
              <output>SSH · demo@lab.example:22{'\n'}项目根目录 /work/demo · 保留远程项目</output>
            )}
          </>
        )
      case 'mcpServers':
        return (
          <>
            <button type="button" className="btn" onClick={() => setTime(new Date().toISOString())}>
              模拟调用 utc_now
            </button>
            <output>{time || '从浏览器时钟读取 UTC 时间。'}</output>
          </>
        )
      case 'skills':
        return (
          <>
            <p>会议记录 · 周五前由小林补充文档，验收人待定。</p>
            {toggle('查看预设整理结果', '收起预设结果')}
            {active && <output>补充文档 · 小林 · 周五前{'\n'}验收 · 待确认 · 待确认</output>}
          </>
        )
    }
  }
  return (
    <div className="example-demo">
      <div className="demo-heading">
        <span>本地模拟 · 不连接宿主</span>
        <button
          type="button"
          onClick={() => {
            setText(initial)
            setActive(false)
            setTime('')
          }}
        >
          重置
        </button>
      </div>
      {preview()}
    </div>
  )
}
