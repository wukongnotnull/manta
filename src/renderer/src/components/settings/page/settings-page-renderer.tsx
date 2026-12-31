import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { SidebarSimple as PanelLeft } from '@phosphor-icons/react'
import { restoreFocusOnClose } from '@/lib/overlay-interaction/overlay-focus-ownership'
import { useAppStore } from '@/store'
import { Sheet, SheetContent, SheetTitle } from '../../ui/sheet'
import { Button } from '../../ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs'
import type { SettingsPageRow } from '../navigation/settings-pages'
import { SelectDropDownProvider } from '../../ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../ui/tooltip'

import {
  SettingsHeader,
  SettingsContentHeading,
  type SettingsContentHeadingProps
} from '../navigation/SettingsHeader'
import { getGeneralSubPageTitle } from '../general/general-sub-pages'
import { getProjectSubPageTitle } from '../repository/project/ProjectSettingsHub'
import {
  SettingsPageProvider,
  ActiveSettingsSectionProvider
} from '../section-layout/SettingsSection'
import { SettingsContentScrollElementProvider } from './settings-content-scroll-element'
import { SettingsSidebar } from '../navigation/SettingsSidebar'
import { cn } from '@/lib/class-names'
import { MODAL_SCRIM_CLASS, MODAL_SURFACE_CLASS } from '@/components/ui/modal-surface'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsInteractionController } from './use-settings-interaction-controller'
import { getSettingsHostServerName, type SettingsRenderContext } from './settings-render-context'
import { PickedSettingsHostProvider } from '../host-scope/setting-scope-label'
import {
  LazyActiveSettingsSections,
  preloadSettingsSectionGroup
} from './settings-lazy-section-groups'
import { botIdFromSettingsSectionId } from '../bots/bot-settings-section-ids'
import { renderSettingsHeaderHostPicker } from './settings-header-host-picker'

const SETTINGS_BACKDROP_STYLE: React.CSSProperties & { WebkitAppRegion: string } = {
  WebkitAppRegion: 'no-drag'
}

export function renderSettingsLoading(
  interactions: SettingsInteractionController,
  t: Translate = translate
): React.JSX.Element {
  const modal = (
    <SettingsBackdrop onClose={() => void interactions.closeSettingsPageWithPromptGuard()}>
      <div
        ref={interactions.setSettingsRootNode}
        data-settings-modal=""
        role="dialog"
        aria-modal="true"
        aria-label={t('settings.breadcrumb.settings', 'Settings')}
        className={cn(
          'settings-view-shell flex h-[min(696px,calc(100dvh-90px))] max-h-full w-full max-w-[1024px] flex-col overflow-hidden',
          MODAL_SURFACE_CLASS
        )}
      >
        <SettingsHeader onClose={interactions.closeSettingsPageWithPromptGuard} />
        <div className="flex flex-1 items-center justify-center text-muted-foreground">
          {t('auto.components.settings.Settings.c7ad095d96', 'Loading settings...')}
        </div>
      </div>
    </SettingsBackdrop>
  )
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal
}

function SettingsNavigation({
  context,
  browseLabel
}: {
  context: SettingsRenderContext
  browseLabel: string
}): React.JSX.Element {
  const { model, interactions, navigation, actions, view } = context
  const { compact, navigationOpen, setNavigationOpen, browseButtonRef, searchInputRef } =
    interactions
  const closeNavigation = (): void => {
    if (compact) {
      setNavigationOpen(false)
      model.setSettingsSearchQuery('')
    }
  }
  const sidebar = (
    <SettingsSidebar
      modal
      settings={model.settings}
      activeSectionId={model.activeSectionId}
      activeCheckout={view.activeCheckout}
      revealRequestTick={model.pendingNavRequestTick}
      pageGroups={view.pageNavGroups}
      pageRows={view.pageRows}
      repoSections={view.repoNavSections}
      projectTree={view.projectTree}
      searchCandidates={navigation.searchCandidates}
      searchInputRef={interactions.searchInputRef}
      // Deep-linked panes/modals own focus; plain entry focuses search.
      inSheet={compact}
      searchAutoFocus={
        !compact &&
        interactions.contentScrollElement === null &&
        model.settingsNavigationTarget == null
      }
      onBack={interactions.closeSettingsPageWithPromptGuard}
      onSkipToContent={compact ? undefined : () => interactions.contentScrollElement?.focus()}
      onSelectSection={(id, checkout) => {
        closeNavigation()
        void actions.scrollToSection(id, checkout)
      }}
      onPreloadSection={preloadSettingsSectionGroup}
      onOpenSearchResult={(result) => {
        closeNavigation()
        void actions.openSettingsSearchResult(result)
      }}
    />
  )
  return compact ? (
    <Sheet
      open={navigationOpen}
      onOpenChange={(open) => (open ? setNavigationOpen(true) : closeNavigation())}
    >
      <SheetContent
        side="left"
        aria-describedby={undefined}
        className="top-(--app-header-height) h-auto w-72 max-w-full"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          searchInputRef.current?.focus()
          searchInputRef.current?.select()
        }}
        onCloseAutoFocus={(event) =>
          restoreFocusOnClose(event, () => browseButtonRef.current?.focus())
        }
        onEscapeKeyDown={(event) => {
          if (useAppStore.getState().settingsSearchInputQuery) {
            event.preventDefault()
            model.setSettingsSearchQuery('')
            searchInputRef.current?.focus()
          }
        }}
      >
        <SheetTitle className="sr-only">{browseLabel}</SheetTitle>
        {sidebar}
      </SheetContent>
    </Sheet>
  ) : (
    sidebar
  )
}

function SettingsBackdrop({
  onClose,
  children
}: {
  onClose: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const suppressNextClickRef = useRef(false)
  return (
    <div
      className={cn(
        // Match Dialog/Sheet (z-50) so Popover (z-[60]) and Select/Menu (z-[70]) stack above Settings.
        'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 motion-safe:animate-in motion-safe:fade-in-0 duration-150',
        MODAL_SCRIM_CLASS
      )}
      style={SETTINGS_BACKDROP_STYLE}
      onPointerDownCapture={(event) => {
        suppressNextClickRef.current =
          event.target !== event.currentTarget ||
          document.querySelector('[data-slot="popover-content"][data-state="open"]') !== null
      }}
      onClick={(event) => {
        const suppressed = suppressNextClickRef.current
        suppressNextClickRef.current = false
        if (!suppressed && event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      {children}
    </div>
  )
}

function SettingsPageTabs({
  page,
  activeId
}: {
  page: SettingsPageRow
  activeId: string
}): React.JSX.Element {
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const tabList = list.current
    const viewport = tabList?.parentElement
    if (!tabList || !viewport) {
      return
    }
    const revealTab = (): void => {
      if (viewport.scrollWidth > viewport.clientWidth) {
        tabList
          .querySelector('[aria-selected="true"]')
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
    }
    revealTab()
    const resize = new ResizeObserver(revealTab)
    resize.observe(viewport)
    resize.observe(tabList)
    return () => resize.disconnect()
  }, [activeId])

  return (
    <div className="mx-5 shrink-0 overflow-x-auto scrollbar-sleek pt-5 sm:mx-7">
      <TabsList
        ref={list}
        aria-label={page.title}
        size="sm"
        className="grid w-max grid-flow-col auto-cols-fr"
      >
        {page.members.map(({ id, title, tabTitle }) => (
          <TabsTrigger
            key={id}
            value={id}
            className={
              page.members.length > 4
                ? 'max-sm:group-data-[variant=default]/tabs-list:px-1'
                : 'max-sm:group-data-[variant=default]/tabs-list:px-1.5'
            }
            onPointerEnter={() => preloadSettingsSectionGroup(id)}
          >
            {tabTitle ?? title}
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  )
}

function getSettingsContentHeading(
  { model, actions, navigation, view, interactions }: SettingsRenderContext,
  t: Translate
): SettingsContentHeadingProps | undefined {
  const id = model.activeSectionId
  if (botIdFromSettingsSectionId(id) !== null) {
    return undefined
  }
  const title =
    view.activePageRow?.title ?? navigation.navSections.find((section) => section.id === id)?.title
  const backToPage = () =>
    t('settings.breadcrumb.back', 'Back to {{label}}', {
      label: title ?? t('settings.breadcrumb.settings', 'Settings')
    })
  if (id === 'general' && model.generalSubPage) {
    return {
      title: getGeneralSubPageTitle(model.generalSubPage, t),
      back: { label: backToPage(), onBack: () => void actions.scrollToSection('general') }
    }
  }
  if (id === 'mcp-servers' && model.mcpServerSubPage) {
    return {
      title: model.mcpServerSubPage.title,
      back: {
        label: t('settings.mcpServers.backToList', 'Back to MCP servers'),
        onBack: () => model.setMcpServerSubPage(null)
      }
    }
  }
  if (id.startsWith('repo-') && model.projectSubPage && !model.settingsSearchQuery.trim()) {
    return {
      title: getProjectSubPageTitle(model.projectSubPage, t),
      back: { label: backToPage(), onBack: () => model.setProjectSubPage(null) }
    }
  }
  return interactions.compact && title ? { title } : undefined
}

export function renderSettingsPage(
  context: SettingsRenderContext,
  t: Translate = translate
): React.JSX.Element {
  const { model, interactions, navigation, actions, view } = context
  const { compact, navigationOpen, setNavigationOpen, browseButtonRef } = interactions
  const heading = getSettingsContentHeading(context, t)
  const tabPage =
    view.activePageRow && view.activePageRow.members.length > 1 && !heading?.back
      ? view.activePageRow
      : null
  const browseLabel = t('settings.navigation.browse', 'Browse settings')
  const modal = (
    <SettingsBackdrop onClose={() => void interactions.closeSettingsPageWithPromptGuard()}>
      <div
        ref={interactions.setSettingsRootNode}
        data-settings-modal=""
        role="dialog"
        aria-modal="true"
        aria-label={t('settings.breadcrumb.settings', 'Settings')}
        className={cn(
          'settings-view-shell flex h-[min(696px,calc(100dvh-90px))] max-h-full w-full max-w-[1024px] flex-col overflow-hidden',
          MODAL_SURFACE_CLASS
        )}
      >
        <SettingsHeader
          navigationToggle={
            compact ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    ref={browseButtonRef}
                    variant="ghost"
                    size="icon-sm"
                    aria-label={browseLabel}
                    aria-haspopup="dialog"
                    aria-expanded={navigationOpen}
                    onClick={() => setNavigationOpen(true)}
                  >
                    <PanelLeft />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{browseLabel}</TooltipContent>
              </Tooltip>
            ) : null
          }
          onClose={interactions.closeSettingsPageWithPromptGuard}
          hostPicker={renderSettingsHeaderHostPicker(context)}
        />
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <SettingsNavigation context={context} browseLabel={browseLabel} />

          <Tabs
            value={model.activeSectionId}
            onValueChange={(id) => void actions.scrollToSection(id)}
            className="min-h-0 min-w-0 flex-1 gap-0 bg-transparent text-foreground"
          >
            {heading ? (
              <div className="shrink-0 px-5 pt-5 sm:px-7">
                <SettingsContentHeading {...heading} />
              </div>
            ) : null}
            {tabPage ? <SettingsPageTabs page={tabPage} activeId={model.activeSectionId} /> : null}
            <TabsContent
              value={model.activeSectionId}
              {...(tabPage
                ? {}
                : {
                    role: 'region',
                    'aria-label': view.activePageRow?.title,
                    'aria-labelledby': undefined
                  })}
              ref={interactions.setContentScrollNode}
              data-settings-active-section={model.activeSectionId}
              tabIndex={-1}
              className={cn(
                'min-h-0 flex-1 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                // Why a stable gutter: pages that start or stop scrolling must not shift sideways.
                view.isFocusedShortcutsPane
                  ? 'overflow-hidden'
                  : 'settings-content-scroll overflow-y-auto scrollbar-sleek [scrollbar-gutter:stable]'
              )}
            >
              <div
                className={cn(
                  'mx-auto flex w-full max-w-none flex-col px-5 py-5 sm:px-7',
                  'gap-6',
                  view.isFocusedShortcutsPane ? 'h-full pb-6' : 'pb-12'
                )}
              >
                {navigation.visibleNavSections.length === 0 ? (
                  <div className="flex min-h-48 items-center justify-center p-6 text-center text-sm wrap-anywhere text-muted-foreground">
                    {t(
                      'auto.components.settings.Settings.noSettingsFoundForQuery',
                      'No settings found for "{{value0}}"',
                      { value0: model.settingsSearchQuery.trim() }
                    )}
                  </div>
                ) : (
                  <SettingsContentScrollElementProvider value={interactions.contentScrollElement}>
                    <ActiveSettingsSectionProvider value={model.activeSectionId}>
                      <SettingsPageProvider value={true}>
                        <PickedSettingsHostProvider
                          value={model.isWebClient ? null : getSettingsHostServerName(model, t)}
                        >
                          <SelectDropDownProvider>
                            <LazyActiveSettingsSections context={context} t={t} />
                          </SelectDropDownProvider>
                        </PickedSettingsHostProvider>
                      </SettingsPageProvider>
                    </ActiveSettingsSectionProvider>
                  </SettingsContentScrollElementProvider>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </SettingsBackdrop>
  )
  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal
}
