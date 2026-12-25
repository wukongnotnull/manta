import React from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { getAutomationTemplates, type AutomationTemplate } from './automation-templates'
import { preloadAutomationsEditorDialog } from '../LazyAutomationsPageEditorDialog'

type AutomationTemplateEmptyStateProps = {
  onOpenCreate: (template?: AutomationTemplate) => void
}

export function AutomationTemplateEmptyState({
  onOpenCreate
}: AutomationTemplateEmptyStateProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="grid gap-2 pt-2">
      <div className="px-1 pb-1 text-sm font-medium">
        {t('auto.components.automations.AutomationsPage.d207ab4c25', 'Start from a template')}
      </div>
      {getAutomationTemplates().map((template) => (
        // oxlint-disable-next-line manta/shared-controls -- template picker tiles are composite cards (category, label, description) with card chrome, not shared buttons.
        <button
          key={template.id}
          type="button"
          onPointerEnter={preloadAutomationsEditorDialog}
          onFocus={preloadAutomationsEditorDialog}
          onClick={() => onOpenCreate(template)}
          className="rounded-[10px] border border-border bg-card px-3.5 py-3 text-left transition-colors hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <div className="text-[11px] font-medium uppercase text-muted-foreground">
            {template.category}
          </div>
          <div className="mt-1 text-sm font-medium">{template.label}</div>
          <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {template.description}
          </div>
        </button>
      ))}
      <Button
        type="button"
        variant="outline"
        className="mt-1 w-full justify-start"
        onPointerEnter={preloadAutomationsEditorDialog}
        onFocus={preloadAutomationsEditorDialog}
        onClick={() => onOpenCreate()}
      >
        <Plus className="size-4" />
        {t('auto.components.automations.AutomationsPage.25060635c6', 'Add new')}
      </Button>
    </div>
  )
}
