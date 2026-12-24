import { existsSync, readFileSync, readdirSync, realpathSync, mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const { join, basename, relative, isAbsolute } = path
const read = file => { try { return readFileSync(file, 'utf8') } catch { return '' } }
const json = file => { try { return JSON.parse(read(file)) } catch { return null } }
const entries = dir => { try { return readdirSync(dir, { withFileTypes: true }) } catch { return [] } }
const dirs = dir => entries(dir).filter(e => e.isDirectory() || e.isSymbolicLink()).map(e => e.name)
const canonical = file => { try { return realpathSync(file) } catch { return file } }
const safeName = s => typeof s === 'string' && !['', '.', '..'].includes(s) && !/[/\\]/.test(s)

export function collectCapabilities(home, projects = [], env = {}) {
  const objects = new Map(), payloads = new Set()
  const display = p => {
    const rel = relative(home, p)
    return rel.startsWith('..') || isAbsolute(rel) ? p : `~/${rel.split(path.sep).join('/')}`
  }
  function add(id, name, kind, description, record) {
    const item = objects.get(id) ?? { id, name, kind, description: typeof description === 'string' ? description : '', records: [] }
    item.records.push(record)
    objects.set(id, item)
  }
  function pack(tool, key, dir, meta, record) {
    const contributions = new Set()
    if (dir) {
      payloads.add(canonical(dir))
      for (const [folder, label] of [['skills','技能'], ['commands','命令'], ['agents','代理']]) {
        const declared = [folder,...[meta?.[folder]].flat().filter(v=>typeof v==='string')]
        for (const sub of new Set(declared)) {
          const target = path.resolve(dir,sub)
          if (!target.startsWith(path.resolve(dir)+path.sep)) continue
          if (folder==='skills' && existsSync(join(target,'SKILL.md'))) {
            contributions.add(`${label} · ${basename(target)}`)
          } else if (folder!=='skills' && target.endsWith('.md') && existsSync(target)) {
            contributions.add(`${label} · ${basename(target,'.md')}`)
          } else for (const e of entries(target)) {
            if (folder === 'skills' ? existsSync(join(target,e.name,'SKILL.md')) : e.isFile() && e.name.endsWith('.md'))
              contributions.add(`${label} · ${e.name.replace(/\.md$/, '')}`)
          }
        }
      }
    }
    add(`plugin:${tool}:${key}`, meta?.name || key.split('@')[0], 'plugin', meta?.description, {
      tool, location: dir ? display(dir) : undefined, version: meta?.version, contributions:[...contributions], ...record
    })
  }
  const projectSet = new Set(projects.filter(p => p && isAbsolute(p)))
  const claude = env.CLAUDE_CONFIG_DIR || join(home,'.claude')
  const globalEnabled = json(join(claude,'settings.json'))?.enabledPlugins
  for (const [key, installs] of Object.entries(json(join(claude,'plugins','installed_plugins.json'))?.plugins ?? {})) {
    for (const i of Array.isArray(installs) ? installs : []) {
      if (!i || typeof i.installPath !== 'string' || !isAbsolute(i.installPath)) continue
      const project = ['project','local'].includes(i.scope) && typeof i.projectPath === 'string' && isAbsolute(i.projectPath) ? i.projectPath : null
      if (project) projectSet.add(project)
      const enabled = project ? (json(join(project,'.claude/settings.local.json'))?.enabledPlugins?.[key] ??
        json(join(project,'.claude/settings.json'))?.enabledPlugins?.[key] ?? globalEnabled?.[key]) : globalEnabled?.[key]
      pack('Claude',key,i.installPath,json(join(i.installPath,'.claude-plugin/plugin.json')),{
        scope: i.scope === 'user' ? 'external' : project ? (i.scope === 'local' ? 'local' : 'shared') : 'unknown',
        project: project && display(project), source: key.split('@')[1], enabled, ...(i.version && {version:i.version})
      })
    }
  }
  const codex = env.CODEX_HOME || join(home,'.codex')
  const config = read(join(codex,'config.toml'))
  for (const m of config.matchAll(/^\[plugins\.(?:"([^"]+)"|'([^']+)')\][^\n]*\n((?:(?!^\[)[\s\S])*)/gm)) {
    const key = m[1] || m[2], [name,market] = key.split('@')
    if (!safeName(name) || !safeName(market)) continue
    const cache = join(codex,'plugins/cache',market,name)
    const versions = dirs(cache).filter(v=>existsSync(join(cache,v,'.codex-plugin/plugin.json')))
    const dir = versions.length === 1 ? join(cache,versions[0]) : undefined
    const enabled = m[3].match(/^\s*enabled\s*=\s*(true|false)\b/m)?.[1]
    pack('Codex',key,dir,dir && json(join(dir,'.codex-plugin/plugin.json')),{
      scope:market === 'openai-bundled' ? 'builtin' : 'external', source:market, enabled:enabled && enabled === 'true'
    })
  }
  const gem = join(home,'.gemini')
  for (const [key,entry] of Object.entries(json(join(gem,'config/config.json'))?.plugins ?? {})) {
    if (!safeName(key) || !entry) continue
    const user = join(gem,'config/plugins',key), builtin = join(gem,'antigravity-cli/builtin/plugins',key)
    const dir = existsSync(user) ? user : existsSync(builtin) ? builtin : undefined
    const meta = dir && (json(join(dir,'plugin.json')) || json(join(dir,'.antigravity-plugin/plugin.json')))
    pack('Antigravity',key,dir,meta,{
      scope:dir === builtin ? 'builtin' : dir ? 'external' : 'user', source:entry.installedFrom?.marketplace,
      enabled:entry.enabled, version:entry.installedFrom?.version || meta?.version
    })
  }
  const shipped = new Set()
  for (const source of [path.resolve(root,'../../skills'),path.resolve(root,'../../resources/native-chat-visuals/skills')]) {
    for (const folder of dirs(source)) {
      const md = read(join(source,folder,'SKILL.md'))
      if (md) shipped.add(md)
    }
  }
  function scan(dir,tools,scope,project) {
    for (const folder of dirs(dir)) {
      const file = join(dir,folder,'SKILL.md')
      if (!existsSync(file)) continue
      const actual = canonical(file)
      if ([...payloads].some(parent => actual.startsWith(parent+path.sep)) || actual.startsWith(join(codex,'plugins/cache')+path.sep)) continue
      const content = read(file)
      const fm = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || ''
      const name = fm.match(/^name:\s*(.+)$/m)?.[1]?.trim().replace(/^["']|["']$/g,'') || folder
      const description = fm.match(/(?:^|\n)description:[ \t]*([\s\S]*?)(?=\n[\w-]+:|$)/)?.[1]?.replace(/^[>|-]+\s*/,'').replace(/\s+/g,' ').trim()
      if (/__(?:ID|NAME|ONE_LINE|WHEN)__/.test(name+' '+description)) continue
      for (const tool of tools) add('skill:'+display(actual),name,'skill',description,{
        tool, scope, project:project && display(project), location:display(file), source:shipped.has(content) ? 'Manta 预置' : display(dir)
      })
    }
  }
  const sharedTools = ['Agent Skills','Codex']
  for (const [dir,tools,scope] of [
    [join(claude,'skills'),['Claude'],'external'],[join(codex,'skills'),['Codex'],'external'],
    [join(codex,'skills/.system'),['Codex'],'builtin'],[join(home,'.agents/skills'),sharedTools,'external'],
    [join(home,'.cursor/skills'),['Cursor'],'external'],[join(home,'.cursor/skills-cursor'),['Cursor'],'builtin'],
    [join(gem,'antigravity-cli/skills'),['Antigravity'],'external'],[join(gem,'config/skills'),['Antigravity'],'external'],
    [join(home,'.config/devin/skills'),['Devin'],'external']
  ]) scan(dir,tools,scope)
  for (const project of projectSet) {
    for (const [folder,tools] of [['.claude',['Claude']],['.agents',sharedTools],['.codex',['Codex']],['.cursor',['Cursor']]])
      scan(join(project,folder,'skills'),tools,'project',project)
  }
  return [...objects.values()].sort((a,b)=>a.name.localeCompare(b.name))
}

export function saveCapabilities(projects) {
  const items = collectCapabilities(homedir(),projects,process.env)
  mkdirSync(join(root,'.cache'),{recursive:true})
  writeFileSync(join(root,'.cache/capabilities.json'),JSON.stringify(items))
  console.log(`capabilities: ${items.filter(x=>x.kind==='skill').length} skills, ${items.filter(x=>x.kind==='plugin').length} packages`)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  let projects = []
  try {
    const cli = process.env.ORCA_CLI_COMMAND || (process.platform === 'darwin' ? '/Applications/Manta.app/Contents/Resources/bin/orca' : 'orca')
    const {result} = JSON.parse(execFileSync(cli,['repo','list','--json'],{encoding:'utf8',timeout:6000}))
    projects = (result?.repos || []).filter(r=>!r.connectionId && (!r.executionHostId || r.executionHostId==='local')).map(r=>r.path)
  } catch { console.warn('capabilities: project registry unavailable; scanning current project and registered plugin scopes') }
  saveCapabilities([...projects,path.resolve(root,'../..')])
}
