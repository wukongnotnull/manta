import { useMemo, useRef, useState } from 'react'
import { Check, MagnifyingGlass as Search } from '@phosphor-icons/react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { SUPPORTED_UI_LOCALES } from '../../../../shared/i18n/ui-locale'
import { UI_LANGUAGE_SYSTEM, type BuiltInUiLanguage } from '../../../../shared/i18n/ui-language'
import { getUiLanguageNativeLabel } from '@/i18n/supported-languages'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { languageNames } from './language-pack-options'
import { useSystemLanguageNativeName } from './use-current-ui-language-name'
import { useUiLanguageSelection } from './use-ui-language-selection'

type LanguageGridOption = {
  value: BuiltInUiLanguage
  /** In its own script, e.g. "中文（简体）". */
  name: string
  nameLang?: string
  /** Muted second line: the English name, or what System resolves to. */
  hint?: string
  hintLang?: string
}

// Static per locale, so sorted once at module load: System is pinned first at render instead.
const BUILT_IN_OPTIONS: LanguageGridOption[] = SUPPORTED_UI_LOCALES.map((locale) => {
  const native = getUiLanguageNativeLabel(locale)
  const english = languageNames(locale).english
  return {
    value: locale,
    name: native,
    nameLang: locale,
    hint: english === native ? undefined : english,
    hintLang: 'en'
  }
}).sort((a, b) => (a.hint ?? a.name).localeCompare(b.hint ?? b.name))

function optionMatches(option: LanguageGridOption, needle: string): boolean {
  return [option.name, option.hint ?? '', option.value]
    .join(' ')
    .toLocaleLowerCase()
    .includes(needle)
}

/**
 * The help menu's language dialog: a searchable grid of the built-in languages, after the
 * prototype. Community packs stay in Settings → Appearance; picking any row switches and closes.
 */
export function LanguageGridDialog({
  open,
  onOpenChange,
  returnFocus
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The control to refocus on close, usually whatever opened the dialog. */
  returnFocus?: () => HTMLElement | null
}): React.JSX.Element {
  const t = useTranslate()
  const [query, setQuery] = useState('')
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])
  const current = useAppStoreKey('settings', (settings) => settings?.uiLanguage ?? null)
  const systemName = useSystemLanguageNativeName()
  const close = (): void => onOpenChange(false)
  const { selecting, error, choose } = useUiLanguageSelection({
    onboarding: false,
    onClose: close,
    disabled: false
  })
  const busy = selecting !== null

  const title = t('auto.components.languages.LanguageGridDialog.3f8b2c91a4', 'Choose your language')
  const systemLabel = t('settings.appearance.language.system', 'System')
  const options = useMemo(() => {
    const all: LanguageGridOption[] = [
      { value: UI_LANGUAGE_SYSTEM, name: systemLabel, hint: systemName },
      ...BUILT_IN_OPTIONS
    ]
    const needle = query.trim().toLocaleLowerCase()
    return needle ? all.filter((option) => optionMatches(option, needle)) : all
  }, [query, systemLabel, systemName])

  const select = (option: LanguageGridOption): void => {
    void choose(option.value, option.name)
  }

  const focusOption = (index: number): void => {
    if (options.length === 0) {
      return
    }
    const normalized = ((index % options.length) + options.length) % options.length
    optionRefs.current[normalized]?.focus()
  }

  const focusInitialOption = (): void => {
    const selectedIndex = options.findIndex((option) => option.value === current)
    focusOption(Math.max(selectedIndex, 0))
  }

  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ): void => {
    const grid = event.currentTarget.parentElement
    const columnCount = grid
      ? Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length)
      : 1
    const movement: Record<string, number> = {
      ArrowUp: -columnCount,
      ArrowDown: columnCount,
      ArrowLeft: -1,
      ArrowRight: 1
    }
    if (event.key in movement) {
      event.preventDefault()
      focusOption(index + movement[event.key])
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      focusOption(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      focusOption(options.length - 1)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setQuery('')
        }
        onOpenChange(next)
      }}
    >
      <DialogContent
        surface="panel"
        className="flex max-h-[calc(100dvh-3rem)] flex-col overflow-hidden sm:max-w-[640px]"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          // Match the prototype's focusDialogOnOpen so the search box isn't highlighted on open.
          if (event.currentTarget instanceof HTMLElement) {
            event.currentTarget.focus({ preventScroll: true })
          }
        }}
        onCloseAutoFocus={(event) => {
          const target = returnFocus?.()
          if (!event.defaultPrevented && target?.isConnected) {
            event.preventDefault()
            target.focus({ preventScroll: true })
          }
        }}
      >
        <div className="flex flex-col gap-1.5 px-5 pt-5 pr-12 pb-4">
          <DialogTitle>{title}</DialogTitle>
        </div>
        <div className="flex flex-col gap-3 px-5 pb-2">
          {/* Why a drawn field: the leading icon sits inside the field, so the input is the embedded text run. */}
          <div className="flex h-9 items-center gap-2 rounded-lg border border-transparent bg-control-field has-[:focus-visible]:shadow-control-focus px-3 transition-shadow">
            <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <Input
              surface="embedded"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  focusInitialOption()
                }
              }}
              aria-label={t('languages.search', 'Search languages')}
              placeholder={t('languages.searchPlaceholder', 'Search languages')}
            />
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto scrollbar-sleek px-5 pt-1 pb-5">
          {options.length === 0 && (
            <p role="status" className="py-2 text-sm text-muted-foreground">
              {t('languages.noMatches', 'No languages match “{{query}}”.', { query: query.trim() })}
            </p>
          )}
          <div
            role="radiogroup"
            aria-label={title}
            className="grid grid-cols-1 gap-1.5 min-[380px]:grid-cols-2 min-[560px]:grid-cols-3"
          >
            {options.map((option, index) => {
              const selected = option.value === current
              const rowBusy = selecting === option.value
              return (
                // oxlint-disable-next-line manta/shared-controls -- language options are role=radio cards in a radiogroup grid, a composite picker tile no shared button covers.
                <button
                  key={option.value}
                  ref={(node) => {
                    optionRefs.current[index] = node
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-busy={rowBusy || undefined}
                  aria-disabled={busy || undefined}
                  onClick={busy ? undefined : () => select(option)}
                  onKeyDown={(event) => handleOptionKeyDown(event, index)}
                  className={cn(
                    'flex min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left outline-none transition-colors',
                    'focus-visible:shadow-control-focus',
                    selected ? 'bg-accent/50' : busy ? 'cursor-default' : 'hover:bg-accent/60'
                  )}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span
                      className="truncate text-[13.5px] font-medium text-foreground"
                      lang={option.nameLang}
                    >
                      {option.name}
                    </span>
                    {option.hint ? (
                      <span
                        className="truncate text-xs text-muted-foreground"
                        lang={option.hintLang}
                      >
                        {option.hint}
                      </span>
                    ) : null}
                  </span>
                  {rowBusy ? (
                    <LoadingSpinner className="size-4 shrink-0" />
                  ) : (
                    <Check
                      aria-hidden="true"
                      className={cn(
                        'size-4 shrink-0 text-foreground',
                        selected ? 'visible' : 'invisible'
                      )}
                    />
                  )}
                </button>
              )
            })}
          </div>
          {error ? (
            <p role="alert" className="pt-2 text-xs text-destructive">
              {error}
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
