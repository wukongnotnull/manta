import { History } from 'lucide-react-native'
import { useState } from 'react'
import { loadHostCatalog } from '../host-catalog/host-store'
import { ActionSheetModal } from '../components/sheets/ActionSheetModal'
import type { ReactNode } from 'react'
import { useRouter } from 'expo-router'
import { DefaultAgentViewCard } from './default-agent-view-card'
import { MobileSettingsSection } from './mobile-settings-menu'
import { mobileSettingsMenuGroups } from './mobile-settings-menu-items'
import { SettingsScreen, SettingsSection } from './settings-screen-frame'
import { appearanceOptions } from './appearance-settings-screen'
import { useMobileAppearancePreference } from '../theme/mobile-appearance'
import { useMobileTranslation } from '../i18n/use-mobile-translation'

export default function SettingsMenuScreen({
  push,
  onBack,
  openExternal,
  aboutValue,
  children
}: {
  push: (route: string) => void
  onBack?: () => void
  openExternal: (url: string) => Promise<unknown>
  /** About's row value: the installed version, or that an update is out. */
  aboutValue?: string
  /** Notices that need the user, between the surfaces and help. */
  children?: ReactNode
}) {
  const t = useMobileTranslation()
  const router = useRouter()
  const [choices, setChoices] = useState<{ id: string; name: string }[] | null>(null)
  const browse = (id: string) =>
    push('/h/' + encodeURIComponent(id) + '/agent-history/_all?origin=settings')
  const preference = useMobileAppearancePreference()
  const [hosts, looks, surfaces, help] = mobileSettingsMenuGroups({
    push,
    openExternal: (url) => void openExternal(url),
    appearanceValue: appearanceOptions(t).find((option) => option.value === preference)?.label,
    aboutValue,
    t
  })
  return (
    <SettingsScreen
      title={t('common.settings', 'Settings')}
      onBack={onBack ?? (() => router.back())}
    >
      <MobileSettingsSection
        first
        items={[
          ...hosts,
          {
            id: 'history',
            icon: History,
            label: t('session.archive.history', 'Session management'),
            onPress: () =>
              void loadHostCatalog()
                .then((catalog) => {
                  const available = catalog.filter((h) => h.profile)
                  if (available.length === 1) {
                    browse(available[0].id)
                  } else if (!available.length) {
                    push('/host-settings')
                  } else {
                    setChoices(available)
                  }
                })
                .catch(() => push('/host-settings'))
          }
        ]}
      />
      <ActionSheetModal
        visible={!!choices}
        title={t('session.archive.history', 'Session management')}
        onClose={() => setChoices(null)}
        actions={(choices ?? []).map((host) => ({
          id: host.id,
          label: host.name,
          icon: History,
          closeBeforePress: true,
          onPress: () => browse(host.id)
        }))}
      />
      <MobileSettingsSection items={looks} />
      <SettingsSection>
        <DefaultAgentViewCard />
      </SettingsSection>
      <MobileSettingsSection items={surfaces} />
      {children}
      <MobileSettingsSection items={help} />
    </SettingsScreen>
  )
}
