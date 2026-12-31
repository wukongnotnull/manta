import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const base = '/manta/developers/'
const releases = JSON.parse(readFileSync('releases.json', 'utf8'))
const destination = resolve('../../.generated-pages')
const temp = mkdtempSync(join(tmpdir(), 'manta-pages-'))
const stage = join(temp, 'pages')
const site = join(stage, 'developers')
const repository = 'wukongnotnull/manta'
const git = (...args) => execFileSync('git', ['-C', '../..', ...args], { encoding: 'utf8' }).trim()
const save = (path, data) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`)
const manifests = { macOS: 'latest-mac.yml', Windows: 'latest.yml', Linux: 'latest-linux.yml' }
const editions = []
const channels = []
function verifyRelease({ tag, commit, platforms, docs }) {
  if (
    !/^v\d+\.\d+\.\d+$/.test(tag) ||
    !/^[0-9a-f]{40}$/.test(commit) ||
    git('rev-parse', `${tag}^{commit}`) !== commit
  ) {
    throw new Error('发行标签与提交不匹配')
  }
  if (docs && (!/^[0-9a-f]{40}$/.test(docs) || git('rev-parse', `${docs}^{commit}`) !== docs)) {
    throw new Error('文档修订提交无效')
  }
  const release = JSON.parse(
    execFileSync('gh', ['api', `repos/${repository}/releases/tags/${tag}`], { encoding: 'utf8' })
  )
  const assets = new Set(
    release.assets
      .filter((item) => item.state === 'uploaded' && item.size > 0)
      .map((item) => item.name)
  )
  if (
    !Array.isArray(platforms) ||
    !release.published_at ||
    release.prerelease ||
    release.draft ||
    !platforms.length ||
    platforms.some((os) => !assets.has(manifests[os]))
  ) {
    throw new Error(`${tag} 发行状态或平台不完整`)
  }
}
function extract(commit, folder, paths) {
  const file = join(temp, 'source.tar')
  git('archive', `--output=${file}`, commit, '--', ...paths)
  execFileSync('tar', ['-xf', file, '-C', folder])
}
function compile(folder, target, href, edition, revision, platforms = []) {
  const env = {
    ...process.env,
    DEV_BASE: href,
    PUBLIC_EDITION: edition,
    PUBLIC_REVISION: revision,
    PUBLIC_PLATFORMS: platforms.join('、')
  }
  delete env.GH_TOKEN
  delete env.GITHUB_TOKEN
  for (const args of [
    ['install', '--frozen-lockfile'],
    ['run', 'build'],
    ['run', 'verify']
  ]) {
    execFileSync('pnpm', args, { cwd: folder, env, stdio: 'inherit' })
  }
  cpSync(join(folder, 'dist'), target, { recursive: true })
  channels.push(target)
}
function diff(from, to) {
  const index = (folder) =>
    JSON.parse(readFileSync(join(folder, 'search.json'), 'utf8')).filter(
      (row) => row.section === 'API 参考' || row.section === '开发指南'
    )
  const a = index(from).map((row) => row.slug)
  const b = index(to).map((row) => row.slug)
  const body = (folder, slug) =>
    readFileSync(join(folder, 'raw', `${slug}.md`), 'utf8')
      .split('\n')
      .slice(4)
      .join('\n')
      .replaceAll(
        new URL(
          JSON.parse(readFileSync(join(folder, 'snapshot.json'), 'utf8')).base,
          'https://wukongnotnull.github.io'
        ).href,
        '/'
      )
  return {
    added: b.filter((slug) => !a.includes(slug)),
    removed: a.filter((slug) => !b.includes(slug)),
    changed: b.filter((slug) => a.includes(slug) && body(from, slug) !== body(to, slug))
  }
}
try {
  mkdirSync(site, { recursive: true })
  if (new Set(releases.map((r) => r.tag)).size !== releases.length) {
    throw new Error('重复发行版本')
  }
  for (const [i, release] of releases.entries()) {
    verifyRelease(release)
    const { tag, commit, platforms, docs } = release
    const folder = join(temp, tag)
    mkdirSync(folder)
    extract(commit, folder, [
      'docs/developer',
      'docs/extensions',
      'docs/reference',
      'docs/schemas/extensions',
      'examples/extensions',
      'assets/manta-mark.svg',
      'src/shared',
      'src/cli'
    ])
    if (docs) {
      extract(docs, folder, ['docs/developer/content', 'docs/extensions'])
    }
    const href = `${base}v/${tag.slice(1)}/`
    const project = join(folder, 'docs/developer')
    if (i === 0) {
      compile(project, site, base, tag, commit, platforms)
      editions.push({ title: `稳定版 · ${tag}`, href: base })
    }
    compile(project, join(site, 'v', tag.slice(1)), href, tag, commit, platforms)
    editions.push({ title: `${tag} · ${platforms.join('、')}`, href })
  }
  const preview = join(site, 'preview')
  const head = git('rev-parse', 'HEAD')
  if (!releases.length) {
    compile(process.cwd(), site, base, '开发预览', head)
    editions.push({ title: '开发预览', href: base })
  }
  compile(process.cwd(), preview, `${base}preview/`, '开发预览', head)
  if (releases.length) {
    editions.splice(1, 0, { title: '开发预览', href: `${base}preview/` })
  }
  if (releases.length) {
    save(join(preview, 'changes.json'), diff(site, preview))
    if (releases.length > 1) {
      save(join(site, 'changes.json'), diff(channels[2], site))
    }
  }
  for (const folder of channels) {
    save(join(folder, 'editions.json'), editions)
    const record = JSON.parse(readFileSync(join(folder, 'snapshot.json'), 'utf8'))
    const release = releases.find((item) => item.tag === record.edition)
    record.release = release || null
    record.files['editions.json'] = createHash('sha256')
      .update(readFileSync(join(folder, 'editions.json')))
      .digest('hex')
    if (existsSync(join(folder, 'changes.json'))) {
      record.files['changes.json'] = createHash('sha256')
        .update(readFileSync(join(folder, 'changes.json')))
        .digest('hex')
    }
    save(join(folder, 'snapshot.json'), record)
  }
  cpSync(join(site, '404.html'), join(stage, '404.html'))
  if (existsSync(destination)) {
    throw new Error('发布目录已存在，请先移走旧的 .generated-pages')
  }
  mkdirSync(destination)
  cpSync(stage, destination, { recursive: true })
} finally {
  rmSync(temp, { recursive: true, force: true })
}
