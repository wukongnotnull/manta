import { X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { SkillDeleteResult } from '../../../../../shared/skills/deletion/skill-delete-contract'
import { skillDeleteResultLines } from './skill-delete-copy'

/** Keep grouped delete failures visible until acted on; a transient toast would lose actionable details. */
export function SkillDeleteResultBand({
  result,
  onDismiss
}: {
  result: SkillDeleteResult
  onDismiss: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const lines = skillDeleteResultLines(result.skills, t)
  if (lines.length === 0) {
    return null
  }
  return (
    <div className="mb-3 rounded-lg border border-border bg-muted/40">
      <div className="flex items-start gap-2 px-3 py-2" role="status">
        <ul className="min-w-0 flex-1 space-y-0.5 text-xs text-muted-foreground">
          {lines.map((line) => (
            <li key={line.key} className="truncate">
              {line.label}
            </li>
          ))}
        </ul>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onDismiss}
          aria-label={t('auto.components.skills.SkillDelete.dismissResults', 'Dismiss')}
        >
          <X />
        </Button>
      </div>
    </div>
  )
}
