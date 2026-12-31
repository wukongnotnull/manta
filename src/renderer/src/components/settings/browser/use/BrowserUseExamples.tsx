import { BROWSER_USE_HELP_TARGET_ID } from './browser-use-search'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsExampleList, SettingsUsageHelp } from '../../section-layout/SettingsUsageHelp'

export function BrowserUseHelp(): React.JSX.Element {
  const t = useTranslate()
  const examples = [
    t(
      'settings.content.browserExamplePr',
      'Use Manta CLI to open my GitHub notifications and show the first unread pull request.'
    ),
    t(
      'settings.content.browserExampleBoard',
      'Use Manta CLI to capture the open Linear board and list blocked tasks.'
    ),
    t(
      'settings.content.browserExampleCheckout',
      'Use Manta CLI and my imported cookies to test checkout on the staging site.'
    )
  ]

  return (
    <SettingsUsageHelp
      id={BROWSER_USE_HELP_TARGET_ID}
      title={t('settings.browserUse.helpTitle', 'Browser use help')}
      description={t(
        'auto.components.settings.BrowserUseExamples.c5325e91f6',
        'Paste any of these into Claude Code, Codex, or another agent in a project where the skill is installed.'
      )}
    >
      <SettingsExampleList examples={examples.map((prompt) => ({ prompt }))} />
    </SettingsUsageHelp>
  )
}
