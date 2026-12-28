import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { AI_VAULT_AGENT_LABELS } from '../../../../../shared/ai-vault/contracts/ai-vault-types'
import { pluginScopeText } from './plugin-scope-text'
import type { PluginCapabilityGroup } from './plugin-grouping'

function ownerLabel(owner: string): string {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the label map is a partial catalog; unknown owners fall back to their id.
  return (AI_VAULT_AGENT_LABELS as Record<string, string>)[owner] ?? owner
}

/** Prototype capability dialog: one section per install record with provenance and contributions. */
export function PluginDetailDialog({
  group,
  onClose
}: {
  group: PluginCapabilityGroup | null
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const copyName = (): void => {
    if (!group) {
      return
    }
    navigator.clipboard.writeText(group.name).then(
      () => toast.success(t('auto.components.skills.plugins.nameCopied', 'Name copied')),
      () => toast.error(t('auto.components.skills.plugins.copyFailed', 'Copy failed'))
    )
  }
  return (
    <Dialog open={group !== null} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-[620px]">
        {group ? (
          <>
            <DialogHeader>
              <DialogTitle>{group.name}</DialogTitle>
            </DialogHeader>
            <div className="scrollbar-sleek max-h-[60vh] overflow-y-auto text-[13px]">
              <p className="text-foreground">
                {group.description ??
                  t('auto.components.skills.plugins.noDescription', 'No description')}
              </p>
              {group.records.map((record) => (
                <section key={record.id} className="mt-1 border-t border-border py-3 break-words">
                  <strong className="font-medium">
                    {ownerLabel(record.owner)} · {pluginScopeText(record, t)}
                  </strong>
                  {record.projectPath ? (
                    <p className="mt-1 text-muted-foreground">
                      {t('auto.components.skills.plugins.detailProject', 'Project: ')}
                      <span className="text-foreground">{record.projectPath}</span>
                    </p>
                  ) : null}
                  <div className="mt-1 text-muted-foreground">
                    {t('auto.components.skills.plugins.detailSource', 'Source: ')}
                    <span className="text-foreground">
                      {record.marketplace ?? t('auto.components.skills.plugins.unknown', 'Unknown')}
                    </span>
                  </div>
                  <div className="break-all text-muted-foreground">
                    {t('auto.components.skills.plugins.detailLocation', 'Location: ')}
                    <span className="text-foreground">
                      {record.installPath ?? t('auto.components.skills.plugins.unknown', 'Unknown')}
                    </span>
                  </div>
                  <div className="text-muted-foreground">
                    {t('auto.components.skills.plugins.detailVersion', 'Version: ')}
                    <span className="text-foreground">
                      {record.version ?? t('auto.components.skills.plugins.unknown', 'Unknown')}
                    </span>
                    {' · '}
                    {t('auto.components.skills.plugins.detailEnabled', 'Enabled: ')}
                    <span className="text-foreground">
                      {record.enabled === null
                        ? t('auto.components.skills.plugins.unknown', 'Unknown')
                        : record.enabled
                          ? t('auto.components.skills.plugins.enabledYes', 'Yes')
                          : t('auto.components.skills.plugins.enabledNo', 'No')}
                    </span>
                  </div>
                  <div className="mt-2 text-muted-foreground">
                    {t('auto.components.skills.plugins.detailContributions', 'Contributions: ')}
                    <span className="text-foreground">
                      {record.contributions.length > 0
                        ? record.contributions
                            .map((contribution) => `${contribution.name} (${contribution.kind})`)
                            .join('; ')
                        : t('auto.components.skills.plugins.noContributions', 'None found')}
                    </span>
                  </div>
                </section>
              ))}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mr-auto"
                onClick={copyName}
              >
                {t('auto.components.skills.plugins.copyName', 'Copy name')}
              </Button>
              <Button variant="strong" type="button" size="sm" onClick={onClose}>
                {t('auto.components.skills.plugins.done', 'Done')}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
