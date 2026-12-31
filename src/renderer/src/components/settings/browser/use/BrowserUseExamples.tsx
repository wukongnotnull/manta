import { Copy, Question } from '@phosphor-icons/react'
import { useId } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'

export function BrowserUseHelp(): React.JSX.Element {
  const t = useTranslate()
  const title = t('settings.browserUse.helpTitle', 'Browser use help')
  return (
    <Dialog>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              type="button"
              size="icon-xs"
              aria-label={title}
              className="shrink-0 text-muted-foreground"
            >
              <Question className="size-3.5" />
            </Button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent>{title}</TooltipContent>
      </Tooltip>
      <DialogContent scrollable>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {t(
              'auto.components.settings.BrowserUseExamples.c5325e91f6',
              'Paste any of these into Claude Code, Codex, or another agent in a project where the skill is installed.'
            )}
          </DialogDescription>
        </DialogHeader>
        <BrowserUseExamples />
      </DialogContent>
    </Dialog>
  )
}

function BrowserUseExamples(): React.JSX.Element {
  const t = useTranslate()
  const promptId = useId()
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

  async function copyExample(prompt: string): Promise<void> {
    try {
      await window.api.ui.writeClipboardText(prompt)
      toast.success(t('auto.components.issueCopy.promptCopied', 'Prompt copied'))
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t('auto.components.settings.BrowserUseExamples.5ec620ccc4', 'Failed to copy.')
      )
    }
  }
  return (
    <ul
      className="divide-y divide-border"
      aria-label={t(
        'auto.components.settings.BrowserUseExamples.2a180694f7',
        'Try it — example prompts'
      )}
    >
      {examples.map((prompt, index) => (
        <li key={prompt} className="flex items-start gap-2 py-2 last:pb-0">
          <p
            id={`${promptId}-${index}`}
            className="min-w-0 flex-1 select-text wrap-anywhere text-settings-detail leading-relaxed text-foreground"
          >
            {prompt}
          </p>
          <Button
            variant="outline"
            size="xs"
            type="button"
            className="shrink-0"
            aria-describedby={`${promptId}-${index}`}
            onClick={() => void copyExample(prompt)}
            aria-label={t(
              'auto.components.settings.BrowserUseExamples.1188e56af4',
              'Copy example prompt'
            )}
          >
            <Copy className="size-3.5" />
            {t('auto.components.settings.BrowserUseExamples.1199258ace', 'Copy')}
          </Button>
        </li>
      ))}
    </ul>
  )
}
