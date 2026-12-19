import React from 'react'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { SidebarBotsSectionContent } from '@/components/bots/SidebarBotsSectionContent'
import { BotsRowOpenBehaviorProvider } from '@/components/bots/bots-row-open-behavior'
import { BotCreationRevealProvider } from '@/components/bots/bot-creation-reveal'
import {
  botsPageCreationReveal,
  botsPageRowOpenBehavior
} from '@/components/bots-page/bots-page-open-controller'

const noop = (): void => undefined

/** The sidebar while the Bots view is active: the project list area swaps to the full bots list,
 *  whose rows open in-page through the shared page controller. The close row is the explicit exit
 *  next to clicking the active Bots nav row. */
export function SidebarBotsViewSwap(): React.JSX.Element {
  const t = useTranslate()
  return (
    <div data-bots-sidebar-swap="" className="flex min-h-0 flex-1 flex-col">
      <Button
        type="button"
        variant="ghost-muted"
        size="sm"
        onClick={() => appStoreActions.closeBotsPage()}
        className="mx-2.5 mt-1 shrink-0 justify-start self-start"
      >
        <ChevronLeft className="size-3.5" strokeWidth={2} />
        {t('bots.page.exitBack', 'Back')}
      </Button>
      <div className="bot-sidebar-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto pt-1">
        <BotsRowOpenBehaviorProvider value={botsPageRowOpenBehavior}>
          <BotCreationRevealProvider value={botsPageCreationReveal}>
            <SidebarBotsSectionContent onOpenBot={noop} reorderable />
          </BotCreationRevealProvider>
        </BotsRowOpenBehaviorProvider>
      </div>
    </div>
  )
}
