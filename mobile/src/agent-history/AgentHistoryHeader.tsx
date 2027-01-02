import { SafeAreaView } from 'react-native-safe-area-context'
import { ChevronLeft, ListFilter, RefreshCw } from 'lucide-react-native'
import { MobileSegmentedControl } from '../components/controls/MobileSegmentedControl'
import { NavBar } from '../components/nav-bar/NavBar'
import { NavBarButton } from '../components/nav-bar/NavBarButton'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { useWorkspaceRouteHandoff } from '../navigation/workspace-route-handoff'
import { triggerSelection } from '../platform/haptics/haptics'
import { useThemedStyles } from '../theme/themed-styles'
import { stylesSheet } from './agent-history-styles'

export type SessionManagementTab = 'all' | 'archived'

type Props = {
  origin: string
  archived: boolean
  onTabChange: (tab: SessionManagementTab) => void
  subtitle?: string
  refreshing: boolean
  refreshDisabled: boolean
  onRefresh: () => void
  onFilter: () => void
}

export function AgentHistoryHeader({
  origin,
  archived,
  onTabChange,
  subtitle,
  refreshing,
  refreshDisabled,
  onRefresh,
  onFilter
}: Props) {
  const styles = useThemedStyles(stylesSheet)
  const t = useMobileTranslation()
  const router = useWorkspaceRouteHandoff()
  return (
    <SafeAreaView style={styles.header} edges={['top']}>
      <NavBar
        leading={
          <NavBarButton
            icon={ChevronLeft}
            onPress={() => router.back()}
            accessibilityLabel={t('common.back', 'Back')}
          />
        }
        title={
          origin === 'archive'
            ? t('session.archive.title', 'Archived sessions')
            : origin === 'handoff'
              ? t('agentHistory.handoff.title', 'Hand off to agent')
              : origin === 'settings'
                ? t('session.archive.history', 'Session management')
                : t('agentHistory.panel.title', 'Agent history')
        }
        subtitle={subtitle}
        // The bar's line is the busy state for a tapped Refresh too.
        refreshing={refreshing}
        trailing={
          archived ? (
            <NavBarButton
              icon={ListFilter}
              accessibilityLabel={t('session.archive.sources', 'All archive types')}
              onPress={onFilter}
            />
          ) : (
            // The page's list can't be pulled in the WebView, and an empty one has nothing to pull.
            <NavBarButton
              icon={RefreshCw}
              onPress={() => {
                triggerSelection()
                void onRefresh()
              }}
              disabled={refreshDisabled}
              accessibilityLabel={t('agentHistory.panel.refreshSessions', 'Refresh agent sessions')}
            />
          )
        }
      />
      {origin === 'settings' ? (
        <MobileSegmentedControl<SessionManagementTab>
          segments={[
            { value: 'all', label: t('session.archive.all', 'All sessions') },
            { value: 'archived', label: t('session.archive.title', 'Archived sessions') }
          ]}
          selected={archived ? 'archived' : 'all'}
          onSelect={onTabChange}
          tabs
          largeTargets
          scrollWhenCrowded
          style={styles.tabs}
        />
      ) : null}
    </SafeAreaView>
  )
}
