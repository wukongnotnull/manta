import React, { useEffect, useRef } from 'react'
import { RailPage, RailPageBody } from '@/components/rail-page/RailPage'
import { useIsNarrowerThan } from '@/components/rail-page/use-is-narrower-than'
import { cn } from '@/lib/class-names'
import { SidebarBotsSectionContent } from '@/components/bots/SidebarBotsSectionContent'
import { BotsRowOpenBehaviorProvider } from '@/components/bots/bots-row-open-behavior'
import { BotCreationRevealProvider } from '@/components/bots/bot-creation-reveal'
import { useAppStore } from '@/store'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { selectAppRailVisible } from '@/components/app-rail/app-rail-layout'
import { useBotsPageController } from './use-bots-page-controller'
import { useBotsPageEscape } from './use-bots-page-escape'
import { BotsPageDetail } from './BotsPageDetail'

const noop = (): void => undefined

/** The master list: the sidebar's full Bots section, whose rows the page behavior reroutes in-page. */
function BotsPageMaster({ narrow }: { narrow: boolean }): React.JSX.Element {
  return (
    <aside
      data-bots-page-master=""
      className={cn(
        'flex h-full min-h-0 flex-col',
        narrow
          ? 'min-w-0 flex-1'
          : 'w-70 shrink-0 border-r border-border/60 @max-[60rem]/rail-page:w-65'
      )}
    >
      <div className="bot-sidebar-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto pt-1">
        <SidebarBotsSectionContent onOpenBot={noop} reorderable />
      </div>
    </aside>
  )
}

function BotsPageContent(): React.JSX.Element {
  const controller = useBotsPageController()
  const contentRef = useRef<HTMLDivElement>(null)
  const narrow = useIsNarrowerThan(contentRef, 720)
  // The list lives in the outer sidebar in the traditional wide layout; the page carries it in
  // rail mode, which has no outer sidebar, and in narrow mode's full-width two-level navigation.
  const railVisible = useAppStoreFields(['settings', 'appRailIntroStage'], selectAppRailVisible)
  const masterInPage = narrow || railVisible
  useBotsPageEscape({
    narrow,
    detailEntered: controller.detailEntered,
    leaveDetail: controller.leaveDetail
  })
  const masterVisible = masterInPage && (!narrow || !controller.detailEntered)
  const detailVisible = !narrow || controller.detailEntered

  return (
    <RailPageBody className="flex-row">
      <div ref={contentRef} className="flex min-h-0 min-w-0 flex-1 flex-row">
        <BotsRowOpenBehaviorProvider value={controller.behavior}>
          <BotCreationRevealProvider value={controller.creationReveal}>
            {masterVisible ? <BotsPageMaster narrow={narrow} /> : null}
            {detailVisible ? (
              <BotsPageDetail
                detail={controller.detail}
                narrow={narrow}
                onBack={controller.leaveDetail}
                onRetry={controller.retry}
              />
            ) : null}
          </BotCreationRevealProvider>
        </BotsRowOpenBehaviorProvider>
      </div>
    </RailPageBody>
  )
}

export default function BotsPage(): React.JSX.Element {
  // The traditional layout's list lives in the outer sidebar: a user who hid it must still reach
  // the list. Forced open while the page is mounted, restored to the hidden preference on exit;
  // the hide affordance is suppressed in-view (toggleSidebar). Rail mode lists in-page instead.
  useEffect(() => {
    const state = useAppStore.getState()
    if (selectAppRailVisible(state) || state.sidebarOpen) {
      return
    }
    state.setSidebarOpen(true)
    return () => {
      useAppStore.getState().setSidebarOpen(false)
    }
  }, [])
  return (
    <RailPage data-bots-page="">
      <BotsPageContent />
    </RailPage>
  )
}
