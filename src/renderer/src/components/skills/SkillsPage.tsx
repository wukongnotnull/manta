import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useActiveSkillDiscoveryRuntimeTarget } from '@/hooks/skills/discovery/use-active-skill-discovery-runtime-target'
import { getRuntimeTargetHostId } from '@/runtime/rpc/targets/runtime-client-target'
import { UNRESOLVED_OWNER_HOST_ID } from '../../../../shared/execution-host/execution-host'
import type { DiscoveredSkill } from '../../../../shared/skills/discovery/skills'
import { MAX_SKILL_DELETE_BATCH } from '../../../../shared/skills/deletion/skill-delete-contract'
import { SkillsList } from './catalog/SkillsList'
import { CapabilitiesHeader } from './catalog/CapabilitiesHeader'
import { CapabilitiesKindTabs, type CapabilitiesKind } from './catalog/CapabilitiesKindTabs'
import { SkillsFilterSection } from './catalog/SkillsFilterSection'
import {
  SkillsEmptyState,
  SkillsListSkeleton,
  SkillsNoMatchesState,
  SkillsRemoteShareNotice,
  SkillsScanErrorBand
} from './catalog/skills-page-states'
import { SkillsPageDialogs } from './SkillsPageDialogs'
import { useSkillsPageScan } from './use-skills-page-scan'
import {
  SkillsPageSelectionHeader,
  SkillsPluginsPanel,
  SkillsSharedLinksPanel
} from './SkillsPagePanels'
import { RailPage, RailPageScroll } from '@/components/rail-page/RailPage'
import { scannedSkillSourceCount, summarizeSkillSources } from './catalog/skill-source-inventory'
import { useSkillDiscoveryHostLabel } from './catalog/use-skill-discovery-host-label'
import { filterSkills, type SkillsFilterState } from './catalog/skills-filter'
import { skillAgentByRootPath } from './catalog/skill-agent-filter'
import { useOwnedSkillShares } from './sharing/use-owned-skill-shares'
import { useSkillsPageKeyboardNavigation } from './catalog/use-skills-page-keyboard-navigation'
import { useTranslate } from '@/i18n/use-translate'
import { skillSourceLabelsByEnglish } from '@/lib/host-copy/host-copy-text'
import { INSTALLED_AGENT_SKILLS_REFRESHED_EVENT } from '@/hooks/skills/discovery/installed-agent-skills-change-event'
import {
  addShareableSkillResults,
  eligibleShareSkillCount,
  updatedSkillSelection
} from './sharing/skill-share-selection'
import {
  addDeletableSkillResults,
  eligibleDeleteSkillCount
} from './deletion/skill-delete-selection'
import { SkillDeleteResultBand } from './deletion/SkillDeleteResultBand'
import { useSkillDeleteFlow } from './deletion/use-skill-delete-flow'
import { appStoreActions } from '@/store/actions'
import { groupPluginsByName } from './plugins-catalog/plugin-grouping'
import {
  filterPluginGroups,
  NO_PLUGIN_FILTERS,
  type PluginsFilterState
} from './plugins-catalog/plugins-filter'

const EMPTY_SKILLS: DiscoveredSkill[] = []
const NO_FILTERS: SkillsFilterState = {
  query: '',
  sourceKind: 'all',
  agent: 'all'
}

export default function SkillsPage(): React.JSX.Element {
  const t = useTranslate()
  const closeSkillsPage = appStoreActions.closeSkillsPage
  const pendingSkillShareId = useAppStoreKey('pendingSkillShareId')
  const clearPendingSkillShare = appStoreActions.clearPendingSkillShare
  const pendingSkillsSharedView = useAppStoreKey('pendingSkillsSharedView')
  const clearPendingSkillsSharedView = appStoreActions.clearPendingSkillsSharedView
  const runtimeTarget = useActiveSkillDiscoveryRuntimeTarget()
  const hostLabel = useSkillDiscoveryHostLabel(runtimeTarget)
  const [shareSkills, setShareSkills] = useState<DiscoveredSkill[]>([])
  const [selectionMode, setSelectionMode] = useState<'share' | 'delete' | null>(null)
  const [selectedSkillIds, setSelectedSkillIds] = useState<Set<string>>(() => new Set())
  const [installOpen, setInstallOpen] = useState(false)
  const [installLink, setInstallLink] = useState('')
  const [managementOpen, setManagementOpen] = useState(false)
  const [filters, setFilters] = useState<SkillsFilterState>(NO_FILTERS)
  const [pluginFilters, setPluginFilters] = useState<PluginsFilterState>(NO_PLUGIN_FILTERS)
  const [kind, setKind] = useState<CapabilitiesKind>('skills')
  const ownedShares = useOwnedSkillShares()
  const { result, loading, scanError, loadSkills } = useSkillsPageScan({
    runtimeTarget,
    selectionMode,
    setSelectedSkillIds
  })

  useEffect(() => {
    if (pendingSkillsSharedView) {
      setKind('shared')
      setFilters(NO_FILTERS)
      clearPendingSkillsSharedView()
    }
  }, [clearPendingSkillsSharedView, pendingSkillsSharedView])

  useEffect(() => {
    if (!pendingSkillShareId) {
      return
    }
    setInstallLink(`https://app.orca.dev/skills/share/${pendingSkillShareId}`)
    setInstallOpen(true)
    clearPendingSkillShare()
  }, [clearPendingSkillShare, pendingSkillShareId])

  const exitSelection = useCallback((): void => {
    setSelectionMode(null)
    setSelectedSkillIds(new Set())
  }, [])

  const deleteFlow = useSkillDeleteFlow(runtimeTarget, hostLabel, () => {
    exitSelection()
    // Refresh this page explicitly and notify other consumers separately to avoid a duplicate host scan.
    void loadSkills(true)
    window.dispatchEvent(new Event(INSTALLED_AGENT_SKILLS_REFRESHED_EVENT))
  })

  // Clear search between skills and shared links because their query domains differ.
  const exitSharedLinks = useCallback((): void => {
    setKind('skills')
    setFilters((current) => ({ ...NO_FILTERS, sourceKind: current.sourceKind }))
  }, [])

  const openSharedLinks = useCallback((): void => {
    setKind('shared')
    setFilters((current) => ({ ...NO_FILTERS, sourceKind: current.sourceKind }))
  }, [])

  useSkillsPageKeyboardNavigation({
    closeSkillsPage,
    exitSelection,
    exitSharedLinks,
    selectionMode,
    view: kind === 'shared' ? 'shared' : 'skills'
  })

  const skills = result?.skills ?? EMPTY_SKILLS
  const local = runtimeTarget?.kind === 'local'
  const agentByRootPath = useMemo(() => skillAgentByRootPath(result), [result])
  const sourceLabels = useMemo(() => skillSourceLabelsByEnglish(result?.sources, t), [result, t])
  const visibleSkills = useMemo(
    () => filterSkills(skills, filters, agentByRootPath, sourceLabels),
    [agentByRootPath, filters, skills, sourceLabels]
  )
  const sourceEntries = useMemo(() => summarizeSkillSources(result), [result])
  const pluginGroups = useMemo(() => groupPluginsByName(result?.plugins ?? []), [result])
  const visiblePluginGroups = useMemo(
    () => filterPluginGroups(pluginGroups, pluginFilters),
    [pluginGroups, pluginFilters]
  )
  const pluginsScanned = result?.plugins !== undefined
  const eligibleCount =
    selectionMode === 'delete'
      ? eligibleDeleteSkillCount(visibleSkills)
      : eligibleShareSkillCount(visibleSkills, local)
  const deleting = selectionMode === 'delete'
  const addSelected = (
    current: ReadonlySet<string>,
    results: readonly DiscoveredSkill[]
  ): Set<string> =>
    deleting
      ? addDeletableSkillResults(current, skills, results)
      : addShareableSkillResults(current, skills, results, local)
  const openInstallDialog = (): void => {
    setInstallLink('')
    setInstallOpen(true)
  }

  const closeShare = (): void => {
    setShareSkills([])
    exitSelection()
  }
  const changeInstallOpen = (next: boolean): void => {
    setInstallOpen(next)
    if (!next) {
      setInstallLink('')
    }
  }
  const totalCount =
    result &&
    !loading &&
    !scanError &&
    sourceEntries.every(({ status }) => status !== 'unavailable')
      ? skills.length
      : null
  const refreshing = kind === 'shared' ? ownedShares.loading : loading
  const refreshSkills = (): void => {
    deleteFlow.reprobe()
    void loadSkills()
  }
  const refresh = kind === 'shared' ? ownedShares.refresh : refreshSkills
  const startSelection = (mode: 'share' | 'delete'): void => {
    if (kind !== 'skills') {
      setKind('skills')
    }
    setSelectionMode(mode)
    setSelectedSkillIds(new Set())
  }

  return (
    <RailPage as="main" titleBar>
      {selectionMode ? (
        <SkillsPageSelectionHeader
          deleting={deleting}
          refreshing={refreshing}
          running={deleteFlow.running}
          selectedCount={selectedSkillIds.size}
          eligibleCount={eligibleCount}
          onRefresh={refresh}
          onSelectAll={() => setSelectedSkillIds((current) => addSelected(current, visibleSkills))}
          onClear={() => setSelectedSkillIds(new Set())}
          onCancel={exitSelection}
          onSubmit={() => {
            const selected = skills.filter((skill) => selectedSkillIds.has(skill.id))
            if (deleting) {
              void deleteFlow.requestDelete(selected)
              return
            }
            setShareSkills(selected)
          }}
        />
      ) : null}
      <RailPageScroll as="section" className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto">
        <div
          className="mx-auto max-w-[1144px] px-8 pb-8 @max-[40rem]/rail-page:px-4"
          data-skills-page-list="true"
        >
          {!selectionMode ? (
            <CapabilitiesHeader
              refreshing={refreshing}
              onRefresh={refresh}
              sourceEntries={sourceEntries}
              scannedSourceCount={scannedSkillSourceCount(sourceEntries)}
              hostLabel={local ? null : hostLabel}
              onClose={closeSkillsPage}
              onStartShare={() => startSelection('share')}
              deleteSupported={deleteFlow.supported}
              deleteUnsupportedReason={deleteFlow.unsupportedReason}
              onStartDelete={() => startSelection('delete')}
              onInstallFromLink={openInstallDialog}
              onManageInstalls={() => setManagementOpen(true)}
              onOpenSharedLinks={openSharedLinks}
            />
          ) : null}
          {scanError ? (
            <SkillsScanErrorBand
              detail={scanError.detail}
              disabled={loading}
              onRetry={refreshSkills}
            />
          ) : null}
          {deleteFlow.result ? (
            <SkillDeleteResultBand
              result={deleteFlow.result}
              onDismiss={deleteFlow.dismissResult}
            />
          ) : null}
          {!selectionMode ? (
            <CapabilitiesKindTabs
              kind={kind}
              ariaLabel={t('auto.components.skills.CapabilitiesHeader.title', 'Skills & plugins')}
              counts={{
                skills: totalCount,
                plugins: pluginsScanned ? pluginGroups.length : null,
                shared: ownedShares.loading || ownedShares.error ? null : ownedShares.shares.length
              }}
              labels={{
                skills: t('auto.components.skills.CapabilitiesTabs.skills', 'Skills'),
                plugins: t('auto.components.skills.CapabilitiesTabs.plugins', 'Plugins'),
                shared: t('auto.components.skills.SkillsPage.sharedLinks', 'Shared links')
              }}
              onChange={(next) => {
                if (next === 'shared') {
                  openSharedLinks()
                  return
                }
                if (kind === 'shared') {
                  exitSharedLinks()
                }
                setKind(next)
              }}
            />
          ) : null}

          {kind === 'skills' ? (
            <>
              <SkillsFilterSection
                result={result}
                skills={skills}
                filters={filters}
                agentByRootPath={agentByRootPath}
                sourceLabels={sourceLabels}
                totalCount={totalCount}
                visibleCount={visibleSkills.length}
                onFiltersChange={setFilters}
              />
              {hostLabel && !local ? <SkillsRemoteShareNotice hostLabel={hostLabel} /> : null}
              {loading && skills.length === 0 ? (
                <SkillsListSkeleton />
              ) : visibleSkills.length > 0 ? (
                <SkillsList
                  skills={visibleSkills}
                  allSkills={skills}
                  local={local}
                  ownerHostId={
                    runtimeTarget ? getRuntimeTargetHostId(runtimeTarget) : UNRESOLVED_OWNER_HOST_ID
                  }
                  agentByRootPath={agentByRootPath}
                  sourceLabels={sourceLabels}
                  selectedIds={selectedSkillIds}
                  selectionMode={selectionMode}
                  deleteSupported={deleteFlow.supported}
                  deleteUnsupportedReason={deleteFlow.unsupportedReason}
                  onSelectedChange={(skillId, selected) =>
                    setSelectedSkillIds((current) =>
                      updatedSkillSelection(
                        current,
                        skillId,
                        selected,
                        selectionMode === 'delete' ? MAX_SKILL_DELETE_BATCH : undefined
                      )
                    )
                  }
                  onSelectResults={(results) =>
                    setSelectedSkillIds((current) => addSelected(current, results))
                  }
                  onShare={(skill) => setShareSkills([skill])}
                  onDelete={(skill) => void deleteFlow.requestDelete([skill])}
                />
              ) : skills.length > 0 ? (
                <SkillsNoMatchesState onClearFilters={() => setFilters(NO_FILTERS)} />
              ) : result ? (
                <SkillsEmptyState onRefresh={refreshSkills} onInstallFromLink={openInstallDialog} />
              ) : null}
            </>
          ) : null}

          {kind === 'plugins' ? (
            <SkillsPluginsPanel
              groups={pluginGroups}
              visibleGroups={visiblePluginGroups}
              scanned={pluginsScanned}
              filters={pluginFilters}
              onFiltersChange={setPluginFilters}
            />
          ) : null}

          {kind === 'shared' ? (
            <SkillsSharedLinksPanel
              query={filters.query}
              shares={ownedShares}
              onQueryChange={(query) => setFilters((current) => ({ ...current, query }))}
            />
          ) : null}
        </div>
      </RailPageScroll>

      <SkillsPageDialogs
        shareSkills={shareSkills}
        installLink={installLink}
        installOpen={installOpen}
        managementOpen={managementOpen}
        onCloseShare={closeShare}
        onInstallOpenChange={changeInstallOpen}
        onManagementOpenChange={setManagementOpen}
      />
    </RailPage>
  )
}
