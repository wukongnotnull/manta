export const labels = {
  panel: '扩展标签页 · HTML',
  components: '扩展标签页 · TSX',
  'worker-panel': '标签页与后台进程',
  editor: '自定义编辑器',
  hook: '终端发送钩子',
  theme: '应用主题',
  'terminal-theme': '终端配色',
  'icon-theme': '文件图标',
  syntax: '语法高亮',
  'language-pack': '语言包'
}
export type Template = keyof typeof labels

export function isTemplate(value: string): value is Template {
  return Object.hasOwn(labels, value)
}
export type Files = Record<string, string>

export function inputError(id: string, name: string) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || id.length > 32) {
    return '标识用小写字母、数字和单个连字符，长度 1 至 32。'
  }
  if (/^(constructor|prototype|con|prn|aux|nul|com[0-9]|lpt[0-9])$|^orca-/.test(id)) {
    return '请避开保留名称。'
  }
  if (!name.trim() || name.length > 64 || /[\p{Cc}\p{Cf}]/u.test(name)) {
    return '请填写 1 至 64 字的显示名，去掉控制字符。'
  }
  return ''
}

export function createProject(source: Files, id: string, name: string): Files {
  const error = inputError(id, name)
  if (error) {
    throw new Error(error)
  }
  const scope = id.replaceAll('-', '')
  const replacements: Record<string, string> = {
    ID: id,
    NAME: JSON.stringify(name).slice(1, -1),
    SCOPE: scope,
    SUFFIX: scope.slice(0, 12),
    HTML: name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  }
  const files: Files = {}
  for (const [path, body] of Object.entries(source)) {
    if (!/^[a-zA-Z0-9_.-]+(\/[a-zA-Z0-9_.-]+)*$/.test(path) || path.includes('..')) {
      throw new Error('无效模板路径')
    }
    files[path] = body
      .replace(/\bOrca\b/g, 'Manta')
      .replace(/orca \w+ (test|check|types)\b/g, 'manta extension $1')
      .replace(/@@([A-Z]+)@@/g, (_, key) => replacements[key])
  }
  files['.gitattributes'] = '* -text\n'
  files['.gitignore'] = 'node_modules/\n.orca/\n'
  files['README.md'] = [
    `# ${id}`,
    '',
    '在解压后的项目根目录打开终端。',
    '',
    '1. 运行 `manta extension validate .` 检查清单和文件。',
    '2. 运行 `manta extension inspect .` 核对权限。',
    ...(files['tsconfig.json'] ? ['3. 运行 `manta extension types .` 生成本机类型。'] : []),
    '',
    '确认信任全部代码后，打开 Manta 桌面会话，执行 `manta extension dev watch .`。根据提示核对批准范围。',
    ''
  ].join('\n')
  return files
}
