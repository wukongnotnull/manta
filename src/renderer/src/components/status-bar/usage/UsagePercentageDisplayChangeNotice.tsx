import type { ComponentProps, ReactNode } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { shouldShowUsagePercentageDisplayChangeNotice } from '../../../../../shared/status-bar/usage-percentage-display-change-notice'
import { USAGE_PERCENTAGE_DISPLAY_SETTING_ID } from '../../settings/usage/usage-display-search'
import { StatusBarUsageChangeNoticeCard } from './StatusBarUsageChangeNoticeCard'
import { appStoreActions } from '@/store/actions'

function openUsagePercentageSettings(): void {
  appStoreActions.openSettingsPage()
  appStoreActions.openSettingsTarget({
    pane: 'usage-display',
    repoId: null,
    sectionId: USAGE_PERCENTAGE_DISPLAY_SETTING_ID
  })
}

export function useUsagePercentageDisplayChangeNotice(
  hasVisibleUsageMeters: boolean
): Omit<ComponentProps<typeof StatusBarUsageChangeNoticeCard>, 'children'> {
  const t = useTranslate()
  const persistedUIReady = useAppStoreKey('persistedUIReady')
  const dismissed = useAppStoreKey('usagePercentageDisplayChangeNoticeDismissed')
  const dismiss = appStoreActions.dismissUsagePercentageDisplayChangeNotice
  const statusBarVisible = useAppStoreKey('statusBarVisible')
  const activeModal = useAppStoreKey('activeModal')
  const eligible = shouldShowUsagePercentageDisplayChangeNotice({
    persistedUIReady,
    usagePercentageDisplayChangeNoticeDismissed: dismissed,
    statusBarVisible,
    hasVisibleUsageMeters,
    activeModal
  })

  return {
    noticeKey: 'percentage',
    eligible,
    dismiss,
    title: t(
      'auto.components.status.bar.UsagePercentageDisplayChangeNotice.title',
      'Usage now shows % used'
    ),
    description: t(
      'auto.components.status.bar.UsagePercentageDisplayChangeNotice.body',
      'Prefer remaining? Change it in Settings.'
    ),
    action: {
      label: t(
        'auto.components.status.bar.UsagePercentageDisplayChangeNotice.openSettings',
        'Open Settings'
      ),
      onClick: () => {
        dismiss()
        openUsagePercentageSettings()
      }
    }
  }
}

export function UsagePercentageDisplayChangeNotice({
  children,
  hasVisibleUsageMeters
}: {
  children: ReactNode
  hasVisibleUsageMeters: boolean
}): React.JSX.Element {
  const notice = useUsagePercentageDisplayChangeNotice(hasVisibleUsageMeters)
  return <StatusBarUsageChangeNoticeCard {...notice}>{children}</StatusBarUsageChangeNoticeCard>
}
