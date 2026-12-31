import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  lstat,
  stat,
  writeFile,
  unlink,
  symlink
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { hashExtensionSkillDirectory } from '../plugins/contributions/extension-skill-identities'
import { findSkillFiles } from './discovery/skill-root-file-walk'
import { extensionSkillStatePath } from './extension-skill-host'
import type { ExtensionSkillSource } from './extension-skill-state'
import { syncExtensionSkills } from './extension-skill-sync'

let root: string
afterEach(async () => {
  if (root) {
    await rm(root, { recursive: true, force: true })
  }
})
async function fixture() {
  root = await realpath(await mkdtemp(join(tmpdir(), 'manta-extension-skills-')))
  const stateDirectory = join(root, 'state')
  const canonical = join(root, '.agents', 'skills', 'review')
  const alias = join(root, '.claude', 'skills', 'review')
  const markdown = (dir: string) => join(dir, 'SKILL.md')
  const source = async (extensionKey: string, body: string): Promise<ExtensionSkillSource> => {
    const sourcePath = join(root, extensionKey)
    await mkdir(sourcePath, { recursive: true })
    await writeFile(markdown(sourcePath), body)
    return {
      extensionKey,
      extensionName: extensionKey,
      skillName: 'review',
      sourcePath,
      contentDigest: await hashExtensionSkillDirectory(sourcePath)
    }
  }
  const sync = (declared: ExtensionSkillSource[], held: string[] = []) =>
    syncExtensionSkills({
      stateDirectory,
      destination: { homeDirectory: root, scope: 'global' },
      agents: ['claude', 'codex'],
      declared,
      held: new Set(held)
    })
  return {
    canonical,
    alias,
    markdown,
    source,
    sync,
    ledger: extensionSkillStatePath(stateDirectory)
  }
}

it('keeps the approved owner pending review, swaps intact copies and reclaims only its own links', async () => {
  const { canonical, alias, markdown, source, sync, ledger } = await fixture()
  const first = await source('b', 'one')
  await sync([first])
  expect(await realpath(alias)).toBe(canonical)
  expect(await findSkillFiles(join(root, '.agents', 'skills'), 4)).toEqual([markdown(canonical)])
  const stamp = (await stat(ledger)).ino
  expect((await sync([first])).wrote).toBe(false)
  expect((await stat(ledger)).ino).toBe(stamp)
  const rival = await source('a', 'other')
  const second = await source('b', 'two')
  await sync([rival], ['b'])
  expect(await readFile(markdown(alias), 'utf8')).toBe('one')
  await sync([rival, second])
  expect(await readFile(markdown(alias), 'utf8')).toBe('two')
  await sync([])
  await expect(stat(canonical)).rejects.toMatchObject({ code: 'ENOENT' })
  await expect(lstat(alias)).rejects.toMatchObject({ code: 'ENOENT' })
  await sync([second, rival])
  expect(await readFile(markdown(alias), 'utf8')).toBe('other')
})

it('relinquishes edited skills and never adopts an existing unowned copy', async () => {
  const { canonical, markdown, source, sync } = await fixture()
  await sync([await source('a', 'one')])
  await writeFile(markdown(canonical), 'personal')
  const next = await source('a', 'two')
  expect((await sync([next])).issues[0].reason).toBe('modified-locally')
  expect((await sync([next])).issues[0].reason).toBe('existing-unowned')
  await sync([])
  expect(await readFile(markdown(canonical), 'utf8')).toBe('personal')
})

it('does not follow a replaced agent link or trust redirected placement paths in the ledger', async () => {
  const { canonical, alias, source, sync, ledger } = await fixture()
  const first = await source('a', 'one')
  await sync([first])
  await unlink(alias)
  await symlink(first.sourcePath, alias, process.platform === 'win32' ? 'junction' : 'dir')
  const state = JSON.parse(await readFile(ledger, 'utf8'))
  state.entries[0].placements.push({
    provider: 'cursor',
    path: first.sourcePath,
    topology: 'copy',
    contentDigest: first.contentDigest
  })
  await writeFile(ledger, JSON.stringify(state))
  await sync([])
  expect(await realpath(alias)).toBe(first.sourcePath)
  await expect(stat(canonical)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('rejects source changes between verification and copy without touching an installed version', async () => {
  const { canonical, markdown, source, sync } = await fixture()
  await sync([await source('a', 'one')])
  const next = await source('a', 'two')
  await writeFile(markdown(next.sourcePath), 'changed')
  expect((await sync([next])).settled).toBe(false)
  expect(await readFile(markdown(canonical), 'utf8')).toBe('one')
})

it('never adopts existing contents after ledger corruption even when their bytes match', async () => {
  const { canonical, ledger, source, sync, markdown } = await fixture()
  const first = await source('a', 'one')
  await sync([first])
  await writeFile(ledger, '{')
  expect((await sync([first])).issues[0].reason).toBe('existing-unowned')
  await sync([])
  expect(await readFile(markdown(canonical), 'utf8')).toBe('one')
})
