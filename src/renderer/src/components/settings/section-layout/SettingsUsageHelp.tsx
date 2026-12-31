import { Copy, Question } from '@phosphor-icons/react'
import { type ReactNode, useId, useState } from 'react'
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
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import { useSettingsTargetReveal } from './settings-target-highlight'

export function SettingsUsageHelp({
  id,
  title,
  description,
  children
}: {
  id: string
  title: string
  description: string
  children: ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const revealRef = useSettingsTargetReveal<HTMLButtonElement>(() => setOpen(true))
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button
              id={id}
              ref={revealRef}
              variant="ghost-muted"
              type="button"
              size="icon-xs"
              aria-label={title}
              className="shrink-0"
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
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

type UsageExample = {
  title?: string
  prompt: string
  slashCommand?: string
}

function ExampleText({ prompt, slashCommand }: UsageExample): React.JSX.Element {
  const start = slashCommand ? prompt.indexOf(slashCommand) : -1
  if (!slashCommand || start < 0) {
    return <>{prompt}</>
  }
  return (
    <>
      {prompt.slice(0, start)}
      <strong className="font-semibold">{slashCommand}</strong>
      {prompt.slice(start + slashCommand.length)}
    </>
  )
}

export function SettingsExampleList({
  examples,
  command = false,
  label,
  slashCommand
}: {
  examples: readonly UsageExample[]
  command?: boolean
  label?: string
  slashCommand?: string
}): React.JSX.Element {
  const t = useTranslate()
  const promptId = useId()
  async function copyExample(prompt: string): Promise<void> {
    try {
      await window.api.ui.writeClipboardText(prompt)
      toast.success(
        command
          ? t('agentCliUpdate.commandCopied', 'Command copied')
          : t('auto.components.issueCopy.promptCopied', 'Prompt copied')
      )
    } catch (error) {
      toast.error(
        readIpcErrorDetail(error) ??
          t('auto.components.settings.BrowserUseExamples.5ec620ccc4', 'Failed to copy.')
      )
    }
  }
  return (
    <ul
      className="divide-y divide-border"
      aria-label={
        label ??
        t('auto.components.settings.BrowserUseExamples.2a180694f7', 'Try it — example prompts')
      }
    >
      {examples.map(({ prompt, title, slashCommand: exampleCommand }, index) => (
        <li key={prompt} className="flex items-start gap-2 py-2 last:pb-0">
          <div
            id={`${promptId}-${index}`}
            className="min-w-0 flex-1 select-text wrap-anywhere text-settings-detail leading-relaxed text-foreground"
          >
            {title ? <p className="mb-1 font-medium">{title}</p> : null}
            {command ? (
              <code className="font-mono">{prompt}</code>
            ) : (
              <p>
                <ExampleText prompt={prompt} slashCommand={exampleCommand ?? slashCommand} />
              </p>
            )}
          </div>
          <Button
            variant="outline"
            size="xs"
            type="button"
            className="shrink-0"
            aria-describedby={`${promptId}-${index}`}
            onClick={() => void copyExample(prompt)}
            aria-label={
              command
                ? t('settings.help.copyCommand', 'Copy command')
                : t('auto.components.settings.BrowserUseExamples.1188e56af4', 'Copy example prompt')
            }
          >
            <Copy className="size-3.5" />
            {t('auto.components.settings.BrowserUseExamples.1199258ace', 'Copy')}
          </Button>
        </li>
      ))}
    </ul>
  )
}
