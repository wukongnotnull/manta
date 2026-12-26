import { captureTerminalShutdownBuffersBestEffort } from '@/components/terminal-pane/snapshots/shutdown-buffer-captures'
import {
  restorePtyDataHandlersAfterFailedShutdown,
  unregisterPtyDataHandlers
} from '@/components/terminal-pane/pty-transport/shutdown/pty-shutdown-data-suspension'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import {
  resolveTerminalPtyOwner,
  resolveTerminalWorktreeRoute
} from '@/lib/workspace/ownership/terminal-worktree-route'
import {
  replaceRecordEntries,
  replaceTabBuckets
} from '@/store/record-transitions/keyed-record-transitions'
import { isEmbeddedTerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-embedded'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import type { AppState } from '../../types'
import type { TerminalSlice, TerminalStoreGet, TerminalStoreSet } from '../terminal-state'
import { buildTerminalTabRetirementPlan } from '../retirement/terminal-tab-retirement'

type EmbeddedTerminalPtyState = Pick<AppState, 'ptyIdsByTabId' | 'terminalLayoutsByTabId'>

export function collectEmbeddedTerminalLivePtyIds(
  state: EmbeddedTerminalPtyState,
  tab: Pick<TerminalTab, 'id' | 'ptyId'>
): string[] {
  const ids = new Set<string>()
  for (const ptyId of state.ptyIdsByTabId[tab.id] ?? []) {
    if (ptyId) {
      ids.add(ptyId)
    }
  }
  for (const ptyId of Object.values(state.terminalLayoutsByTabId[tab.id]?.ptyIdsByLeafId ?? {})) {
    if (ptyId) {
      ids.add(ptyId)
    }
  }
  if (tab.ptyId) {
    ids.add(tab.ptyId)
  }
  return [...ids]
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  return (
    left.length === right.length &&
    new Set(left).size === left.length &&
    left.every((id) => right.includes(id))
  )
}

function findEmbeddedTab(
  state: Pick<AppState, 'tabsByWorktree'>,
  tabId: string
): { worktreeId: string; tab: TerminalTab } | null {
  for (const [worktreeId, tabs] of Object.entries(state.tabsByWorktree)) {
    const tab = tabs.find((row) => row.id === tabId)
    if (tab && isEmbeddedTerminalTab(tab)) {
      return { worktreeId, tab }
    }
  }
  return null
}

async function closeRuntimeTerminal(
  state: AppState,
  worktreeId: string,
  terminal: { ptyId: string; environmentId: string | null; handle: string }
): Promise<void> {
  let environmentId = terminal.environmentId
  if (!environmentId) {
    if (resolveTerminalPtyOwner(state, worktreeId, 'spawn').kind === 'ambiguous') {
      throw new Error('ambiguous_terminal_owner')
    }
    const route = resolveTerminalWorktreeRoute(state, worktreeId)
    if (!route) {
      throw new Error('embedded_terminal_owner_unroutable')
    }
    environmentId = route.runtimeEnvironmentId
  }
  const target = environmentId
    ? { kind: 'environment' as const, environmentId }
    : { kind: 'local' as const }
  await callRuntimeRpc(target, 'terminal.close', { terminal: terminal.handle })
}

export function createEmbeddedTerminalSleepActions(
  set: TerminalStoreSet,
  get: TerminalStoreGet
): Pick<TerminalSlice, 'retireIdleEmbeddedTerminalPtys'> {
  return {
    retireIdleEmbeddedTerminalPtys: async (tabId, expectedPtyIds) => {
      const expected = [...new Set(expectedPtyIds.filter(Boolean))]
      if (expected.length === 0) {
        return
      }
      const state = get()
      const located = findEmbeddedTab(state, tabId)
      if (!located) {
        throw new Error('embedded_terminal_missing')
      }
      const currentIds = collectEmbeddedTerminalLivePtyIds(state, located.tab)
      if (!sameIds(currentIds, expected)) {
        throw new Error('embedded_terminal_binding_changed')
      }
      const plan = buildTerminalTabRetirementPlan(state, tabId)
      const expectedSet = new Set(expected)
      if (
        plan.sharedPtyIds.some((ptyId) => expectedSet.has(ptyId)) ||
        plan.unroutablePtyIds.some((ptyId) => expectedSet.has(ptyId))
      ) {
        throw new Error('embedded_terminal_owner_unroutable')
      }
      const localPtyIds = plan.localOrSshPtyIds.filter((ptyId) => expectedSet.has(ptyId))
      const runtimeTerminals = plan.runtimeTerminals.filter((terminal) =>
        expectedSet.has(terminal.ptyId)
      )
      if (localPtyIds.length + runtimeTerminals.length !== expected.length) {
        throw new Error('embedded_terminal_owner_unroutable')
      }

      captureTerminalShutdownBuffersBestEffort([tabId], {
        includeLocalBuffers: true,
        localOnly: true
      })
      set((s) => ({
        suppressedPtyExitIds: {
          ...s.suppressedPtyExitIds,
          ...Object.fromEntries(expected.map((ptyId) => [ptyId, true] as const))
        }
      }))
      const handlerSnapshots = unregisterPtyDataHandlers(expected)
      const stops = [
        ...localPtyIds.map((ptyId) => ({
          ptyId,
          stop: () => window.api.pty.kill(ptyId, { keepHistory: true })
        })),
        ...runtimeTerminals.map((terminal) => ({
          ptyId: terminal.ptyId,
          stop: () => closeRuntimeTerminal(state, located.worktreeId, terminal)
        }))
      ]
      const results = await Promise.allSettled(stops.map((candidate) => candidate.stop()))
      const stoppedPtyIds: string[] = []
      const failedPtyIds: string[] = []
      results.forEach((result, index) => {
        const ptyId = stops[index].ptyId
        if (result.status === 'fulfilled') {
          stoppedPtyIds.push(ptyId)
        } else {
          failedPtyIds.push(ptyId)
        }
      })
      for (const snapshot of handlerSnapshots) {
        if (stoppedPtyIds.includes(snapshot.ptyId)) {
          snapshot.commit()
        } else {
          snapshot.rollback()
        }
      }
      if (failedPtyIds.length > 0) {
        set((s) => {
          const suppressedPtyExitIds = { ...s.suppressedPtyExitIds }
          for (const ptyId of failedPtyIds) {
            delete suppressedPtyExitIds[ptyId]
          }
          return { suppressedPtyExitIds }
        })
        console.warn('[embedded-terminal-sleep] provider teardown failed', {
          tabId,
          count: failedPtyIds.length
        })
      }
      if (stoppedPtyIds.length === 0) {
        if (failedPtyIds.length === 0) {
          restorePtyDataHandlersAfterFailedShutdown(handlerSnapshots)
        }
        throw new Error('embedded_terminal_stop_failed')
      }

      const stopped = new Set(stoppedPtyIds)
      set((s) => {
        const currentLocation = findEmbeddedTab(s, tabId)
        if (!currentLocation) {
          return s
        }
        const existingPtyIds = s.ptyIdsByTabId[tabId] ?? []
        const remainingPtyIds = existingPtyIds.filter((ptyId) => !stopped.has(ptyId))
        const tabs = s.tabsByWorktree[currentLocation.worktreeId] ?? []
        const tabIndex = tabs.findIndex((row) => row.id === tabId)
        const tabReplacements: [string, typeof tabs][] = []
        if (tabIndex !== -1) {
          const row = tabs[tabIndex]
          const nextRowPtyId =
            row.ptyId && stopped.has(row.ptyId) ? (remainingPtyIds[0] ?? null) : row.ptyId
          if (nextRowPtyId !== row.ptyId) {
            const nextTabs = [...tabs]
            nextTabs[tabIndex] = { ...row, ptyId: nextRowPtyId }
            tabReplacements.push([currentLocation.worktreeId, nextTabs])
          }
        }

        const layout = s.terminalLayoutsByTabId[tabId]
        const nextBindings = Object.fromEntries(
          Object.entries(layout?.ptyIdsByLeafId ?? {}).filter(([, ptyId]) => !stopped.has(ptyId))
        )
        const bindingCount = Object.keys(layout?.ptyIdsByLeafId ?? {}).length
        const layoutChanged = bindingCount !== Object.keys(nextBindings).length
        const clearCompanionBindings = remainingPtyIds.length === 0
        const companionDeletion = <T>(
          record: Record<string, T>,
          valueFor: (value: T) => string | undefined
        ): Record<string, T> => {
          const value = record[tabId]
          if (value === undefined) {
            return record
          }
          const shouldDelete = clearCompanionBindings || stopped.has(valueFor(value) ?? '')
          return shouldDelete ? replaceRecordEntries<T>(record, [[tabId, null]]) : record
        }
        const identity = <T>(value: T): T => value
        const nextCodexRestartNoticeByPtyId = { ...s.codexRestartNoticeByPtyId }
        const nextPendingSnapshotByPtyId = { ...s.pendingSnapshotByPtyId }
        const nextPendingColdRestoreByPtyId = { ...s.pendingColdRestoreByPtyId }
        for (const ptyId of stoppedPtyIds) {
          delete nextCodexRestartNoticeByPtyId[ptyId]
          delete nextPendingSnapshotByPtyId[ptyId]
          delete nextPendingColdRestoreByPtyId[ptyId]
        }
        return {
          tabsByWorktree: replaceTabBuckets(s.tabsByWorktree, tabReplacements),
          ptyIdsByTabId: replaceRecordEntries<string[]>(s.ptyIdsByTabId, [
            [tabId, remainingPtyIds]
          ]),
          terminalLayoutsByTabId:
            layout && layoutChanged
              ? replaceRecordEntries<TerminalSlice['terminalLayoutsByTabId'][string]>(
                  s.terminalLayoutsByTabId,
                  [[tabId, { ...layout, ptyIdsByLeafId: nextBindings }]]
                )
              : s.terminalLayoutsByTabId,
          lastKnownRelayPtyIdByTabId: companionDeletion(s.lastKnownRelayPtyIdByTabId, identity),
          pendingReconnectPtyIdByTabId: companionDeletion(s.pendingReconnectPtyIdByTabId, identity),
          deferredSshSessionIdsByTabId: companionDeletion(s.deferredSshSessionIdsByTabId, identity),
          codexRestartNoticeByPtyId: nextCodexRestartNoticeByPtyId,
          pendingSnapshotByPtyId: nextPendingSnapshotByPtyId,
          pendingColdRestoreByPtyId: nextPendingColdRestoreByPtyId
        }
      })
    }
  }
}
