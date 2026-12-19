import React from 'react'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import { BotsRowOpenBehaviorProvider } from '@/components/bots/bots-row-open-behavior'
import { BotCreationRevealProvider } from '@/components/bots/bot-creation-reveal'
import {
  botsPageCreationReveal,
  botsPageRowOpenBehavior
} from '@/components/bots-page/bots-page-open-controller'
import { SidebarBotsSplit } from './SidebarBotsSplit'
import { LoadingMarker, SidebarLoadingBoundary } from './SidebarLoadingStatus'

const MainSidebarBotsSection = lazyWithPreload(() =>
  import('@/components/bots/SidebarBotsSectionGate').then((module) => ({
    default: module.SidebarBotsSectionGate
  }))
)

export function sidebarBotsSectionLoaded(): boolean {
  return MainSidebarBotsSection.isLoaded()
}

/** The sidebar's permanent Bots section above Projects. Rows open in the Bots page through the
 *  shared behavior singletons, so the section is the master to the page's detail in every view. */
export function SidebarBotsSectionSlot({
  sidebarOpen,
  projectsCollapsed,
  projectsFirst,
  onOpenBot
}: {
  sidebarOpen: boolean
  projectsCollapsed: boolean
  projectsFirst: boolean
  onOpenBot: () => void
}): React.JSX.Element {
  return (
    <SidebarBotsSplit
      key="bots"
      projectsCollapsed={projectsCollapsed}
      projectsFirst={projectsFirst}
    >
      <SidebarLoadingBoundary section="bots">
        <BotsRowOpenBehaviorProvider value={botsPageRowOpenBehavior}>
          <BotCreationRevealProvider value={botsPageCreationReveal}>
            <MainSidebarBotsSection.WithFallback
              recoveryEnabled={sidebarOpen}
              sidebarOpen={sidebarOpen}
              fallback={<LoadingMarker active={sidebarOpen} />}
              onOpenBot={onOpenBot}
              reorderable
            />
          </BotCreationRevealProvider>
        </BotsRowOpenBehaviorProvider>
      </SidebarLoadingBoundary>
    </SidebarBotsSplit>
  )
}
