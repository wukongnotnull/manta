import { describe, expect, it } from 'vitest'
import { parsePluginManifest } from '../manifest/plugin-manifest'
import { pluginContributionSummary } from './plugin-contribution-summary'
import { pluginCatalogTypes } from '../catalog/plugin-catalog-types'
import { isMarketplaceListingSupported } from '../catalog/plugin-marketplace'
import {
  pluginUpdateAccessGrowth,
  pluginUpdateGrowsAccess
} from '../approval/plugin-update-access-growth'

function skillManifest(
  skills: readonly Record<string, unknown>[],
  overrides: Record<string, unknown> = {}
) {
  return {
    manifestVersion: 2,
    id: 'acme-workflows',
    name: 'Acme Workflows',
    version: '1.0.0',
    execution: 'declarative',
    engines: { manta: '>=1.5.0' },
    contributes: { skills },
    ...overrides
  }
}

describe('contributes.skills manifest contract', () => {
  it('accepts valid declarative skill contributions and projects summary and catalog type', () => {
    const parsed = parsePluginManifest(
      skillManifest([
        {
          name: 'acme-code-review',
          path: 'skills/acme-code-review',
          description: 'Review pull requests against Acme standards.'
        }
      ])
    )
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }
    expect(parsed.manifest.contributes.skills).toEqual([
      {
        name: 'acme-code-review',
        path: 'skills/acme-code-review',
        description: 'Review pull requests against Acme standards.'
      }
    ])
    expect(pluginCatalogTypes(parsed.manifest)).toEqual(['instructions'])
    expect(isMarketplaceListingSupported(['skills'])).toBe(true)
    expect(pluginContributionSummary(parsed.manifest)).toEqual([
      {
        kind: 'skills',
        name: 'acme-code-review',
        detail: 'Review pull requests against Acme standards.'
      }
    ])
  })

  it('rejects invalid skill names including uppercase, underscores, and Windows device names', () => {
    for (const badName of ['AcmeReview', 'acme_review', '-leading-dash', 'con', 'nul']) {
      const parsed = parsePluginManifest(skillManifest([{ name: badName, path: 'skills/review' }]))
      expect(parsed.ok).toBe(false)
    }
  })

  it('rejects duplicate names, duplicate paths, and nested skill directories', () => {
    const dupName = parsePluginManifest(
      skillManifest([
        { name: 'review', path: 'skills/one' },
        { name: 'review', path: 'skills/two' }
      ])
    )
    expect(dupName.ok).toBe(false)

    const dupPath = parsePluginManifest(
      skillManifest([
        { name: 'one', path: 'skills/Review' },
        { name: 'two', path: 'skills/review' }
      ])
    )
    expect(dupPath.ok).toBe(false)

    const nestedPath = parsePluginManifest(
      skillManifest([
        { name: 'parent', path: 'skills/review' },
        { name: 'child', path: 'skills/review/nested' }
      ])
    )
    expect(nestedPath.ok).toBe(false)
  })

  it('requires at least the declarative execution profile', () => {
    const parsed = parsePluginManifest(
      skillManifest([{ name: 'review', path: 'skills/review' }], { execution: 'data' })
    )
    expect(parsed.ok).toBe(false)
  })

  it('keeps legacy manifests from declaring skills without an execution profile', () => {
    const legacy = skillManifest([], {
      manifestVersion: 1,
      publisher: 'acme',
      pluginApi: 1,
      execution: undefined
    })
    expect(parsePluginManifest(legacy).ok).toBe(true)
    expect(
      parsePluginManifest({
        ...legacy,
        contributes: { skills: [{ name: 'review', path: 'skills/review' }] }
      }).ok
    ).toBe(false)
  })

  it('flags update access growth when skills are added or their content digest changes', () => {
    const prev = parsePluginManifest(skillManifest([{ name: 'review', path: 'skills/review' }]))
    const nextSame = parsePluginManifest(
      skillManifest([{ name: 'review', path: 'skills/review' }], { version: '1.0.1' })
    )
    const nextAdded = parsePluginManifest(
      skillManifest(
        [
          { name: 'review', path: 'skills/review' },
          { name: 'deploy', path: 'skills/deploy' }
        ],
        { version: '1.1.0' }
      )
    )
    const nextRemoved = parsePluginManifest(skillManifest([], { version: '1.2.0' }))
    if (!prev.ok || !nextSame.ok || !nextAdded.ok || !nextRemoved.ok) {
      throw new Error('expected fixtures to parse')
    }

    const unchanged = pluginUpdateAccessGrowth(prev.manifest, nextSame.manifest, undefined, {
      installed: new Map([['review', 'a'.repeat(64)]]),
      next: new Map([['review', 'a'.repeat(64)]])
    })
    expect(pluginUpdateGrowsAccess(unchanged)).toBe(false)

    const modified = pluginUpdateAccessGrowth(prev.manifest, nextSame.manifest, undefined, {
      installed: new Map([['review', 'a'.repeat(64)]]),
      next: new Map([['review', 'b'.repeat(64)]])
    })
    expect(modified.contributions).toContain('skills')
    expect(pluginUpdateGrowsAccess(modified)).toBe(true)

    const added = pluginUpdateAccessGrowth(prev.manifest, nextAdded.manifest, undefined, {
      installed: new Map([['review', 'a'.repeat(64)]]),
      next: new Map([
        ['review', 'a'.repeat(64)],
        ['deploy', 'c'.repeat(64)]
      ])
    })
    expect(added.contributions).toContain('skills')
    expect(added.changedSkills).toEqual(['deploy'])

    const unreadable = pluginUpdateAccessGrowth(prev.manifest, nextSame.manifest, undefined, {
      installed: new Map([['review', 'a'.repeat(64)]]),
      next: null
    })
    expect(unreadable.contributions).toContain('skills')

    const removed = pluginUpdateAccessGrowth(prev.manifest, nextRemoved.manifest, undefined, {
      installed: new Map([['review', 'a'.repeat(64)]]),
      next: new Map()
    })
    expect(pluginUpdateGrowsAccess(removed)).toBe(false)
  })
})
