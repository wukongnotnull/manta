import { useDeferredValue, useMemo } from 'react'
import { Check } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { uiNumberFormat } from '@/i18n/ui-intl-formatters'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { countMarkdownStats } from './markdown-word-count'

const INTEGER_FORMAT: Intl.NumberFormatOptions = {}

export function MarkdownWordCountBar({
  content,
  isDirty = false,
  isUntitled = false
}: {
  content: string
  isDirty?: boolean
  isUntitled?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const deferredContent = useDeferredValue(content)
  const stats = useMemo(() => countMarkdownStats(deferredContent), [deferredContent])
  const numberFormat = uiNumberFormat(INTEGER_FORMAT)
  const globalAutoSave = useAppStoreKey('settings', (settings) => settings?.editorAutoSave === true)
  const markdownAutoSave = useAppStoreKey(
    'settings',
    (settings) => settings?.markdownAutoSave !== false
  )
  const updateSettings = appStoreActions.updateSettings
  const autoSaveEnabled = globalAutoSave || markdownAutoSave

  const handleToggleAutoSave = (): void => {
    if (autoSaveEnabled) {
      void updateSettings({
        markdownAutoSave: false,
        ...(globalAutoSave ? { editorAutoSave: false } : {})
      })
      return
    }
    void updateSettings({ markdownAutoSave: true })
  }

  return (
    <div
      className="flex h-7 shrink-0 select-none items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-3 text-[11px] tabular-nums text-muted-foreground"
      data-testid="markdown-word-count-bar"
    >
      <div className="flex items-center gap-2">
        {!isUntitled ? (
          <button
            type="button"
            onClick={handleToggleAutoSave}
            aria-pressed={autoSaveEnabled}
            className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
            title={t(
              'editor.markdown.autoSave.toggleTooltip',
              'Toggle automatic saving for Markdown files'
            )}
          >
            {autoSaveEnabled ? (
              isDirty ? (
                <>
                  <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                  <span>{t('editor.markdown.autoSave.saving', 'Auto-save · Saving…')}</span>
                </>
              ) : (
                <>
                  <Check className="size-3 text-muted-foreground/80" aria-hidden="true" />
                  <span>{t('editor.markdown.autoSave.saved', 'Auto-save · Saved')}</span>
                </>
              )
            ) : (
              <span>{t('editor.markdown.autoSave.off', 'Auto-save: Off')}</span>
            )}
          </button>
        ) : null}
      </div>
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-3 cursor-default">
              <span>
                {t('editor.markdown.wordCount.words', '{{count}} words', {
                  count: stats.words
                })}
              </span>
              <span>
                {t('editor.markdown.wordCount.characters', '{{count}} chars', {
                  count: stats.characters
                })}
              </span>
              <span>
                {t('editor.markdown.wordCount.lines', '{{count}} lines', {
                  count: stats.lines
                })}
              </span>
              {stats.readingMinutes > 0 ? (
                <span>
                  {t('editor.markdown.wordCount.readingTime', '~{{minutes}} min read', {
                    minutes: stats.readingMinutes
                  })}
                </span>
              ) : null}
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" align="end" sideOffset={6}>
            <div className="flex flex-col gap-0.5 tabular-nums">
              <div>
                {t(
                  'editor.markdown.wordCount.tooltipWords',
                  'Words: {{total}} (CJK {{cjk}} · Latin {{latin}})',
                  {
                    total: numberFormat.format(stats.words),
                    cjk: numberFormat.format(stats.cjkCharacters),
                    latin: numberFormat.format(stats.latinWords)
                  }
                )}
              </div>
              <div>
                {t(
                  'editor.markdown.wordCount.tooltipChars',
                  'Characters: {{noSpaces}} (with spaces: {{withSpaces}})',
                  {
                    noSpaces: numberFormat.format(stats.characters),
                    withSpaces: numberFormat.format(stats.charactersWithSpaces)
                  }
                )}
              </div>
              <div>
                {t('editor.markdown.wordCount.tooltipLines', 'Lines: {{lines}}', {
                  lines: numberFormat.format(stats.lines)
                })}
              </div>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}
