import { Button } from '@/components/ui/button'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import React, { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/class-names'
import { useRepoLabelsBySlug } from '@/lib/work-items/github/useGitHubSlugMetadata'
import { useTranslate } from '@/i18n/use-translate'

export function LabelsEditor({
  owner,
  repo,
  host,
  selected,
  disabled,
  sourceTarget,
  onChange
}: {
  owner: string
  repo: string
  host?: string
  selected: string[]
  disabled?: boolean
  sourceTarget: RuntimeClientTarget
  onChange: (add: string[], remove: string[]) => void | Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const metadata = useRepoLabelsBySlug(open ? owner : null, open ? repo : null, sourceTarget, host)
  return (
    <Popover open={open} onOpenChange={(o) => !disabled && setOpen(o)}>
      <PopoverTrigger asChild>
        <Button type="button" disabled={disabled} variant="combobox" size="xs">
          {t('auto.components.github.project.slug.dialog.LabelsEditor.a7b182fcda', 'Labels:')}
          {selected.length === 0
            ? t('auto.components.github.project.slug.dialog.LabelsEditor.1a5366b5be', 'none')
            : selected.join(', ')}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64" wheelScroll>
        <div className="popover-scroll-content scrollbar-sleek p-1">
          {metadata.loading ? (
            <div className="px-2 py-1 text-xs text-muted-foreground">
              {t('auto.components.github.project.slug.dialog.LabelsEditor.34dd57d6c8', 'Loading…')}
            </div>
          ) : (
            metadata.data.map((name) => {
              const isOn = selected.includes(name)
              return (
                <Button
                  key={name}
                  type="button"
                  variant="picker-item"
                  size="picker-item"
                  onClick={() => {
                    if (isOn) {
                      void onChange([], [name])
                    } else {
                      void onChange([name], [])
                    }
                  }}
                >
                  <span
                    className={cn(
                      'inline-block size-2 rounded-full',
                      isOn ? 'bg-primary' : 'bg-muted-foreground/40'
                    )}
                  />
                  {name}
                </Button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
