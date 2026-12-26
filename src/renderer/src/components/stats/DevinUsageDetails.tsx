import type {
  DevinUsageBreakdownRow,
  DevinUsageDailyPoint,
  DevinUsageSessionRow,
  DevinUsageSummary
} from '../../../../shared/agent-usage/analytics/devin-usage-types'
import { CodexUsageDailyChart } from './CodexUsageDailyChart'
import { UsageBreakdownSection } from './UsageBreakdownSection'
import { UsageRecentSessionsTable } from './UsageRecentSessionsTable'
import { formatTokens } from './usage-formatters'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'

type DevinUsageDetailsProps = {
  daily: DevinUsageDailyPoint[]
  modelBreakdown: DevinUsageBreakdownRow[]
  projectBreakdown: DevinUsageBreakdownRow[]
  recentSessions: DevinUsageSessionRow[]
  summary: DevinUsageSummary | null | undefined
}

export function DevinUsageDetails({
  daily,
  modelBreakdown,
  projectBreakdown,
  recentSessions,
  summary
}: DevinUsageDetailsProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const dimensions = summary?.dimensionTotals ?? []
  return (
    <>
      <CodexUsageDailyChart daily={daily} />

      {dimensions.length > 0 ? (
        <section className="rounded-lg border border-border/60 bg-card/30 p-4">
          <h4 className="text-sm font-semibold text-foreground">
            {t('auto.components.stats.DevinUsagePane.dimensionsTitle', 'Server-reported usage')}
          </h4>
          <p className="mt-1 text-xs text-muted-foreground">
            {t(
              'auto.components.stats.DevinUsagePane.dimensionsDescription',
              'Cumulative dimensions reported by the Devin server, shown as recorded.'
            )}
          </p>
          <div className="mt-3 grid gap-2 @min-[480px]:grid-cols-2 @min-[760px]:grid-cols-3">
            {dimensions.map((dimension) => (
              <div
                key={dimension.uid || `${dimension.groupTitle}:${dimension.label}`}
                className="rounded-md border border-border/50 bg-card/40 px-3 py-2"
              >
                <p className="truncate text-xs text-muted-foreground">{dimension.label}</p>
                <p className="mt-0.5 text-sm font-medium text-foreground">
                  {dimension.prefix}
                  {formatTokens(dimension.value, intlLocale)}
                  {dimension.tail}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <UsageBreakdownSection
          title={t('auto.components.stats.OpenCodeUsagePane.040c044d39', 'By model')}
          topLabel={t('auto.components.stats.OpenCodeUsagePane.a15206a63a', 'Top model:')}
          topValue={summary?.topModel}
          rows={modelBreakdown.map((row) => ({
            key: row.key,
            label: row.label,
            tokens: row.totalTokens,
            sessions: row.sessions,
            eventsOrTurns: row.events
          }))}
          eventsOrTurns="events"
        />
        <UsageBreakdownSection
          title={t('auto.components.stats.OpenCodeUsagePane.0f0a1684bb', 'By project')}
          topLabel={t('auto.components.stats.OpenCodeUsagePane.048ffe4d65', 'Top project:')}
          topValue={summary?.topProject}
          rows={projectBreakdown.map((row) => ({
            key: row.key,
            label: row.label,
            tokens: row.totalTokens,
            sessions: row.sessions,
            eventsOrTurns: row.events
          }))}
          eventsOrTurns="events"
        />
      </div>

      <UsageRecentSessionsTable
        title={t('auto.components.stats.OpenCodeUsagePane.4799177b1c', 'Recent sessions')}
        description={t(
          'auto.components.stats.DevinUsagePane.recentSessionsDescription',
          'Most recent local Devin sessions in this scope.'
        )}
        headings={[
          t('auto.components.stats.OpenCodeUsagePane.d97bdf6e27', 'Last active'),
          t('auto.components.stats.OpenCodeUsagePane.a4738de041', 'Project'),
          t('auto.components.stats.OpenCodeUsagePane.08c78441b7', 'Model'),
          t('auto.components.stats.OpenCodeUsagePane.d416f5cf92', 'Events'),
          t('auto.components.stats.OpenCodeUsagePane.0f2f266c9d', 'Input'),
          t('auto.components.stats.OpenCodeUsagePane.dfc4513657', 'Output'),
          t('auto.components.stats.OpenCodeUsagePane.349f7c3f5c', 'Total')
        ]}
        unknownModel={t('auto.components.stats.OpenCodeUsagePane.362231082f', 'Unknown')}
        rows={recentSessions}
        getActivity={(row) => row.events}
        getTrailingTokens={(row) => row.totalTokens}
      />
    </>
  )
}
