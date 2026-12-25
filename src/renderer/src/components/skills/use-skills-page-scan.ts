import { useCallback, useEffect, useRef, useState } from 'react'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import { discoverSkillsForRuntimeTarget } from '@/runtime/skills/configuration/runtime-skills-client'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { useMountedRef } from '@/hooks/useMountedRef'
import type { SkillDiscoveryResult } from '../../../../shared/skills/discovery/skills'
import { retainedShareableSkillSelection } from './sharing/skill-share-selection'
import { retainedDeletableSkillSelection } from './deletion/skill-delete-selection'
import { INSTALLED_AGENT_SKILLS_CHANGED_EVENT } from '@/hooks/skills/discovery/installed-agent-skills-change-event'

type SkillScanState = {
  runtimeTarget: RuntimeClientTarget
  result: SkillDiscoveryResult | null
  error: { detail?: string } | null
}

/** Scan the active runtime target, guarding stale generations and retaining selections across refreshes. */
export function useSkillsPageScan(args: {
  runtimeTarget: RuntimeClientTarget | null
  selectionMode: 'share' | 'delete' | null
  setSelectedSkillIds: React.Dispatch<React.SetStateAction<Set<string>>>
}): {
  result: SkillDiscoveryResult | null
  loading: boolean
  scanError: { detail?: string } | null
  loadSkills: (refresh?: boolean) => Promise<void>
} {
  const { runtimeTarget, selectionMode, setSelectedSkillIds } = args
  const [scanState, setScanState] = useState<SkillScanState | null>(null)
  // Target identity changes on host switches and same-ID re-pairs.
  const currentScan = scanState?.runtimeTarget === runtimeTarget ? scanState : null
  const result = currentScan?.result ?? null
  const [loading, setLoading] = useState(true)
  const scanError = currentScan?.error ?? null
  const mountedRef = useMountedRef()
  const scanGenerationRef = useRef(0)
  // Keep selection mode in a ref so changing modes cannot trigger discovery; mode changes already clear selection.
  const selectionModeRef = useRef(selectionMode)
  useEffect(() => {
    selectionModeRef.current = selectionMode
  }, [selectionMode])

  const loadSkills = useCallback(
    async (refresh = false): Promise<void> => {
      setLoading(true)
      // Guard generations because a cold local scan can resolve after a newer remote scan.
      const scanGeneration = ++scanGenerationRef.current
      const isCurrentScan = (): boolean =>
        mountedRef.current && scanGeneration === scanGenerationRef.current
      if (!runtimeTarget) {
        // Wait for the owner instead of substituting client-local skills for an unresolved remote target.
        return
      }
      let scanErrorDetail: string | null = null
      let nextResult: Awaited<ReturnType<typeof discoverSkillsForRuntimeTarget>> | null = null
      try {
        nextResult = await discoverSkillsForRuntimeTarget(
          runtimeTarget,
          refresh ? { refresh: true } : undefined
        )
      } catch (error) {
        console.error('Failed to discover skills:', error)
        scanErrorDetail = readIpcErrorDetail(error) ?? null
      }
      if (!isCurrentScan()) {
        return
      }
      if (nextResult !== null) {
        const discovered = nextResult
        const local = runtimeTarget.kind === 'local'
        setScanState({ runtimeTarget, result: discovered, error: null })
        setSelectedSkillIds((current) =>
          selectionModeRef.current === 'delete'
            ? retainedDeletableSkillSelection(current, discovered.skills)
            : retainedShareableSkillSelection(current, discovered.skills, local)
        )
      } else {
        // Persist scan errors with retry because toasts disappear before the user can act.
        setScanState((current) => ({
          runtimeTarget,
          result: current?.runtimeTarget === runtimeTarget ? current.result : null,
          error: { detail: scanErrorDetail ?? undefined }
        }))
      }
      setLoading(false)
    },
    [mountedRef, runtimeTarget, setSelectedSkillIds]
  )

  useEffect(() => {
    void loadSkills()
  }, [loadSkills])

  useEffect(() => {
    const refresh = (): void => void loadSkills()
    window.addEventListener(INSTALLED_AGENT_SKILLS_CHANGED_EVENT, refresh)
    return () => window.removeEventListener(INSTALLED_AGENT_SKILLS_CHANGED_EVENT, refresh)
  }, [loadSkills])

  return { result, loading, scanError, loadSkills }
}
