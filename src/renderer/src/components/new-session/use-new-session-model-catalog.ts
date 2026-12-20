import { useEffect, useRef, useState } from 'react'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import type { AgentSessionModelCatalogResult } from '../../../../shared/agent-session/agent-session-wire'
import { AGENT_SESSION_MODEL_EFFORT_DISCOVERY_CAPABILITY } from '../../../../shared/agent-session/capabilities/structured-agent-session-surface-capabilities'
import { usesModelSpecificAcpEfforts } from '../../../../shared/agent-session/options/model-catalog/agent-model-catalog-ownership'
import { joinHostModelListingWait } from '../../../../shared/agent-session/options/model-catalog/host-model-listing-waits'
import { structuredAgentSessionSeedCatalog } from '../../../../shared/agent-session/options/model-catalog/structured-agent-session-seed-catalog'
import {
  applyStructuredAgentSessionModelCatalog,
  settleStructuredAgentSessionBuiltinCatalog,
  type StructuredAgentSessionOptionState
} from '../../../../shared/agent-session/options/structured-agent-session-options'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { callStructuredAgentSession } from '@/runtime/native-chat/requests/structured-agent-session-call'
import { recordHostModelCatalogSnapshot } from '@/runtime/native-chat/model-catalogs/host-model-catalog-snapshots'
import {
  structuredAgentSessionHostKey,
  useStructuredAgentSessionHostCapabilityState
} from '@/runtime/native-chat/host-capabilities/structured-agent-session-host-capability'
import { toRuntimeWorktreeSelector } from '@/runtime/rpc/targets/runtime-worktree-selector'

export function useNewSessionModelCatalog({
  agent,
  target,
  seed,
  worktreeId,
  selectedModelOption,
  cacheKey,
  demand
}: {
  agent: TuiAgent
  target: RuntimeClientTarget | null
  seed: StructuredAgentSessionOptionState | null
  worktreeId: string | undefined
  selectedModelOption: string | undefined
  cacheKey: string
  demand: number
}): StructuredAgentSessionOptionState | null {
  const [catalog, setCatalog] = useState<{
    key: string
    state: StructuredAgentSessionOptionState
  } | null>(null)
  const canDiscoverEfforts =
    useStructuredAgentSessionHostCapabilityState(
      usesModelSpecificAcpEfforts(agent) ? target : null,
      AGENT_SESSION_MODEL_EFFORT_DISCOVERY_CAPABILITY
    ) === 'supported'
  const selectedModel = canDiscoverEfforts ? selectedModelOption : undefined
  const selectedModelRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    selectedModelRef.current = selectedModel
  }, [selectedModel])
  const baseStateRef = useRef<{ loading: boolean; attempted: Set<string> }>({
    loading: false,
    attempted: new Set()
  })

  useEffect(() => {
    if (!target || !seed) {
      return
    }
    const baseState = { loading: true, attempted: new Set<string>() }
    baseStateRef.current = baseState
    const initialModel = selectedModelRef.current
    let sentInitialModel = false
    return joinHostModelListingWait(
      `${structuredAgentSessionHostKey(target)}\u0000${agent}\u0000${cacheKey}`,
      () => {
        sentInitialModel = true
        return callStructuredAgentSession<AgentSessionModelCatalogResult>(
          target,
          'agentSession.modelCatalog',
          {
            agent,
            ...(initialModel ? { selectedModel: initialModel } : {}),
            ...(worktreeId ? { worktree: worktreeId } : {}),
            waitForListing: true
          }
        )
      },
      (answer) => {
        if (!answer || !answer.listingInProgress) {
          baseState.loading = false
          if (sentInitialModel && initialModel && answer && !answer.listingInProgress) {
            baseState.attempted.add(initialModel)
          }
        }
        if (answer && worktreeId) {
          recordHostModelCatalogSnapshot(
            target,
            agent,
            toRuntimeWorktreeSelector(worktreeId),
            answer
          )
        }
        setCatalog((previous) => ({
          key: cacheKey,
          state: answer
            ? applyStructuredAgentSessionModelCatalog(
                seed,
                structuredAgentSessionSeedCatalog(agent),
                answer,
                { newLaunch: true }
              )
            : settleStructuredAgentSessionBuiltinCatalog(
                previous?.key === cacheKey ? previous.state : seed,
                false
              )
        }))
      }
    )
  }, [agent, cacheKey, demand, seed, target, worktreeId])

  const currentCatalog = catalog?.key === cacheKey ? catalog.state : null
  const demandedModel =
    canDiscoverEfforts &&
    selectedModel &&
    currentCatalog &&
    currentCatalog.catalogSource === 'host' &&
    !currentCatalog.listingInProgress &&
    currentCatalog.catalog?.models.some(
      (row) => row.id === selectedModel && row.effortsKnown === false
    )
      ? selectedModel
      : undefined

  useEffect(() => {
    if (!target || !seed || !demandedModel || !currentCatalog) {
      return
    }
    const baseState = baseStateRef.current
    if (baseState.loading || baseState.attempted.has(demandedModel)) {
      return
    }
    return joinHostModelListingWait(
      `${structuredAgentSessionHostKey(target)}\u0000${agent}\u0000${cacheKey}\u0000${demandedModel}`,
      () =>
        callStructuredAgentSession<AgentSessionModelCatalogResult>(
          target,
          'agentSession.modelCatalog',
          {
            agent,
            selectedModel: demandedModel,
            ...(worktreeId ? { worktree: worktreeId } : {}),
            waitForListing: true
          }
        ),
      (answer) => {
        if (!answer) {
          baseState.attempted.add(demandedModel)
          return
        }
        if (answer.listingInProgress) {
          return
        }
        baseState.attempted.add(demandedModel)
        if (answer.origin === 'unknown') {
          return
        }
        if (worktreeId) {
          recordHostModelCatalogSnapshot(
            target,
            agent,
            toRuntimeWorktreeSelector(worktreeId),
            answer
          )
        }
        setCatalog({
          key: cacheKey,
          state: applyStructuredAgentSessionModelCatalog(
            seed,
            structuredAgentSessionSeedCatalog(agent),
            answer,
            { newLaunch: true }
          )
        })
      }
    )
  }, [agent, cacheKey, currentCatalog, demand, demandedModel, seed, target, worktreeId])

  return currentCatalog ?? seed
}
