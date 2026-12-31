import { Copy, Sparkle as Sparkles } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '../../../ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../../ui/tooltip'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'

async function copyPrompt(prompt: string): Promise<void> {
  try {
    await window.api.ui.writeClipboardText(prompt)
    toast.success(
      translate('auto.components.settings.MobileEmulatorExamples.2b077b5544', 'Copied prompt.')
    )
  } catch (error) {
    toast.error(
      readIpcErrorDetail(error) ??
        translate(
          'auto.components.settings.MobileEmulatorExamples.1f608e7d60',
          'Failed to copy prompt.'
        )
    )
  }
}

export function MobileEmulatorExamples(): React.JSX.Element {
  const t = useTranslate()
  const examples = [
    t(
      'settings.content.emulatorExampleSetup',
      'Use Manta CLI to sign in with a test account in the active emulator and review onboarding.'
    ),
    t(
      'settings.content.emulatorExampleCheckout',
      'Use Manta CLI to test mobile checkout from search to confirmation and capture any errors.'
    ),
    t(
      'settings.content.emulatorExampleCamera',
      'Use Manta CLI to scan a test QR code in the emulator and verify account linking.'
    )
  ]
  return (
    <div className="py-3">
      <div className="flex items-center gap-2">
        <Sparkles className="size-3.5 text-muted-foreground" />
        <p className="text-sm font-medium">
          {t(
            'auto.components.settings.MobileEmulatorExamples.0820b3f84f',
            'Try it — example prompts'
          )}
        </p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {t(
          'auto.components.settings.MobileEmulatorExamples.4daa95f25a',
          'Paste any of these into Claude Code, Codex, or another agent in a project where the Orca CLI skill is installed.'
        )}
      </p>
      <ul className="mt-3 divide-y divide-border border-t border-border">
        {examples.map((prompt) => (
          <li key={prompt} className="flex items-start gap-2 py-2">
            <p className="flex-1 text-settings-detail leading-relaxed text-foreground">
              {t('auto.components.settings.MobileEmulatorExamples.b525ff2b12', '"')}
              {prompt}
              {t('auto.components.settings.MobileEmulatorExamples.d151e25078', '"')}
            </p>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={t(
                      'auto.components.settings.MobileEmulatorExamples.c12b253997',
                      'Copy example prompt'
                    )}
                    onClick={() => void copyPrompt(prompt)}
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left" sideOffset={6}>
                  {t('auto.components.settings.MobileEmulatorExamples.edf13dd03b', 'Copy')}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </li>
        ))}
      </ul>
    </div>
  )
}
