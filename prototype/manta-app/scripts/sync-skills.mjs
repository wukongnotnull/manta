import { existsSync, readdirSync, readFileSync } from 'node:fs'

const TEMPLATE_ARTIFACT = /__(?:ID|NAME|ONE_LINE|WHEN)__/

function fallbackDescription(file) {
  try {
    const head = readFileSync(file, 'utf8').slice(0, 3000)
    const fm = head.match(/^---\n([\s\S]*?)\n---/)
    if (!fm) {
      return ''
    }
    const dm = fm[1].match(/description:\s*(?:>-\s*\n)?([\s\S]*?)(?:\n[a-zA-Z_]+:|$)/)
    return dm ? dm[1].replace(/\s+/g, ' ').trim() : ''
  } catch {
    return ''
  }
}

function scanHomeSkills() {
  const home = process.env.HOME
  const skillSources = [
    { dir: `${home}/.agents/skills`, sourceKind: 'home', sourceLabel: 'Agent skills home' },
    { dir: `${home}/.config/devin/skills`, sourceKind: 'home', sourceLabel: 'Devin home' }
  ]
  const skills = []
  const seenSkills = new Set()
  for (const { dir, sourceKind, sourceLabel } of skillSources) {
    if (!existsSync(dir)) {
      continue
    }
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || seenSkills.has(entry.name)) {
        continue
      }
      const file = `${dir}/${entry.name}/SKILL.md`
      if (!existsSync(file)) {
        continue
      }
      seenSkills.add(entry.name)
      skills.push({
        id: `skill-${entry.name}`,
        name: entry.name,
        description: fallbackDescription(file).slice(0, 180),
        sourceKind,
        sourceLabel,
        providers: []
      })
    }
  }
  return skills
}

export async function collectInstalledSkills(orcaJson) {
  const discovered = await orcaJson(['skills', 'installed']).catch((error) => {
    console.warn('sync: skills discovery unavailable, falling back to home scan:', error.message)
    return null
  })
  const skills = []
  if (discovered?.skills?.length) {
    let templateArtifacts = 0
    for (const sk of discovered.skills) {
      if (!sk?.id || !sk?.name) {
        continue
      }
      const description = sk.description ?? ''
      if (TEMPLATE_ARTIFACT.test(`${sk.name} ${description}`)) {
        templateArtifacts += 1
        continue
      }
      skills.push({
        id: `skill-${sk.id}`,
        name: sk.name,
        description,
        sourceKind: sk.sourceKind ?? 'home',
        sourceLabel: sk.sourceLabel ?? 'Unknown source',
        providers: Array.isArray(sk.providers) ? sk.providers : []
      })
    }
    if (templateArtifacts) {
      console.log(`sync: skipped ${templateArtifacts} unresolved skill template artifacts`)
    }
  } else {
    skills.push(...scanHomeSkills())
  }
  skills.sort(
    (a, b) =>
      a.name.localeCompare(b.name, 'en') ||
      a.sourceLabel.localeCompare(b.sourceLabel, 'en') ||
      a.id.localeCompare(b.id, 'en')
  )
  return skills
}
