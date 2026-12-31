import { useLayoutEffect, useRef, useState } from 'react'
import { Warning as AlertTriangle, ArrowClockwise as RefreshCw } from '@phosphor-icons/react'
import type { AgentCatalogEntry } from '@/lib/agent-catalog/agent-catalog'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../../ui/button'
import { Tabs, TabsList, TabsTrigger } from '../../../ui/tabs'
import { useSettingsContentScrollElement } from '../../page/settings-content-scroll-element'
import { matchesSettingsSearch } from '../../search/settings-search'
import { AgentCatalogSearch } from './AgentCatalogSearch'
import { getAgentCatalogCommand, type AgentCatalogRowProps } from './AgentCatalogRow'
import { agentCatalogRowInitiallyExpanded } from './agent-catalog-row-expansion'
import { AgentCatalogRowHost } from './AgentCatalogRowHost'
import type { AgentCatalogRowHost as RowHost } from './agent-catalog-row-placement'
import type { TuiAgent } from '../../../../../../shared/agent-launch/catalog/tui-agent'
import { useSettingsTargetReveal } from '../../section-layout/settings-target-highlight'
import { SettingsBadge } from '../../form-controls/SettingsFormControls'
import { SettingsGroup, SettingsGroupScrollRows } from '../../section-layout/SettingsGroup'
import { AGENTS_INSTALLED_SECTION_ID } from '../agent-settings-navigation'

type AgentCatalogTab = 'defaults' | 'installed' | 'available'

function writeScrollPaddingTop(scrollElement: HTMLElement, value: string): void {
  scrollElement.style.scrollPaddingTop = value
}

export function AgentDetectionCatalog({
  defaults,
  detectedAgents,
  undetectedAgents,
  detectionPending,
  detectionFailed,
  isRefreshing,
  activeServerEnvironmentId,
  activeServerName,
  onRefresh,
  getRowProps
}: {
  defaults?: { group: React.ReactNode; cliUpdates: React.ReactNode }
  detectedAgents: AgentCatalogEntry[]
  undetectedAgents: AgentCatalogEntry[]
  detectionPending: boolean
  detectionFailed: boolean
  isRefreshing: boolean
  activeServerEnvironmentId: string | null
  activeServerName: string | null
  onRefresh: () => void
  getRowProps: (agent: AgentCatalogEntry, isDetected: boolean) => AgentCatalogRowProps
}): React.JSX.Element {
  const t = useTranslate()
  const catalogPage = defaults !== undefined
  const sectionRef = useRef<HTMLElement>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const contentScroll = useSettingsContentScrollElement()
  const pageScroll = catalogPage ? contentScroll : null
  const installedBody = useRef<HTMLDivElement>(null)
  const availableBody = useRef<HTMLDivElement>(null)
  const [hosts] = useState(() => new Map<TuiAgent, RowHost>())
  const [expandedByAgent, setExpandedByAgent] = useState<Partial<Record<TuiAgent, boolean>>>({})
  const [tab, setTab] = useState<AgentCatalogTab>(catalogPage ? 'defaults' : 'installed')
  const revealDefaults = useSettingsTargetReveal<HTMLDivElement>(() => setTab('defaults'))
  const revealInstalled = useSettingsTargetReveal<HTMLDivElement>(() => setTab('installed'))
  const showingList = tab !== 'defaults'
  const [queries, setQueries] = useState({ installed: '', available: '' })
  const sections = (
    [
      { key: 'installed', agents: detectedAgents },
      { key: 'available', agents: undetectedAgents }
    ] as const
  ).map(({ key, agents }) => {
    const query = queries[key].trim()
    const rows = agents.map((agent) => {
      const row = getRowProps(agent, key === 'installed')
      const hidden =
        !!query &&
        !matchesSettingsSearch(query, {
          title: agent.label,
          description: getAgentCatalogCommand(row).command,
          keywords: [agent.id, agent.cmd, ...(agent.searchAliases ?? [])]
        })
      return { agent, row, hidden }
    })
    return { key, rows }
  })
  const rows = sections.flatMap((section) => section.rows)
  const noMatches = sections.some(
    ({ key, rows }) => key === tab && rows.length > 0 && rows.every(({ hidden }) => hidden)
  )
  useLayoutEffect(() => {
    setExpandedByAgent((previous) => {
      const arriving = rows.filter(({ agent }) => !Object.hasOwn(previous, agent.id))
      if (arriving.length === 0) {
        return previous
      }
      return {
        ...previous,
        ...Object.fromEntries(
          arriving.map(({ agent, row }) => [agent.id, agentCatalogRowInitiallyExpanded(row)])
        )
      }
    })
  })
  useLayoutEffect(() => {
    const toolbar = toolbarRef.current
    if (!toolbar || !pageScroll) {
      return
    }
    const previous = pageScroll.style.scrollPaddingTop
    const measure = (): void => {
      writeScrollPaddingTop(pageScroll, `${toolbar.offsetHeight}px`)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(toolbar)
    measure()
    return () => {
      observer.disconnect()
      writeScrollPaddingTop(pageScroll, previous)
    }
  }, [pageScroll])
  useLayoutEffect(() => {
    for (const { key, rows } of sections) {
      const parent = (key === 'installed' ? installedBody : availableBody).current
      if (!parent) {
        continue
      }
      let before: HTMLElement | null = null
      for (const { agent, hidden } of rows.toReversed()) {
        const host = hosts.get(agent.id)
        if (!host) {
          continue
        }
        if (host.element.hidden !== hidden) {
          host.element.hidden = hidden
        }
        host.place(parent, before)
        before = host.element
      }
    }
  })
  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) {
      return
    }
    const revealTarget = (): void => {
      const targetId = section.dataset.agentRevealTarget
      if (!targetId) {
        return
      }
      const row = document.getElementById(targetId)
      if (!row || !section.contains(row)) {
        return
      }
      const targetTab = availableBody.current?.contains(row) ? 'available' : 'installed'
      if (row.hidden) {
        setQueries((previous) => ({ ...previous, [targetTab]: '' }))
      }
      setTab(targetTab)
    }
    revealTarget()
    const observer = new MutationObserver(revealTarget)
    observer.observe(section, { attributes: true, attributeFilter: ['data-agent-reveal-target'] })
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const section = sectionRef.current
    const targetId = section?.dataset.agentRevealTarget
    if (!section || !targetId) {
      return
    }
    if (document.getElementById(targetId)?.checkVisibility()) {
      delete section.dataset.agentRevealTarget
    }
  })
  return (
    <>
      <section
        ref={sectionRef}
        data-agent-inventory-state={
          detectionFailed ? 'failed' : detectionPending ? 'pending' : 'ready'
        }
        tabIndex={-1}
        className={cn('scroll-mt-8 outline-none', catalogPage ? '-mt-5' : 'space-y-3')}
      >
        <Tabs
          value={tab}
          onValueChange={(value) => {
            if (value === 'defaults' || value === 'installed' || value === 'available') {
              pageScroll?.scrollTo({ top: 0 })
              setTab(value)
            }
          }}
        >
          <div
            ref={toolbarRef}
            className={
              catalogPage
                ? 'sticky top-0 z-20 -mx-2 flex flex-col gap-3 bg-dialog-surface px-2 pt-5 pb-3'
                : undefined
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                ref={revealInstalled}
                id={AGENTS_INSTALLED_SECTION_ID}
                className="flex min-w-0 flex-wrap items-center gap-2"
              >
                <TabsList
                  size="sm"
                  className="max-w-full"
                  aria-label={t('auto.components.settings.Settings.8afa676615', 'Agents')}
                >
                  {catalogPage && (
                    <TabsTrigger value="defaults" data-agent-catalog-tab="defaults">
                      {t('settings.agentCatalog.defaults', 'Defaults')}
                    </TabsTrigger>
                  )}
                  <TabsTrigger
                    value="installed"
                    data-agent-catalog-tab="installed"
                    className="overflow-visible"
                  >
                    {t('auto.components.settings.AgentsPane.02e0143be5', 'Installed')}
                    <SettingsBadge tone="accent">
                      {detectedAgents.length}{' '}
                      {t('auto.components.settings.AgentsPane.ed3e110e61', 'detected')}
                    </SettingsBadge>
                  </TabsTrigger>
                  <TabsTrigger
                    value="available"
                    data-agent-catalog-tab="available"
                    className="overflow-visible"
                  >
                    {t('auto.components.settings.AgentsPane.e8da2af684', 'Available to install')}
                    <SettingsBadge tone="muted">
                      {undetectedAgents.length}{' '}
                      {t('auto.components.settings.AgentsPane.024bd95089', 'agents')}
                    </SettingsBadge>
                  </TabsTrigger>
                </TabsList>
                {activeServerName ? (
                  <SettingsBadge tone="muted">
                    {t('auto.components.settings.AgentsPane.03e1a5081a', 'on {{value0}}', {
                      value0: activeServerName
                    })}
                  </SettingsBadge>
                ) : null}
              </div>
              {showingList && (
                <Button
                  type="button"
                  variant="ghost-muted"
                  size="toolbar"
                  onClick={onRefresh}
                  disabled={isRefreshing}
                  title={
                    activeServerEnvironmentId
                      ? t(
                          'auto.components.settings.AgentsPane.25a41a9aad',
                          'Re-detect agents installed on this server'
                        )
                      : t(
                          'auto.components.settings.AgentsPane.13647f9f80',
                          'Re-read your shell PATH and re-detect installed agents'
                        )
                  }
                  className="shrink-0"
                >
                  <RefreshCw className={cn('size-3', isRefreshing && 'animate-spin')} />
                  {isRefreshing
                    ? t('auto.components.settings.AgentsPane.c9b33eb5c0', 'Refreshing…')
                    : t('auto.components.settings.AgentsPane.0d9e293a02', 'Refresh')}
                </Button>
              )}
            </div>
            {catalogPage && showingList && (
              <AgentCatalogSearch
                query={queries[tab]}
                onChange={(query) => {
                  pageScroll?.scrollTo({ top: 0 })
                  setQueries((previous) => ({ ...previous, [tab]: query }))
                }}
              />
            )}
          </div>
        </Tabs>
        {catalogPage && (
          <div ref={revealDefaults} hidden={showingList} className="space-y-10 pt-3">
            {defaults.group}
            {defaults.cliUpdates}
          </div>
        )}
        {(!catalogPage || tab === 'installed') &&
          detectedAgents.length === 0 &&
          !detectionPending &&
          !detectionFailed && (
            <div className="border-y border-border py-3 text-sm text-muted-foreground">
              {t(
                'auto.components.settings.AgentsPane.noAgentsDetected',
                'No agents detected. If one is installed, the probe may have timed out.'
              )}
            </div>
          )}
        {noMatches && !detectionPending && !detectionFailed && (
          <div role="status" className="py-6 text-center text-sm text-muted-foreground">
            {t('auto.components.agent.AgentCombobox.579c768bde', 'No agents match your search.')}
          </div>
        )}
        {sections.map(({ key, rows }) => (
          <SettingsGroup
            key={key}
            className={rows.length === 0 || tab !== key || noMatches ? 'hidden' : undefined}
            bodyClassName="py-1.5"
            bodyRef={
              catalogPage ? (key === 'installed' ? installedBody : availableBody) : undefined
            }
          >
            {!catalogPage && (
              <SettingsGroupScrollRows
                rowCount={rows.length}
                label={
                  key === 'installed'
                    ? t('auto.components.settings.AgentsPane.02e0143be5', 'Installed')
                    : t('auto.components.settings.AgentsPane.e8da2af684', 'Available to install')
                }
                rowsRef={key === 'installed' ? installedBody : availableBody}
              />
            )}
          </SettingsGroup>
        ))}
        {/* A stable portal target preserves drafts and pending writes when a row changes cards. */}
        {rows.map(({ agent, row }) => (
          <AgentCatalogRowHost
            key={agent.id}
            registry={hosts}
            row={{
              ...row,
              expanded: expandedByAgent[agent.id] ?? false,
              onExpandedChange: (expanded) =>
                setExpandedByAgent((previous) => ({
                  ...previous,
                  [agent.id]: expanded
                }))
            }}
          />
        ))}
      </section>

      {showingList && detectionPending && !detectionFailed && (
        <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
          {t('auto.components.settings.AgentsPane.d83834f5e6', 'Detecting installed agents…')}
        </div>
      )}

      {showingList && detectionFailed && (
        <div className="flex items-start justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <span className="flex min-w-0 items-start gap-2">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            {t(
              'auto.components.settings.AgentsPane.remoteDetectionFailed',
              'Couldn’t detect installed agents. Check the host connection and try again.'
            )}
          </span>
          <Button
            type="button"
            variant="ghost-destructive"
            size="xs"
            onClick={onRefresh}
            className="shrink-0"
          >
            <RefreshCw className="size-3" />
            {t('auto.components.settings.AgentsPane.retryDetection', 'Retry')}
          </Button>
        </div>
      )}
    </>
  )
}
