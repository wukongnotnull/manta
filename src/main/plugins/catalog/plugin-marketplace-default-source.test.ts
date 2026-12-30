import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import {
  LEGACY_UPSTREAM_MARKETPLACE_URLS,
  OFFICIAL_MARKETPLACE_GIT_SOURCE,
  OFFICIAL_MARKETPLACE_OWNER
} from '../../../shared/plugins/catalog/plugin-marketplace'
import { validatePluginFile } from '../../../shared/plugins/installation/plugin-file-validation'
import { installPluginFromLocalPath } from '../installation/plugin-install'
import { readPluginManifestText } from '../artifacts/plugin-manifest-file'
import { parsePluginMarketplaceIndex } from './plugin-marketplace-fetch'
import { PluginMarketplaceService } from './plugin-marketplace-service'
import { PluginMarketplaceStore } from './plugin-marketplace-store'

it('seeds only manta-extensions and prunes legacy upstream catalogs once', async () => {
  const pluginsDataDir = await mkdtemp(join(tmpdir(), 'manta-default-catalog-'))
  const store = new PluginMarketplaceStore(pluginsDataDir)
  const custom = {
    kind: 'git',
    url: 'https://git.example.com/team/plugins.git',
    ref: 'main'
  } as const
  const legacyOfficial = {
    kind: 'git',
    url: LEGACY_UPSTREAM_MARKETPLACE_URLS[0]!,
    ref: 'main'
  } as const
  const legacyCommunity = {
    kind: 'git',
    url: LEGACY_UPSTREAM_MARKETPLACE_URLS[1]!,
    ref: 'main'
  } as const

  const fetcher = async () => ({
    marketplaceCommit: 'a'.repeat(40),
    marketplace: {
      name: 'Manta Extensions',
      owner: OFFICIAL_MARKETPLACE_OWNER,
      plugins: []
    }
  })

  try {
    await store.addSource(legacyOfficial)
    await store.addSource(legacyCommunity)
    await store.addSource(custom)

    const service = new PluginMarketplaceService({ pluginsDataDir, store, fetcher })
    await service.seedOfficialSource()
    await service.seedCommunitySource()

    expect((await service.listSources()).map(({ source }) => source.url)).toEqual([
      custom.url,
      OFFICIAL_MARKETPLACE_GIT_SOURCE.url
    ])

    // Manual re-add after one-time migration must stick across restarts.
    await store.addSource(legacyCommunity)
    const restarted = new PluginMarketplaceService({ pluginsDataDir, store, fetcher })
    await restarted.seedOfficialSource()
    expect((await restarted.listSources()).map(({ source }) => source.url)).toEqual([
      custom.url,
      OFFICIAL_MARKETPLACE_GIT_SOURCE.url,
      legacyCommunity.url
    ])
  } finally {
    await rm(pluginsDataDir, { recursive: true, force: true })
  }
})

it('parses manta-catalog.json as a v2 plugin catalog', () => {
  const parsed = parsePluginMarketplaceIndex(
    'manta-catalog.json',
    Buffer.from(
      JSON.stringify({
        catalogVersion: 2,
        name: 'Manta Extensions',
        owner: 'wukongnotnull',
        extensions: []
      })
    )
  )
  expect(parsed).toEqual({ name: 'Manta Extensions', owner: 'wukongnotnull', plugins: [] })
})

it('validates, reads, and installs an extension using manta-extension.json', async () => {
  const root = await mkdtemp(join(tmpdir(), 'manta-extension-manifest-'))
  const sourcePath = join(root, 'ext')
  const pluginsDir = join(root, 'installed')
  const manifest = {
    manifestVersion: 2,
    execution: 'data',
    id: 'demo-ext',
    name: 'Demo Extension',
    version: '1.0.0',
    engines: { manta: '>=0.3.15' }
  }
  try {
    expect(validatePluginFile('manta-extension.json', manifest)).toEqual([])
    await mkdir(sourcePath, { recursive: true })
    await writeFile(join(sourcePath, 'manta-extension.json'), JSON.stringify(manifest))

    expect(JSON.parse(await readPluginManifestText(sourcePath))).toEqual(manifest)
    const installed = await installPluginFromLocalPath({
      pluginsDir,
      sourcePath,
      hostVersion: '1.5.0'
    })
    expect(installed).toMatchObject({ ok: true, pluginKey: 'local.demo-ext' })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
