import { Copy, Sparkle as Sparkles } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '../../../ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../ui/tooltip'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'

async function handleCopyText(text: string, label: string): Promise<void> {
  try {
    await window.api.ui.writeClipboardText(text)
    toast.success(
      translate('auto.components.settings.BrowserUseExamples.a602d43069', 'Copied {{value0}}.', {
        value0: label
      })
    )
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : translate('auto.components.settings.BrowserUseExamples.5ec620ccc4', 'Failed to copy.')
    )
  }
}

export function BrowserUseExamples(): React.JSX.Element {
  const t = useTranslate()
  const examples = [
    t(
      'settings.content.browserExamplePr',
      'Use Manta CLI to open my GitHub notifications and show the first unread pull request.'
    ),
    t(
      'settings.content.browserExampleBoard',
      'Use Manta CLI to capture the open Linear board and list blocked tasks.'
    ),
    t(
      'settings.content.browserExampleCheckout',
      'Use Manta CLI and my imported cookies to test checkout on the staging site.'
    )
  ]
  return (
    <div className="border-t border-border pt-4">
      <div className="flex items-center gap-2">
        <Sparkles className="size-3.5 text-muted-foreground" />
        <p className="text-sm font-medium">
          {t('auto.components.settings.BrowserUseExamples.2a180694f7', 'Try it — example prompts')}
        </p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {t(
          'auto.components.settings.BrowserUseExamples.c5325e91f6',
          'Paste any of these into Claude Code, Codex, or another agent in a project where the skill is installed.'
        )}
      </p>
      <ul className="mt-3 divide-y divide-border border-t border-border">
        {examples.map((prompt) => (
          <li key={prompt} className="flex items-start gap-2 py-2">
            <p className="min-w-0 flex-1 wrap-anywhere text-settings-detail leading-relaxed text-foreground">
              {t('auto.components.settings.BrowserUseExamples.59722f31b4', '"')}
              {prompt}
              {t('auto.components.settings.BrowserUseExamples.b84807f228', '"')}
            </p>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => void handleCopyText(prompt, 'prompt')}
                  aria-label={t(
                    'auto.components.settings.BrowserUseExamples.1188e56af4',
                    'Copy example prompt'
                  )}
                >
                  <Copy className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left" sideOffset={6}>
                {t('auto.components.settings.BrowserUseExamples.1199258ace', 'Copy')}
              </TooltipContent>
            </Tooltip>
          </li>
        ))}
      </ul>
    </div>
  )
}
