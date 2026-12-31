import type {
  SourceControlAiSettings,
  SourceControlAiSettingsPatch
} from '../../../../../shared/source-control/ai/settings/source-control-ai-settings-types'
import { SettingsGroupHeader } from '../section-layout/SettingsGroup'
import { Checkbox } from '../../ui/checkbox'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import {
  getHostedReviewCreationDefaultsSearchEntry,
  PR_CREATION_DEFAULTS_SETTING_ID
} from './commit-message-ai-search'
import { translate } from '@/i18n/i18n'
import { useTranslate, type Translate } from '@/i18n/use-translate'

type HostedReviewDefaultKey = keyof NonNullable<SourceControlAiSettings['prCreationDefaults']>

function getHostedReviewDefaultRows(t: Translate = translate): {
  key: HostedReviewDefaultKey
  label: string
  description: string
}[] {
  return [
    {
      key: 'draft',
      label: t('auto.components.settings.CommitMessageAiPane.6ba48f07a4', 'Draft by default'),
      description: t(
        'auto.components.settings.CommitMessageAiPane.e001734396',
        'Create hosted reviews as drafts unless changed in the composer.'
      )
    },
    {
      key: 'useTemplate',
      label: t(
        'auto.components.settings.CommitMessageAiPane.d8b6764d79',
        'Use review template when available'
      ),
      description: t(
        'auto.components.settings.CommitMessageAiPane.6278c0ce43',
        'Prefer repository pull request templates when no description is set.'
      )
    },
    {
      key: 'generateDetailsOnOpen',
      label: t(
        'auto.components.settings.CommitMessageAiPane.d5f0de6309',
        'Generate details when opening Create PR'
      ),
      description: t(
        'auto.components.settings.CommitMessageAiPane.b27b0809f3',
        'Run hosted-review detail generation once when the composer opens.'
      )
    },
    {
      key: 'openAfterCreate',
      label: t(
        'auto.components.settings.CommitMessageAiPane.7662715213',
        'Open hosted review after creation'
      ),
      description: t(
        'auto.components.settings.CommitMessageAiPane.b125eabffa',
        'Open the created hosted review in your browser after submit.'
      )
    }
  ]
}

export function HostedReviewCreationDefaults({
  config,
  writeSourceControlAiSettings
}: {
  config: SourceControlAiSettings
  writeSourceControlAiSettings: (patch: SourceControlAiSettingsPatch) => Promise<void>
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!config.enabled) {
    return null
  }
  const onPrDefaultChange = (key: HostedReviewDefaultKey, value: boolean): void => {
    void writeSourceControlAiSettings((current) => ({
      prCreationDefaults: { ...current.prCreationDefaults, [key]: value }
    }))
  }
  return (
    <SearchableSetting
      id={PR_CREATION_DEFAULTS_SETTING_ID}
      title={t(
        'auto.components.settings.CommitMessageAiPane.2dafc7646e',
        'Hosted-review creation defaults'
      )}
      description={t(
        'auto.components.settings.CommitMessageAiPane.e9d46a544d',
        'Defaults used when the hosted-review composer opens.'
      )}
      keywords={getHostedReviewCreationDefaultsSearchEntry().keywords}
      className="space-y-1"
    >
      <SettingsGroupHeader
        title={t(
          'auto.components.settings.CommitMessageAiPane.2dafc7646e',
          'Hosted-review creation defaults'
        )}
        description={t(
          'auto.components.settings.CommitMessageAiPane.347094560b',
          'Used by repositories that inherit global hosted-review defaults.'
        )}
      />
      <div className="divide-y divide-border">
        {getHostedReviewDefaultRows(t).map((row) => (
          <label key={row.key} className="flex items-start justify-between gap-4 py-2.5">
            <span className="space-y-0.5">
              <span className="block text-footnote text-foreground">{row.label}</span>
              <span className="block text-settings-detail text-muted-foreground">
                {row.description}
              </span>
            </span>
            <Checkbox
              checked={config.prCreationDefaults?.[row.key] === true}
              onCheckedChange={(next) => onPrDefaultChange(row.key, next === true)}
              className="mt-0.5"
            />
          </label>
        ))}
      </div>
    </SearchableSetting>
  )
}
