import { extensionSkillChanges } from '../contributions/extension-skill-listings'
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { parsePluginManifest } from '../../../shared/plugins/manifest/plugin-manifest'
import { validatePluginInstallTree } from './plugin-artifact-validation'
import { hashDeclarativePluginContent } from './plugin-declarative-content-integrity'
import { readExtensionSkillIdentities } from '../contributions/extension-skill-identities'

const createdDirs: string[] = []

async function makeExtensionFixture(
  skills: readonly { name: string; path: string; description?: string }[] = [
    { name: 'acme-review', path: 'skills/acme-review' }
  ]
) {
  const rootDir = await mkdtemp(join(tmpdir(), 'manta-ext-skill-integrity-'))
  createdDirs.push(rootDir)
  const raw = {
    manifestVersion: 2,
    id: 'acme-workflows',
    name: 'Acme Workflows',
    version: '1.0.0',
    execution: 'declarative',
    engines: { manta: '>=1.5.0' },
    contributes: { skills }
  }
  await writeFile(join(rootDir, 'manta-extension.json'), JSON.stringify(raw, null, 2))
  const parsed = parsePluginManifest(raw)
  if (!parsed.ok) {
    throw new Error(`unexpected invalid fixture manifest: ${parsed.error}`)
  }
  return { rootDir, manifest: parsed.manifest }
}

afterEach(async () => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop()
    if (dir) {
      await rm(dir, { recursive: true, force: true })
    }
  }
})

describe('extension skill artifact validation and declarative content binding', () => {
  it('accepts a valid skill directory with SKILL.md and nested reference files', async () => {
    const { rootDir, manifest } = await makeExtensionFixture()
    const skillDir = join(rootDir, 'skills', 'acme-review')
    await mkdir(join(skillDir, 'references'), { recursive: true })
    await writeFile(join(skillDir, 'SKILL.md'), '---\nname: acme-review\n---\n# Acme Review\n')
    await writeFile(join(skillDir, 'references', 'checklist.md'), '- check invariants\n')

    const result = await validatePluginInstallTree(rootDir, manifest)
    expect(result).toEqual({ ok: true })
  })

  it('rejects a skill directory missing SKILL.md', async () => {
    const { rootDir, manifest } = await makeExtensionFixture()
    await mkdir(join(rootDir, 'skills', 'acme-review'), { recursive: true })
    await writeFile(join(rootDir, 'skills', 'acme-review', 'README.md'), 'not a skill\n')

    const result = await validatePluginInstallTree(rootDir, manifest)
    expect(result.ok).toBe(false)
  })

  it('rejects symlinks inside a declared skill directory', async () => {
    const { rootDir, manifest } = await makeExtensionFixture()
    const skillDir = join(rootDir, 'skills', 'acme-review')
    await mkdir(skillDir, { recursive: true })
    await writeFile(join(skillDir, 'SKILL.md'), '# Acme Review\n')
    await mkdir(join(rootDir, 'outside'))
    await symlink(
      join(rootDir, 'outside'),
      join(skillDir, 'linked'),
      process.platform === 'win32' ? 'junction' : 'dir'
    )

    const result = await validatePluginInstallTree(rootDir, manifest)
    expect(result.ok).toBe(false)
  })

  it('rejects oversized supporting files before they can be published', async () => {
    const { rootDir, manifest } = await makeExtensionFixture()
    const dir = join(rootDir, 'skills', 'acme-review')
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'SKILL.md'), 'Review instructions')
    await writeFile(join(dir, 'large.bin'), Buffer.alloc(4194305))
    expect(await validatePluginInstallTree(rootDir, manifest)).toMatchObject({
      ok: false,
      error: expect.stringContaining('4194304-byte limit')
    })
  })

  it('rejects case-mismatched skill directory paths', async () => {
    const { rootDir, manifest } = await makeExtensionFixture([
      { name: 'acme-review', path: 'skills/Acme-Review' }
    ])
    const skillDir = join(rootDir, 'skills', 'acme-review')
    await mkdir(skillDir, { recursive: true })
    await writeFile(join(skillDir, 'SKILL.md'), '# Acme Review\n')

    const result = await validatePluginInstallTree(rootDir, manifest)
    expect(result.ok).toBe(false)
  })

  it('binds dev-folder declarative content hash to all files inside skill directories but ignores unrelated files', async () => {
    const { rootDir, manifest } = await makeExtensionFixture()
    const skillDir = join(rootDir, 'skills', 'acme-review')
    await mkdir(join(skillDir, 'node_modules'), { recursive: true })
    await writeFile(join(skillDir, 'SKILL.md'), '# v1\n')
    await writeFile(join(skillDir, 'node_modules', 'guide.md'), 'guide v1\n')
    await writeFile(join(rootDir, 'notes.txt'), 'unrelated v1\n')

    const initial = await hashDeclarativePluginContent(rootDir, manifest, true)
    expect(initial.ok).toBe(true)

    await writeFile(join(rootDir, 'notes.txt'), 'unrelated v2\n')
    const afterUnrelatedEdit = await hashDeclarativePluginContent(rootDir, manifest, true)
    expect(afterUnrelatedEdit.ok).toBe(true)
    if (initial.ok && afterUnrelatedEdit.ok) {
      expect(afterUnrelatedEdit.hash).toBe(initial.hash)
    }

    await writeFile(join(skillDir, 'node_modules', 'guide.md'), 'guide v2\n')
    const afterSkillEdit = await hashDeclarativePluginContent(rootDir, manifest, true)
    expect(afterSkillEdit.ok).toBe(true)
    if (initial.ok && afterSkillEdit.ok) {
      expect(afterSkillEdit.hash).not.toBe(initial.hash)
    }
  })

  it('computes deterministic per-skill content digests and returns null if unreadable', async () => {
    const { rootDir, manifest } = await makeExtensionFixture()
    const skillDir = join(rootDir, 'skills', 'acme-review')
    await mkdir(skillDir, { recursive: true })
    await writeFile(join(skillDir, 'SKILL.md'), '# v1\n')

    const first = await readExtensionSkillIdentities(rootDir, manifest)
    expect(first).not.toBeNull()
    expect(first?.get('acme-review')).toMatch(/^[0-9a-f]{64}$/)

    await writeFile(join(skillDir, 'SKILL.md'), '# v2\n')
    const second = await readExtensionSkillIdentities(rootDir, manifest)
    expect(second?.get('acme-review')).not.toBe(first?.get('acme-review'))

    await rm(skillDir, { recursive: true, force: true })
    const missing = await readExtensionSkillIdentities(rootDir, manifest)
    expect(missing).toBeNull()
  })
})

it('compares each verified skill with the approved files and never trusts an unrelated baseline', async () => {
  const skills = ['review', 'notes', 'draft'].map((name) => ({ name, path: `skills/${name}` }))
  const { rootDir, manifest } = await makeExtensionFixture(skills)
  for (const { path } of skills) {
    await mkdir(join(rootDir, path), { recursive: true })
    await writeFile(join(rootDir, path, 'SKILL.md'), 'Use guide.md')
    await writeFile(join(rootDir, path, 'guide.md'), 'original')
  }
  const before = await readExtensionSkillIdentities(rootDir, manifest)
  if (!before) {
    throw new Error('Missing skill identities')
  }
  const approval = {
    fingerprint: 'old',
    digests: Object.fromEntries([...before].filter(([key]) => key !== 'draft'))
  }
  await writeFile(join(rootDir, 'skills/review/guide.md'), 'updated')
  const reviewed = await hashDeclarativePluginContent(rootDir, manifest, true)
  if (!reviewed.ok) {
    throw new Error(reviewed.error)
  }
  const extension = {
    rootDir,
    manifest,
    pluginKey: 'local.acme-workflows',
    isDev: true,
    contentHash: null,
    consentFingerprint: 'new',
    consentContentHash: reviewed.hash
  }
  const compare = async (fingerprint: string) =>
    Object.fromEntries(await extensionSkillChanges(extension, fingerprint, approval))
  expect(await compare('old')).toEqual({ review: 'modified', notes: 'unchanged', draft: 'added' })
  expect(await compare('other')).toEqual({ review: 'unknown', notes: 'unknown', draft: 'unknown' })
})
