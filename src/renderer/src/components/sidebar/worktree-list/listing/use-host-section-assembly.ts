import { useCallback, useMemo, useState } from 'react'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  getLocalExecutionHostLabel,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import {
  deferHostSectionCollapse,
  scopeHostSectionCollapse
} from '../../../../../../shared/sidebar-list/hosts/host-section-collapse'
import { addHostSectionRows } from '../../../../../../shared/sidebar-list/hosts/host-section-rows'
import {
  mergeDraggedHostSectionOrder,
  orderHostSectionOptions
} from '../../../../../../shared/sidebar-list/hosts/host-section-order'
import type { Row } from '../../../../../../shared/sidebar-list/row-types'
import type { SidebarHostOption } from '../controls/sidebar-host-options'
import type { SectionRowsArgs } from './sidebar-list-model'

export function useHostSectionAssembly(args: {
  renderRows: (collapsed: Set<string>) => Row[]
  hostOptions: SidebarHostOption[]
  hostScopedGroups: boolean
  hostSectionsMayDraw: boolean
  effectiveCollapsedGroups: Set<string>
  workspaceHostScope: SectionRowsArgs['workspaceHostScope']
  visibleWorkspaceHostIds: SectionRowsArgs['visibleWorkspaceHostIds']
  defaultHostId: ExecutionHostId
  getProjectGroupHostIds?: (groupId: string) => readonly ExecutionHostId[]
}) {
  const {
    renderRows,
    hostOptions,
    hostScopedGroups,
    hostSectionsMayDraw,
    effectiveCollapsedGroups,
    workspaceHostScope,
    visibleWorkspaceHostIds,
    defaultHostId,
    getProjectGroupHostIds
  } = args
  const workspaceHostOrder = useAppStoreKey('workspaceHostOrder')
  const orderedHostOptions = useMemo(
    () => orderHostSectionOptions(hostOptions, workspaceHostOrder),
    [hostOptions, workspaceHostOrder]
  )
  const [hostDragActive, setHostDragActive] = useState(false)
  const handleReorderHostSections = useCallback(
    (orderedVisibleHostIds: ExecutionHostId[]) =>
      appStoreActions.setWorkspaceHostOrder(
        mergeDraggedHostSectionOrder(
          orderedVisibleHostIds,
          workspaceHostOrder,
          orderedHostOptions.map((host) => host.id)
        )
      ),
    [orderedHostOptions, workspaceHostOrder]
  )
  const rowCollapsedGroups = useMemo(
    () =>
      hostScopedGroups
        ? deferHostSectionCollapse(effectiveCollapsedGroups, hostSectionsMayDraw)
        : effectiveCollapsedGroups,
    [effectiveCollapsedGroups, hostScopedGroups, hostSectionsMayDraw]
  )
  const rows: Row[] = useMemo(
    () => renderRows(rowCollapsedGroups),
    [renderRows, rowCollapsedGroups]
  )
  const sectionRows = useMemo(() => {
    const sectioned = addHostSectionRows({
      rows,
      hostOptions: orderedHostOptions,
      workspaceHostScope,
      visibleWorkspaceHostIds,
      defaultHostId,
      localHostLabel: getLocalExecutionHostLabel(),
      collapsedHostKeys: effectiveCollapsedGroups,
      forceCollapseHosts: hostDragActive,
      // Why: projects/workspaces are the primary sidebar object; host sections are only an explicit host-filter view.
      preferProjectGrouping: true,
      getProjectGroupHostIds
    })
    return hostScopedGroups
      ? scopeHostSectionCollapse({
          rows: sectioned,
          plannedRows: rows,
          collapsedGroups: effectiveCollapsedGroups
        })
      : sectioned
  }, [
    rows,
    orderedHostOptions,
    workspaceHostScope,
    visibleWorkspaceHostIds,
    defaultHostId,
    effectiveCollapsedGroups,
    getProjectGroupHostIds,
    hostScopedGroups,
    hostDragActive
  ])
  return { rows, sectionRows, hostDragActive, setHostDragActive, handleReorderHostSections }
}
