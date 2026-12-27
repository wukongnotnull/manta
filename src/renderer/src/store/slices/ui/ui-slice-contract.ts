import type { StateCreator } from 'zustand'
import type { AppState } from '../../types'
import type { UISliceCore } from './ui-slice-contract-core'
import type { UISliceContextual } from './ui-slice-contract-contextual'
import type { ChatDockActions } from './ui-slice-dock-actions'
import type { WorkspaceSplitActions } from './ui-slice-workspace-split-actions'
import type {
  UISlicePersistence,
  UISlicePreferences,
  UISliceSurfaces
} from './ui-slice-contract-preferences'

export type UISlice = UISliceCore &
  UISliceContextual &
  ChatDockActions &
  WorkspaceSplitActions &
  UISlicePreferences &
  UISliceSurfaces &
  UISlicePersistence

type UISliceStateCreator = StateCreator<AppState, [], [], UISlice>
export type UISliceSet = Parameters<UISliceStateCreator>[0]
export type UISliceGet = Parameters<UISliceStateCreator>[1]
