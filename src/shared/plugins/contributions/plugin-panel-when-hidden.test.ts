import { describe, expect, it } from 'vitest'
import { pluginPanelContributionSchema } from './plugin-panel-contribution'
import { parsePluginManifest } from '../manifest/plugin-manifest'

const panel = { id: 'player', title: 'Player', entry: 'dist/panel.html' }
const componentsPanel = { ...panel, entry: 'src/panel.tsx', ui: 'components' }

function manifestWith(panels: unknown[]): Record<string, unknown> {
  return {
    manifestVersion: 2,
    execution: 'sandboxed-ui',
    id: 'player',
    name: 'Player',
    version: '1.0.0',
    engines: { manta: '>=0.3.15' },
    pluginApi: 1,
    contributes: { panels },
    capabilities: []
  }
}

describe('panel whenHidden', () => {
  it('is optional and takes "close" or "keep"', () => {
    expect(pluginPanelContributionSchema.safeParse(panel).success).toBe(true)
    for (const whenHidden of ['close', 'keep'] as const) {
      expect(pluginPanelContributionSchema.parse({ ...panel, whenHidden })).toEqual({
        ...panel,
        whenHidden
      })
    }
    for (const whenHidden of [true, 'freeze', 'Keep']) {
      expect(pluginPanelContributionSchema.safeParse({ ...panel, whenHidden }).success).toBe(false)
    }
  })

  it('is accepted on a components panel, which warns and keeps nothing', () => {
    expect(
      pluginPanelContributionSchema.safeParse({ ...componentsPanel, whenHidden: 'keep' }).success
    ).toBe(true)
    const kept = parsePluginManifest(manifestWith([{ ...componentsPanel, whenHidden: 'keep' }]))
    expect(kept).toMatchObject({ ok: true })
    expect(kept.ok && kept.warnings).toEqual([
      'Panel "Player": whenHidden "keep" applies only to html panels. This components panel closes when hidden.'
    ])
    // No warning for an html panel keeping its page, or a components panel that closes.
    for (const quiet of [
      { ...panel, whenHidden: 'keep' },
      { ...componentsPanel, whenHidden: 'close' }
    ]) {
      const parsed = parsePluginManifest(manifestWith([quiet]))
      expect(parsed).toMatchObject({ ok: true })
      expect(parsed.ok && parsed.warnings).toBeUndefined()
    }
  })
})
