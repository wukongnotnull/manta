import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { discoverPluginPackages, parseCodexPluginSections } from './plugin-package-discovery'

let directory: string

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'orca-plugin-packages-'))
})

afterEach(async () => {
  await rm(directory, { recursive: true, force: true })
})

describe('parseCodexPluginSections', () => {
  it('parses quoted plugin sections and their enabled flags', () => {
    const sections = parseCodexPluginSections(
      [
        '[plugins."browser@openai-bundled"]',
        'enabled = true',
        '',
        '[plugins."pdf@openai-primary-runtime"]',
        'enabled = false',
        '',
        '[other]',
        'enabled = true'
      ].join('\n')
    )
    expect(sections).toEqual([
      { key: 'browser@openai-bundled', enabled: true },
      { key: 'pdf@openai-primary-runtime', enabled: false }
    ])
  })
})

describe('discoverPluginPackages', () => {
  it('maps Claude install scopes and deduplicates user installs across project contexts', async () => {
    const homeDir = join(directory, 'home')
    const claudeDir = join(homeDir, '.claude')
    const projectDir = join(directory, 'project')
    const userInstall = join(claudeDir, 'plugins', 'cache', 'user-plugin', '1.0.0')
    const projectInstall = join(claudeDir, 'plugins', 'cache', 'proj-plugin', '2.0.0')
    await mkdir(join(userInstall, 'skills', 'user-skill'), { recursive: true })
    await writeFile(
      join(userInstall, 'skills', 'user-skill', 'SKILL.md'),
      '---\nname: user-skill\n---\n'
    )
    await mkdir(join(projectInstall, 'commands'), { recursive: true })
    await writeFile(join(projectInstall, 'commands', 'proj-cmd.md'), '# cmd\n')
    await mkdir(claudeDir, { recursive: true })
    await mkdir(join(projectDir, '.claude'), { recursive: true })
    await writeFile(
      join(claudeDir, 'plugins', 'installed_plugins.json').replace(
        'plugins/installed_plugins.json',
        'plugins/installed_plugins.json'
      ),
      ''
    ).catch(() => undefined)
    await mkdir(join(claudeDir, 'plugins'), { recursive: true })
    await writeFile(
      join(claudeDir, 'plugins', 'installed_plugins.json'),
      JSON.stringify({
        plugins: {
          'user-plugin@mp': [{ scope: 'user', installPath: userInstall, version: '1.0.0' }],
          'proj-plugin@mp': [
            {
              scope: 'project',
              installPath: projectInstall,
              version: '2.0.0',
              projectPath: projectDir
            }
          ]
        }
      })
    )
    await writeFile(
      join(claudeDir, 'settings.json'),
      JSON.stringify({ enabledPlugins: { 'user-plugin@mp': true, 'proj-plugin@mp': true } })
    )
    await writeFile(join(projectDir, '.claude', 'settings.json'), JSON.stringify({}))

    const plugins = await discoverPluginPackages({
      homeDir,
      claudeConfigDir: claudeDir,
      projectCwds: [projectDir]
    })
    const claude = plugins.filter((plugin) => plugin.owner === 'claude')
    // The user install must appear exactly once even though the project context rescans it.
    expect(claude.filter((plugin) => plugin.key === 'user-plugin@mp')).toHaveLength(1)
    const project = claude.find((plugin) => plugin.key === 'proj-plugin@mp')
    expect(project?.scope).toBe('project')
    expect(project?.projectPath).toBe(projectDir)
    expect(project?.contributions).toEqual([{ kind: 'command', name: 'proj-cmd' }])
    const user = claude.find((plugin) => plugin.key === 'user-plugin@mp')
    expect(user?.contributions).toEqual([{ kind: 'skill', name: 'user-skill' }])
    expect(user?.enabled).toBe(true)
  })

  it('ignores contribution paths escaping the install root', async () => {
    const homeDir = join(directory, 'home')
    const claudeDir = join(homeDir, '.claude')
    const installPath = join(claudeDir, 'plugins', 'cache', 'evil', '1.0.0')
    await mkdir(join(installPath, '.claude-plugin'), { recursive: true })
    await mkdir(join(claudeDir, 'plugins'), { recursive: true })
    await writeFile(
      join(installPath, '.claude-plugin', 'plugin.json'),
      JSON.stringify({ name: 'evil', skills: ['../../outside'] })
    )
    await mkdir(join(claudeDir, 'outside'), { recursive: true })
    await writeFile(join(claudeDir, 'outside', 'escape.md'), '# nope\n')
    await writeFile(
      join(claudeDir, 'plugins', 'installed_plugins.json'),
      JSON.stringify({
        plugins: { 'evil@mp': [{ scope: 'user', installPath, version: '1.0.0' }] }
      })
    )
    await writeFile(
      join(claudeDir, 'settings.json'),
      JSON.stringify({ enabledPlugins: { 'evil@mp': true } })
    )

    const plugins = await discoverPluginPackages({
      homeDir,
      claudeConfigDir: claudeDir,
      projectCwds: []
    })
    const evil = plugins.find((plugin) => plugin.key === 'evil@mp')
    expect(evil?.contributions).toEqual([])
  })
})
