import { useState } from 'react'
import snapshot from '../../.cache/capabilities.json'
import { Dialog } from './Dialog'
import { Icon } from './Icons'

export type Placement = {
  tool: string; scope: string; project?: string | null; location?: string; source?: string
  version?: string; enabled?: boolean; contributions?: string[]
}
export type Capability = { id: string; kind: string; name: string; description: string; records: Placement[] }
const items: Capability[] = snapshot as Capability[]
const kinds: Record<string,string> = {skill:'独立技能',plugin:'AI 插件'}
const scopes: Record<string,string> = {all:'全部作用域',user:'用户级',builtin:'内置',external:'外置',project:'项目级',shared:'项目共享',local:'仅限本机',unknown:'作用域未知'}
const projectScopes = ['project','shared','local']
function matchesScope(value: string, scope: string) {
  return scope === 'all' || scope === value || (scope === 'project' && projectScopes.includes(value)) ||
    (scope === 'user' && ['user','builtin','external'].includes(value))
}
function scopeText(r: Placement) {
  if (projectScopes.includes(r.scope)) return `项目级 · ${r.scope === 'project' ? '共享状态未知' : scopes[r.scope]}`
  return ['builtin','external'].includes(r.scope) ? `用户级 · ${scopes[r.scope]}` : scopes[r.scope]
}

export function CapabilityLibrary({onShowToast, capabilities = items}: {onShowToast:(s:string)=>void; capabilities?:Capability[]}) {
  const [kind,setKind] = useState('skill'), [tool,setTool] = useState('all'), [scope,setScope] = useState('all')
  const [query,setQuery] = useState(''), [detail,setDetail] = useState<Capability|null>(null)
  const q = query.trim().toLowerCase()
  function select(k=kind,t=tool,s=scope) {
    return capabilities.flatMap(item => {
      if (item.kind !== k) return []
      const records = item.records.filter(r => (t === 'all' || r.tool === t) && matchesScope(r.scope,s) &&
        (!q || [item.name,item.description,r.project,r.tool,r.source,...(r.contributions||[])].join(' ').toLowerCase().includes(q)))
      return records.length ? [{item,records}] : []
    })
  }
  const visible = select()
  const kindTotal = capabilities.filter(item=>item.kind===kind).length
  const tools = [...new Set(capabilities.flatMap(i=>i.records.map(r=>r.tool)))].sort()
  const availableTools = tools.filter(t=>kind !== 'plugin' || ['Claude','Codex','Antigravity'].includes(t) || capabilities.some(i=>i.kind==='plugin' && i.records.some(r=>r.tool===t)))
  const projectSupported = kind !== 'plugin' || !['Codex','Antigravity'].includes(tool)
  const byProject = projectScopes.includes(scope)
  const parentScope = byProject ? 'project' : matchesScope(scope,'user') ? 'user' : scope
  const subScopes = parentScope === 'user' ? ['builtin','external'] : byProject ? ['shared','local'] : []
  const groups = new Map<string,typeof visible>()
  for (const row of visible) {
    const keys = byProject ? [...new Set(row.records.map(r=>r.project || '项目身份未知'))] : [kinds[row.item.kind]]
    for (const key of keys) groups.set(key,[...(groups.get(key)||[]),{...row,records:byProject ? row.records.filter(r=>(r.project||'项目身份未知')===key) : row.records}])
  }
  const reset = ()=>{setTool('all');setScope('all');setQuery('')}
  const chooseKind = (next:string)=>{
    setKind(next)
    if (next==='plugin' && tool!=='all' && !['Claude','Codex','Antigravity'].includes(tool) && !capabilities.some(i=>i.kind==='plugin' && i.records.some(r=>r.tool===tool))) setTool('all')
    if (next==='plugin' && ['Codex','Antigravity'].includes(tool) && byProject) setScope('all')
  }
  const labelClass = 'w-[52px] shrink-0 pt-1.5 text-[11.5px] font-medium text-ink-muted'
  const chip = (key:string,label:string,count:number,selected:string,onClick:()=>void) => (
    <button key={key} type="button" aria-pressed={key===selected} className={`cds-segmented__btn whitespace-nowrap ${key===selected?'active':''}`} onClick={onClick}>
      {label} <span className="text-ink-muted tabular-nums">{count}</span>
    </button>
  )
  return <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 pt-2 pb-8"><div className="max-w-[1080px] mx-auto">
    <h1 className="font-prose text-[26px] font-medium text-ink-primary mt-0 mb-1">能力库</h1>
    <nav className="flex items-center gap-5 mb-4" aria-label="对象类型">{Object.entries(kinds).map(([key,label])=>
      <button key={key} type="button" aria-current={key===kind?'page':undefined} onClick={()=>chooseKind(key)}
        className={`relative flex items-center gap-1.5 pb-2 pt-1 bg-transparent border-0 cursor-pointer text-[13.5px] transition-colors ${key===kind?'text-ink-primary font-medium':'text-ink-muted hover:text-ink-secondary'}`}>
        {label}
        {key===kind && <>
          <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-surface-2 text-ink-muted tabular-nums">{kindTotal}</span>
          <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink-primary rounded-full"/>
        </>}
      </button>
    )}</nav>
    <section aria-label="能力筛选" className="mb-5">
      <div className="flex flex-wrap items-center gap-2.5 mb-3">
        <div className="relative flex-1 min-w-[min(240px,100%)]">
          <Icon name="magnifying-glass" size={14} className="text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"/>
          <input type="search" aria-label="搜索能力" className="cds-input w-full" style={{paddingLeft:32}} placeholder="搜索能力、项目或插件内的技能" value={query} onChange={e=>setQuery(e.target.value)}/>
        </div>
        <span role="status" className="text-[12px] text-ink-muted whitespace-nowrap tabular-nums">{visible.length} / {kindTotal} 个结果</span>
        {(tool!=='all'||scope!=='all'||query) && <button className="cds-btn cds-btn--ghost cds-btn--xs" onClick={reset}>清除筛选</button>}
      </div>
      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <span className={labelClass}>AI 工具</span>
          <div className="cds-segmented cds-segmented--wrap" role="group" aria-label="AI 工具">
            {['all',...availableTools].map(t=>chip(t,t==='all'?'全部':t,select(kind,t).length,tool,()=>{
              setTool(t); if(kind==='plugin' && ['Codex','Antigravity'].includes(t) && byProject) setScope('all')
            }))}
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className={labelClass}>作用域</span>
          <div className="cds-segmented cds-segmented--wrap" role="group" aria-label="作用域">
            {['all','user',...(projectSupported?['project']:[]),...(capabilities.some(i=>i.records.some(r=>r.scope==='unknown'))?['unknown']:[])].map(s=>
              chip(s,s==='all'?'全部':scopes[s],select(kind,tool,s).length,parentScope,()=>setScope(s)))}
          </div>
        </div>
        {subScopes.length > 0 && <div className="flex items-start gap-3">
          <span className={labelClass}>{parentScope==='user'?'来源':'共享方式'}</span>
          <div className="cds-segmented cds-segmented--wrap" role="group" aria-label="作用域细分">
            {subScopes.map(s=>chip(s,scopes[s],select(kind,tool,s).length,scope,()=>setScope(s)))}
          </div>
        </div>}
      </div>
      {kind==='plugin' && (!projectSupported || tools.includes('Cursor')) && <p className="mt-2 text-[12px] text-ink-muted">{[!projectSupported && '此工具不支持项目级插件安装',tools.includes('Cursor') && 'Cursor 不提供 AI 插件'].filter(Boolean).join(' · ')}</p>}
    </section>
    {!visible.length && <div className="cds-empty-state py-14"><div className="cds-empty-state__title">{capabilities.length?'没有匹配的能力':'暂无本机能力快照'}</div><div className="cds-empty-state__hint">{capabilities.length?'试试其他关键词，或清除筛选。':'运行 npm run sync:capabilities 后刷新页面。'}</div></div>}
    {[...groups].sort(([a],[b])=>byProject?a.localeCompare(b):Number(a!=='独立技能')-Number(b!=='独立技能')).map(([group,rows])=><section key={group} className="mb-5">
      <h2 className="text-[14px] font-medium text-ink-primary break-all">{group} <span className="text-ink-muted">{rows.length}</span></h2>
      <div className="rounded-xl border border-border-token bg-surface-2">{rows.map(({item,records})=><button key={item.id} className="w-full text-left flex items-start gap-3 px-4 py-2.5 border-b border-border-token last:border-b-0 first:rounded-t-xl last:rounded-b-xl hover:bg-surface-1 focus-visible:relative focus-visible:z-[1] focus-visible:outline-none focus-visible:shadow-[var(--cds-focus-shadow)]" onClick={()=>setDetail(item)}>
        <Icon name={item.kind==='plugin'?'plug':'book-open'} size={15}/><span className="flex-1 min-w-0"><strong className="block truncate text-[13px]">{item.name}</strong><span className="block truncate text-[12px] text-ink-muted">{item.description || kinds[item.kind]}</span>
        <span className="block text-[11px] text-ink-secondary">{[...new Set(item.records.map(r=>r.tool))].join(' / ')} · {[...new Set(records.map(r=>scopeText(r)+(r.project?` · ${r.project.split(/[/\\]/).pop()}`:'')))].join('；')}</span></span></button>)}</div>
    </section>)}
  </div><Dialog open={!!detail} onClose={()=>setDetail(null)} ariaLabelledBy="capability-title" maxWidth={620}>
    {detail && <><div className="cds-dialog-header"><h2 id="capability-title" className="cds-dialog-title">{detail.name}</h2><button className="cds-btn cds-btn--ghost cds-btn--icon-sm" aria-label="关闭" onClick={()=>setDetail(null)}><Icon name="x" size={14}/></button></div>
      <div className="cds-dialog-body text-[13px]"><p>{detail.description||'未提供说明'}</p>{detail.records.map((r,i)=><section key={i} className="border-t border-border-token py-3 break-words">
        <strong>{r.tool} · {scopeText(r)}</strong>{r.project && <p>项目：{r.project}</p>}
        <div>来源：{r.source||'未知'}</div><div className="break-all">位置：{r.location||'未知'}</div>
        {detail.kind==='plugin' && <><div>版本：{r.version||'未知'} · 启用状态：{typeof r.enabled==='boolean'?(r.enabled?'已启用':'未启用'):'未知'}</div>
        <div className="mt-2">插件贡献：{r.contributions?.length?r.contributions.join('；'):'未发现或未声明'}</div></>}
      </section>)}</div>
      <div className="cds-dialog-footer"><button className="cds-btn cds-btn--ghost cds-btn--sm mr-auto" onClick={()=>navigator.clipboard.writeText(detail.name).then(()=>onShowToast('已复制名称'),()=>onShowToast('复制失败'))}>复制名称</button><button className="cds-btn cds-btn--strong cds-btn--sm" onClick={()=>setDetail(null)}>完成</button></div></>}
  </Dialog></div>
}
