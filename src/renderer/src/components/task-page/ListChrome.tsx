import { RailPageTitleBar } from '@/components/rail-page/RailPageTitle'
import type { TaskPageComposerActionsModel } from './use-task-page-composer-actions'
import { cn } from '@/lib/class-names'
import { TaskPageProviderFilters } from './ProviderFilters'

type Props = { model: TaskPageComposerActionsModel }

export function TaskPageListChrome({ model }: Props): React.JSX.Element {
  return (
    <>
      <RailPageTitleBar />
      {model.taskSource !== 'github' && (
        <div className={cn('flex shrink-0 flex-col', model.taskPageListChromeHidden && 'hidden')}>
          <TaskPageProviderFilters model={model} />
        </div>
      )}
    </>
  )
}
