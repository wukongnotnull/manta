import type { TaskPageComposerActionsModel } from './use-task-page-composer-actions'
import { cn } from '@/lib/class-names'
import { TaskPageProviderFilters } from './ProviderFilters'

type Props = { model: TaskPageComposerActionsModel }

export function TaskPageListChrome({ model }: Props): React.JSX.Element {
  if (model.taskSource === 'github') {
    return (
      <div aria-hidden className="h-(--app-header-height) shrink-0 [-webkit-app-region:drag]" />
    )
  }
  return (
    <div className={cn('flex shrink-0 flex-col', model.taskPageListChromeHidden && 'hidden')}>
      <TaskPageProviderFilters model={model} />
    </div>
  )
}
