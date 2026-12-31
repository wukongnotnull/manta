import { useRef } from 'react'
import { MagnifyingGlass, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'

export function AgentCatalogSearch({
  query,
  onChange
}: {
  query: string
  onChange: (query: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const input = useRef<HTMLInputElement>(null)
  const label = t('agentPicker.searchAgents', 'Search agents…')
  return (
    <div className="relative">
      <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-control-placeholder" />
      <Input
        ref={input}
        role="searchbox"
        variant="sidebarSearchModal"
        inset="leadingIcon"
        adornment={query ? 'clearButton' : 'none'}
        aria-label={label}
        placeholder={label}
        value={query}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && query && !isImeOwnedKeyboardEvent(event)) {
            event.preventDefault()
            onChange('')
          }
        }}
      />
      {query && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={t('settings.search.clear', 'Clear search')}
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onChange('')
            input.current?.focus()
          }}
        >
          <X />
        </Button>
      )}
    </div>
  )
}
