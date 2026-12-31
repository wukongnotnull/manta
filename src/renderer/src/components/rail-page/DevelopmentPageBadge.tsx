import { Badge } from '@/components/ui/badge'
import { useTranslate } from '@/i18n/use-translate'
import { isDevelopmentPage } from '@/lib/page-availability'

export function DevelopmentPageBadge({ view }: { view: string }): React.JSX.Element | null {
  const t = useTranslate()
  if (!import.meta.env.DEV || !isDevelopmentPage(view)) {
    return null
  }
  return (
    <Badge variant="compactMuted" className="h-5 px-1.5 py-0">
      {t('sidebar.developmentOnly', 'Dev only')}
    </Badge>
  )
}
