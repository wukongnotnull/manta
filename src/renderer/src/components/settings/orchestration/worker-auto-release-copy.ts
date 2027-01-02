import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { searchKeywords } from '../search/settings-search-keywords'

export function getWorkerAutoReleaseTitle(t: Translate = translate): string {
  return t(
    'auto.components.settings.OrchestrationPane.workerAutoReleaseTitle',
    'Auto-archive successful workers'
  )
}

export function getWorkerAutoReleaseDescription(t: Translate = translate): string {
  return t(
    'auto.components.settings.OrchestrationPane.workerAutoReleaseDescription',
    'Archive the worker’s terminal or chat after 2 idle minutes following success. More work restarts the timer. Choose Keep open to cancel. Failed tasks stay open.'
  )
}

export function getWorkerAutoReleaseSearchKeywords(): string[] {
  return searchKeywords([
    { key: 'auto.components.settings.orchestration.search.741dfc03fa', fallback: 'worker' },
    {
      key: 'auto.components.settings.OrchestrationPane.workerAutoReleaseKeywordClose',
      fallback: 'close'
    },
    {
      key: 'auto.components.settings.OrchestrationPane.workerAutoReleaseKeywordRelease',
      fallback: 'release'
    }
  ])
}
