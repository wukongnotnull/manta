import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { SettingsSearchEntry } from '../search/settings-search'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translate } from '@/i18n/i18n'
import { translateSearchKeyword } from '../search/settings-search-keywords'

/** Stable Settings deep-link / scroll target for the Used/Remaining control. */
export const USAGE_PERCENTAGE_DISPLAY_SETTING_ID = 'usage-percentage-display'

export const getUsagePercentageDisplayEntry = createLocalizedCatalog(() => ({
  targetSectionId: USAGE_PERCENTAGE_DISPLAY_SETTING_ID,
  title: translate(
    'auto.components.settings.appearance.search.usagePercentageDisplayTitle',
    'Usage percentages'
  ),
  description: translate(
    'auto.components.settings.appearance.search.usagePercentageDisplayDescription',
    'Show usage as a percentage used or remaining.'
  ),
  keywords: [
    ...translateSearchKeyword('auto.components.settings.appearance.search.00a028f25f', 'usage'),
    ...translateSearchKeyword(
      'auto.components.settings.AppearanceWindowSidebarSection.usagePercentageDisplayUsed',
      'Used'
    ),
    ...translateSearchKeyword(
      'auto.components.settings.AppearanceWindowSidebarSection.usagePercentageDisplayRemaining',
      'Remaining'
    )
  ]
}))

function providerEntry(id: ProviderRateLimits['provider'], title: string, aliases: string[] = []) {
  return {
    id,
    title,
    targetSectionId: `usage-provider-${id}`,
    keywords: [
      ...translateSearchKeyword('auto.components.settings.appearance.search.5bff6a2ef0', 'sidebar'),
      ...translateSearchKeyword('auto.components.settings.appearance.search.00a028f25f', 'usage'),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.25e51b62ee',
        'rate limit'
      ),
      ...aliases
    ]
  }
}

export const getUsageProviderEntries = createLocalizedCatalog(() => [
  providerEntry(
    'claude',
    translate('auto.components.settings.appearance.search.931c53cd16', 'Claude usage'),
    [
      ...translateSearchKeyword('auto.components.settings.appearance.search.afbb6a3767', 'tokens'),
      ...translateSearchKeyword('auto.components.settings.appearance.search.edbf0f63a0', 'cost'),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.dea0a9a665',
        'anthropic'
      )
    ]
  ),
  providerEntry(
    'codex',
    translate('auto.components.settings.appearance.search.40c10c4deb', 'Codex usage'),
    [
      ...translateSearchKeyword('auto.components.settings.appearance.search.afbb6a3767', 'tokens'),
      ...translateSearchKeyword('auto.components.settings.appearance.search.edbf0f63a0', 'cost'),
      ...translateSearchKeyword('auto.components.settings.appearance.search.97957e374e', 'openai')
    ]
  ),
  providerEntry(
    'gemini',
    translate('auto.components.settings.appearance.search.585be839e9', 'Gemini usage'),
    [
      ...translateSearchKeyword('auto.components.settings.appearance.search.afbb6a3767', 'tokens'),
      ...translateSearchKeyword('auto.components.settings.appearance.search.edbf0f63a0', 'cost'),
      ...translateSearchKeyword('auto.components.settings.appearance.search.51b0ccd6a2', 'google')
    ]
  ),
  providerEntry(
    'opencode-go',
    translate('auto.components.settings.appearance.search.20e7d30150', 'OpenCode Go usage'),
    [
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.a9d56852eb',
        'opencode'
      ),
      ...translateSearchKeyword('auto.components.settings.appearance.search.afbb6a3767', 'tokens'),
      ...translateSearchKeyword('auto.components.settings.appearance.search.edbf0f63a0', 'cost'),
      'opencode-go'
    ]
  ),
  providerEntry(
    'kimi',
    translate('auto.components.settings.appearance.search.c29089716e', 'Kimi usage'),
    [
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.de586def95',
        'subscription'
      ),
      ...translateSearchKeyword('auto.components.settings.appearance.search.35565867cb', 'moonshot')
    ]
  ),
  providerEntry(
    'minimax',
    translate('auto.components.settings.appearance.search.96e32c1118', 'MiniMax usage'),
    [
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.de586def95',
        'subscription'
      ),
      ...translateSearchKeyword('auto.components.settings.appearance.search.d9e7cef86f', 'cookie')
    ]
  ),
  providerEntry(
    'antigravity',
    translate('auto.components.settings.appearance.search.ba1f9d39a6', 'Antigravity usage'),
    [
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.de586def95',
        'subscription'
      ),
      ...translateSearchKeyword('auto.components.settings.appearance.search.51b0ccd6a2', 'google')
    ]
  ),
  providerEntry(
    'grok',
    translate('auto.components.settings.appearance.search.ca64c95969', 'Grok usage'),
    [
      ...translateSearchKeyword('auto.components.settings.appearance.search.c5b9f8d1e3', 'xai'),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.de586def95',
        'subscription'
      )
    ]
  ),
  providerEntry(
    'cursor',
    translate('auto.components.settings.appearance.search.cursor.34f2b8c539', 'Cursor usage'),
    [
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.de586def95',
        'subscription'
      )
    ]
  ),
  providerEntry(
    'copilot',
    translate('auto.components.settings.appearance.search.copilot.title', 'GitHub Copilot usage'),
    [
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.copilot.kw.github',
        'github'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.copilot.kw.aic',
        'ai credits'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.copilot.title',
        'GitHub Copilot usage'
      )
    ]
  ),
  providerEntry(
    'zcode',
    translate('auto.components.settings.appearance.search.183e6b8ef9', 'ZCode usage'),
    [
      ...translateSearchKeyword('auto.components.settings.appearance.search.zai', 'zai'),
      ...translateSearchKeyword('auto.components.settings.appearance.search.glm', 'glm')
    ]
  ),
  providerEntry(
    'muse',
    translate('auto.components.settings.appearance.search.e8d2710689', 'Muse usage'),
    [...translateSearchKeyword('auto.components.settings.appearance.search.meta', 'meta')]
  ),
  providerEntry(
    'deepseek',
    translate('auto.components.settings.appearance.search.deepseekTitle', 'DeepSeek balance'),
    [
      ...translateSearchKeyword('auto.components.settings.appearance.search.balance', 'balance'),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.deepseekTitle',
        'DeepSeek balance'
      )
    ]
  )
])

export function getUsageDisplaySearchEntries(
  providers: readonly SettingsSearchEntry[] = getUsageProviderEntries()
): SettingsSearchEntry[] {
  return [getUsagePercentageDisplayEntry(), ...providers]
}
