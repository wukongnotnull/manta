import { useCallback, useMemo } from 'react'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'

export type StarredChatModel = {
  agent: string
  model: string
  label?: string
}

const EMPTY_STARRED_MODELS: readonly StarredChatModel[] = []

export function getStarredModelShortcutPrefix(): string {
  return getRendererAppPlatform() === 'darwin' ? '⌘' : 'Ctrl+'
}

export function useStarredChatModels() {
  const starredModels = useAppStoreKey(
    'settings',
    (settings) => settings?.starredChatModels ?? EMPTY_STARRED_MODELS
  )
  const updateSettings = appStoreActions.updateSettings

  const indexMap = useMemo(() => {
    const map = new Map<string, number>()
    starredModels.forEach((entry, index) => {
      map.set(`${entry.agent}::${entry.model}`, index + 1)
    })
    return map
  }, [starredModels])

  const isStarred = useCallback(
    (agent: string, model: string): boolean => indexMap.has(`${agent}::${model}`),
    [indexMap]
  )

  const getShortcutNumber = useCallback(
    (agent: string, model: string): number | null => {
      const idx = indexMap.get(`${agent}::${model}`)
      return idx !== undefined && idx <= 9 ? idx : null
    },
    [indexMap]
  )

  const toggleStarred = useCallback(
    (target: StarredChatModel): void => {
      const current = useAppStore.getState().settings?.starredChatModels ?? EMPTY_STARRED_MODELS
      const exists = current.some(
        (entry) => entry.agent === target.agent && entry.model === target.model
      )
      const next = exists
        ? current.filter((entry) => !(entry.agent === target.agent && entry.model === target.model))
        : [
            ...current,
            {
              agent: target.agent,
              model: target.model,
              ...(target.label ? { label: target.label } : {})
            }
          ]
      void updateSettings({ starredChatModels: next })
    },
    [updateSettings]
  )

  return {
    starredModels,
    isStarred,
    getShortcutNumber,
    toggleStarred
  }
}
