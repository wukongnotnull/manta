import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useState } from 'react'
import { SettingsGroupDisclosure } from '../section-layout/SettingsGroupDisclosure'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { matchesSettingsSearch, type SettingsSearchEntry } from '../search/settings-search'
import { GitHubRateLimitPanel } from '../../github/github-rate-limit-display'
import { GitLabRateLimitPanel } from '../../gitlab/gitlab-rate-limit-display'
import { useTranslate } from '@/i18n/use-translate'
import type { SettingsHostScope } from '../host-scope/settings-host-scope'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { PRAutoRefreshSetting } from './PRAutoRefreshSetting'
import { prAutoRefreshMatchesSearch } from './pr-auto-refresh-search'
import {
  getGitHubApiBudgetSearchEntry,
  getGitLabApiBudgetSearchEntry
} from './git-provider-api-budget-search'

type GitProviderApiBudgetPaneProps = {
  settingsSearchQuery?: string
  /** The host chosen at the top of Settings; budgets come from that host's CLI. */
  hostScope: SettingsHostScope
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void | Promise<void>
}

export function GitProviderApiBudgetPane({
  settingsSearchQuery,
  hostScope,
  settings,
  updateSettings
}: GitProviderApiBudgetPaneProps): React.JSX.Element | null {
  const t = useTranslate()
  const storeSearchQuery = useAppStoreKey('settingsSearchQuery')
  const searchQuery = settingsSearchQuery ?? storeSearchQuery
  const { target, available } = hostScope
  const owner = target.kind === 'local' ? 'local' : `host-${target.environmentId}`
  const showRefresh = prAutoRefreshMatchesSearch(searchQuery, t)
  const budgets = [
    { entry: getGitHubApiBudgetSearchEntry(), Panel: GitHubRateLimitPanel },
    { entry: getGitLabApiBudgetSearchEntry(), Panel: GitLabRateLimitPanel }
  ].filter(({ entry }) => matchesSettingsSearch(searchQuery, entry))

  if (!showRefresh && budgets.length === 0) {
    return null
  }

  return (
    <SettingsGroup title={t('settings.content.reviewUpdates', 'Updates & API limits')}>
      {showRefresh ? (
        <PRAutoRefreshSetting
          hostScope={hostScope}
          settings={settings}
          updateSettings={updateSettings}
        />
      ) : null}
      {budgets.map(({ entry, Panel }) => (
        <ApiBudgetDisclosure key={`${owner}:${entry.targetSectionId}`} entry={entry}>
          {available ? (
            <Panel target={target} />
          ) : (
            <p className="text-settings-detail text-muted-foreground">
              {t('settings.content.apiHostUnavailable', 'The selected host is unavailable.')}
            </p>
          )}
        </ApiBudgetDisclosure>
      ))}
    </SettingsGroup>
  )
}

function ApiBudgetDisclosure({
  entry,
  children
}: {
  entry: SettingsSearchEntry
  children: React.ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  return (
    <div id={entry.targetSectionId} data-settings-search-title={entry.title}>
      <SettingsGroupDisclosure label={entry.title} open={open} onOpenChange={setOpen}>
        {open ? <div className="pb-3">{children}</div> : null}
      </SettingsGroupDisclosure>
    </div>
  )
}
