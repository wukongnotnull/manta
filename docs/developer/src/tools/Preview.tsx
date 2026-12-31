import { DataPreview } from './DataPreview'
import { useState, type CSSProperties } from 'react'
import { Check, Download, Play, Settings, LoaderCircle } from 'lucide-react'
import { options, scenes, type Values } from './gallery'

const spaces: Record<string, number> = { none: 0, xs: 4, sm: 8, md: 12, lg: 16 }
const icons: Record<string, typeof Play> = {
  check: Check,
  play: Play,
  download: Download,
  settings: Settings
}

type Props = { name: string; value: Values; onEvent: (text: string) => void; image: string }
export function Preview({ name, value: v, onEvent, image }: Props) {
  const [tab, select] = useState(String(v.defaultValue || 'info'))
  const [slider, move] = useState(Number(v.defaultValue))

  const label = String(v.label),
    disabled = Boolean(v.disabled)
  const gap = spaces[String(v.gap)]
  const fontSize = { xs: 12, sm: 13, md: 14 }[String(v.size)]
  const signal = (detail = '') => onEvent([scenes[name].event || '交互', detail].join(' '))
  const change = (next: string) => {
    select(next)
    signal(next)
  }
  const Badge = (
    <span className="mt-badge" data-tone="success">
      已校验
    </span>
  )

  switch (name) {
    case 'Button':
    case 'IconButton': {
      const Icon = icons[String(v.icon)]
      return (
        <button
          className="mt-action"
          data-variant={v.variant}
          disabled={disabled}
          title={Icon ? label : undefined}
          aria-label={Icon ? label : undefined}
          style={{ fontSize }}
          onClick={() => signal()}
        >
          {Icon ? <Icon size={16} /> : v.text}
        </button>
      )
    }
    case 'Link':
      return (
        <button className="mt-link" onClick={() => signal()}>
          {v.text}
        </button>
      )
    case 'Input':
    case 'Textarea': {
      const props = {
        placeholder: String(v.placeholder),
        className: 'mt-control',
        disabled,
        'aria-invalid': !!v.invalid,
        onChange: () => signal()
      }
      return (
        <label>
          {label}
          {name === 'Input' ? <input {...props} /> : <textarea rows={Number(v.rows)} {...props} />}
        </label>
      )
    }
    case 'Slider':
      return (
        <label>
          {label} {v.showValue && slider}
          <input
            className="mt-range"
            type="range"
            value={slider}
            disabled={disabled}
            onChange={(e) => {
              move(Number(e.target.value))
              signal(e.target.value)
            }}
          />
        </label>
      )
    case 'Select':
      return (
        <label>
          {label}
          <select
            className="mt-control"
            disabled={disabled}
            onChange={(e) => signal(e.target.value)}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      )
    case 'RadioGroup':
      return (
        <fieldset>
          <legend>{label}</legend>
          <div
            className="mt-row"
            style={{
              flexDirection: v.orientation === 'vertical' ? 'column' : 'row',
              alignItems: 'start'
            }}
          >
            {options.map((o, i) => (
              <label key={o.value}>
                <input
                  name="mt-env"
                  type="radio"
                  defaultChecked={!i}
                  disabled={disabled}
                  onChange={() => signal(o.value)}
                />{' '}
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      )
    case 'Checkbox':
    case 'Switch':
      return (
        <label className="mt-row">
          <input
            type="checkbox"
            role={name === 'Switch' ? 'switch' : undefined}
            className={name === 'Switch' ? 'mt-switch' : ''}
            disabled={disabled}
            defaultChecked={!!v.defaultChecked}
            onChange={(e) => signal(String(e.target.checked))}
          />
          {label}
        </label>
      )
    case 'Field':
      return (
        <label>
          {label}
          {v.required ? ' *' : ''}
          <input required={!!v.required} className="mt-control" placeholder="输入名称" />
          <small>{v.description}</small>
        </label>
      )
    case 'Heading':
      return <strong style={{ fontSize: [0, 24, 18, 15][Number(v.level)] }}>{v.text}</strong>
    case 'Text':
      return (
        <span
          style={{
            fontSize,
            fontWeight: { regular: 400, medium: 500, semibold: 600 }[String(v.weight)],
            color: v.muted ? 'var(--muted)' : undefined
          }}
        >
          {v.text}
        </span>
      )
    case 'Badge':
      return <span className="mt-badge">{v.text}</span>
    case 'Code':
      return v.block ? <pre>{v.text}</pre> : <code>{v.text}</code>
    case 'CodeView':
      return (
        <pre style={{ whiteSpace: v.wrap ? 'pre-wrap' : 'pre' }}>
          {String(v.code)
            .split('\n')
            .map((line, i) => (
              <div key={i}>
                {v.lineNumbers && <small>{i + 1}　</small>}
                {line}
              </div>
            ))}
        </pre>
      )
    case 'Markdown':
      return (
        <div>
          {String(v.content)
            .split('\n')
            .map((line, i) =>
              line.startsWith('# ') ? (
                <h3 key={i}>{line.slice(2)}</h3>
              ) : (
                <p key={i}>
                  {line.split('**').map((s, j) => (j % 2 ? <strong key={j}>{s}</strong> : s))}
                </p>
              )
            )}
        </div>
      )
    case 'Image':
      return (
        <img
          src={image}
          alt={String(v.alt)}
          style={{
            width: { xs: 32, sm: 64, md: 96, lg: 160, full: '100%' }[String(v.size)],
            borderRadius: v.rounded ? 8 : 0
          }}
        />
      )
    case 'RelativeTime':
      return (
        <span style={{ color: v.muted ? 'var(--muted)' : undefined }}>
          {v.minutes}
          {v.format === 'long' ? ' 分钟前' : v.format === 'short' ? 'm 前' : 'm'}
        </span>
      )
    case 'Callout':
      return (
        <div className="mt-callout">
          <strong>{v.title}</strong>
          <p>{v.text}</p>
        </div>
      )
    case 'EmptyState':
      return (
        <div style={{ textAlign: 'center' }}>
          <strong>{v.title}</strong>
          <p>{v.description}</p>
        </div>
      )
    case 'Progress':
      return (
        <label>
          {!v.labelHidden && label}
          <progress aria-label={label} value={Number(v.value)} max={100} />
        </label>
      )
    case 'Spinner':
      return (
        <div className="mt-row" role="status" aria-label={label}>
          <LoaderCircle className="mt-loading" size={16} />
          {!v.labelHidden && label}
        </div>
      )
    case 'Skeleton':
      return (
        <div className="mt-skeleton" data-shape={v.shape}>
          {Array.from({ length: v.shape === 'text' ? Number(v.lines) : 1 }, (_, i) => (
            <div key={i} />
          ))}
        </div>
      )
    case 'List':
      return (
        <ul aria-label={label}>
          <li>JSON 工具箱</li>
          <li>用量仪表盘</li>
        </ul>
      )
    case 'ListItem':
      return (
        <button
          className="mt-item"
          aria-current={!!v.current}
          disabled={disabled}
          onClick={() => signal()}
        >
          {v.title}
          <small>{v.description}</small>
        </button>
      )
    case 'Table':
    case 'Tree':
    case 'KeyValue':
      return <DataPreview name={name} value={v} onEvent={onEvent} />
    case 'Row':
    case 'Stack':
    case 'Box': {
      const style: CSSProperties = {
        gap,
        display: 'flex',
        flexDirection: name === 'Stack' || v.direction === 'column' ? 'column' : 'row',
        alignItems: String(v.align || 'center'),
        justifyContent: v.justify === 'between' ? 'space-between' : String(v.justify || 'start'),
        flexWrap: v.wrap ? 'wrap' : 'nowrap',
        padding: spaces[String(v.padding)],
        border: v.border ? '1px solid var(--line)' : 'none',
        borderRadius: 8
      }
      return (
        <div style={style}>
          {Badge}
          <span className="mt-badge">预览</span>
        </div>
      )
    }
    case 'Card':
      return (
        <div className="mt-mini-card">
          <strong>{v.title}</strong>
          <p>{v.description}</p>
          {Badge}
        </div>
      )
    case 'Separator':
      return (
        <div
          style={
            v.orientation === 'vertical'
              ? { height: 64, width: 1, margin: 'auto', background: 'var(--line)' }
              : { height: 1, background: 'var(--line)' }
          }
        />
      )
    case 'Tabs':
    case 'Tab':
      return (
        <div>
          <div className="mt-row" role="group" aria-label={name === 'Tabs' ? label : '详情'}>
            <button
              className="mt-item"
              disabled={disabled}
              aria-pressed={tab === 'info'}
              onClick={() => change('info')}
            >
              {name === 'Tab' ? label : '概览'}
            </button>
            <button
              className="mt-item"
              aria-pressed={tab === 'logs'}
              onClick={() => change('logs')}
            >
              日志
            </button>
          </div>
          <p>{tab === 'info' ? '项目已连接' : '刚刚完成构建'}</p>
        </div>
      )
    case 'Collapsible':
      return (
        <details open={!!v.defaultOpen}>
          <summary
            aria-disabled={disabled}
            onClick={(e) => (disabled ? e.preventDefault() : signal())}
          >
            {v.title}
          </summary>
          {v.text}
        </details>
      )
    case 'Toolbar':
      return (
        <div className="mt-row" role="group" aria-label={label} style={{ gap }}>
          {['运行', '清空'].map((action) => (
            <button
              className="mt-action"
              key={action}
              data-variant={action === '运行' ? 'solid' : 'outline'}
              onClick={() => signal(action)}
            >
              {action}
            </button>
          ))}
        </div>
      )
    case 'Grid':
      return (
        <div
          style={{
            display: 'grid',
            gap,
            gridTemplateColumns: `repeat(${v.columns},minmax(0,1fr))`
          }}
        >
          {['构建', '测试', '打包', '分发'].map((step) => (
            <div key={step} className="mt-mini-card">
              {step}
            </div>
          ))}
        </div>
      )
    default:
      return <p role="alert">该组件未提供模拟场景。</p>
  }
}
