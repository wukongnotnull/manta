import { useRef, useState } from 'react'
import { toast } from 'sonner'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../../ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../ui/tooltip'
import { getRepoLucideIconOptions } from '../../../repo/repo-icon'

const COLUMNS = 5

export function RepositoryIconPicker({
  repo,
  updateRepo,
  onClose
}: {
  repo: Repo
  updateRepo: (repoId: string, updates: Pick<Repo, 'repoIcon'>) => void | Promise<boolean>
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const options = getRepoLucideIconOptions()
  const selected = repo.repoIcon?.type === 'lucide' ? repo.repoIcon.name : null
  const [tabStop, setTabStop] = useState(() =>
    Math.max(
      0,
      options.findIndex((option) => option.name === selected)
    )
  )
  const pick = async (name: string): Promise<void> => {
    onClose()
    if (name === selected) {
      return
    }
    const saved = await updateRepo(repo.id, { repoIcon: { type: 'lucide', name } })
    if (saved === false) {
      toast.error(t('settings.project.iconSaveFailed', 'Could not save the project icon.'))
    }
  }

  return (
    <div
      role="group"
      aria-label={t('auto.components.settings.RepositoryIconPicker.43bf3709dd', 'Project icon')}
      className="grid grid-cols-5 gap-1"
    >
      {options.map((option, index) => (
        <Tooltip key={option.name}>
          <TooltipTrigger asChild>
            <Button
              ref={(node) => {
                buttons.current[index] = node
              }}
              type="button"
              variant="ghost"
              size="icon"
              className="w-full"
              aria-label={option.label}
              aria-pressed={selected === option.name}
              tabIndex={index === tabStop ? 0 : -1}
              onFocus={() => setTabStop(index)}
              onClick={() => void pick(option.name)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  event.stopPropagation()
                  onClose()
                  return
                }
                const next = {
                  ArrowLeft: index - 1,
                  ArrowRight: index + 1,
                  ArrowUp: index - COLUMNS,
                  ArrowDown: index + COLUMNS,
                  Home: 0,
                  End: options.length - 1
                }[event.key]
                if (next !== undefined) {
                  event.preventDefault()
                  event.stopPropagation()
                  buttons.current[next]?.focus()
                }
              }}
            >
              <option.icon className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4}>
            {option.label}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}
