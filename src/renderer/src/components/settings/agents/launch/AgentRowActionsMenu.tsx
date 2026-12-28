import { ArrowSquareOut as ExternalLink, DotsThree as MoreHorizontal } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLinkFromAnchor } from '@/lib/browser/navigation/app-http-link-open'
import { Button } from '../../../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '../../../ui/dropdown-menu'

export function AgentRowActionsMenu({
  label,
  homepageUrl,
  isDetected
}: {
  label: string
  homepageUrl: string
  isDetected: boolean
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="muted-field-icon"
          size="icon-xs"
          aria-label={t('settings.agents.agentActions', '{{agent}} actions', {
            agent: label
          })}
          className="opacity-0 transition-opacity group-hover/agent-row:opacity-100 group-focus-within/agent-row:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <MoreHorizontal className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem asChild>
          <a
            href={homepageUrl}
            target="_blank"
            onClick={openAppHttpLinkFromAnchor}
            rel="noopener noreferrer"
          >
            {isDetected
              ? t('auto.components.settings.AgentsPane.fe4d630c94', 'Docs')
              : t('auto.components.settings.AgentsPane.f95b5c79b8', 'Install')}
            <ExternalLink className="ml-auto size-3" />
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
