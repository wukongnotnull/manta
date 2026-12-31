import { useState } from 'react'
import { Folder, FileCode } from 'lucide-react'
import { display, rows, scenes, type Values } from './gallery'

export function DataPreview({
  name,
  value: v,
  onEvent
}: {
  name: string
  value: Values
  onEvent: (text: string) => void
}) {
  const [checked, set] = useState<string[]>([])
  const label = String(v.label)
  const signal = (detail: string) => onEvent([scenes[name].event, detail].join(' '))
  switch (name) {
    case 'Table':
      return (
        <table aria-label={label}>
          <thead>
            <tr>
              <th>扩展</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, cells }) => (
              <tr key={key}>
                <td>
                  {v.selectionMode !== 'none' && (
                    <input
                      aria-label={`选择${cells.title}`}
                      type={v.selectionMode === 'single' ? 'radio' : 'checkbox'}
                      checked={checked.includes(key)}
                      onChange={() => {
                        set(
                          v.selectionMode === 'single'
                            ? [key]
                            : checked.includes(key)
                              ? checked.filter((k) => k !== key)
                              : [...checked, key]
                        )
                        onEvent(`onSelectionChange · ${key}`)
                      }}
                    />
                  )}{' '}
                  <button onClick={() => signal(key)}>{cells.title}</button>
                </td>
                <td>{cells.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )
    case 'Tree':
      return (
        <details open aria-label={label}>
          <summary>
            <Folder size={14} /> src
          </summary>
          {['panel.tsx', 'state.ts'].map((file) => (
            <button className="mt-item" key={file} onClick={() => signal(file)}>
              <FileCode size={14} /> {file}
            </button>
          ))}
        </details>
      )
    case 'KeyValue':
      return (
        <dl aria-label={label}>
          {display.map((pair) => (
            <div key={pair.label} className="mt-row mt-between">
              <dt>{pair.label}</dt>
              <dd>{pair.value}</dd>
            </div>
          ))}
        </dl>
      )
    default:
      return null
  }
}
