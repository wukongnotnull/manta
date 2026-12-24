import type { Translate } from '@/i18n/use-translate'
import {
  formatAutomationLastRunCell,
  type AutomationLastRunSnapshot
} from './automation-list-last-run'
import type { AutomationStatusPillTone } from './AutomationStatusPill'

export type AutomationCardPill = {
  tone: AutomationStatusPillTone
  label: string
  title?: string
  failed: boolean
}

/** The pill answers "how is it doing?": blocked states first, then the last run's outcome. */
export function automationCardPill(
  {
    enabled,
    needsMigration,
    movedToDistro,
    setupReview,
    snapshot,
    relativeNow,
    intlLocale
  }: {
    enabled: boolean
    needsMigration: boolean
    movedToDistro: string | null
    setupReview: unknown
    snapshot: AutomationLastRunSnapshot
    relativeNow: number
    intlLocale: string
  },
  t: Translate
): AutomationCardPill | null {
  if (!enabled) {
    return {
      tone: 'neutral',
      label: t('auto.components.automations.enablement.paused', 'Paused'),
      failed: false
    }
  }
  if (needsMigration) {
    return {
      tone: 'warning',
      label: t('auto.components.automations.AutomationDetail.needsMigration', 'Needs migration'),
      failed: false
    }
  }
  if (movedToDistro) {
    return {
      tone: 'neutral',
      label: t('sidebar.wslMoved.automationRunsOnHost', 'Runs on the {{distro}} host', {
        distro: movedToDistro
      }),
      failed: false
    }
  }
  if (setupReview) {
    return {
      tone: 'warning',
      label: t('automations.setupTrust.listSkipped', 'Setup skipped'),
      title: t(
        'automations.setupTrust.listSkippedTitle',
        "The last run skipped setup because its branch's orca.yaml setup commands changed. Review them from the actions menu."
      ),
      failed: false
    }
  }
  if (snapshot.tone === 'never' || (snapshot.at == null && !snapshot.statusLabel)) {
    return null
  }
  const cell = formatAutomationLastRunCell(snapshot, relativeNow, t, intlLocale)
  const tone: AutomationStatusPillTone =
    snapshot.tone === 'failed'
      ? 'error'
      : snapshot.tone === 'succeeded'
        ? 'success'
        : snapshot.tone === 'running'
          ? 'working'
          : 'neutral'
  return { tone, label: cell.text, title: cell.title, failed: snapshot.tone === 'failed' }
}
