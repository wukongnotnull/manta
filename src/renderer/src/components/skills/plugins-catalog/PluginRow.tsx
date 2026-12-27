import { Plug } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { AI_VAULT_AGENT_LABELS } from '../../../../../shared/ai-vault/contracts/ai-vault-types'
import { pluginScopeSummary } from './plugin-scope-text'
import type { PluginCapabilityGroup } from './plugin-grouping'

function ownerLabel(owner: string): string {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the label map is a partial catalog; unknown owners fall back to their id.
  return (AI_VAULT_AGENT_LABELS as Record<string, string>)[owner] ?? owner
}

/** Prototype plugin row: plug icon, name, description, then tools and scopes in small meta type. */
export function PluginRow({
  group,
  onOpenDetail
}: {
  group: PluginCapabilityGroup
  onOpenDetail: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const tools = [...new Set(group.records.map((record) => ownerLabel(record.owner)))].join(' / ')
  return (
    // oxlint-disable-next-line manta/shared-controls -- plugin rows are full-width composite list rows (icon, name, summary, owners), not shared button treatments.
    <button
      type="button"
      onClick={onOpenDetail}
      className={cn(
        'flex w-full cursor-pointer items-start gap-3 border-b border-border px-4 py-2.5 text-left',
        'transition-colors last:border-b-0 hover:bg-background/60',
        'focus-visible:relative focus-visible:z-[1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
      )}
    >
      <Plug className="mt-0.5 size-[15px] shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">
        <strong className="block truncate text-[13px] font-medium text-foreground">
          {group.name}
        </strong>
        <span className="block truncate text-[12px] text-muted-foreground/80">
          {group.description ?? t('auto.components.skills.plugins.noDescription', 'No description')}
        </span>
        <span className="block text-[11px] text-muted-foreground">
          {tools} · {pluginScopeSummary(group.records, t)}
        </span>
      </span>
    </button>
  )
}
