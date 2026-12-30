import { useTranslate } from '@/i18n/use-translate'

export function SshTargetsEmptyState(): React.JSX.Element {
  const t = useTranslate()
  return (
    <p className="border-t border-border py-3 text-xs text-muted-foreground">
      {t('auto.components.settings.SshPane.c0f1c80166', 'No SSH targets configured.')}
    </p>
  )
}
